# Exercício 3

As tabelas registam os parâmetros observados no início dos dois fluxos de login do Calendly. Falta analisar o registo Network do login com a Google e realizar o ensaio com a Microsoft para identificar o último pedido a cada fornecedor, o pedido à callback e o valor de `code`. [Página de login do Calendly](https://calendly.com/login)

## 3.1 Autorização com Microsoft

Ao iniciar a opção Microsoft em sessão anónima, o Calendly devolveu a URI de autorização apresentada abaixo. Os valores de `client_id`, `redirect_uri`, `scope`, `state` e `response_type` vêm dos parâmetros da query dessa URI.

| Campo | Valor |
| --- | --- |
| Authorization endpoint | `https://login.microsoftonline.com/common/oauth2/v2.0/authorize` |
| `client_id` | `751ff9b5-edde-4dc1-8093-adf647495745` |
| `redirect_uri` | `https://calendly.com/users/auth/azure2_oauth2/callback` |
| `scope` | `openid email profile offline_access https://graph.microsoft.com/User.Read` |
| `state` | Presente |
| `response_type` | `code` |

## 3.2 Autorização com Google

Na opção Google, a URI devolvida pelo Calendly indicou os seguintes parâmetros.

| Campo | Valor |
| --- | --- |
| Authorization endpoint | `https://accounts.google.com/o/oauth2/auth` |
| `client_id` | `797340822162.apps.googleusercontent.com` |
| `redirect_uri` | `https://calendly.com/users/auth/google_oauth2/callback` |
| `scope` | `email profile https://www.googleapis.com/auth/calendar` |
| `state` | Presente |
| `response_type` | `code` |

Após o login com a Google, o browser chegou à área Scheduling, no endereço `https://calendly.com/app/scheduling/meeting_types/user/me`.

## 3.3 Comparação dos pedidos iniciais

O Calendly usa um `client_id` de cada fornecedor e indica duas rotas diferentes no próprio domínio para receber as respostas. Os scopes `email` e `profile` aparecem nos dois pedidos. A Microsoft recebe também `openid`, `offline_access` e o scope `User.Read` do Microsoft Graph. O pedido ao Google inclui acesso ao calendário. Os dois pedidos incluem `state`, que permite ao Calendly associar o retorno ao pedido de autorização que iniciou. [Aula 16, OAuth 2.0](https://github.com/isel-deetc-computersecurity/seginf-public/blob/main/Lecture-Notes/Aula16.md) · [Scopes da Google Calendar API](https://developers.google.com/workspace/calendar/api/auth)

## 3.4 Visibilidade dos tokens no browser

Nos dois pedidos iniciais observou-se `response_type=code`. No fluxo Authorization Code, o browser encaminha o código de autorização para a callback. O Calendly usa esse código para pedir os tokens ao fornecedor pelo *back channel*, a comunicação direta entre os dois servidores. Os tokens emitidos nessa troca são devolvidos ao Calendly pelo token endpoint. A captura final permite verificar o conteúdo da callback e se aparece algum `access_token` ou `id_token` do fornecedor nos pedidos ou respostas do browser. [Aula 16, OAuth 2.0](https://github.com/isel-deetc-computersecurity/seginf-public/blob/main/Lecture-Notes/Aula16.md) · [Aula 17, OpenID Connect](https://github.com/isel-deetc-computersecurity/seginf-public/blob/main/Lecture-Notes/Aula17.md)
