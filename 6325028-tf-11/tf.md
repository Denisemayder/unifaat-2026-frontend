Nome: Denise Maider Batista de Macedo
RA: 6325028
GitHub: https://github.com/Denisemayder

Invalidação no worker: quem grava a mensagem no Postgres é o worker da fila `save-message` (`SaveMessageJob`), então é ele que sabe, com certeza, o momento em que o dado mudou. O `ChatMessageEvent` só distribui a mensagem e despacha o job: se ele apagasse a chave, o cache poderia ser recriado por um GET que chegasse entre o `redis.del` e o `INSERT` (o job ainda está na fila ou o worker está parado), guardando por 60 s uma lista sem a mensagem nova. Apagando `report:chat-recent` e `report:chat-ranking` logo depois do `MessageModel.create`, o próximo GET é sempre MISS e já encontra a mensagem gravada. Além disso, o websocket continua só conectando e distribuindo, sem conhecer as chaves de cache dos relatórios.

Redes do exporter: o `nginx-exporter-container` entra nas duas redes, `edge-network` e `data-network`, igual ao Grafana. Ele precisa da `edge-network` porque é a única rede do Nginx, onde está o `stub_status` (`http://nginx-container:8081/stub_status`), e da `data-network` porque o Prometheus só está nela e coleta o `/metrics` do exporter pelo alias `nginxexporter_host:9113`. O exporter não tem `ports:`: nem o navegador nem o host precisam falar com ele, só o Prometheus pela rede interna.

O que o stub_status mede: o `stub_status` mede o Nginx, que é a porta de entrada de tudo: conexões ativas (`nginx_connections_active`, incluindo os túneis websocket abertos e as conexões em espera/keep-alive), conexões aceitas e tratadas e o total de requisições HTTP (`nginx_http_requests_total`). Isso inclui requisições que nunca chegam ao Node, como os arquivos estáticos servidos direto pelo Nginx (`/img`, `/aulas`, `index.html` e o JavaScript compilado pelo Vite), o `/socket.io/` que vai para o websocket e as respostas que o próprio Nginx devolve (o 404 de `/metrics` e `/stub_status`). Já o `/metrics` do `nodeweb` só enxerga as requisições que chegaram ao Express e o que acontece dentro do processo Node (latência por rota, cache hit/miss, memória, event loop).

## O que foi feito

- `GET /api/mensagens/recentes` (`RecentMessagesController.js`): cache-aside no Redis com a chave `report:chat-recent` e TTL de 60 s (constantes no topo), respeita a flag `cache:ativo`, devolve `X-Cache: HIT/MISS` e incrementa `cache_requests_total` com o label novo `endpoint` (o `/api/relatorio` também passou a enviar `endpoint`; as consultas do dashboard usam `sum(...)`, então nada quebrou).
- A consulta das 10 últimas mensagens (ordenadas por `date`, da mais nova para a mais antiga) fica no `ChatRecentMessagesService.js`.
- `SaveMessageJob.js`: depois de gravar, faz `redis.del` em `report:chat-recent` e `report:chat-ranking`.
- Nginx: `location = /stub_status` com `stub_status;` num `server` interno na porta 8081 (sem `ports:` no compose, com `allow` só para redes privadas e `deny all`); na porta pública, `/stub_status` devolve 404. O template passou a ser montado por bind mount.
- `nginx-exporter-container` (`nginx/nginx-prometheus-exporter:1.4.2`), `job_name: nginx` no `prometheus.yml` e o painel "Nginx: conexões ativas e requisições por segundo" no dashboard provisionado.

## Testes realizados

- 1º GET = `X-Cache: MISS`, 2º GET = `HIT`; `TTL report:chat-recent` = 60.
- Mensagem enviada pelo chat (Socket.IO): o worker logou `cache invalidado: report:chat-recent, report:chat-ranking`, as duas chaves sumiram do Redis, o GET seguinte (antes dos 60 s) voltou `MISS` com a mensagem nova em primeiro lugar e o próximo voltou `HIT`.
- Flag `cache:ativo` = 0: três GETs seguidos, todos `MISS`.
- `http://localhost:8080/stub_status` = 404; dentro da rede, `http://nginx-container:8081/stub_status` responde `Active connections: ...`.
- `http://localhost:9090/targets`: jobs `nginx` (`nginxexporter_host:9113`) e `nodeweb` **UP**; `nginx_connections_active` e `rate(nginx_http_requests_total[1m])` com valores; `cache_requests_total` com `endpoint="/api/mensagens/recentes"` e `endpoint="/api/relatorio"`.
- Grafana: dashboard provisionado sem erro no log.
