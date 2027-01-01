---
paths:
  - "src/lib/db.ts"
  - "src/**/*.{sql,server.ts}"
  - "src/app/**/{route,actions}.ts"
---

# Banco de dados

- Acesse o PostgreSQL por `getDb()` de `src/lib/db.ts`, apenas no servidor.
- Sempre consultas parametrizadas (`$1`, `$2`); nunca interpole valores no SQL.
- Dinheiro nunca é `float`: use `numeric` no banco. O `pg` devolve `numeric` como string; não converta para `number` para fazer contas.
- Ainda não há ORM nem ferramenta de migração. Não escolha por conta própria: decida com o usuário na primeira mudança que criar tabelas e atualize esta rule.
- Variável de ambiente nova entra também em `.env.example`, sem valor real.
