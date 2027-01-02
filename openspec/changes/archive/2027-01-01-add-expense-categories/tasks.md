# Tasks

## 1. Papéis

- [x] 1.1 Acrescentar `role` a `users` no schema e gerar a migration; verificar com teste que usuário novo e usuário anterior à migration ficam como comuns
- [x] 1.2 Implementar `requireAdmin()`; verificar com testes de administrador, comum, rebaixado com sessão aberta e sem sessão
- [x] 1.3 Implementar `npm run user:set-role`; verificar com testes de promoção, email inexistente e papel inválido, e executando o comando em banco temporário
- [x] 1.4 Documentar o comando no `README.md`; verificar que o texto corresponde à execução

## 2. Categorias no servidor

- [x] 2.1 Criar a tabela `categories` com as restrições do design e gerar a migration; verificar com testes de nome único por nível, autorreferência e exclusão com subcategorias direto no banco
- [x] 2.2 Implementar listagem, criação, edição e exclusão; verificar com testes de cada cenário de `expense-categories`
- [x] 2.3 Implementar as Server Actions com validação e `requireAdmin()`; verificar com testes de que usuário comum e visitante não executam nenhuma delas

## 3. Interface

- [x] 3.1 Criar `/categorias` com a listagem em árvore e o estado vazio; verificar no navegador, e que usuário comum recebe 404
- [x] 3.2 Criar o modal de criação e edição, com erros por campo; verificar no navegador
- [x] 3.3 Criar a exclusão com confirmação e aviso de subcategorias; verificar no navegador
- [x] 3.4 Mostrar o link na raiz apenas para administradores; verificar com os dois papéis

## 4. Verificação final

- [x] 4.1 Percorrer no navegador, com build de produção e banco temporário, o cadastro de `Lazer → Restaurante` e `Lazer → Viagem`, edição e exclusão; verificar contra as specs
- [x] 4.2 Executar `npm run check` e `npm run build`; verificar que ambos passam
- [x] 4.3 Revisar as instruções de IA com a skill `instrucoes-ia`, incluindo o uso de `requireAdmin()`; verificar que os nomes citados existem
