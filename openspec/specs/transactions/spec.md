# transactions Specification

## Purpose

Registra os lançamentos do extrato, compartilhado entre os usuários, como um histórico confiável, em que um lançamento gravado permanece exatamente como foi feito.

## Requirements

### Requirement: Lançamento de gasto
O sistema SHALL permitir que todo usuário autenticado lance gastos em seu próprio nome, com valor, data e categoria obrigatórios e descrição opcional. Ao concluir, SHALL confirmar o sucesso e deixar a tela pronta para outro lançamento.

#### Scenario: Lançamento completo
- **WHEN** o usuário lança R$ 45,90, com data, categoria `Restaurante` e descrição `Almoço`
- **THEN** o lançamento é gravado em nome dele, identificado como despesa, com esses dados, e a tela informa o sucesso e fica pronta para outro

#### Scenario: Sem descrição
- **WHEN** o usuário deixa a descrição vazia
- **THEN** o gasto é gravado sem descrição

#### Scenario: Tentativa de lançar em nome de outro
- **WHEN** uma requisição inclui a identificação de outro usuário
- **THEN** ela é ignorada e o gasto pertence ao usuário da sessão

#### Scenario: Visitante
- **WHEN** uma requisição sem sessão tenta lançar um gasto
- **THEN** nada é gravado

### Requirement: Valor em reais
O valor SHALL ser maior que zero, ter no máximo duas casas decimais e não passar de R$ 9.999.999.999,99. Ele MUST ser gravado como decimal exato com duas casas, sem arredondamento. A tela SHALL usar o formato brasileiro.

#### Scenario: Valor com centavos
- **WHEN** o usuário informa `3,50`
- **THEN** o valor gravado é exatamente `3.50`

#### Scenario: Formas de escrever o valor
- **WHEN** o usuário informa `1.234.567,89`, `1234567,89`, `45` ou `45,9`
- **THEN** os valores gravados são `1234567.89`, `1234567.89`, `45.00` e `45.90`

#### Scenario: Valor inválido
- **WHEN** o valor enviado é zero, negativo, tem três casas decimais, passa do limite ou não é número
- **THEN** o sistema indica o problema no campo e não grava

### Requirement: Data do gasto
O sistema SHALL aceitar datas passadas, atual e futuras, entre 01/01/1900 e 31/12/2100. A tela SHALL sugerir o dia atual do usuário. A data MUST ser um dia do calendário, sem mudar conforme o fuso horário.

#### Scenario: Data passada
- **WHEN** o usuário lança um gasto com data de três meses atrás
- **THEN** o gasto é gravado com essa data

#### Scenario: Data futura
- **WHEN** o usuário lança um gasto com data do próximo ano
- **THEN** o gasto é gravado com essa data

#### Scenario: Data inválida
- **WHEN** a data enviada não existe no calendário, como 30/02, ou está fora do intervalo
- **THEN** o sistema indica o problema no campo e não grava

### Requirement: Categoria do gasto
O gasto SHALL pertencer a exatamente uma categoria existente, principal ou subcategoria. A tela SHALL mostrar as subcategorias agrupadas com sua categoria principal.

#### Scenario: Escolha da subcategoria
- **WHEN** o usuário abre o seletor de categoria
- **THEN** ele encontra `Lazer` e, associada a ela, `Restaurante`, e pode escolher qualquer uma das duas

#### Scenario: Categoria excluída durante o preenchimento
- **WHEN** a categoria escolhida foi excluída antes do envio
- **THEN** o sistema informa no campo que ela não existe mais e não grava

#### Scenario: Nenhuma categoria cadastrada
- **WHEN** ainda não há categorias
- **THEN** a tela explica que um administrador precisa cadastrá-las e não permite lançar

### Requirement: Descrição do gasto
A descrição SHALL ter no máximo 200 caracteres, e os espaços nas extremidades MUST ser removidos.

#### Scenario: Descrição longa
- **WHEN** a descrição enviada tem mais de 200 caracteres
- **THEN** o sistema indica o problema no campo e não grava

### Requirement: Lançamento imutável
Um lançamento gravado, seja qual for o tipo, MUST NOT ser alterado nem excluído. O sistema MUST NOT oferecer essas operações, e o banco de dados MUST recusá-las mesmo quando feitas fora da aplicação.

#### Scenario: Alteração direta no banco
- **WHEN** um comando tenta alterar qualquer campo de um lançamento no banco
- **THEN** o banco recusa e o lançamento permanece igual

#### Scenario: Exclusão direta no banco
- **WHEN** um comando tenta excluir lançamentos no banco, inclusive ao esvaziar a tabela ou apagar o usuário dono
- **THEN** o banco recusa e os lançamentos permanecem

#### Scenario: Categoria renomeada
- **WHEN** um administrador renomeia ou move uma categoria com lançamentos
- **THEN** os lançamentos continuam ligados à mesma categoria, que passa a aparecer com os novos dados

### Requirement: Confirmação antes de gravar
Como não há correção posterior, a tela SHALL mostrar um resumo com valor, data, categoria e descrição, avisar que o lançamento não poderá ser alterado e pedir confirmação.

#### Scenario: Usuário confirma
- **WHEN** o usuário confere o resumo e confirma
- **THEN** o gasto é gravado

#### Scenario: Usuário volta
- **WHEN** o usuário desiste no resumo
- **THEN** nada é gravado e os dados preenchidos continuam na tela

### Requirement: Envio repetido sem duplicação
O mesmo lançamento enviado mais de uma vez MUST resultar em um único gasto.

#### Scenario: Nova tentativa após falha de rede
- **WHEN** o gasto é gravado, a resposta se perde e o usuário confirma de novo o mesmo formulário
- **THEN** o sistema informa sucesso e existe um único gasto

#### Scenario: Dois gastos iguais de propósito
- **WHEN** o usuário conclui um lançamento e faz outro com os mesmos dados
- **THEN** são gravados dois gastos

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
