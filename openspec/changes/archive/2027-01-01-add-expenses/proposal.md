# Proposal

## Why

Com as categorias prontas, falta registrar os gastos, que são a base da aplicação. Os lançamentos precisam ser confiáveis como histórico, por isso não podem ser alterados depois de gravados.

## What Changes

- Tela `/gastos/novo`, disponível para todo usuário autenticado, para lançar um gasto com valor, data, categoria e descrição opcional.
- O valor é decimal exato, sempre com duas casas, como o real.
- A data pode ser passada, atual ou futura.
- Lançamentos são imutáveis: não há edição nem exclusão, e o próprio banco recusa as duas.
- Antes de gravar, a tela mostra um resumo e pede confirmação, já que não há como corrigir depois.
- Reenvio do mesmo formulário não gera lançamento duplicado.
- Categoria com lançamentos não pode mais ser excluída.
- Link para o lançamento na página inicial.

**Fora do escopo:**

- Listar, consultar, filtrar ou somar gastos.
- Estorno ou qualquer forma de correção de um lançamento errado, por decisão do usuário.
- Forma de pagamento, parcelamento, recorrência, anexos e outras moedas além do real.
- Lançamento de receitas. A tabela já as prevê, mas a aplicação ainda não as grava.

## Capabilities

### New Capabilities

- `transactions`: lançamentos do extrato do usuário, hoje só gastos, e a garantia de que não mudam depois de gravados.

### Modified Capabilities

- `expense-categories`: a exclusão passa a ser recusada também para categoria com lançamentos.

## Impact

- **Banco:** nova tabela `transactions`, que no futuro também guardará receitas, com trigger que impede alteração e exclusão. Não altera dados existentes.
- **Código:** módulo de lançamentos, rota `/gastos/novo`, link na raiz e a exclusão de categorias.
- **Dependências:** `dayjs`, já usado internamente pelo antd, passa a ser declarado no projeto.
- **Usuários:** quem tiver lançamentos não poderá ser apagado do banco.
