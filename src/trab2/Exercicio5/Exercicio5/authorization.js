
const { newEnforcer } = require('casbin');
const path = require('node:path');

let enforcer;

// Carregar o modelo e a política de segurança
async function initAuthorization() {
    enforcer = await newEnforcer(
        path.join(__dirname, 'model.conf'),
        path.join(__dirname, 'policy.csv')
    );

    console.log('Política RBAC carregada com sucesso.');
}

// Obter o papel atribuído ao utilizador
async function getUserRole(userId) {
    const roles = await enforcer.getRolesForUser(
        'user:' + userId
    );

    if (roles.includes('premium')) return 'premium';
    if (roles.includes('regular')) return 'regular';
    if (roles.includes('free')) return 'free';

    return null;
}

// Verificar se uma operação é permitida
async function canAccess(userId, object, action) {
    return await enforcer.enforce(
        'user:' + userId,
        object,
        action
    );
}

// Middleware de autorização (PEP)
function requirePermission(object, action) {
    return async (req, res, next) => {
        try {
            const allowed = await canAccess(
                req.user.id,
                object,
                action
            );

            if (!allowed) {
                return res.status(403).send(
                    'Acesso negado: permissões insuficientes.'
                );
            }

            next();

        } catch (error) {
            next(error);
        }
    };
}

module.exports = {
    initAuthorization,
    getUserRole,
    canAccess,
    requirePermission
};
