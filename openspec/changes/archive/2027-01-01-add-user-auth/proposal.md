# Proposal

## Why

A aplicação vai guardar dados financeiros pessoais, e hoje qualquer visitante acessa qualquer página. Antes da primeira funcionalidade financeira, é preciso identificar o usuário e negar acesso a quem não estiver autenticado.

## What Changes

- Tela de login com email e senha em `/login`.
- Visitante sem sessão é redirecionado para `/login`; após entrar, volta para a raiz.
- Sessão com token de acesso JWT de curta duração e refresh token rotativo, ambos fora do alcance do JavaScript do navegador.
- Ação de sair, que revoga a sessão.
- Tabela `users` com email e hash da senha, e tabela de refresh tokens.
- Drizzle como ORM e migrations versionadas como único meio de alterar o banco.
- Comandos de terminal para criar usuário e redefinir senha, já que não haverá telas para isso.
- Limite de requisições em toda a aplicação e limite de 6 tentativas de login a cada 15 minutos.
- Backend acessível apenas pelo próprio servidor Next.js, sem API pública.

**Fora do escopo:**

- Telas de cadastro, recuperação e troca de senha, envio de email, login social e segundo fator.
- Perfis e permissões.
- Qualquer funcionalidade financeira.

## Capabilities

### New Capabilities

- `user-auth`: autenticação por email e senha, ciclo de vida da sessão e bloqueio de acesso a quem não está autenticado.
- `rate-limiting`: limite de requisições por cliente em toda a aplicação e de tentativas de login.

### Modified Capabilities

Nenhuma.

## Impact

- **Código:** `src/lib/db.ts` passa a expor o Drizzle; novos `src/proxy.ts`, módulos de autenticação, rota `/login` e botão de sair na raiz.
- **Dependências:** `drizzle-orm`, `jose` e `zod`; em desenvolvimento, `drizzle-kit`, `tsx`, `vitest` e `@electric-sql/pglite`.
- **Ambiente:** novas variáveis `JWT_SECRET` e `TRUSTED_PROXY_HOPS`; `DATABASE_URL` passa a ser obrigatória.
- **Banco:** primeiras tabelas. O PostgreSQL fica na nuvem, acessado com TLS.
