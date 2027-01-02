# Proposal

## Why

O registro de gastos vai depender de categorias para organizar e comparar despesas. Elas precisam existir antes dos gastos e ser padronizadas, por isso o cadastro fica a cargo de administradores.

## What Changes

- Papel de usuário: comum ou administrador. Usuários existentes e novos são comuns até serem promovidos.
- Comando de terminal para definir o papel de um usuário.
- Cadastro de categorias em `/categorias`, só para administradores: listar, criar, editar e excluir.
- Uma categoria pode pertencer a outra, em dois níveis: `Lazer → Restaurante`, `Lazer → Viagem`.
- Link para o cadastro na página inicial, visível só para administradores.

**Fora do escopo:**

- Registro de gastos e a associação deles às categorias.
- Categorias próprias de cada usuário: a lista é única e compartilhada.
- Categorias de receita, e cor, ícone ou orçamento por categoria.
- Desativar categoria e categorias iniciais pré-cadastradas.
- Tela de gestão de usuários.

## Capabilities

### New Capabilities

- `user-roles`: papéis de usuário, como são definidos e o que restringem.
- `expense-categories`: cadastro hierárquico das categorias de gastos.

### Modified Capabilities

Nenhuma. A exigência de sessão de `user-auth` continua igual.

## Impact

- **Banco:** nova coluna `role` em `users` e nova tabela `categories`. Não altera dados existentes.
- **Código:** verificação de administrador junto à de sessão, módulo de categorias, rota `/categorias`, link na raiz e novo script em `scripts/`.
- **Dependências e ambiente:** nenhuma mudança.
