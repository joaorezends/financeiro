# Tasks

## 1. Banco

- [x] 1.1 Criar `budgets` e `change_logs` no schema e gerar a migration; verificar com testes de unicidade por categoria e mês, dia 1 e valor
- [x] 1.2 Criar a migration dos triggers; verificar com testes de troca de categoria e mês recusada e de log que não pode ser alterado, excluído nem esvaziado

## 2. Log de alterações

- [x] 2.1 Implementar `recordChange()` e a declaração de campos acompanhados; verificar com testes de criação, um campo, dois campos de uma vez e nenhuma mudança
- [x] 2.2 Implementar a consulta do histórico com os valores formatados; verificar com testes de ordem, horário de Brasília e campo desconhecido

## 3. Orçamentos no servidor

- [x] 3.1 Implementar criação, alteração de valor e consulta por mês; verificar com testes de cada cenário de `budgets`, incluindo que a falha do log desfaz a alteração
- [x] 3.2 Implementar as Server Actions com `requireAdmin()`; verificar com testes de que usuário comum e visitante não executam nenhuma delas
- [x] 3.3 Recusar a exclusão de categoria com orçamento; verificar com teste

## 4. Interface

- [x] 4.1 Criar `/orcamentos` com seletor de mês, lista e estado vazio; verificar no navegador, com os dois papéis
- [x] 4.2 Criar o modal de criação e de alteração de valor; verificar no navegador
- [x] 4.3 Criar a página de histórico; verificar no navegador
- [x] 4.4 Mostrar o link na raiz; verificar no navegador

## 5. Verificação final

- [x] 5.1 Percorrer no navegador, com build de produção e banco temporário: criar, alterar duas vezes e conferir o histórico com dois administradores
- [x] 5.2 Executar `npm run check` e `npm run build`; verificar que ambos passam
- [x] 5.3 Revisar as instruções de IA com a skill `instrucoes-ia`, incluindo o uso do log em novos campos e cadastros; verificar que os nomes citados existem
