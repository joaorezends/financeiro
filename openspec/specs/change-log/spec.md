# change-log Specification

## Purpose

Mantém um histórico permanente de quem alterou os cadastros, quando e o que mudou, para que qualquer valor atual possa ser explicado.

## Requirements

### Requirement: Registro das alterações do orçamento
O sistema SHALL registrar a criação e cada alteração de um orçamento, com autor, data e hora, e, para cada campo que mudou, o valor anterior e o novo. O registro e a alteração MUST ser gravados juntos ou não ser gravados.

#### Scenario: Criação
- **WHEN** Ana cria um orçamento de R$ 800,00
- **THEN** o histórico mostra a criação por Ana, com o valor inicial

#### Scenario: Alteração
- **WHEN** Bia altera o valor de R$ 800,00 para R$ 900,00
- **THEN** o histórico mostra Bia, a data e a hora, o campo `Valor`, R$ 800,00 e R$ 900,00

#### Scenario: Nada mudou
- **WHEN** o administrador salva o mesmo valor que já estava gravado
- **THEN** nenhum registro é criado

#### Scenario: Falha no registro
- **WHEN** o registro da alteração não pode ser gravado
- **THEN** o valor do orçamento também não muda

#### Scenario: Alterações simultâneas
- **WHEN** dois administradores alteram o mesmo orçamento ao mesmo tempo
- **THEN** as duas ficam registradas em sequência, e o valor anterior da segunda é o novo da primeira

### Requirement: Registro com vários campos
Um registro SHALL comportar qualquer quantidade de campos alterados de uma vez. Passar a acompanhar um novo campo MUST NOT exigir mudança na estrutura do histórico nem afetar registros antigos.

#### Scenario: Dois campos na mesma alteração
- **WHEN** uma alteração muda dois campos acompanhados
- **THEN** existe um único registro, com o valor anterior e o novo de cada um

#### Scenario: Campo que não mudou
- **WHEN** só um dos campos acompanhados muda
- **THEN** o registro contém apenas esse campo

### Requirement: Consulta do histórico
Todo usuário autenticado SHALL poder abrir o histórico de um orçamento, do registro mais recente para o mais antigo, com data e hora de Brasília.

#### Scenario: Histórico com alterações
- **WHEN** o usuário abre o histórico de um orçamento criado e alterado duas vezes
- **THEN** ele vê três registros, com a alteração mais recente primeiro

#### Scenario: Orçamento inexistente
- **WHEN** o endereço do histórico indica um orçamento que não existe
- **THEN** o sistema responde como página não encontrada

### Requirement: Histórico permanente
Um registro do histórico MUST NOT ser alterado nem excluído, e o banco de dados MUST recusar essas operações mesmo quando feitas fora da aplicação.

#### Scenario: Mudança direta no banco
- **WHEN** um comando tenta alterar, excluir ou esvaziar o histórico
- **THEN** o banco recusa e os registros permanecem
