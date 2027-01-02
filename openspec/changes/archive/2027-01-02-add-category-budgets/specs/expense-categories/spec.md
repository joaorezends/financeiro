# Spec Delta

## MODIFIED Requirements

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
