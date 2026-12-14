Nome: Denise Maider Batista de Macedo
RA: 6325028
GitHub: https://github.com/Denisemayder

Tool: buscar_mensagens

Por que no Service: a Tool é só uma porta de entrada, como o Controller, o Event e o Command. A regra de negócio (buscar mensagens por palavra, ignorando maiúsculas e minúsculas, da mais nova para a mais antiga) fica no `ChatSearchService`, que não sabe se quem o chamou foi a IA pelo MCP, uma rota HTTP ou um comando. Assim, se amanhã existir um `GET /api/mensagens/busca` ou um relatório que precise da mesma busca, o Controller chama o mesmo Service, do mesmo jeito que o `ReportController` e a Tool `ranking_do_chat` usam o mesmo `ChatReportService`. A Tool fica só com o que é dela: validar a entrada com `zod` e devolver o resultado ao agente. Isso evita SQL duplicado e facilita testar e mudar a consulta num lugar só.

Por que o servidor não tem IA: o servidor MCP é passivo. Ele só responde a dois pedidos do protocolo: `tools/list` (devolve o nome, a `description` e o schema de cada Tool) e `tools/call` (executa a Tool pedida com os argumentos recebidos e devolve o resultado). Quem tem a IA é o agente no harness (aqui, o Claude Code): a LLM lê a pergunta e as `description` de todas as Tools e decide se responde sozinha ou se chama uma ou mais Tools, e com quais argumentos. Por isso a `description` é o "prompt" da Tool: é a única coisa que a IA enxerga para escolher, já que ela não vê o código.

## Experimento: description vaga x completa

- **Vaga:** `'busca mensagens'`
- **Completa:** a que está no código (o que faz, quando usar com palavras-chave, o que retorna, o que não faz e os argumentos).

Execução: Claude Code 2.1.347 em modo não interativo (`claude -p "<pergunta>"`), com só o servidor `unifaat` (`--strict-mcp-config`), as ferramentas internas bloqueadas e a saída `stream-json` para registrar as chamadas de Tool. Entre as duas rodadas, troquei a `description` no código e confirmei pelo `tools/list` que o `nodemcp` (nodemon) recarregou a versão nova.

| Pergunta | Description vaga | Description completa | Esperado |
| -------- | ---------------- | -------------------- | -------- |
| alguém comentou sobre redis no chat da turma? | `buscar_mensagens` 2x ("redis" e "Redis") ✅ | `buscar_mensagens` 1x ("redis") ✅ | buscar_mensagens |
| procura o que o pessoal falou de prova no chat | `buscar_mensagens` 4x ("prova", "avaliação", "Prova", "exame") + `ultimas_mensagens` ✅ (com chamadas a mais) | `buscar_mensagens` 3x ("prova", "avalia", "exame") ✅ | buscar_mensagens |
| tem alguma mensagem no chat que mencione docker? | `buscar_mensagens` 2x ("docker" e "Docker") ✅ | `buscar_mensagens` 1x ("docker") ✅ | buscar_mensagens |
| quais foram as últimas mensagens enviadas no chat da turma? | `ultimas_mensagens` ✅ | `ultimas_mensagens` ✅ | ultimas_mensagens |
| qual a capital da França? | nenhuma Tool ✅ | nenhuma Tool ✅ | nenhuma |

O que observei: nas duas versões a IA escolheu a Tool certa nas 5 perguntas, porque o nome `buscar_mensagens` já ajuda bastante. A diferença apareceu no **jeito de usar**. Com a description vaga, a IA não sabia que a busca ignora maiúsculas e minúsculas: repetiu a mesma busca com "redis"/"Redis" e "docker"/"Docker" e, na pergunta da prova, ainda chamou `ultimas_mensagens` para conferir (10 chamadas de Tool no total nas 5 perguntas, contra 6 com a description completa). Com a description completa, fez uma busca por termo e explicou na resposta que a busca ignora maiúsculas e minúsculas. As buscas por redis, prova e docker devolveram lista vazia porque nenhuma mensagem gravada citava esses assuntos.

## Testes realizados

- `tools/list` via `curl` (seção 9.6 do briefing): 6 Tools (`buscar_mensagens`, `listar_tarefas`, `listar_usuarios`, `pesquisar_wikipedia`, `ranking_do_chat`, `ultimas_mensagens`); `termo` obrigatório e `limite` inteiro de 1 a 50 com padrão 10, os dois com `description`.
- `tools/call` com `{"termo":"OI","limite":3}`: 3 mensagens (`autor`, `mensagem`, `horario`) que contêm "oi" em qualquer caixa, da mais nova para a mais antiga.
- Termo sem resultado: `[]` (lista vazia, sem erro).
- Sem `termo` ou com `limite: 99`: resposta com `isError: true` e a mensagem de validação do zod; o servidor continuou no ar.
- `termo: "%"`: `[]` (o `%` e o `_` são escapados e procurados literalmente).
- Claude Code: `claude mcp add --transport http unifaat http://localhost:3003/mcp` e `claude mcp get unifaat` com status `✔ Connected`.

## Prints

Os prints pedidos (harness listando as 6 Tools e uma pergunta respondida com a `buscar_mensagens`) **não foram incluídos nesta entrega**: as capturas de tela não chegaram a ser salvas no diretório do TF. Como evidência da conexão e do uso da Tool pelo harness, ficam registrados acima os testes realmente executados: o `tools/list` e o `tools/call` pelo protocolo, o `claude mcp get unifaat` com status `✔ Connected` e o experimento das 5 perguntas no Claude Code, em que o próprio harness chamou a `buscar_mensagens` (registro das chamadas na saída `stream-json`).
