# Tasks

## 1. Banco

- [x] 1.1 Criar a tabela `transactions` no schema e gerar a migration; verificar com testes das restrições de valor, data, descrição e chaves
- [x] 1.2 Criar a migration dos triggers de imutabilidade; verificar com testes de `UPDATE`, `DELETE`, `TRUNCATE` e exclusão do usuário dono, todos recusados

## 2. Servidor

- [x] 2.1 Implementar `parseAmount()` e `formatAmount()`; verificar com testes dos formatos aceitos, dos recusados e de valores que erram em ponto flutuante
- [x] 2.2 Implementar a validação e a gravação em `src/lib/transactions.ts`; verificar com testes de cada cenário de valor, data, categoria e descrição da spec
- [x] 2.3 Implementar a idempotência; verificar com testes de reenvio igual, reenvio com dados diferentes, `id` de outro usuário e envios simultâneos
- [x] 2.4 Implementar a Server Action; verificar com testes de que visitante não grava e de que o dono é sempre o da sessão
- [x] 2.5 Recusar a exclusão de categoria com lançamentos; verificar com testes de categoria em uso e sem uso

## 3. Interface

- [x] 3.1 Criar `/gastos/novo` com o formulário e o aviso de falta de categorias; verificar no navegador
- [x] 3.2 Criar o resumo com confirmação, a mensagem de sucesso e a limpeza do formulário; verificar no navegador, incluindo voltar sem perder os dados
- [x] 3.3 Mostrar o link na raiz para todos os usuários; verificar com os dois papéis

## 4. Verificação final

- [x] 4.1 Percorrer no navegador, com build de produção e banco temporário, lançamentos com data passada, atual e futura, e conferir no banco os dados gravados
- [x] 4.2 Executar `npm run check` e `npm run build`; verificar que ambos passam
- [x] 4.3 Revisar as instruções de IA com a skill `instrucoes-ia`, incluindo a imutabilidade e o tratamento de valores e datas; verificar que os nomes citados existem
