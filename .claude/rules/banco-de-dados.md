---
paths:
  - "src/lib/db.ts"
  - "src/db/**"
  - "drizzle/**"
  - "drizzle.config.ts"
---

# Banco de dados

- Acesso ao PostgreSQL somente pelo Drizzle e somente no servidor. SQL manual, quando necessário, pelo template `sql` do Drizzle, que parametriza os valores.
- Toda alteração de estrutura é uma migration versionada: edite `src/db/schema.ts` e rode `npm run db:generate -- --name <descricao>`. Nunca use `drizzle-kit push` nem altere o banco à mão.
- Migration já aplicada não é editada: crie outra.
- Dinheiro nunca é `float`: use `numeric`. Ele chega como string; não converta para `number` para fazer contas.
- Variável de ambiente nova entra também em `.env.example`, sem valor real.
- O PostgreSQL fica na nuvem: `sslmode=verify-full` pela internet; na rede interna do Render, `uselibpqcompat=true&sslmode=require`. Testes automatizados usam PGlite, nunca `DATABASE_URL`.
- Antes de aplicar migration ou gravar dados no banco da nuvem, confirme com o usuário qual é o banco de destino.
- O `.env.local` pode apontar para produção. Ao testar com servidor, migration ou scripts, defina `DATABASE_URL` no comando com um banco temporário; ela prevalece sobre o arquivo.
