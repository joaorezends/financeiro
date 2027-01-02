# Proposal

## Why

Já é possível lançar gastos e ganhos, mas não há como consultá-los. Sem isso, o usuário não consegue conferir o que lançou nem saber como foi o mês.

## What Changes

- Tela `/extrato`, disponível para todo usuário autenticado, com os lançamentos de todos os usuários, dos mais recentes para os mais antigos.
- Abre no mês atual: do primeiro dia do mês até hoje.
- O período pode ser alterado, e só aparecem lançamentos dentro dele. Lançamentos futuros aparecem quando o período os inclui.
- Cada lançamento mostra quem o lançou. Essa informação é só um registro e não restringe quem pode ver.
- Filtros por tipo (gasto ou ganho) e por categoria. Uma categoria principal inclui suas subcategorias.
- Totais do que está sendo mostrado: ganhos, gastos e resultado.
- Link para o extrato na página inicial.

**Fora do escopo:**

- Saldo acumulado de períodos anteriores e saldo inicial.
- Filtro por quem lançou, busca por texto e outras ordenações.
- Exportação e gráficos.
- Editar ou excluir lançamentos, que continuam imutáveis.

## Capabilities

### New Capabilities

- `statement`: consulta dos lançamentos por período, tipo e categoria, com os totais.

### Modified Capabilities

Nenhuma.

## Impact

- **Código:** consulta do extrato, rota `/extrato` e link na raiz.
- **Banco:** o índice por usuário e data é trocado por um só de data, pois a consulta não filtra por usuário. Nenhum dado é alterado.
- **Dependências e ambiente:** nenhuma mudança.
