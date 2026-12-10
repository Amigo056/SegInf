# 2.1 Enunciado: consulte as web developer tools do browser. Recorrendo à informação disponibilizada, explique sucintamente de que forma a aplicação mantém o estado de autenticação

Entrar no site do moodle e fazer login: https://2627moodle.isel.pt/my/

| Cookie | Finalidade |
|---|---|
| _fbp | Monitorização associada ao Facebook/Meta | 
| _ga | Google Analytics | 
| _ga_0V2W... | Google Analytics | 
| _gcl_au | Monitorização da publicidade | 
| MOODLEID1_ | Recordar a indentificação do utilizador |
| MoodleSession | Manutenção da sessão do utilzador |


Propriedades do MoodleSession

| Propriedade | Valor Observado | Significado |
|---|---|---|
| Nome | MoodleSession | Nome da cookie da sessão |
| Valor | Ocultado | Indentificador da sessão |
| Domain | 2627moodle.isel.pt | Domínio associado ao cookie |
| Path | / | Válido para todos os caminhos do domínio |
| Expires | Sessão | Cookie não persistente |
| Tamanho | 39B | Tamanho apresentado pelo Safari |
| Secure | Certo | Enviado através dos HTTPS |
| HttpOnly | Certo | Impede o acesso através de JavaScript |
|SameSite| Lax | Restringe o envio em determinados pedidios entre sites  | 

* Secure: Protege o cookie contra a sua tranmissão através de ligações de HTTP não cifradas.
* HttpOnly: Dificulta o roubo do cookie através de código JavaScript malacioso, nomeadamente em ataques XSS.
* SameSite = LAX: Ajuda a proteger contra determinaods ataques CSFR, restringindo o envio do cookie em peddidos entre sites.

### 2.1 — Manutenção do estado de autenticação

O protocolo HTTP é stateless, ou seja, cada pedido HTTP é independente dos anteriores. Para manter o estado de autenticação, a aplicação Moodle utiliza um cookie de sessão denominado `MoodleSession`.

Através das Web Developer Tools do Safari, no separador Armazenamento, foi possível identificar este cookie, que contém um identificador de sessão associado ao utilizador autenticado.

No separador Rede, através da análise do pedido à página `/my/`, verificou-se que o browser envia automaticamente o cookie `MoodleSession` ao servidor através do cabeçalho HTTP `Cookie`. Desta forma, o servidor consegue identificar a sessão do utilizador e manter o seu estado de autenticação, sem que seja necessário introduzir novamente as credenciais.

Verificou-se também que o cookie possui os atributos `Secure`, `HttpOnly` e `SameSite=Lax`, que contribuem para a segurança da sessão, restringindo a sua transmissão a ligações HTTPS, impedindo o seu acesso através de JavaScript e limitando o seu envio em determinados pedidos entre sites, respetivamente.

# 2.2 Enuciado: De que forma pode ser usado outro cliente (por exemplo, postman ou curl) para aceder ao seu perfil com as disciplinas que estão a decorrer https://2627moodle.isel.pt/my/?

Passos: Vamos utilizar o curl, depois vamos pedir um pedido http sem autenticação
curl -I https://2627moodle.isel.pt/my/
(foto)

Analise do terminal - foto

| Cabeçalho | Resultado | Significado |
|---|---|---|
| HTTP/1.1 | 303 See Other | Redicionamento para outra página |
| Server | Apache | Servidor Web |
| Set-Cookie | MoodleSessions=... | Criação de uma sessão ainda não autenticada |
| Secure | Presente | Transmissão através de HTTPs |
| HttpOnly | Presente | Impede o acesso ao cookie por JavaScript |
| SameSite | Lax | Restringe o envio do cookie entre sites |
| X-Redirect-By | Moodle | Redicionamento efetuado pelo Moodle |
| Location | /login/index.php | Pagina de autenticação |
| Cache-Control | `no-store`,`no-cache`, `must-revalidate` | Restringe o armazenamento e reutilização da resposta em cache| 

Os dois elementos mais importantes para o exercício são: 
`HTTP/1.1 303 See Other`
`Location: https://2627moodle.isel.pt/login/index.php`

Isto confirma que o curl, por não apresentar uma sessão autenticada, é redirecionado para a página de login.

Passo 2: vamos agora verificar o comportamento de um cliente HTTP que apresenta um autenticador válido, exclusivamente numa sessão própria e autorizada.
(foto)

| Informação | Resultado |
|---|---|
|Comprimento do identificador| 26 caractres|
| Cliente HTTP| curl|
| Código de resposta | 200 OK |
| Servidor | Apache |
| Content-Type | `text\html; charset=utf-8` |
| Redicionamento para login | Não observado |

Comparação dos dois testes: Sem cookie autenticado - 303
                            Com cookie autenticado - 200


### 2.2 — Acesso através de outro cliente HTTP

Para verificar se era possível aceder ao painel do Moodle através de outro cliente HTTP, foi utilizada a ferramenta curl.

Inicialmente, realizou-se um pedido HTTP à página `https://2627moodle.isel.pt/my/`, sem fornecer um identificador de sessão autenticada. O servidor respondeu com o código HTTP `303 See Other`, redirecionando o cliente para a página de autenticação.

Posteriormente, realizou-se um pedido utilizando o cookie `MoodleSession` correspondente à sessão autenticada no browser Safari. Neste caso, o servidor respondeu com o código HTTP `200 OK`, sem redirecionamento para a página de autenticação.

Estes resultados evidenciam que o mecanismo de manutenção do estado de autenticação depende do identificador de sessão apresentado ao servidor, sendo independente do cliente HTTP utilizado.

Assim, o cookie de sessão deve ser protegido, uma vez que a sua divulgação pode comprometer a segurança da sessão do utilizador.

### 2.2 — Acesso através de outro cliente HTTP

Para aceder ao painel do Moodle através de outro cliente HTTP, foi utilizada a ferramenta curl.

Inicialmente, realizou-se um pedido HTTP ao endereço https://2627moodle.isel.pt/my/, sem apresentar um identificador de sessão autenticada. O servidor respondeu com o código HTTP `303 See Other`, redirecionando o cliente para a página de autenticação.

Posteriormente, realizou-se um pedido utilizando o cookie `MoodleSession` correspondente à sessão autenticada no browser Safari. O servidor respondeu com o código HTTP `200 OK`.

Para confirmar o acesso ao painel, realizou-se um pedido GET, guardando o conteúdo HTML recebido num ficheiro denominado `moodle.html`. Através da análise deste ficheiro, foi possível identificar o título «Painel | MOODLE 2026-2027», confirmando o acesso ao painel do Moodle.

Conclui-se que a manutenção do estado de autenticação depende do identificador de sessão apresentado ao servidor, não estando exclusivamente associada ao browser utilizado inicialmente.

Desta forma, é fundamental proteger o cookie de sessão, uma vez que a sua divulgação pode comprometer a segurança da sessão do utilizador.

