# TF 09 — React: Referências e Efeitos

**Disciplina:** Frontend — UNIFAAT 2026.2

**Professor:** Luan Lourenço

Nome: Denise Maider Batista de Macedo
RA: 6325028
GitHub: https://github.com/Denisemayder

**Branch:** `6325028-tf-09`

## Descrição do trabalho

Aplicação desenvolvida com React, Vite e TypeScript, consumindo a API do curso por meio do Axios.

## Funcionalidades implementadas

- Listagem de usuários com paginação.
- Seleção de usuários e visualização de suas tarefas.
- Marcação de tarefas como concluídas ou pendentes.
- Filtro de tarefas por nome.
- Hook personalizado `useAxios`.
- Utilização de `useRef` e `useEffect`.
- Cancelamento de requisições com `AbortController`.
- Tratamento de erros e opção de tentar novamente.
- Contador de respostas recebidas.
- Atualização dinâmica do título da aba.

## Como executar

Na pasta `app`:

```bash
npm install
npm run dev
```

A aplicação utiliza `http://localhost:5173` e depende da API do curso em `http://localhost:8080`.

## Testes realizados

- `npx tsc --noEmit -p tsconfig.app.json`: sem erros.
- `npm run lint` (ESLint): sem erros.
- `npm run build`: build concluído.
- Busca por `any` no código: nenhuma ocorrência.
- API do curso: `GET /users?page=1&limit=5`, `GET /users/1/tasks?page=1&limit=20` e `PUT /users/1/tasks/1` responderam corretamente, com CORS liberado para `http://localhost:5173`.
- `npm run dev` servindo o app em `http://localhost:5173`.
