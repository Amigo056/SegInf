function textCell(text) {
    return { userEnteredValue: { stringValue: text } };
}

async function createSpreadsheet(accessToken, title, issues) {
    const headings = ['Número', 'Título', 'Estado', 'Labels', 'URL'];
    const rowData = [
        { values: headings.map(textCell) },
        ...issues.map(issue => ({
            values: [
                { userEnteredValue: { numberValue: issue.number } },
                textCell(issue.title),
                textCell(issue.state),
                textCell(issue.labels.join(', ')),
                textCell(issue.url)
            ]
        }))
    ];

    // O pedido do Anexo 1 cria o documento e preenche as células de uma só vez.
    const response = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            properties: { title },
            sheets: [{
                properties: {
                    title: 'Issues',
                    gridProperties: { rowCount: rowData.length, columnCount: headings.length }
                },
                data: [{ startRow: 0, startColumn: 0, rowData }]
            }]
        }),
        signal: AbortSignal.timeout(10000)
    });

    if (!response.ok) {
        const error = new Error('Não foi possível criar a folha de cálculo.');
        error.status = response.status;
        throw error;
    }

    const spreadsheet = await response.json().catch(() => null);
    const spreadsheetId = spreadsheet?.spreadsheetId;
    if (typeof spreadsheetId !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(spreadsheetId)) {
        throw new Error('A resposta do Google Sheets não contém um identificador válido.');
    }

    return {
        spreadsheetId,
        spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`
    };
}

module.exports = { createSpreadsheet };
