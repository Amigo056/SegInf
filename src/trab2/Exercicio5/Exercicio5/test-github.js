
const { getIssues } = require('./github');

async function test() {

    const issues = await getIssues(
        'expressjs',
        'express',
        'bug',
        'open'
    );

    console.table(issues.slice(0, 10).map(issue => ({
        number: issue.number,
        title: issue.title,
        state: issue.state
    })));

    console.log('Total de issues:', issues.length);
}

test().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
