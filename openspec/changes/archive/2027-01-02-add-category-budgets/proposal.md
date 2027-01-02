# Proposal

## Why

As categorias mostram para onde o dinheiro foi, mas não quanto se pretendia gastar. Um orçamento mensal por categoria dá essa referência, e o histórico de alterações mostra como ela mudou.

## What Changes

- Cada categoria, principal ou subcategoria, pode ter um orçamento por mês e ano. Não pode haver dois para a mesma categoria no mesmo mês.
- Tela `/orcamentos`, aberta no mês atual, com os orçamentos do mês escolhido.
- Administradores criam orçamentos e alteram o valor. Categoria e mês não mudam depois da criação.
- Todo usuário autenticado vê os orçamentos e o histórico de cada um.
- Log de alterações: quem fez, quando, qual campo, valor anterior e novo. A estrutura aceita novos campos sem mudança no banco.
- Categoria com orçamento não pode ser excluída.
- Link para os orçamentos na página inicial.

**Fora do escopo:**

- Comparar o orçamento com o que foi gasto, alertas e gráficos.
- Copiar orçamentos de um mês para outro ou repeti-los automaticamente.
- Excluir orçamento. Um criado por engano pode ter o valor ajustado, inclusive para zero.
- Somar ou conferir orçamentos de subcategorias com o da principal.
- Registrar alterações de outros cadastros, como categorias.

## Capabilities

### New Capabilities

- `budgets`: orçamento mensal por categoria, sua criação, consulta e alteração de valor.
- `change-log`: registro permanente das alterações feitas em cadastros, e sua consulta.

### Modified Capabilities

- `expense-categories`: a exclusão passa a ser recusada também para categoria com orçamento.

## Impact

- **Banco:** novas tabelas `budgets` e `change_logs`, com triggers de proteção. Não altera dados existentes.
- **Código:** módulos de orçamento e de log, rotas `/orcamentos` e `/orcamentos/[id]/historico`, link na raiz e a exclusão de categorias.
- **Dependências e ambiente:** nenhuma mudança.
