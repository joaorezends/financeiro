# expense-categories Specification

## Purpose

Mantém a lista única de categorias usada para classificar gastos, organizada em categorias principais e subcategorias e administrada apenas por administradores.

## Requirements

### Requirement: Cadastro restrito a administradores
O sistema SHALL permitir listar, criar, editar e excluir categorias na tela de cadastro apenas a administradores. A lista MUST ser a mesma para todos os usuários.

#### Scenario: Administrador acessa o cadastro
- **WHEN** um administrador abre a página inicial
- **THEN** ele vê o link para o cadastro de categorias e consegue abri-lo

#### Scenario: Usuário comum
- **WHEN** um usuário comum abre a página inicial
- **THEN** o link não aparece, e o endereço do cadastro responde como página não encontrada

### Requirement: Listagem hierárquica
A tela SHALL mostrar cada categoria principal com suas subcategorias abaixo dela, em ordem alfabética em cada nível.

#### Scenario: Categorias com subcategorias
- **WHEN** existem `Lazer`, com `Viagem` e `Restaurante`, e `Casa`
- **THEN** a tela mostra `Casa`, depois `Lazer`, e sob ela `Restaurante` e `Viagem`

#### Scenario: Nenhuma categoria
- **WHEN** não há categorias
- **THEN** a tela informa que a lista está vazia e oferece criar a primeira

### Requirement: Criação de categoria
O administrador SHALL poder criar uma categoria com nome obrigatório de até 60 caracteres e categoria principal opcional. Espaços nas extremidades do nome MUST ser removidos.

#### Scenario: Categoria principal
- **WHEN** o administrador cria `Lazer` sem indicar categoria principal
- **THEN** `Lazer` aparece como categoria principal

#### Scenario: Subcategoria
- **WHEN** o administrador cria `Restaurante` indicando `Lazer`
- **THEN** `Restaurante` aparece sob `Lazer`

#### Scenario: Nome inválido
- **WHEN** o nome enviado é vazio, só tem espaços ou passa de 60 caracteres
- **THEN** o sistema indica o problema no campo e não cria a categoria

### Requirement: Hierarquia de dois níveis
Uma subcategoria MUST pertencer a uma categoria principal, e uma subcategoria MUST NOT ter subcategorias. Uma categoria MUST NOT pertencer a si mesma.

#### Scenario: Terceiro nível
- **WHEN** se tenta criar `Pizzaria` sob `Restaurante`, que pertence a `Lazer`
- **THEN** o sistema recusa e informa que só há dois níveis

#### Scenario: Categoria principal com subcategorias
- **WHEN** se tenta colocar `Lazer`, que tem subcategorias, sob outra categoria
- **THEN** o sistema recusa e explica o motivo

#### Scenario: Referência a si mesma ou inexistente
- **WHEN** uma requisição indica como categoria principal a própria categoria ou uma que não existe
- **THEN** o sistema recusa e nada é alterado

### Requirement: Nome único no mesmo nível
Duas categorias principais MUST NOT ter o mesmo nome, nem duas subcategorias da mesma categoria principal, sem diferenciar maiúsculas de minúsculas.

#### Scenario: Nome repetido
- **WHEN** já existe `Restaurante` sob `Lazer` e se tenta criar `restaurante` sob `Lazer`
- **THEN** o sistema recusa e informa no campo que o nome já existe

#### Scenario: Mesmo nome em outra categoria
- **WHEN** existe `Outros` sob `Lazer` e se cria `Outros` sob `Casa`
- **THEN** a categoria é criada

### Requirement: Edição de categoria
O administrador SHALL poder alterar o nome e a categoria principal, com as mesmas regras da criação.

#### Scenario: Mudança de categoria principal
- **WHEN** o administrador move `Restaurante` de `Lazer` para `Alimentação`
- **THEN** `Restaurante` passa a aparecer sob `Alimentação`

#### Scenario: Categoria excluída por outra pessoa
- **WHEN** o administrador salva a edição de uma categoria que não existe mais
- **THEN** o sistema informa que ela não existe e não cria outra

### Requirement: Exclusão de categoria
O administrador SHALL poder excluir uma categoria após confirmar. Uma categoria com subcategorias, lançamentos ou orçamentos MUST NOT ser excluída.

#### Scenario: Categoria sem subcategorias
- **WHEN** o administrador confirma a exclusão de `Viagem`, que não tem lançamentos nem orçamentos
- **THEN** ela deixa de aparecer na lista

#### Scenario: Categoria com subcategorias
- **WHEN** o administrador tenta excluir `Lazer`, que tem subcategorias
- **THEN** o sistema recusa e orienta a mover ou excluir as subcategorias antes

#### Scenario: Categoria com lançamentos
- **WHEN** o administrador tenta excluir `Restaurante`, que tem lançamentos de qualquer usuário
- **THEN** o sistema recusa e informa que a categoria está em uso, sem revelar de quem são os lançamentos

#### Scenario: Categoria com orçamento
- **WHEN** o administrador tenta excluir uma categoria que tem orçamento em qualquer mês
- **THEN** o sistema recusa e informa que ela tem orçamentos
