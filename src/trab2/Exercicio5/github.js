
function parseIssueFilters({ owner, repo, label, state = 'open' }) {
    if (typeof owner !== 'string' ||
        !/^[a-zA-Z0-9-]+$/.test(owner) ||
        typeof repo !== 'string' ||
        !/^[a-zA-Z0-9._-]+$/.test(repo) ||
        repo === '.' || repo === '..') {
        throw new Error('Repositório inválido.');
    }

    if (typeof label !== 'string' ||
        !label.trim() || label.includes(',')) {
        throw new Error('Indica uma label válida.');
    }

    if (!['open', 'closed'].includes(state)) {
        throw new Error('Estado inválido.');
    }

    return { owner, repo, label: label.trim(), state };
}

async function getIssues(owner, repo, label, state = 'open', accessToken) {
    const filters = parseIssueFilters({ owner, repo, label, state });

    // Construir o URL do pedido
    const params = new URLSearchParams({
        labels: filters.label,
        state: filters.state,
        per_page: '100'
    });

    let url = new URL(
        `https://api.github.com/repos/${owner}/${repo}/issues?${params}`
    );

    const headers = {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'Issue2Sheet',
        'X-GitHub-Api-Version': '2022-11-28'
    };
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

    const issues = [];

    // Obter todas as páginas de resultados
    while (url) {

        if (url.origin !== 'https://api.github.com') {
            throw new Error('Endereço GitHub inválido.');
        }

        // Realizar o pedido HTTP
        const response = await fetch(url, {
            method: 'GET',
            headers,
            signal: AbortSignal.timeout(10000)
        });

        // Verificar se o pedido foi bem-sucedido
        if (!response.ok) {
            throw new Error(
                `Erro na GitHub API: ${response.status}`
            );
        }

        const data = await response.json();

        // Excluir pull requests
        for (const issue of data) {
            if (!issue.pull_request) {
                issues.push({
                    number: issue.number,
                    title: issue.title,
                    state: issue.state,
                    labels: issue.labels.map(label => typeof label === 'string' ? label : label.name),
                    url: issue.html_url
                });
            }
        }

        // Verificar se existe outra página
        const link = response.headers.get('link') || '';
        const next = link.match(/<([^>]+)>;\s*rel="next"/);

        url = next ? new URL(next[1]) : null;
    }

    return issues;
}

module.exports = { getIssues, parseIssueFilters };
