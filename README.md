# Financeiro

Next.js, TypeScript, PostgreSQL, Ant Design e Tailwind CSS. Mudanças são gerenciadas com [OpenSpec](https://github.com/Fission-AI/OpenSpec) e desenvolvidas com Claude Code.

## Como rodar

Requer Node 26 (`nvm use`) e, para recursos que acessam o banco, um PostgreSQL.

```bash
npm install
cp .env.example .env.local   # ajuste a DATABASE_URL
npm run dev
```

Antes de concluir uma mudança: `npm run check`.

## Fluxo de mudanças

No Claude Code: `/openspec-propose "ideia"`, depois `/openspec-apply-change` e `/openspec-archive-change`.

As instruções para IA começam em [CLAUDE.md](CLAUDE.md).
