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
- Toda página e função que lê dados do usuário também chama `requireUser()` e filtra pelo `userId` devolvido. Layout não serve como verificação: não é renderizado a cada navegação.
- `src/proxy.ts` bloqueia, renova a sessão e aplica o limite de requisições. Não libere rota nele sem o usuário pedir.
- Testes ficam ao lado do arquivo (`*.test.ts`) e usam `createTestDb()` de `src/test/db.ts`, que aplica as migrations reais.
