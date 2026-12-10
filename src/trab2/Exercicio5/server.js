
const express = require('express');
const cookieParser = require('cookie-parser');
const { router, requireAuth } = require('./auth');

const {
    initAuthorization,
    getUserRole,
    requirePermission
} = require('./authorization');

const PORT = process.env.PORT || 3001;

const app = express();

app.use(cookieParser());
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Rotas de autenticação
app.use(router);

// Página inicial protegida
app.get('/', requireAuth, async (req, res) => {
    const role = await getUserRole(req.user.id);

    if (!role) {
        return res.status(403).send(
            'Utilizador sem papel atribuído.'
        );
    }

    res.json({
        application: 'Issue2Sheet',
        message: 'Autenticação realizada com sucesso!',
        name: req.user.name,
        email: req.user.email,
        role: role
    });
});

// Rota de teste: consultar issues
app.get('/test/issues',
    requireAuth,
    requirePermission('issues', 'read'),
    (req, res) => {
        res.send('Permissão para consultar issues.');
    }
);

// Rota de teste: exportar para Sheets
app.get('/test/export',
    requireAuth,
    requirePermission('sheets', 'export'),
    (req, res) => {
        res.send('Permissão para exportar issues.');
    }
);

// Rota de teste: personalizar o nome
app.get('/test/custom-name',
    requireAuth,
    requirePermission('sheets', 'custom_name'),
    (req, res) => {
        res.send('Permissão para personalizar o nome.');
    }
);

// Carregar a política antes de iniciar o servidor
async function start() {
    await initAuthorization();

    app.listen(PORT, '127.0.0.1', () => {
        console.log(
            `Issue2Sheet server listening on port ${PORT}`
        );
    });
}

start().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
