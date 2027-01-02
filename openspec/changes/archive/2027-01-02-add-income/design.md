# Design

## Context

`transactions` já tem `type` (`expense` ou `income`), mas só grava despesas, e `category_id` é obrigatório. Comportamento em `specs/`.

## Goals / Non-Goals

**Goals:**

- Manter no banco a exigência de categoria para gastos.
- Um só formulário e uma só regra de gravação para os dois tipos.

**Non-Goals:**

- Preparar categorias de ganho antes de serem pedidas.

## Decisions

### 1. Categoria obrigatória conforme o tipo

`category_id` passa a aceitar nulo, e um `CHECK` exige que ela exista exatamente quando o tipo é `expense`. Proibir a categoria em ganhos, em vez de só dispensá-la, evita que um erro ligue um ganho a uma categoria de gasto de forma permanente.

*Alternativa:* uma categoria genérica, como `Ganhos`. Apareceria na lista de gastos e poderia ser renomeada ou usada por engano.

*Alternativa:* categorias com tipo, da primeira versão desta proposta. Adiada por decisão do usuário.

### 2. Tipo definido no servidor

Há um esquema de validação por tipo, e cada um acrescenta o `type` à saída. Cada tela tem sua Server Action, e as duas usam a mesma função de gravação. Tipo ou categoria indevidos enviados pelo navegador são descartados na validação.

### 3. Código compartilhado

O formulário e as actions ficam em `src/app/_lancamentos/`, pasta privada que o Next não transforma em rota. As páginas `/gastos/novo` e `/ganhos/novo` só carregam o que precisam e escolhem o tipo.

## Risks / Trade-offs

- [Ganhos lançados agora ficam sem categoria para sempre] → aceito pelo usuário. Se as categorias de ganho vierem, valerão para os novos, e o `CHECK` terá de aceitar os antigos.

## Migration Plan

1. Aplicar `npm run db:migrate` em produção antes do push. A versão publicada continua funcionando, pois só grava gastos com categoria.
2. Fazer o push.

Para reverter, volta-se o código; a estrutura nova é compatível com a versão anterior.
