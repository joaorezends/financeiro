# Design

## Context

`transactions` guarda gastos e ganhos, com índice em `(user_id, occurred_on)`. O `user_id` é só registro de autoria: todos os usuários compartilham o mesmo extrato. O servidor do Render usa UTC. Comportamento em `specs/statement/spec.md`.

## Goals / Non-Goals

**Goals:**

- Página renderizada no servidor, sem endpoint novo.
- Totais calculados no banco, sem ponto flutuante.

**Non-Goals:**

- Cache: o extrato precisa refletir o último lançamento.

## Decisions

### 1. Período e página no endereço

`/extrato?de=2027-01-01&ate=2027-01-31&tipo=gasto&categoria=<id>&pagina=2`. O Server Component lê os parâmetros e consulta. Isso dá de graça o recarregar, o voltar e um endereço que pode ser salvo. O endereço não contém dados sensíveis. Parâmetro inválido é descartado com aviso, em vez de gerar erro.

*Alternativa:* estado no navegador com Server Action. Perderia o período ao recarregar, e Server Actions são para escrita.

### 2. "Hoje" no fuso de Brasília

O servidor calcula o período inicial em `America/Sao_Paulo`. Usar o relógio do servidor erraria o dia a partir das 21h e, no fim do mês, abriria o mês errado.

*Alternativa:* fuso do navegador, como no formulário de lançamento. Exigiria carregar a página e redirecionar, para atender só quem estiver em outro fuso.

### 3. Consulta

Uma consulta traz a página, e outra traz totais e contagem com `sum() filter (where type = ...)`. As duas rodam na mesma transação de leitura `repeatable read`, para que lista e totais venham do mesmo instante. O resultado também é calculado no banco, e os valores chegam ao código como texto.

A ordenação termina em `id`, para que a divisão em páginas seja estável. Uma página além da última mostra a última.

*Alternativa:* carregar tudo e paginar no navegador. Um período de anos enviaria milhares de linhas.

O índice passa a ser só em `occurred_on`, já que `user_id` deixa de filtrar. O filtro de categoria principal inclui as subcategorias por subconsulta.

### 4. Nome da categoria

Obtido por junção com `categories` e sua principal, no formato `Lazer / Restaurante` do formulário. Mostra o nome atual, mesmo que a categoria tenha sido renomeada depois do lançamento.

### 5. Interface

Seletores de intervalo, tipo e categoria do antd, que trocam o endereço ao concluir a escolha, três indicadores e a tabela. Ao cliente vão só os campos exibidos. Quem lançou aparece pelo email, único dado de identificação em `users`.

## Risks / Trade-offs

- [O resultado do período pode ser confundido com saldo em conta] → rótulo "Resultado", não "Saldo".
- [Todo usuário vê o email de quem lançou] → aceito: o objetivo do registro é saber quem lançou, e só o operador cria usuários.
- [Quem estiver em outro fuso pode ver o dia de Brasília] → aceito; o período pode ser alterado.
- [Páginas muito distantes ficam mais lentas com `offset`] → irrelevante no volume de um usuário.

## Migration Plan

1. Aplicar `npm run db:migrate` em produção; só troca um índice.
2. Fazer o push.

Para reverter, volta-se o código.
