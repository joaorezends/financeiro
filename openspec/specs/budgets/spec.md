# budgets Specification

## Purpose

Define quanto se pretende gastar por mês em cada categoria, com valores que podem ser revistos ao longo do tempo.

## Requirements

### Requirement: Consulta dos orçamentos do mês
O sistema SHALL mostrar a todo usuário autenticado os orçamentos do mês escolhido, com categoria e valor, na ordem das categorias. Sem escolha, SHALL abrir no mês atual, no horário de Brasília. O mês SHALL fazer parte do endereço.

#### Scenario: Abertura
- **WHEN** o usuário abre os orçamentos em 15/03/2027
- **THEN** ele vê os de março de 2027

#### Scenario: Outro mês
- **WHEN** o usuário escolhe um mês passado ou futuro
- **THEN** ele vê somente os orçamentos daquele mês, e recarregar a página mantém a escolha

#### Scenario: Mês sem orçamentos
- **WHEN** o mês escolhido não tem orçamentos
- **THEN** a tela informa isso

#### Scenario: Mês inválido no endereço
- **WHEN** o endereço traz um mês inexistente
- **THEN** a tela abre no mês atual e avisa que parte do endereço foi ignorada

#### Scenario: Visitante
- **WHEN** um visitante sem sessão abre o endereço
- **THEN** ele é levado ao login

### Requirement: Criação de orçamento
O administrador SHALL poder criar um orçamento no mês exibido, informando categoria e valor. Meses passados e futuros MUST ser aceitos. Cada categoria, principal ou subcategoria, tem orçamento próprio, independente das demais.

#### Scenario: Novo orçamento
- **WHEN** o administrador cria R$ 800,00 para `Lazer` em março de 2027
- **THEN** o orçamento aparece em março de 2027, e em nenhum outro mês

#### Scenario: Principal e subcategoria
- **WHEN** `Lazer` já tem orçamento no mês e o administrador cria um para `Lazer / Restaurante`
- **THEN** os dois existem, cada um com seu valor

#### Scenario: Usuário comum
- **WHEN** um usuário comum tenta criar um orçamento, pela interface ou por requisição direta
- **THEN** a opção não aparece, e a operação não é executada

### Requirement: Um orçamento por categoria e mês
O sistema MUST NOT permitir dois orçamentos para a mesma categoria no mesmo mês e ano, e o banco de dados MUST garantir isso.

#### Scenario: Repetido
- **WHEN** `Lazer` já tem orçamento em março de 2027 e se tenta criar outro para o mesmo mês
- **THEN** o sistema recusa, informa no campo de categoria e mantém o existente

#### Scenario: Criações simultâneas
- **WHEN** dois administradores criam o mesmo orçamento ao mesmo tempo
- **THEN** somente um é gravado, e o outro recebe o aviso

#### Scenario: Mesma categoria em outro mês
- **WHEN** `Lazer` tem orçamento em março de 2027 e se cria um para março de 2028
- **THEN** ele é criado

### Requirement: Valor do orçamento
O valor SHALL ser em reais, com no máximo duas casas decimais, de zero a R$ 9.999.999.999,99, gravado sem arredondamento.

#### Scenario: Valor zero
- **WHEN** o administrador informa `0`
- **THEN** o orçamento é gravado com R$ 0,00

#### Scenario: Valor inválido
- **WHEN** o valor é negativo, tem três casas decimais, passa do limite ou não é número
- **THEN** o sistema indica o problema no campo e não grava

### Requirement: Alteração somente do valor
O administrador SHALL poder alterar o valor de um orçamento. A categoria e o mês MUST NOT mudar depois da criação, e o banco de dados MUST recusar essa mudança.

#### Scenario: Novo valor
- **WHEN** o administrador altera `Lazer` de R$ 800,00 para R$ 900,00
- **THEN** o orçamento passa a mostrar R$ 900,00

#### Scenario: Tentativa de trocar a categoria ou o mês
- **WHEN** uma requisição de alteração inclui outra categoria ou outro mês
- **THEN** eles são ignorados e só o valor é alterado

#### Scenario: Usuário comum
- **WHEN** um usuário comum tenta alterar o valor por requisição direta
- **THEN** a operação não é executada
