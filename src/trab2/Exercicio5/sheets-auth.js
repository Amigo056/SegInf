
const express = require('express');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');

const { requireAuth } = require('./auth');
const { requirePermission } = require('./authorization');

const router = express.Router();

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const REDIRECT_URI = process.env.GOOGLE_SHEETS_REDIRECT_URI;

const SHEETS_SCOPE =
    'https://www.googleapis.com/auth/drive.file';

const pendingAuthorizations = new WeakMap();
const sheetsTokens = new WeakMap();

// Iniciar autorização OAuth 2.0
router.get('/sheets/authorize',
    requireAuth,
    requirePermission('sheets', 'export'),
    (req, res) => {

        if (!REDIRECT_URI) {
            return res.status(503).send('Falta configurar o endereço de retorno do Google Sheets.');
        }

        const state = crypto.randomBytes(32).toString('hex');
        const nonce = crypto.randomBytes(32).toString('hex');

        const codeVerifier = crypto.randomBytes(32)
            .toString('base64url');

        const codeChallenge = crypto.createHash('sha256')
            .update(codeVerifier)
            .digest('base64url');

        pendingAuthorizations.set(req.user, {
            state,
            nonce,
            codeVerifier,
            expires: Date.now() + 5 * 60 * 1000
        });

        const params = new URLSearchParams({
            client_id: CLIENT_ID,
            redirect_uri: REDIRECT_URI,
            response_type: 'code',
            scope: `openid ${SHEETS_SCOPE}`,
            access_type: 'online',
            prompt: 'consent',
            state,
            nonce,
            code_challenge: codeChallenge,
            code_challenge_method: 'S256',
            login_hint: req.user.email
        });

        res.set('Cache-Control', 'no-store');

        res.redirect(
            'https://accounts.google.com/o/oauth2/v2/auth?' +
            params.toString()
        );
    }
);

// Validar o ID Token devolvido pela Google
async function validateIdToken(idToken, nonce, userId) {

    const decoded = jwt.decode(idToken, {
        complete: true
    });

    if (!decoded || decoded.header.alg !== 'RS256') {
        throw new Error('ID Token inválido.');
    }

    const response = await fetch(
        'https://www.googleapis.com/oauth2/v3/certs',
        { signal: AbortSignal.timeout(10000) }
    );

    if (!response.ok) {
        throw new Error('Erro ao obter chaves públicas.');
    }

    const jwks = await response.json();

    const jwk = jwks.keys.find(
        key => key.kid === decoded.header.kid
    );

    if (!jwk) {
        throw new Error('Chave pública não encontrada.');
    }

    const publicKey = crypto.createPublicKey({
        key: jwk,
        format: 'jwk'
    });

    const payload = jwt.verify(idToken, publicKey, {
        algorithms: ['RS256'],
        audience: CLIENT_ID,
        issuer: [
            'https://accounts.google.com',
            'accounts.google.com'
        ]
    });

    if (
        !Number.isFinite(payload.exp) ||
        payload.nonce !== nonce ||
        payload.sub !== userId ||
        (payload.azp && payload.azp !== CLIENT_ID)
    ) {
        throw new Error('Identidade ou nonce inválido.');
    }

    return payload;
}

// Callback da autorização OAuth 2.0
router.get('/sheets/callback',
    requireAuth,
    requirePermission('sheets', 'export'),
    async (req, res) => {

        res.set('Cache-Control', 'no-store');
        res.set('Referrer-Policy', 'no-referrer');

        const { code, state, error } = req.query;

        const pending = pendingAuthorizations.get(req.user);

        // Validar o state e o prazo de validade
        if (
            !pending ||
            typeof state !== 'string' ||
            pending.state !== state ||
            pending.expires <= Date.now()
        ) {
            return res.status(400).send(
                'Pedido de autorização inválido ou expirado.'
            );
        }

        // Impedir a reutilização do pedido
        pendingAuthorizations.delete(req.user);

        if (error || typeof code !== 'string' || !code) {
            return res.status(400).send(
                'Autorização não concedida.'
            );
        }

        try {

            // Trocar o código de autorização pelos tokens
            const response = await fetch(
                'https://oauth2.googleapis.com/token',
                {
                    method: 'POST',
                    headers: {
                        'Content-Type':
                            'application/x-www-form-urlencoded'
                    },
                    body: new URLSearchParams({
                        code,
                        client_id: CLIENT_ID,
                        client_secret: CLIENT_SECRET,
                        redirect_uri: REDIRECT_URI,
                        grant_type: 'authorization_code',
                        code_verifier: pending.codeVerifier
                    }),
                    signal: AbortSignal.timeout(10000)
                }
            );

            if (!response.ok) {
                throw new Error('Erro na troca do código.');
            }

            const tokens = await response.json();

            // Confirmar que é a mesma conta Google
            await validateIdToken(
                tokens.id_token,
                pending.nonce,
                req.user.id
            );

            // Confirmar que a permissão foi concedida
            const scopes = (tokens.scope || '').split(/\s+/);

            if (
                !scopes.includes(SHEETS_SCOPE) ||
                typeof tokens.access_token !== 'string' ||
                !tokens.access_token ||
                String(tokens.token_type).toLowerCase() !== 'bearer' ||
                !Number.isFinite(tokens.expires_in) ||
                tokens.expires_in <= 0
            ) {
                throw new Error('Token ou permissão inválida.');
            }

            // Guardar o Access Token associado à sessão
            sheetsTokens.set(req.user, {
                accessToken: tokens.access_token,
                expires: Date.now() + tokens.expires_in * 1000
            });

            console.log('Autorização Google Sheets concluída.');

            res.redirect(303, '/');

        } catch (error) {

            console.error('Falha na autorização Google Sheets.');

            res.status(400).send(
                'Não foi possível concluir a autorização.'
            );
        }
    }
);

// Obter um Access Token válido da sessão
function getSheetsAccessToken(user) {

    const token = sheetsTokens.get(user);

    if (!token || token.expires <= Date.now()) {
        sheetsTokens.delete(user);
        return null;
    }

    return token.accessToken;
}

function clearSheetsAccessToken(user) {
    sheetsTokens.delete(user);
}

// Verificar o estado da autorização sem expor o token
router.get('/sheets/status',
    requireAuth,
    requirePermission('sheets', 'export'),
    (req, res) => {

        res.set('Cache-Control', 'no-store');

        res.json({
            service: 'Google Sheets',
            authorized: getSheetsAccessToken(req.user) !== null
        });
    }
);

module.exports = {
    router,
    getSheetsAccessToken,
    clearSheetsAccessToken
};
