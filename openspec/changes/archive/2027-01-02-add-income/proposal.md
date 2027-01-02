# Proposal

## Why

O extrato só registra o dinheiro que sai. Sem os ganhos, não é possível chegar a um saldo nem comparar o que entra com o que é gasto.

## What Changes

- Tela `/ganhos/novo`, disponível para todo usuário autenticado, para lançar um ganho com valor, data e descrição opcional.
- Ganhos não têm categoria neste momento, por decisão do usuário. Gastos continuam exigindo.
- Ganhos seguem as mesmas regras dos gastos: imutáveis, com data passada ou futura, resumo antes de gravar e sem duplicação em reenvio.
- Link para lançar ganho na página inicial.

**Fora do escopo:**

- Categorias de ganho.
- Listar lançamentos, somar ou calcular saldo.
- Ganhos recorrentes, como salário lançado automaticamente.
- Transferência entre contas.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `transactions`: passa a aceitar ganhos, que não têm categoria.

## Impact

- **Banco:** `category_id` de `transactions` deixa de ser obrigatório em ganhos, e uma nova restrição mantém a exigência nos gastos. Nenhum lançamento é alterado.
- **Código:** formulário e actions de lançamento passam a ser compartilhados entre gastos e ganhos; nova rota e link na raiz.
- **Dependências e ambiente:** nenhuma mudança.
