
# Exercício 5 – Issue2Sheet

## Passo 1 – Inicialização do projeto

- Inicializar o projeto Node.js:
  `npm init -y`
- Instalar as bibliotecas:
  `npm install express cookie-parser casbin jsonwebtoken`

Bibliotecas utilizadas:
- express – servidor Web e rotas HTTP.
- cookie-parser – leitura de cookies.
- casbin – controlo de acessos.
- jsonwebtoken – validação dos ID Tokens.

## Passo 2 – Configuração do servidor Express

- Criação do ficheiro server.js.
- Configuração do servidor na porta 3001.
- Definição das rotas HTTP da aplicação.

## Passo 3 – Configuração do Google Cloud

- Criação de um cliente OAuth 2.0 para a aplicação Issue2Sheet.
- Registo dos URI de redirecionamento `http://localhost:3001/auth/callback` para o login e `http://localhost:3001/sheets/callback` para a autorização do Sheets.
- Ativação da Google Sheets API nesse projeto. Se a aplicação Google estiver em modo de teste, adiciona à lista de utilizadores de teste as contas que vão entrar.
- Armazenamento das credenciais no ficheiro .env.
- Exclusão do ficheiro .env e da pasta node_modules através do .gitignore.

## Passo 4 – Autenticação com OpenID Connect

Criação do ficheiro auth.js:

- Implementação do Authorization Code Flow.
- Utilização dos scopes openid, email e profile.
- Utilização de state, nonce e PKCE.
- Troca do código de autorização pelos tokens.
- Validação da assinatura e dos parâmetros do ID Token.
- Identificação do utilizador através do parâmetro sub.

## Passo 5 – Gestão de sessões

- Criação de um identificador de sessão aleatório.
- Armazenamento das sessões no servidor.
- Utilização do cookie SessionCookie.
- Configuração dos atributos HttpOnly e SameSite=Lax.
- Implementação do middleware requireAuth.
- Definição de um tempo de validade para as sessões.

O atributo Secure encontra-se desativado apenas porque
a aplicação está a ser testada localmente através de HTTP.

## Passo 6 – Logout

- Implementação da funcionalidade de terminar sessão.
- Validação de um token contra CSRF no pedido de logout.
- Remoção da sessão no servidor.
- Eliminação do cookie no browser.

## Passo 7 – Controlo de acessos RBAC₁

Ficheiros criados:

- model.conf – definição do modelo RBAC₁.
- policy.csv – definição das permissões e hierarquia.
- authorization.js – integração do Casbin no servidor.
- test-rbac.js – testes das permissões.

Hierarquia dos papéis:

Premium > Regular > Free

| Permissão | Free | Regular | Premium |
|---|---|---|---|
| Consultar issues | Sim | Sim | Sim |
| Exportar issues | Não | Sim | Sim |
| Personalizar nome | Não | Não | Sim |

O Casbin funciona como PDP (Policy Decision Point).
O middleware requirePermission funciona como PEP
(Policy Enforcement Point).

A política de autorização é carregada antes de iniciar
o servidor.

Atribui um papel ao identificador `sub` da conta Google no `policy.csv`. Ao entrar com uma conta sem papel, a aplicação apresenta o identificador a usar na regra. A regra abaixo atribui `premium` ao utilizador com `sub` igual a `123456789`.

```csv
g, user:123456789, premium
```

Reinicia o servidor após alterar a política e volta a iniciar sessão.

## Passo 8 – Integração com a GitHub REST API

Criação dos ficheiros github.js e test-github.js.

- Consulta de issues de repositórios públicos.
- Filtragem por label e estado.
- Utilização de fetch para realizar pedidos HTTP.
- Implementação da paginação.
- Exclusão dos pull requests dos resultados.
- Consulta opcional de repositórios privados com um token GitHub *fine-grained*, limitado ao repositório escolhido e à permissão **Issues: Read-only**. O formulário envia o token no corpo do `POST /issues`. A aplicação usa-o nesse pedido à API sem o guardar na sessão.

Informação devolvida:
- Número da issue.
- Título.
- Estado.
- Labels.
- URL.

## Passo 9 – Integração da GitHub API com Casbin

A rota `GET /issues` devolve os resultados em JSON. O formulário da interface usa `POST /issues` com os mesmos filtros.

Parâmetros:
- owner
- repo
- label
- state

A rota verifica a autenticação e as permissões do
utilizador antes de consultar a GitHub API.

Respostas de erro:
- 400 – parâmetros inválidos.
- 403 – permissões insuficientes.
- 502 – falha na consulta ao GitHub.

## Passo 10 – Verificação da aplicação

O `test-rbac.js` verifica a hierarquia e as permissões dos papéis. O `test-github.js` consulta as issues abertas de `expressjs/express` com a label `bug`.

Os dez testes Casbin passaram. A consulta direta à API pública do GitHub devolveu seis issues abertas com a label `bug` nesse repositório durante a verificação.

Um teste de integração local usou o Express e o Casbin com respostas simuladas dos fornecedores. Confirmou o login e o logout, a consulta paginada, o bloqueio da exportação para `free`, o nome automático para `regular` e o nome personalizado para `premium`. Verificou ainda o JSON enviado na criação da folha e o envio do token GitHub somente no pedido à API.

No ensaio com uma conta Google real, exportámos a consulta de issues abertas com a etiqueta `bug` em `expressjs/express`, usando o nome personalizado `teste seg inf`. Na cópia descarregada em Excel, o separador `Issues` contém o cabeçalho e as seis issues da consulta, com número, título, estado, etiquetas e URL.

## Passo 11 – Execução da aplicação

Na pasta `src/trab2/Exercicio5/Exercicio5`, usa Node.js 22 e instala as dependências.

```sh
npm ci
```

Preenche o `.env` local com as credenciais do cliente OAuth criado no Google Cloud e com os URI registados no Passo 3.

```dotenv
GOOGLE_CLIENT_ID=identificador-do-cliente
GOOGLE_CLIENT_SECRET=segredo-do-cliente
GOOGLE_REDIRECT_URI=http://localhost:3001/auth/callback
GOOGLE_SHEETS_REDIRECT_URI=http://localhost:3001/sheets/callback
```

Inicia a aplicação e abre `http://localhost:3001/` no browser.

```sh
npm start
```

Executa as verificações disponíveis com `npm test` para o Casbin e `node test-github.js` para o GitHub.


## Passo 12 – Autorização OAuth 2.0 para Google Sheets

- Ativação da Google Sheets API no Google Cloud.
- Configuração do scope drive.file, aplicando o princípio
  do menor privilégio.
- Configuração do URI de redirecionamento:
  http://localhost:3001/sheets/callback
- Criação do ficheiro sheets-auth.js.
- Implementação do Authorization Code Flow com state,
  nonce e PKCE (S256).
- Validação da identidade da conta Google.
- Armazenamento do Access Token no servidor, associado
  à sessão do utilizador.
- Proteção das rotas através do Casbin.

Rotas implementadas:
- /sheets/authorize
- /sheets/callback
- /sheets/status

## Passo 13 – Exportação para o Google Sheets

`POST /sheets/export` exporta a consulta guardada na sessão. O Casbin verifica a permissão de exportação e, quando é indicado um nome personalizado, a permissão de o definir. Para o papel `regular`, a aplicação atribui o nome `Issues de proprietário/repositório`. O papel `premium` pode preencher o campo de nome ou usar o mesmo valor por omissão.

O `sheets.js` segue o Anexo 1 do enunciado. Faz um único `POST https://sheets.googleapis.com/v4/spreadsheets` com o access token no cabeçalho `Authorization: Bearer` e o JSON com `properties.title` e `sheets[].data[].rowData`. O pedido cria a folha de cálculo e preenche o separador `Issues` com número, título, estado, labels e URL. A aplicação apresenta o link para abrir a folha criada. [Método `spreadsheets.create`](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets/create)

## Passo 14 – Interface Web

A página principal mostra o papel ativo e permite escolher o repositório, a label e o estado das issues. Após a consulta, o papel `free` vê os resultados. Os papéis `regular` e `premium` podem autorizar o Google Sheets e exportar. O campo de nome aparece para o papel `premium`. As rotas verificam as permissões no servidor.

O fluxo de login usa pedidos HTTP e valida a assinatura e os parâmetros do ID Token. A decisão de acesso usa `enforce` e a sessão usa um cookie `HttpOnly`. [Exemplo OIDC da disciplina](https://github.com/isel-deetc-computersecurity/seginf-public/blob/main/OIDC/relying-party-demo.js) · [Exemplo Casbin](https://github.com/isel-deetc-computersecurity/seginf-public/blob/main/RBAC-casbin/index.js) · [Exemplo de cookies](https://github.com/isel-deetc-computersecurity/seginf-public/blob/main/Cookies/http_server.js)

## Utilização de IA generativa

Usámos o Codex para apoiar a revisão da implementação existente, a ligação da interface às rotas e a implementação da exportação para o Google Sheets. A ferramenta ajudou também na preparação das verificações e na atualização deste ficheiro.

