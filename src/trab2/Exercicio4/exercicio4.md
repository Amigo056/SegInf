# 4.a) Enuciado: Configure o servidor HTTPS com dois cenários: sem e com autenticação de cliente. Teste as configurações ligando-se ao servidor com um browser à sua escolha. No cenário com autenticação de cliente use o certificado Alice_2. Apresente os ecrãs que demonstram a correta ligação entre browser e servidor em ambas as configurações. No documento de entrega descreva sucintamente as configurações realizadas no servidor para configuração.

Passo 1: Converter os certificados PEM
* openssl x509 -inform DER -in secure-server.cer -out secure-server.pem
* umask 077 - extrai a chave privada do servidor
* openssl pkcs12 -in secure-server.pfx -nocerts -nodes -passin pass: -out secure-server-key.pem

| Parametro | Significado |
|---|---|
| pkcs12 | Manipulação de ficheiros PFX | 
| -nocerts | Extrai a chave privada sem os certificados | 
| -nodes | Não cifrar a chave privada no ficheiro de saída | 
| -passin pass: | Password dee entrada vazia | 
| -out| Ficheiro onde será guardada a chave privada |
 
 * openssl x509 -inform DER -in CA1.cer -out CA1.pem - converte o certificado CA1
 * openssl x509 -inform DER -in CA1-int.cer -out CA1-int.pem - converte o certificado CA1-Int

Passo 2: Confirmar as conversões 

* ls -l *.pem

Passo 3 : Validar a cadeia de certificação 

* openssl verify -CAfile CA1.pem -untrusted CA1-int.pem secure-server.pem

 | Parametro | Significado |
|---|---|
| verify | Valida o certificado digital | 
| -CAfile CA1.pem | Define a autoridade de certificação de confiança | 
| -untrusted CA1-int.pem | Disponibiliza o certificado intermédio para construir a cadeia | 
| secure-server.pem | Certificado do servidor que pretendemos validar | 

Passo 4 : Configurar o domínio MAC

Segundo o enunciado do professor, o certificado do servidor está associado ao domínio www.secure-server.edu. No entanto, o servidor Node.js vai estar a executar localmente no teu computador, no endereço 127.0.0.1.

* Terminal do VSCode : sudo nano /etc/hosts
* Adicionamos : 127.0.0.1 www.secure-server.edu
* para ver se funcionou : dscacheutil -q host -a name www.secure-server.edu

Passo 5: Preparar o servidor node.js

* Criar uma cadeia de certificados : cat secure-server.pem CA1-int.pem > secure-server-chain.pem
(foto chat para ver oq o comando faz)

*  Alterar o codigo javascript 
  
|Opçao | Função |
|---|---|
| Key | carrega a chave privada do servidor | 
| cert| carrega o certificado do servidor e o certificado intermédio | 
| requestCert: false | o servidor não solicita um certificado ao cliente | 

Passo 7 : Executar o servidor 

* node https-server-base.js

Passo 8 : Testar o servidor HTTPs

* Testar a ligação através do curl: Criar um novo terminal e executar na pasta Exercicio 4- curl -v --cacert CA1.pem https://www.secure-server.edu:4433/

| Parametro | Significado |
|---|---|
| -v | Apresenta informaçoes detalhadas sobre a ligação | 
| --cacert CA1.pem | Indica a autoridade de certificação em que o cliente confia | 
| https:// | Estabelece uma ligação segura através de TLS | 
| 4433 | Porta em que o servidor está a executar | 

Este teste permite verificar a ligação HTTPS e a confiança no certificado do servidor, sem alterar ainda as definições de segurança do Safari.

O resultado esperado inclui uma ligação TLS bem-sucedida e uma resposta HTTP 200 OK. Guarda também a informação sobre a versão TLS e a cipher suite, porque será útil para a alínea 4.b.

* Configurar a confiança na CA1
 No Mac, a gestão dos certificados utilizados pelo Safari é realizada através da aplicação Acesso a Porta-chaves (Keychain Access).
1. Carrega em Command + Espaço.
2. Pesquisa por Acesso a Porta-chaves.
3. Abre a aplicação.
4. Seleciona o porta-chaves de início de sessão (login).
5. Arrasta o certificado CA1.cer da pasta Exercicio4 para a aplicação.
6. Confiar o certificado CA1.cer
7. abrir https://www.secure-server.edu:4433

(foto passo 8)

Passo 9 - HTTPS com autenticação do cliente

Vamos agora configurar o segundo cenário, em que o servidor também exige que o cliente prove a sua identidade através do certificado Alice_2.

* Guardar o código do primeiro cenário do 2 terminal - cp https-server-base.js https-server-sem-autenticacao.js

* Converter o certificado CA2 para PEM -  openssl x509 -inform DER -in CA2.cer -out CA2.pem

* Converter o certificado CA2-Int para PEM - openssl x509 -inform DER -in CA2-int.cer -out CA2-int.pem
* Converter o certificado Alice_2 para PEM- openssl x509 -inform DER -in Alice_2.cer -out Alice_2.pem
* Validar a cadeia de certificacao de Alice_2 - openssl verify -CAfile CA2.pem -untrusted CA2-int.pem Alice_2.pem

Passo 10 - Configuração a autenticação do cliente

* Parar o servidor anterior - terminal 1 - Control + C
* alterar o codigo javascript 
  |Opçao | Função |
|---|---|
| Key | carrega a chave privada do servidor | 
| cert| cadeia de certificacao do servidor | 
| ca |Certificados das autoridades utilizados na validação do cliente| 
| requestCert: true |Solicita um certificado digital ao cliente.| 
| rejectUnauthorized: true |Rejeita clientes que não apresentem um certificado válido e de confiança.| 

(ver foto de diferencas)

Passo 11 - executar e testar o servidor 

* terminal 1 - node https-server-base.js 
* terminal 2 - curl -v --cacert CA1.pem https://www.secure-server.edu:4433/ esta a dar erro é normal porque o servidor esta a exigir a autenticação do cliente tal como pretendiamos.

Passo 12 - importar a identidade3 Alice_2

* no terminal 2 - open Alice_2.pfx

## Resposta para o relatorio
### 4.a — Configuração do servidor HTTPS

Para a configuração do servidor HTTPS foi utilizado o código base disponibilizado pelo professor no repositório GitHub da unidade curricular, recorrendo ao Node.js e à biblioteca Express.

Inicialmente, foram convertidos os certificados digitais e a chave privada do servidor para o formato PEM, utilizando a ferramenta OpenSSL. Foi também configurado o ficheiro `/etc/hosts`, associando o domínio `www.secure-server.edu` ao endereço IP local `127.0.0.1`.

**Cenário 1 — Sem autenticação do cliente**

O servidor foi configurado com a sua chave privada e respetiva cadeia de certificação, definindo a opção `requestCert` como `false`.

O certificado da autoridade de certificação raiz CA1 foi importado para o Acesso a Porta-chaves do macOS, permitindo ao Safari validar a cadeia de certificação do servidor.

Foram realizados testes através do curl e do Safari, tendo sido estabelecida com sucesso uma ligação HTTPS e obtida a mensagem «Secure Hello World with node.js».

Neste cenário, apenas o servidor é autenticado através de um certificado digital.

**Cenário 2 — Com autenticação do cliente**

Para implementar a autenticação mútua, foram adicionados os certificados CA2 e CA2-int à configuração do servidor e definidas as opções `requestCert` e `rejectUnauthorized` como `true`.

Inicialmente, realizou-se um pedido através do curl sem apresentar um certificado do cliente, tendo a ligação sido rejeitada pelo servidor.

Posteriormente, foi importada a identidade Alice_2, através do ficheiro `Alice_2.pfx`, para o Acesso a Porta-chaves do macOS.

Ao estabelecer uma nova ligação através do Safari, o acesso foi permitido e o servidor apresentou no terminal a seguinte informação:

`127.0.0.1 Alice_2 GET /`

Este resultado confirma que o cliente foi autenticado através do certificado digital Alice_2, demonstrando o funcionamento da autenticação mútua (Mutual TLS).

# 4.b) Enuciado:Através do browser, determine quais os algoritmos de segurança que estão a ser usados no record protocol, nomeadamente, como está a ser garantida a confidencialidade e a autenticidade das mensagens.

Passo 1: ir ao site abrir na rede e ver o tipo de ligação 
* protocolo TLS 1.3
  
*  AES_256_GCM_ShA284 

  1. AES_256 - confidencialidade : algoritmo de criptografia que utiliza uma chave com 256 bits para cifrar dados
  2. GCM - cifra autenticada: modo de operação que permite garantir simultaneamente a confidencialidade, a integridade e a autenticidade das mensagens
  3. SHA-384 - função de hash : Função de hash com um resultado de 384 bits, utilizada na derivação de chaves através do HKDF e no contexto do Handshake.
   
* Como é garantidada a confidencialidade? A confidencialidade é garantida através da cifra simétrica AES-256 em modo GCM.
Os dados são cifrados antes de serem transmitidos, impedindo que terceiros consigam interpretar o seu conteúdo sem possuir as chaves criptográficas necessárias.

* Como são garantidas a autenticidade e a integridade? O AES-GCM é um esquema de cifra autenticada, denominado AEAD (Authenticated Encryption with Associated Data). Além de cifrar a mensagem, produz uma etiqueta de autenticação (authentication tag), que permite ao destinatário verificar se os dados são autênticos e não foram alterados durante a transmissão

### 4.b — Algoritmos de segurança utilizados no TLS Record Protocol

Através das Web Developer Tools do Safari, no separador Rede, selecionando o pedido realizado ao servidor HTTPS e consultando a secção Segurança, verificou-se que a ligação utiliza o protocolo TLS 1.3 e a cipher suite `TLS_AES_256_GCM_SHA384`.

A confidencialidade das mensagens é garantida pelo algoritmo de criptografia simétrica AES, com uma chave de 256 bits, utilizando o modo de operação GCM (Galois/Counter Mode).

A autenticidade e a integridade das mensagens são igualmente garantidas pelo modo GCM, que constitui um esquema de cifra autenticada (AEAD). Este mecanismo permite gerar uma etiqueta de autenticação que possibilita verificar se os dados foram alterados durante a transmissão.

A função de hash SHA-384 é utilizada na derivação das chaves criptográficas através do HKDF e no contexto do TLS Handshake, não sendo necessário um HMAC separado para a proteção dos registos.

Desta forma, a cipher suite negociada garante a confidencialidade, a autenticidade e a integridade das mensagens trocadas entre o browser e o servidor.


# 4.c) Enuciado: Considere a cipher suite TLS_RSA_WITH_AES_128_CBC_SHA256, cuja descrição e vulnerabilidades estão presentes neste link https://ciphersuite.info/cs/TLS_RSA_WITH_AES_128_CBC_SHA256/. Identifique o problema relacionado com a troca de chave (Non-ephemeral Key Exchange) e descreva como é que o atacante poderia decifrar uma comunicação entre browser e servidor. 

## Qual é a vulnerabilidade
Esta cipher suite não garante uma propriedade denominada Perfect Forward Secrecy (PFS).

Esta propriedade permite proteger comunicações anteriores, mesmo que a chave privada de longa duração do servidor seja comprometida posteriormente.
(foto)
Como o pre-master secret é protegido pela chave RSA de longa duração do servidor, o comprometimento dessa chave pode permitir recuperar os segredos de sessões anteriormente registadas e, consequentemente, comprometer a confidencialidade dessas comunicações.

O problema não está necessariamente na cifra AES, mas no mecanismo utilizado para estabelecer as chaves de sessão.

## Como evitar?
### 4.c — Non-ephemeral Key Exchange

De acordo com a informação disponibilizada no site ciphersuite.info, a cipher suite `TLS_RSA_WITH_AES_128_CBC_SHA256` é classificada como fraca, nomeadamente por utilizar um mecanismo de estabelecimento de chaves não efémero baseado em RSA.

Este mecanismo não garante a propriedade Perfect Forward Secrecy (PFS), uma vez que o pre-master secret é cifrado utilizando a chave pública RSA do servidor.

Caso um atacante intercepte e armazene a comunicação TLS e obtenha posteriormente a chave privada RSA do servidor, poderá recuperar o segredo partilhado e as chaves de sessão correspondentes, permitindo decifrar as mensagens anteriormente intercetadas.

Para evitar esta vulnerabilidade, devem ser utilizados mecanismos de estabelecimento de chaves efémeras, como DHE ou ECDHE, que permitem garantir a propriedade Perfect Forward Secrecy quando corretamente utilizados.

**Referência:** https://ciphersuite.info/cs/TLS_RSA_WITH_AES_128_CBC_SHA256/