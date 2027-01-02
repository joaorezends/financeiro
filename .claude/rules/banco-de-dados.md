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
- Campo de moeda é `numeric` com `precision: 12, scale: 2`, as duas casas do real. No TypeScript ele é sempre texto (`"3.50"`): não converta para `number`. Some e compare no banco. O PostgreSQL arredonda casas excedentes em silêncio, então valide a entrada com `describeAmountError()` e converta com `parseAmount()`, de `src/lib/money.ts`.
- Data sem hora (vencimento, dia do gasto) é `date` lida como texto `AAAA-MM-DD`; não converta para `Date`, que pode trocar o dia pelo fuso.
- `transactions` guarda todo o extrato, despesas e receitas: `type` define o sinal e `amount` é sempre positivo. Despesa exige categoria; receita, por enquanto, não tem (`CHECK` no banco). É imutável: triggers recusam alterar e excluir. Não crie operação de edição ou exclusão nem contorne os triggers.
- `budgets` tem um orçamento por categoria e mês (`month` é sempre o dia 1). Só `amount` muda; um trigger recusa trocar categoria ou mês.
- `change_logs` é o histórico único de todos os cadastros, e é imutável por triggers. Não crie tabela de log por cadastro nem coluna por campo: os campos vão em `changes`.
- Nomeie tabelas e colunas pelo conceito geral do domínio, não pela primeira tela que as usa.
- O que o Drizzle não representa, como trigger, vai em migration criada com `npm run db:generate -- --custom --name <descricao>`.
- Variável de ambiente nova entra também em `.env.example`, sem valor real.
- O PostgreSQL fica na nuvem: `sslmode=verify-full` pela internet; na rede interna do Render, `uselibpqcompat=true&sslmode=require`. Testes automatizados usam PGlite, nunca `DATABASE_URL`.
- Antes de aplicar migration ou gravar dados no banco da nuvem, confirme com o usuário qual é o banco de destino.
- O `.env.local` pode apontar para produção. Ao testar com servidor, migration ou scripts, defina `DATABASE_URL` no comando com um banco temporário; ela prevalece sobre o arquivo.
