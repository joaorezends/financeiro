---
paths:
  - "src/**/*.ts"
  - "src/app/**/*.tsx"
---

# Backend não exposto

- Leitura em Server Components, escrita em Server Actions. Não crie rotas `/api` sem o usuário pedir.
- Módulo que toca banco, segredo ou sessão importa `server-only`. Segredo nunca usa `NEXT_PUBLIC_`.
- Server Action é um endpoint público: valide a entrada com Zod e chame `requireUser()` dentro dela, sem contar com o proxy ou com a tela que a chama. A única exceção é o login.
- Envie a Client Components só os campos que a tela usa, nunca a linha inteira do banco.
- Página ou Server Action só de administrador chama `requireAdmin()` no lugar de `requireUser()`. Esconder link ou botão com `isAdmin()` é só apresentação, não proteção.
- Toda página que lê dados também chama `requireUser()`. Os dados são compartilhados: qualquer usuário autenticado vê todos os lançamentos. `transactions.user_id` só registra quem lançou; não filtre nem restrinja leitura por ele. Layout não serve como verificação: não é renderizado a cada navegação.
- `src/proxy.ts` bloqueia, renova a sessão e aplica o limite de requisições. Não libere rota nele sem o usuário pedir.
- Testes ficam ao lado do arquivo (`*.test.ts`) e usam `createTestDb()` de `src/test/db.ts`, que aplica as migrations reais.
- Regra de negócio fica em `src/lib/`, recebendo `db`; a Server Action só autoriza, valida, chama e traduz o erro. No cliente, trate falhas da chamada com `describeActionError()`.
- Cadastro com histórico chama `recordChange()`, de `src/lib/change-log.ts`, na mesma transação da alteração e com a linha lida por `for update`. Campo novo nesse cadastro entra em `TRACKED_FIELDS`, sem migration. Cadastro novo entra também no enum `change_log_entity`, com migration, e é exibido com `listChanges()` e `src/components/change-history.tsx`.
- Código usado por mais de uma rota fica em pasta privada de `src/app/`, como `_lancamentos/`, que tem o formulário e as Server Actions de gastos e ganhos.
