# Spec Delta

## ADDED Requirements

### Requirement: Lançamento de ganho
O sistema SHALL permitir que todo usuário autenticado lance ganhos em seu próprio nome, com valor e data obrigatórios e descrição opcional. Ao concluir, SHALL confirmar o sucesso e deixar a tela pronta para outro lançamento.

#### Scenario: Lançamento completo
- **WHEN** o usuário lança R$ 5.000,00 como ganho, com data e descrição `Salário de janeiro`
- **THEN** o lançamento é gravado em nome dele, identificado como receita, com valor positivo e com esses dados

#### Scenario: Tipo definido pela tela
- **WHEN** uma requisição da tela de ganhos tenta informar que o lançamento é despesa
- **THEN** essa informação é ignorada e o lançamento é gravado como receita

#### Scenario: Visitante
- **WHEN** uma requisição sem sessão tenta lançar um ganho
- **THEN** nada é gravado

### Requirement: Ganho sem categoria
Um ganho MUST NOT ter categoria, e um gasto MUST ter. O banco de dados MUST recusar lançamentos fora dessa regra.

#### Scenario: Tela de ganhos
- **WHEN** o usuário abre a tela de ganhos, mesmo sem nenhuma categoria cadastrada
- **THEN** a categoria não é pedida, e o lançamento pode ser feito

#### Scenario: Categoria enviada em um ganho
- **WHEN** uma requisição da tela de ganhos inclui uma categoria
- **THEN** ela é ignorada e o ganho é gravado sem categoria

#### Scenario: Gasto sem categoria
- **WHEN** se tenta gravar um gasto sem categoria, pela aplicação ou direto no banco
- **THEN** ele é recusado

### Requirement: Mesmas regras para ganhos
O ganho SHALL seguir as regras do gasto para valor, data, descrição, confirmação antes de gravar e envio repetido.

#### Scenario: Valor ou data inválidos
- **WHEN** o usuário informa em um ganho um valor ou uma data que seria recusada em um gasto
- **THEN** o sistema indica o problema no campo e não grava

#### Scenario: Ganho futuro
- **WHEN** o usuário lança um ganho com data futura
- **THEN** o ganho é gravado com essa data

#### Scenario: Confirmação
- **WHEN** o usuário revisa um ganho
- **THEN** o resumo deixa claro que se trata de um ganho e que não poderá ser alterado

#### Scenario: Reenvio
- **WHEN** o mesmo ganho é enviado de novo após uma falha de rede
- **THEN** existe um único lançamento
