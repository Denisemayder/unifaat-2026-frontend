Nome: Denise Maider Batista de Macedo
RA: 6325028
GitHub: https://github.com/Denisemayder

Armadilha do dispatch: o `dispatch` do `createJob` (`src/utils/job.js`) abria a conexão com o RabbitMQ, publicava o job na fila e, no `finally`, sempre chamava `rabbit.close()`. Isso funciona num script isolado, mas dentro do websocket a conexão do RabbitMQ é um singleton que já está aberta e sendo usada para assinar os exchanges `notifications` e `results`. Quando o `ChatImageEvent` (ou o `ChatMessageEvent`, com o `SaveMessageJob`) chamava `dispatch`, o `finally` fechava essa mesma conexão compartilhada: o servidor deixava de receber os eventos dos exchanges e o chat parava de distribuir mensagens. A correção é guardar `const wasConnected = rabbit.isConnected()` antes do `rabbit.connect()` e, no `finally`, só fechar se a conexão foi aberta pelo próprio `dispatch` (`if (!wasConnected) await rabbit.close()`). Assim, num comando avulso a conexão continua sendo fechada no fim, e no websocket ela permanece aberta. Observação: a branch foi criada a partir do `main` do professor já atualizado com o commit da Aula 11, que traz essa mesma correção em `src/utils/job.js`; conferi que ela está presente e testei o comportamento.

## O que foi feito

- `chat:typing` (`ChatTypingEvent.js`): o front emite no máximo 1 vez a cada 1,5 s (horário do último envio em `useRef`); o aviso "fulano está digitando..." / "ana e beto estão digitando..." some após 3 s (timers em `useRef`, com limpeza) ou quando chega a mensagem da pessoa; ignora o próprio usuário.
- Salas `geral` e `dev`: `chat:join` recebe `{ name, room }` e faz `socket.join(room)`; `ChatLeaveEvent.js` (`chat:leave`) faz `socket.leave(room)` e avisa com `chat:left`; todo evento de chat leva `room`; o `_websocket.js` entrega com `io.to(payload.room).emit(...)` quando há `room`. "Saiu da sala" aparece em outra cor (amarelo, `bg-warning-subtle`).
- Imagem: botão "📎 imagem" com limite de 500 KB (acima disso mostra erro e não envia), `FileReader` + `chat:image`. O `ChatImageEvent.js` só valida e faz `ProcessChatImageJob.dispatch('images', ...)`. O `ProcessChatImageJob.js` simula o peso com 3 s de espera e publica `rabbit.notify('results', 'chat:image', ...)`. Novo serviço `nodeworker-images-container` (`--queue images`, sem porta) e o `_websocket.js` assina também o exchange `results` (`--results`, padrão `results`).

## Testes realizados

- `tsc` (strict) do `src/tsconfig.json`, executado dentro do container `nodevitecompiler-container`: sem erros.
- Teste com 3 clientes Socket.IO via Nginx (`ana` e `beto` em `geral`, `caio` em `dev`): `chat:typing`, mensagens, imagem e `chat:left` chegaram só para a sala certa; depois do `chat:leave`, `beto` não recebeu mais mensagens de `geral`; a imagem chegou à sala após o processamento do worker (~5 s).
- Com `docker compose stop nodeworker-images-container`: a mensagem de texto continuou chegando normalmente, a imagem não chegou e a fila `images` ficou com 1 mensagem (`rabbitmqctl list_queues`). Ao subir o worker de novo, a fila voltou a 0, o log mostrou `[ProcessChatImageJob] chat:image: p.png → sala geral` e a imagem foi entregue aos clientes da sala.
