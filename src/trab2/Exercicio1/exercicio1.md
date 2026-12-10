# Exercício 1

## 1.1 Armazenamento e verificação com SHA-256 e salt

Em `SaltedSha256Hasher`, o método `hash` gera um salt aleatório de 16 bytes com `SecureRandom`. Converte a password para UTF-8 e usa o `MessageDigest` da JCA para calcular `SHA-256(salt || password)`, colocando os bytes do salt antes dos bytes da password. Guarda o resultado no formato `{SSHA256}<base64(salt)>$<base64(hash)>`. O prefixo identifica o esquema e Base64 representa os bytes do salt e do hash em texto. [Aula 7, JCA](https://github.com/isel-deetc-computersecurity/seginf-public/blob/main/Lecture-Notes/Aula07.md)

O método `verify` confirma o prefixo, separa o salt do hash e descodifica ambos de Base64. Depois usa o salt guardado e a password apresentada para repetir o cálculo. `MessageDigest.isEqual` compara o hash calculado com o guardado sem parar no primeiro byte diferente. [Aula 13, Salt](https://github.com/isel-deetc-computersecurity/seginf-public/blob/main/Lecture-Notes/Aula13.md#salt)

## 1.2 Grupos com valores armazenados iguais

O método `identicalHashGroups` usa o campo `stored` completo como chave de um `LinkedHashMap`. Para cada registo, acrescenta o nome do utilizador à lista associada à chave. No fim, remove as listas com menos de dois utilizadores.

O `LeakAnalyzer` leu 24 contas em cada extrato. Em `leak_A.csv` encontrou quatro grupos, com um total de 11 contas.

| Contas com o mesmo valor armazenado | Número de contas |
| --- | ---: |
| `ana.martins`, `rui.costa`, `ines.lopes` | 3 |
| `joao.pires`, `sofia.reis` | 2 |
| `admin`, `backup.svc` | 2 |
| `tiago.almeida`, `marta.sousa`, `pedro.nunes`, `carla.ferreira` | 4 |

Em A, o MD5 sem salt produz sempre o mesmo resultado para a mesma password. Assim, os grupos são um indício de reutilização. Por exemplo, o grupo de `admin` e `backup.svc` sugere que a divulgação da password de uma conta poderia comprometer ambas. O grupo de quatro tem o maior número de contas potencialmente expostas pela divulgação de uma única password. [Aula 5, Funções hash criptográficas](https://github.com/isel-deetc-computersecurity/seginf-public/blob/main/Lecture-Notes/Aula05.md)

Em `leak_B.csv` foram encontrados 24 valores armazenados distintos e o analisador devolveu zero grupos. Cada conta tem um salt diferente, pelo que a mesma password em duas contas dá origem a entradas diferentes. A reutilização fica oculta na comparação direta dos registos. [Aula 13, Salt](https://github.com/isel-deetc-computersecurity/seginf-public/blob/main/Lecture-Notes/Aula13.md#salt)

## 1.3 Verificação com Argon2id

`Argon2Hasher.verify` valida o formato PHC e a versão `v=19`, lê `m`, `t` e `p` com `paramsOf` e recupera o salt e o hash com `Codec.unb64`. Reutiliza `derive` para calcular o hash com os parâmetros do registo. Assim, um valor pode ser verificado mesmo que a instância atual esteja configurada com parâmetros diferentes. O resultado é comparado com o hash guardado através de `MessageDigest.isEqual`. [Implementação](src/main/java/pt/isel/si/passwords/Argon2Hasher.java)

A verificação foi testada com uma password correta, uma incorreta, registos inválidos e um hash criado com outra configuração. Também foi validada com o exemplo Argon2id da Aula 13, com `m=7168`, `t=5` e `p=1`. [Aula 13, Recomendações atuais](https://github.com/isel-deetc-computersecurity/seginf-public/blob/main/Lecture-Notes/Aula13.md#recomendações-atuais)

## 1.4 Tempos de verificação

O `Benchmark` foi executado num Intel Core i5-1155G7 com Java 21.0.9 e Bouncy Castle 1.86. Para cada configuração, o programa aquece a JVM durante pelo menos 300 ms e apresenta a mediana de 11 chamadas a `verify`.

| Esquema | Configuração | Mediana de `verify` (ms) |
| --- | --- | ---: |
| MD5 | Sem salt | 0,0004 |
| SHA-256 | Salt de 16 bytes | 0,0004 |
| bcrypt | Custo 10 | 52,37 |
| bcrypt | Custo 12 | 206,73 |
| bcrypt | Custo 14 | 826,67 |
| Argon2id | `m=19 456 KiB`, `t=2`, `p=1` | 27,67 |
| Argon2id | `m=65 536 KiB`, `t=3`, `p=1` | 152,74 |
| Argon2id | `m=262 144 KiB`, `t=3`, `p=1` | 783,55 |

Com o orçamento de 250 ms por tentativa, escolheria **bcrypt com custo 12**, o maior custo testado cuja mediana fica dentro do limite, com cerca de 43 ms de margem. Para Argon2id escolheria **64 MiB, três passagens e `p=1`**, a configuração testada que usa mais memória dentro do limite, com cerca de 97 ms de margem.

## 1.5 Resistência à verificação de passwords em paralelo

Nas medições, MD5 e SHA-256 demoram cerca de 0,4 μs por verificação. O salt individual oculta os padrões de reutilização, e verificar uma password para uma conta continua a exigir apenas um cálculo SHA-256. O bcrypt permite aumentar o custo computacional por tentativa. O Argon2id permite configurar também a memória usada por cada tentativa. Com `t=3` e `p=1`, aumentar `m` de 64 para 256 MiB fez subir a mediana de 152,74 para 783,55 ms.

Uma GPU tem capacidade para executar muitas verificações em paralelo. Em Argon2id, cada tentativa ocupa memória e concorre pela largura de banda com as restantes. Quanto maior for `m`, menos tentativas simultâneas cabem na memória disponível. Esse custo de memória, a par do custo computacional, explica a preferência por Argon2id no armazenamento de passwords. [Aula 13, Recomendações atuais](https://github.com/isel-deetc-computersecurity/seginf-public/blob/main/Lecture-Notes/Aula13.md#recomendações-atuais) · [OWASP, Argon2id](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#argon2id)

## Utilização de IA generativa

Usámos o Codex para apoiar a implementação e o teste de `Argon2Hasher.verify` a partir do código-base fornecido pelo professor. A ferramenta ajudou também a executar o `LeakAnalyzer` e o `Benchmark` e a apresentar os resultados.
