const express = require('express');
const cookieParser = require('cookie-parser');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const { router, requireAuth } = require('./auth');
const { getIssues, parseIssueFilters } = require('./github');
const { router: sheetsRouter, getSheetsAccessToken, clearSheetsAccessToken } = require('./sheets-auth');
const { createSpreadsheet } = require('./sheets');
const { renderPage } = require('./view');
const { initAuthorization, getUserRole, canAccess, requirePermission } = require('./authorization');

const PORT = Number(process.env.PORT || 3001);
const app = express();
const loginOrigin = new URL(process.env.GOOGLE_REDIRECT_URI);

// O cookie da sessão e o retorno OAuth devem usar o mesmo endereço.
app.use((req, res, next) => {
    if (req.method === 'GET' && req.get('host')?.toLowerCase() !== loginOrigin.host) {
        return res.redirect(loginOrigin.origin + req.originalUrl);
    }
    next();
});
app.use(cookieParser());
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(router);
app.use(sheetsRouter);

async function showPage(req, res, status = 200, error) {
    const role = await getUserRole(req.user.id);
    if (!role) {
        return res.status(403).type('text').send(
            `Utilizador sem papel atribuído. Identificador para a política: user:${req.user.id}`
        );
    }

    if (!error && req.accepts('html', 'json') === 'json') {
        return res.json({
            application: 'Issue2Sheet',
            message: 'Autenticação realizada com sucesso!',
            name: req.user.name,
            email: req.user.email,
            role
        });
    }

    const [canExport, canName] = await Promise.all([
        canAccess(req.user.id, 'sheets', 'export'),
        canAccess(req.user.id, 'sheets', 'custom_name')
    ]);
    res.set('Referrer-Policy', 'no-referrer');
    res.status(status).send(renderPage({
        user: req.user,
        role,
        canExport,
        canName,
        sheetsConnected: canExport && getSheetsAccessToken(req.user) !== null,
        error
    }));
}

function requireCsrf(req, res, next) {
    if (req.body?.csrfToken !== req.user.csrfToken) {
        return res.status(403).send('Pedido inválido.');
    }
    next();
}

app.get('/', requireAuth, (req, res) => showPage(req, res));

app.get('/issues',
    requireAuth,
    requirePermission('issues', 'read'),
    async (req, res) => {
        let filters;
        try {
            filters = parseIssueFilters(req.query);
        } catch {
            return res.status(400).send('Parâmetros inválidos.');
        }

        const { owner, repo, label, state } = filters;
        try {
            const issues = await getIssues(owner, repo, label, state);
            res.json({ repository: `${owner}/${repo}`, label, state, total: issues.length, issues });
        } catch {
            res.status(502).send('Não foi possível consultar o GitHub.');
        }
    }
);

app.post('/issues',
    requireAuth,
    requirePermission('issues', 'read'),
    requireCsrf,
    async (req, res) => {
        let filters;
        try {
            filters = parseIssueFilters(req.body);
        } catch (error) {
            return showPage(req, res, 400, error.message);
        }

        const { githubToken = '' } = req.body;
        if (typeof githubToken !== 'string' || !/^[a-zA-Z0-9_]*$/.test(githubToken.trim())) {
            return showPage(req, res, 400, 'Token GitHub inválido.');
        }

        const { owner, repo, label, state } = filters;
        let issues;
        try {
            issues = await getIssues(owner, repo, label, state, githubToken.trim());
        } catch {
            return showPage(req, res, 502, 'Não foi possível consultar o GitHub. Confirma o repositório, a etiqueta e o acesso.');
        }

        if (req.user.search?.exporting) {
            return showPage(req, res, 409, 'Aguarda pela exportação antes de mudar a consulta.');
        }
        req.user.search = {
            id: randomUUID(),
            filters,
            issues,
            defaultTitle: `Issues de ${owner}/${repo}`
        };
        res.redirect(303, '/');
    }
);

app.post('/sheets/export',
    requireAuth,
    requirePermission('sheets', 'export'),
    requireCsrf,
    async (req, res) => {
        const { search } = req.user;
        if (!search || req.body.searchId !== search.id) {
            return showPage(req, res, 409, 'Volta a consultar as issues antes de exportar.');
        }

        const { title = '' } = req.body;
        if (typeof title !== 'string') {
            return showPage(req, res, 400, 'Nome de folha inválido.');
        }
        const customTitle = title.trim();
        if (customTitle && !await canAccess(req.user.id, 'sheets', 'custom_name')) {
            return showPage(req, res, 403, 'Só o papel premium pode personalizar o nome da folha.');
        }

        const accessToken = getSheetsAccessToken(req.user);
        if (!accessToken) {
            return showPage(req, res, 409, 'Autoriza o Google Sheets antes de exportar.');
        }
        if (search !== req.user.search || search.exporting) {
            return showPage(req, res, 409, 'A consulta foi alterada ou está a ser exportada.');
        }

        search.exporting = true;
        try {
            search.sheet = await createSpreadsheet(accessToken, customTitle || search.defaultTitle, search.issues);
        } catch (error) {
            if (error.status === 401) {
                clearSheetsAccessToken(req.user);
                return showPage(req, res, 409, 'A autorização expirou. Volta a autorizar o Google Sheets.');
            }
            return showPage(req, res, 502, 'O Google Sheets não confirmou a criação da folha. Verifica a autorização e a configuração da API.');
        } finally {
            search.exporting = false;
        }
        res.redirect(303, '/');
    }
);

app.get('/test/issues', requireAuth, requirePermission('issues', 'read'), (req, res) => {
    res.send('Permissão para consultar issues.');
});

app.get('/test/export', requireAuth, requirePermission('sheets', 'export'), (req, res) => {
    res.send('Permissão para exportar issues.');
});

app.get('/test/custom-name', requireAuth, requirePermission('sheets', 'custom_name'), (req, res) => {
    res.send('Permissão para personalizar o nome.');
});

async function start() {
    await initAuthorization();
    const server = app.listen(PORT, '127.0.0.1');
    await once(server, 'listening');
    console.log(`Issue2Sheet server listening on port ${server.address().port}`);
    return server;
}

if (require.main === module) {
    start().catch(error => {
        console.error(error.message);
        process.exitCode = 1;
    });
}

module.exports = { app, start };
