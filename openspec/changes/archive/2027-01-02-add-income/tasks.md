# Tasks

## 1. Banco

- [x] 1.1 Tornar `category_id` opcional com o `CHECK` por tipo e gerar a migration; verificar com testes de gasto sem categoria e ganho com categoria, ambos recusados
- [x] 1.2 Verificar com teste que a migration preserva os gastos existentes e a imutabilidade

## 2. Servidor

- [x] 2.1 Criar a validação e a Server Action de ganhos sobre a mesma gravação dos gastos; verificar com testes de gravação como receita, tipo e categoria enviados pelo navegador, reenvio e visitante

## 3. Interface

- [x] 3.1 Extrair o formulário compartilhado; verificar no navegador que os cenários de gasto continuam passando
- [x] 3.2 Criar `/ganhos/novo` e o link na raiz; verificar no navegador, inclusive sem nenhuma categoria cadastrada

## 4. Verificação final

- [x] 4.1 Percorrer no navegador, com build de produção e banco temporário, um ganho e um gasto, e conferir no banco os dados gravados
- [x] 4.2 Executar `npm run check` e `npm run build`; verificar que ambos passam
- [x] 4.3 Revisar as instruções de IA com a skill `instrucoes-ia`; verificar que os nomes citados existem
