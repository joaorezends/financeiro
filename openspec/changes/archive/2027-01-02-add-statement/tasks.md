# Tasks

## 1. Consulta

- [x] 1.1 Implementar a leitura dos filtros do endereço e o período inicial no fuso de Brasília; verificar com testes de meio, início e fim de mês à noite, e de endereços inválidos
- [x] 1.2 Trocar o índice e implementar a consulta com filtros e totais; verificar com testes de limites do período, lançamentos de vários usuários, tipo, categoria principal e subcategoria, ordem, 120 lançamentos em três páginas, totais exatos e período vazio

## 2. Interface

- [x] 2.1 Criar `/extrato` com totais, tabela e estado vazio; verificar no navegador
- [x] 2.2 Criar os filtros e a paginação pelo endereço; verificar no navegador a troca, o recarregar, o voltar e o aviso de endereço inválido
- [x] 2.3 Mostrar o link na raiz; verificar no navegador

## 3. Verificação final

- [x] 3.1 Percorrer no navegador, com build de produção e banco temporário: lançar um gasto e um ganho e encontrá-los no extrato, junto com os de outro usuário
- [x] 3.2 Executar `npm run check` e `npm run build`; verificar que ambos passam
- [x] 3.3 Revisar as instruções de IA com a skill `instrucoes-ia`, incluindo o fuso e as consultas pelo endereço; verificar que os nomes citados existem
