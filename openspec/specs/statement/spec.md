# statement Specification

## Purpose

Permite consultar os lançamentos de um período, de todos os usuários, e ver quanto entrou, quanto saiu e o resultado.

## Requirements

### Requirement: Extrato compartilhado
O sistema SHALL mostrar a todo usuário autenticado os lançamentos de todos os usuários. Cada um SHALL mostrar data, descrição, categoria, valor e quem o lançou, distinguindo gasto de ganho sem depender só de cor.

#### Scenario: Gasto e ganho no extrato
- **WHEN** existem um gasto de R$ 45,90 em `Lazer / Restaurante` e um ganho de R$ 5.000,00 no período
- **THEN** o gasto aparece com sinal negativo e sua categoria, e o ganho, com sinal positivo e sem categoria

#### Scenario: Lançamentos de outro usuário
- **WHEN** Ana e Bia têm lançamentos no período e Ana abre o extrato
- **THEN** ela vê os de ambas, com a indicação de quem lançou cada um, e os totais somam todos

#### Scenario: Visitante
- **WHEN** um visitante sem sessão abre o endereço do extrato
- **THEN** ele é levado ao login, sem receber nenhum lançamento

### Requirement: Período inicial
Sem período escolhido, o extrato SHALL abrir do primeiro dia do mês atual até o dia atual, inclusive, no horário de Brasília.

#### Scenario: Abertura no meio do mês
- **WHEN** o usuário abre o extrato em 15/03/2027
- **THEN** o período é de 01/03/2027 a 15/03/2027

#### Scenario: Primeiro dia do mês
- **WHEN** o usuário abre o extrato em 01/03/2027
- **THEN** o período é de 01/03/2027 a 01/03/2027

#### Scenario: Noite do último dia do mês
- **WHEN** são 22h de 31/03/2027 em Brasília, já 01/04 no horário do servidor
- **THEN** o período é de 01/03/2027 a 31/03/2027

#### Scenario: Lançamento futuro no mês atual
- **WHEN** existe um lançamento para amanhã e o usuário abre o extrato
- **THEN** ele não aparece até que o período seja ampliado

### Requirement: Escolha do período
O usuário SHALL poder escolher a data inicial e a final, passadas ou futuras. O extrato MUST mostrar somente lançamentos entre elas, incluindo os dois dias. O período SHALL fazer parte do endereço da página.

#### Scenario: Limites incluídos
- **WHEN** o período é de 01/02/2027 a 28/02/2027
- **THEN** aparecem os lançamentos de 01/02 e de 28/02, e não aparecem os de 31/01 e de 01/03

#### Scenario: Período futuro
- **WHEN** o usuário escolhe um período no próximo ano
- **THEN** aparecem os lançamentos futuros daquele período

#### Scenario: Recarregar ou voltar
- **WHEN** o usuário recarrega a página ou usa o botão de voltar do navegador
- **THEN** o período correspondente ao endereço é mantido

#### Scenario: Endereço com período inválido
- **WHEN** o endereço traz uma data inexistente, só uma das datas ou a inicial depois da final
- **THEN** o extrato abre no período inicial e avisa que parte do endereço foi ignorada

### Requirement: Filtro por tipo
O usuário SHALL poder ver só gastos, só ganhos ou ambos. Sem escolha, o extrato SHALL mostrar ambos.

#### Scenario: Só ganhos
- **WHEN** o usuário filtra por ganhos
- **THEN** aparecem somente os ganhos do período

### Requirement: Filtro por categoria
O usuário SHALL poder filtrar por uma categoria. Uma categoria principal MUST incluir os lançamentos das suas subcategorias.

#### Scenario: Categoria principal
- **WHEN** o usuário filtra por `Lazer`, que tem `Restaurante`
- **THEN** aparecem os gastos lançados em `Lazer` e em `Restaurante`

#### Scenario: Subcategoria
- **WHEN** o usuário filtra por `Lazer / Restaurante`
- **THEN** não aparecem os gastos lançados diretamente em `Lazer`

#### Scenario: Categoria e ganhos
- **WHEN** o usuário está filtrando por uma categoria e escolhe ver só ganhos, que não têm categoria
- **THEN** o filtro de categoria é retirado e fica indisponível enquanto só ganhos forem mostrados

### Requirement: Combinação de filtros
Período, tipo e categoria SHALL valer em conjunto e fazer parte do endereço. Mudar um filtro MUST manter os demais, salvo quando forem incompatíveis.

#### Scenario: Filtros mantidos
- **WHEN** o usuário filtra por gastos de `Lazer` e troca o período
- **THEN** o tipo e a categoria continuam aplicados

#### Scenario: Filtro inválido no endereço
- **WHEN** o endereço traz um tipo desconhecido ou uma categoria que não existe
- **THEN** esse filtro é ignorado, com aviso, e os demais continuam valendo

### Requirement: Ordem e quantidade de lançamentos
Os lançamentos SHALL aparecer da data mais recente para a mais antiga e, no mesmo dia, do último lançado para o primeiro. O extrato SHALL mostrar 50 por página.

#### Scenario: Mesmo dia
- **WHEN** dois lançamentos têm a mesma data
- **THEN** o que foi lançado por último aparece primeiro

#### Scenario: Mais de 50 lançamentos
- **WHEN** o período tem 120 lançamentos
- **THEN** eles são divididos em três páginas, sem repetição nem omissão

#### Scenario: Mudança de filtro
- **WHEN** o usuário está na segunda página e troca o período, o tipo ou a categoria
- **THEN** o extrato volta à primeira página

### Requirement: Totais dos lançamentos filtrados
O extrato SHALL mostrar o total de ganhos, o total de gastos e o resultado, que é a diferença entre eles. Os totais MUST considerar tudo o que atende aos filtros, não só a página exibida, e ser exatos ao centavo.

#### Scenario: Totais exatos
- **WHEN** o período tem ganhos de R$ 0,10 e R$ 0,20 e um gasto de R$ 0,30
- **THEN** o total de ganhos é R$ 0,30, o de gastos é R$ 0,30 e o resultado é R$ 0,00

#### Scenario: Resultado negativo
- **WHEN** os gastos do período superam os ganhos
- **THEN** o resultado aparece negativo

#### Scenario: Com filtro de categoria
- **WHEN** o usuário filtra por `Lazer`
- **THEN** os totais consideram somente os lançamentos mostrados por esse filtro

#### Scenario: Várias páginas
- **WHEN** o período tem mais de uma página
- **THEN** os totais são os mesmos em todas elas

### Requirement: Consulta sem resultados
Sem lançamentos que atendam aos filtros, o extrato SHALL informar isso e mostrar os totais zerados.

#### Scenario: Mês sem lançamentos
- **WHEN** nenhum lançamento atende aos filtros
- **THEN** a tela informa que não há lançamentos e mostra R$ 0,00 nos três totais
