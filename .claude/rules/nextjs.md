---
paths:
  - "src/app/**"
  - "next.config.ts"
---

# Next.js

- `cacheComponents` (e `partialPrefetching`, que o acompanha) fica desligado: o CSS-in-JS do antd chama `Math.random()` no render e quebra o build. Só religue se `npm run build` passar sem envolver o app inteiro em `<Suspense>`.
- Com isso, `"use cache"` não está disponível. Siga `node_modules/next/dist/docs/app/guides/caching-without-cache-components.md`.
- Página que mostra dados do banco precisa ser dinâmica; sem isso, ela pode ser congelada no build.
