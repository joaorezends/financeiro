---
paths:
  - "src/**/*.{tsx,css}"
---

# Interface

- antd para componentes (formulários, tabelas, modais, feedback); Tailwind para layout e espaçamento. Não recrie com Tailwind um componente que o antd já oferece.
- Cores, fonte e raio globais vão nos tokens do `ConfigProvider` em `src/components/providers.tsx`, não em classes espalhadas.
- A ordem de `@layer` em `globals.css` e o `layer` do `AntdRegistry` funcionam juntos: é o que permite às classes do Tailwind sobrescrever o antd sem `!important`.
- `message`, `notification` e `modal` vêm de `App.useApp()`; as versões estáticas ignoram tema e idioma.
- Componentes são Server Components por padrão. Subcomponentes com ponto (`Form.Item`, `Typography.Title`) e props de função exigem `"use client"`; mantenha esse limite no menor componente possível.
- Textos da interface em pt-BR.
- Valor em dinheiro é digitado em texto no formato brasileiro (`1.234,56`) e exibido com `formatAmount()` de `src/lib/money.ts`. Datas aparecem como `DD/MM/AAAA`; use o `dayjs` já configurado de `src/lib/dayjs.ts`.
- Filtro, período e página de consulta ficam no endereço e são lidos no servidor, como em `src/app/extrato/`. Parâmetro inválido é ignorado com aviso.
- "Hoje" calculado no servidor usa `todayInBrazil()` de `src/lib/statement.ts`, pois o servidor roda em UTC.
