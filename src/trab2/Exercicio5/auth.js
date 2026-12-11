
const express = require('express');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');

const router = express.Router();

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI;

if (!CLIENT_ID || !CLIENT_SECRET || !REDIRECT_URI) {
    throw new Error('Faltam credenciais Google no .env');
}

// Armazenamento em memória
const pendingLogins = new Map();
const sessions = new Map();

const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    path: '/'
};

// Iniciar autenticação Google
router.get('/login', (req, res) => {
    const state = crypto.randomBytes(32).toString('hex');
    const browserBinding = crypto.randomBytes(32).toString('hex');
    const nonce = crypto.randomBytes(32).toString('hex');

    const verifier = crypto.randomBytes(32).toString('base64url');
    const challenge = crypto.createHash('sha256')
        .update(verifier)
        .digest('base64url');

    pendingLogins.set(state, {
        browserBinding,
        nonce,
        verifier,
        expires: Date.now() + 300000 // o utiloizador tem 5 minutos para completar a autenticação
    });

    res.cookie(`oidc_state_${state}`, browserBinding, {
        ...cookieOptions,
        maxAge: 300000
    });

    const params = new URLSearchParams({
        client_id: CLIENT_ID,
        redirect_uri: REDIRECT_URI,
        response_type: 'code',
        scope: 'openid email profile',
        state,
        nonce,
        code_challenge: challenge,
        code_challenge_method: 'S256'
    });

    res.redirect(
        'https://accounts.google.com/o/oauth2/v2/auth?' + params
    );
});

// Receber o código de autorização
router.get('/auth/callback', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.set('Referrer-Policy', 'no-referrer');

    try {
        const { code, state } = req.query;
        const validState = typeof state === 'string' && /^[a-f0-9]{64}$/.test(state);
        const pending = validState ? pendingLogins.get(state) : undefined;
        const cookieName = `oidc_state_${validState ? state : ''}`;

        if (!pending ||
            pending.browserBinding !== req.cookies[cookieName] ||
            pending.expires < Date.now()) {
            return res.status(400).send(
                '<p>O pedido de login é inválido ou expirou.</p><a href="/login">Iniciar um novo login</a>'
            );
        }

        pendingLogins.delete(state);
        res.clearCookie(cookieName, cookieOptions);

        if (typeof code !== 'string') {
            return res.status(400).send('Autenticação cancelada ou inválida.');
        }

        // Trocar o código por tokens
        const response = await fetch(
            'https://oauth2.googleapis.com/token',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: new URLSearchParams({
                    code,
                    client_id: CLIENT_ID,
                    client_secret: CLIENT_SECRET,
                    redirect_uri: REDIRECT_URI,
                    grant_type: 'authorization_code',
                    code_verifier: pending.verifier
                }),
                signal: AbortSignal.timeout(10000)
            }
        );

        if (!response.ok) {
            throw new Error('Falha na obtenção dos tokens.');
        }

        const tokens = await response.json();

        // Obter as chaves públicas da Google
        const decoded = jwt.decode(tokens.id_token, {
            complete: true
        });

        if (!decoded || decoded.header.alg !== 'RS256') {
            throw new Error('ID Token inválido.');
        }

        const keysResponse = await fetch(
            'https://www.googleapis.com/oauth2/v3/certs',
            { signal: AbortSignal.timeout(10000) }
        );

        if (!keysResponse.ok) {
            throw new Error('Falha na obtenção das chaves.');
        }

        const { keys } = await keysResponse.json();

        const key = keys.find(k =>
            k.kid === decoded.header.kid && k.kty === 'RSA'
        );

        if (!key) {
            throw new Error('Chave pública não encontrada.');
        }

        const publicKey = crypto.createPublicKey({
            key,
            format: 'jwk'
        });

        // Validar o ID Token
        const user = jwt.verify(tokens.id_token, publicKey, {
            algorithms: ['RS256'],
            audience: CLIENT_ID,
            issuer: [
                'https://accounts.google.com',
                'accounts.google.com'
            ]
        });

        if (user.nonce !== pending.nonce ||
            user.email_verified !== true ||
            typeof user.sub !== 'string' || !user.sub ||
            typeof user.email !== 'string' ||
            !Number.isFinite(user.exp) ||
            (user.azp && user.azp !== CLIENT_ID)) {
            throw new Error('Identidade inválida.');
        }

        // Criar uma sessão autenticada
        sessions.delete(req.cookies.SessionCookie);

        const sessionId = crypto.randomBytes(32).toString('hex');

        sessions.set(sessionId, {
            id: user.sub,
            email: user.email,
            name: user.name,
            csrfToken: crypto.randomBytes(32).toString('hex'),
            expires: Date.now() + 3600000
    });

        res.cookie('SessionCookie', sessionId, {
            ...cookieOptions,
            maxAge: 3600000
        });

        console.log('Autenticação Google concluída.');

        res.redirect('/');

    } catch (error) {
        console.error('Erro na autenticação:', error.message);
        res.status(401).send('Não foi possível autenticar.');
    }
});

// Middleware de autenticação
function requireAuth(req, res, next) {
    const sessionId = req.cookies.SessionCookie;
    const user = sessions.get(sessionId);

    if (!user || user.expires < Date.now()) {
        sessions.delete(sessionId);
        return res.redirect('/login');
    }

    req.user = user;
    res.set('Cache-Control', 'no-store');
    next();
}

// Remover sessões e pedidos expirados
setInterval(() => {
    for (const [id, session] of sessions) {
        if (session.expires < Date.now()) sessions.delete(id);
    }
    for (const [id, login] of pendingLogins) {
        if (login.expires < Date.now()) pendingLogins.delete(id);
    }
}, 60000).unref();

// Página de confirmação do logout
router.get('/logout', requireAuth, (req, res) => {
    res.send(`
        <h1>Terminar sessão</h1>
        <form method="POST" action="/logout">
            <input type="hidden" name="logoutToken"
                value="${req.user.csrfToken}">
            <button type="submit">Terminar sessão</button>
        </form>
    `);
});

// Terminar a sessão
router.post('/logout', requireAuth, (req, res) => {

    // Proteção contra CSRF
    if (req.body?.logoutToken !== req.user.csrfToken) {
        return res.status(403).send('Pedido inválido.');
    }

    const sessionId = req.cookies.SessionCookie;

    // Eliminar a sessão do servidor
    sessions.delete(sessionId);

    // Eliminar o cookie do browser
    res.clearCookie('SessionCookie', cookieOptions);

    res.redirect(303, '/logged-out');
});

// Página apresentada após o logout
router.get('/logged-out', (req, res) => {
    res.send(`
        <h1>Sessão terminada com sucesso!</h1>
        <a href="/login">Iniciar sessão novamente</a>
    `);
});

module.exports = { router, requireAuth };
