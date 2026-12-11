
const { newEnforcer } = require('casbin');
const assert = require('node:assert/strict');

async function test() {

    // Carregar o modelo e a política
    const enforcer = await newEnforcer(
        'model.conf',
        'policy.csv'
    );

    // Casos de teste: papel, recurso, ação, resultado esperado
    const tests = [
        ['free', 'issues', 'read', true],
        ['free', 'sheets', 'export', false],
        ['free', 'sheets', 'custom_name', false],

        ['regular', 'issues', 'read', true],
        ['regular', 'sheets', 'export', true],
        ['regular', 'sheets', 'custom_name', false],

        ['premium', 'issues', 'read', true],
        ['premium', 'sheets', 'export', true],
        ['premium', 'sheets', 'custom_name', true],

        ['unknown', 'issues', 'read', false]
    ];

    for (const [role, object, action, expected] of tests) {

        const allowed = await enforcer.enforce(
            role,
            object,
            action
        );

        assert.equal(allowed, expected);

        console.log(
            `${role} | ${object} | ${action} | ${
                allowed ? 'PERMITIDO' : 'NEGADO'
            }`
        );
    }

    console.log('Todos os testes passaram!');
}

test().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
