# Financeiro

Next.js, TypeScript, PostgreSQL, Ant Design e Tailwind CSS. Mudanças são gerenciadas com [OpenSpec](https://github.com/Fission-AI/OpenSpec) e desenvolvidas com Claude Code.

## Como rodar

Requer Node 26 (`nvm use`) e um PostgreSQL.

```bash
npm install
cp .env.example .env.local   # preencha DATABASE_URL e JWT_SECRET
npm run db:migrate           # cria as tabelas
npm run user:create          # cria o primeiro usuário
npm run dev
```

Não há tela de cadastro nem de recuperação de senha. Para trocar uma senha, use `npm run user:reset-password`; isso encerra todas as sessões do usuário. Todo usuário começa como comum. Para torná-lo administrador, o que libera o cadastro de categorias, use `npm run user:set-role` e informe `admin`; com `user`, ele volta a ser comum.

Os três comandos mostram o banco de destino antes de pedir os dados.

Antes de concluir uma mudança: `npm run check`. Os testes usam um banco em memória e não acessam `DATABASE_URL`.

## Banco

O banco só muda por migrations. Edite `src/db/schema.ts`, rode `npm run db:generate -- --name descricao`, revise o SQL em `drizzle/` e aplique com `npm run db:migrate`.

## Deploy no Render

O Render publica automaticamente o que chega à branch `main`.

1. Comandos: build `npm ci && npm run build`, start `npm start`.
2. Variáveis: `DATABASE_URL`, `JWT_SECRET` (diferente do local) e `TRUSTED_PROXY_HOPS`.
3. Migrations: `npm run db:migrate` como pre-deploy command, disponível em planos pagos. No plano gratuito, rode na sua máquina, com a URL externa do banco, antes do push.
4. Use uma única instância: os limites de requisição ficam na memória do processo.

### TRUSTED_PROXY_HOPS

Define qual endereço do cabeçalho `X-Forwarded-For` é o do cliente, contando da direita: `1` é o último, `2` o penúltimo. Com `0`, o cabeçalho é ignorado e todos os visitantes sem sessão dividem um único limite, inclusive o de tentativas de login.

Publique primeiro com `0` e acesse a aplicação: o log informa quantos endereços chegaram. Se o acesso foi feito por um navegador comum, sem proxy próprio, esse número é o valor a usar. Um valor maior que o real permite forjar o IP.

## Fluxo de mudanças

No Claude Code: `/openspec-propose "ideia"`, depois `/openspec-apply-change` e `/openspec-archive-change`.

As instruções para IA começam em [CLAUDE.md](CLAUDE.md).
