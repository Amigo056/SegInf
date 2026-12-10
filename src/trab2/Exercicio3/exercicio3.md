# Exercício 3

Os dois registos exportados do separador Network do Chrome mostram a sequência desde o pedido inicial de autorização até à resposta da callback do Calendly. [Página de login do Calendly](https://calendly.com/login)

## 3.1 Autorização com Microsoft

Na captura `calendly-microsoft-incompleto.har`, o **pedido 3** é o primeiro `GET` ao servidor de autorização da Microsoft e recebe `200 OK`. Os parâmetros abaixo foram lidos na query desse pedido.

| Campo | Valor |
| --- | --- |
| Authorization endpoint | `https://login.microsoftonline.com/common/oauth2/v2.0/authorize` |
| `client_id` | `751ff9b5-edde-4dc1-8093-adf647495745` |
| `redirect_uri` | `https://calendly.com/users/auth/azure2_oauth2/callback` |
| `scope` | `openid email profile offline_access https://graph.microsoft.com/User.Read` |
| `state` | Presente |
| `response_type` | `code` |

O último pedido à Microsoft é o **pedido 50** do HAR, um `POST` a `https://login.live.com/ppsecure/post.srf`. A resposta `302 Found` tem um cabeçalho `Location` que aponta para a callback e inclui `code` e `state`.

O **pedido 51** é um `GET` a `https://calendly.com/users/auth/azure2_oauth2/callback` com esses dois parâmetros. O `state` recebido é igual ao que foi enviado no primeiro pedido de autorização. O `code` tem 756 caracteres e aparece aqui abreviado como `M.C520…`. O valor integral está na query do pedido 51 na captura local.

O Calendly respondeu à callback com `302 Found` para `/app/login`. No **pedido 66**, a consulta a `/api/authentication/lookup` para o mesmo e-mail recebeu `200 OK` com `authentication: null`. O Calendly mostrou a mensagem de conta inexistente. A Microsoft já tinha devolvido o código de autorização, e a dificuldade surgiu na identificação da conta pelo Calendly. A ligação do calendário é uma configuração da conta usada para consultar disponibilidade e gerir marcações. [Preferências de login do Calendly](https://calendly.com/help/how-to-update-your-login-preferences) · [Ligação do calendário Outlook](https://calendly.com/help/how-to-connect-your-office-365-or-outlook-com-calendar)

## 3.2 Autorização com Google

Na captura `calendly-google-completo.har`, o **pedido 1** é um `GET` ao servidor de autorização que recebeu `302 Found`. Os parâmetros abaixo foram lidos na query desse pedido.

| Campo | Valor |
| --- | --- |
| Authorization endpoint | `https://accounts.google.com/o/oauth2/auth` |
| `client_id` | `797340822162.apps.googleusercontent.com` |
| `redirect_uri` | `https://calendly.com/users/auth/google_oauth2/callback` |
| `scope` | `email profile https://www.googleapis.com/auth/calendar` |
| `state` | Presente |
| `response_type` | `code` |

O último pedido à Google é o **pedido 72** do HAR, um `POST` a `https://accounts.google.com/_/OAuthUi/data/batchexecute`. A resposta `200 OK` contém a URI da callback e os mesmos valores de `code` e `state` que aparecem no pedido seguinte.

O **pedido 73** é um `GET` a `https://calendly.com/users/auth/google_oauth2/callback`. O `state` recebido é igual ao que foi enviado no primeiro pedido. O Calendly respondeu com `302 Found` e encaminhou o browser para `/app/scheduling/meeting_types/user/me`.

O parâmetro `code` tem 73 caracteres e aparece aqui abreviado como `4/0Abc…CdKA`. O valor integral está na query do pedido 73 na captura local.

## 3.3 Comparação dos pedidos iniciais

Os `client_id` são diferentes porque correspondem a registos do Calendly junto de fornecedores distintos. As callbacks usam rotas diferentes no mesmo domínio, `azure2_oauth2` para a Microsoft e `google_oauth2` para a Google. Os scopes `email` e `profile` aparecem nos dois pedidos. A Microsoft recebe também `openid`, `offline_access` e o scope `User.Read` do Microsoft Graph. O pedido à Google inclui acesso ao calendário. Na callback da Google, o parâmetro `scope` retornado inclui também `openid` e as URIs dos scopes de perfil e e-mail. Os dois pedidos iniciais incluem `state`, que permite ao Calendly associar o retorno ao pedido de autorização que iniciou. [Aula 16, OAuth 2.0](https://github.com/isel-deetc-computersecurity/seginf-public/blob/main/Lecture-Notes/Aula16.md) · [Scopes da Google Calendar API](https://developers.google.com/workspace/calendar/api/auth)

## 3.4 Visibilidade dos tokens no browser

Nos dois ensaios, o browser encaminhou `code` e `state` para a callback. A última resposta da Google, o cabeçalho `Location` da última resposta da Microsoft e as duas queries das callbacks apresentaram zero ocorrências de `access_token` e `id_token`. Também se registaram zero pedidos do browser aos token endpoints dos dois fornecedores.

Nos dois pedidos iniciais, `response_type=code` indica o fluxo Authorization Code. A troca do código pelos tokens é feita pelo *back channel*, uma comunicação direta entre o Calendly e o fornecedor. Os tokens emitidos nessa troca são devolvidos ao servidor do Calendly. [Aula 16, OAuth 2.0](https://github.com/isel-deetc-computersecurity/seginf-public/blob/main/Lecture-Notes/Aula16.md) · [Aula 17, OpenID Connect](https://github.com/isel-deetc-computersecurity/seginf-public/blob/main/Lecture-Notes/Aula17.md)

## Utilização de IA generativa

Realizámos as tentativas de login e exportámos as capturas HAR no browser. Usámos o Codex para identificar os pedidos relevantes nas capturas e para apoiar a redação das respostas.
