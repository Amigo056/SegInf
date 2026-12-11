function escapeHtml(value = '') {
    return String(value).replace(/[&<>"']/g, character => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
}

function issueTitle(issue) {
    const title = escapeHtml(issue.title);
    if (typeof issue.url !== 'string' || !issue.url.startsWith('https://github.com/')) {
        return title;
    }
    return `<a href="${escapeHtml(issue.url)}">${title}</a>`;
}

function renderResults(search, csrfToken, canExport, canName, sheetsConnected) {
    if (!search) return '';

    const { filters, issues, sheet } = search;
    const repository = escapeHtml(`${filters.owner}/${filters.repo}`);
    const rows = issues.map(issue => `
        <tr>
            <td>#${escapeHtml(issue.number)}</td>
            <td>${issueTitle(issue)}</td>
            <td>${issue.state === 'closed' ? 'Fechada' : 'Aberta'}</td>
            <td>${escapeHtml(issue.labels.join(', '))}</td>
        </tr>`).join('');
    const table = issues.length ? `
        <div class="table-wrap">
            <table>
                <thead><tr><th>Número</th><th>Título</th><th>Estado</th><th>Etiquetas</th></tr></thead>
                <tbody>${rows}</tbody>
            </table>
        </div>` : '<p>Nenhuma issue corresponde aos filtros.</p>';

    let exportControls = '';
    if (canExport && !sheetsConnected) {
        exportControls = '<a class="button" href="/sheets/authorize">Autorizar Google Sheets</a>';
    }
    if (canExport && sheetsConnected) {
        const titleInput = canName ? `
            <label>Nome da folha <small>(opcional)</small>
                <input name="title" placeholder="${escapeHtml(search.defaultTitle)}">
            </label>` : '';
        exportControls = `
            <form class="export" method="post" action="/sheets/export">
                <input type="hidden" name="csrfToken" value="${csrfToken}">
                <input type="hidden" name="searchId" value="${escapeHtml(search.id)}">
                ${titleInput}
                <button type="submit">Exportar para Google Sheets</button>
            </form>`;
    }

    return `
        <section>
            <h2>${repository}</h2>
            <p>${issues.length} issues · ${escapeHtml(filters.label)} ·
                ${filters.state === 'closed' ? 'Fechadas' : 'Abertas'}</p>
            ${table}
            ${exportControls}
            ${canExport && sheet ? `
                <p class="success" role="status">Folha criada.
                    <a href="${escapeHtml(sheet.spreadsheetUrl)}">Abrir no Google Sheets</a>
                </p>` : ''}
        </section>`;
}

function renderPage({ user, role, canExport, canName, sheetsConnected, error }) {
    const filters = user.search?.filters ?? {};
    const csrfToken = escapeHtml(user.csrfToken);

    return `<!doctype html>
<html lang="pt-PT">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Issue2Sheet</title>
    <style>
        :root { color-scheme: light; font-family: system-ui, sans-serif; color: #17243b; background: #f0f3f8; }
        * { box-sizing: border-box; }
        body { margin: 0; }
        main { max-width: 62rem; margin: auto; padding: 2rem 1rem; }
        header, .export { display: flex; flex-wrap: wrap; align-items: end; gap: 1rem; justify-content: space-between; }
        h1 { margin: 0 0 .35rem; font-size: 2rem; }
        header p { margin: 0; color: #455571; }
        section { margin-top: 1.4rem; padding: 1.3rem; background: white; border: 1px solid #d5deeb; border-radius: .75rem; }
        h2 { margin: 0; font-size: 1.2rem; }
        .filters { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: .8rem; margin-top: 1rem; }
        label { display: grid; gap: .3rem; font-weight: 600; }
        input, select, button, .button { font: inherit; border-radius: .38rem; padding: .5rem .65rem; }
        input, select { width: 100%; color: inherit; background: white; border: 1px solid #aebbd0; }
        button, .button { display: inline-block; border: 1px solid #213e75; background: #213e75; color: white; cursor: pointer; text-decoration: none; }
        .secondary { background: white; color: #213e75; }
        details, .button, .submit, .export { margin-top: 1rem; }
        details label { max-width: 26rem; margin-top: .5rem; }
        small { font-weight: 400; }
        .table-wrap { overflow-x: auto; }
        table { width: 100%; border-collapse: collapse; }
        th, td { padding: .55rem; border-bottom: 1px solid #dce5ef; text-align: left; }
        a { color: #1c4d93; }
        .error, .success { padding: .7rem; border-radius: .38rem; }
        .error { background: #fff0ef; color: #86252b; }
        .success { background: #eaf5ee; color: #18552d; }
    </style>
</head>
<body>
<main>
    <header>
        <div>
            <h1>Issue2Sheet</h1>
            <p>${escapeHtml(user.name || user.email)} · Papel ativo <strong>${escapeHtml(role)}</strong></p>
        </div>
        <form method="post" action="/logout">
            <input type="hidden" name="logoutToken" value="${csrfToken}">
            <button type="submit" class="secondary">Terminar sessão</button>
        </form>
    </header>
    ${error ? `<p class="error" role="alert">${escapeHtml(error)}</p>` : ''}
    <section>
        <h2>Consultar issues</h2>
        <form method="post" action="/issues">
            <input type="hidden" name="csrfToken" value="${csrfToken}">
            <div class="filters">
                <label>Proprietário <input name="owner" value="${escapeHtml(filters.owner)}" placeholder="expressjs" required></label>
                <label>Repositório <input name="repo" value="${escapeHtml(filters.repo)}" placeholder="express" required></label>
                <label>Etiqueta <input name="label" value="${escapeHtml(filters.label)}" placeholder="bug" required></label>
                <label>Estado
                    <select name="state">
                        <option value="open">Abertas</option>
                        <option value="closed"${filters.state === 'closed' ? ' selected' : ''}>Fechadas</option>
                    </select>
                </label>
            </div>
            <details>
                <summary>Repositório privado</summary>
                <label>Token do GitHub
                    <input type="password" name="githubToken" autocomplete="off" aria-describedby="github-token-help">
                </label>
                <small id="github-token-help">Usa um token com acesso de leitura às issues desse repositório.</small>
            </details>
            <button type="submit" class="submit">Consultar</button>
        </form>
    </section>
    ${renderResults(user.search, csrfToken, canExport, canName, sheetsConnected)}
</main>
</body>
</html>`;
}

module.exports = { renderPage };
