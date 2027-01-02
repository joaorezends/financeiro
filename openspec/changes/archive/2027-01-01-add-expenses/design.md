# Design

## Context

Comportamento em `specs/`. Já existem `requireUser()`, `categories` e o padrão de regra em `src/lib/` chamada por uma Server Action. Ainda não há valores monetários no sistema, então esta mudança define como tratá-los.

## Goals / Non-Goals

**Goals:**

- Imutabilidade garantida pelo banco, não só pela ausência de telas.
- Dinheiro sem passar por ponto flutuante em nenhuma etapa.

**Non-Goals:**

- Proteger contra quem administra o banco e pode remover o trigger.

## Decisions

### 1. Tabela `transactions`

A tabela guardará todo o extrato, despesas e receitas, por isso o nome genérico. `type` (`expense` ou `income`) identifica cada linha desde já, pois elas não podem ser corrigidas depois. O valor é sempre positivo, e o tipo define o sinal. Nesta mudança a aplicação só grava `expense`.

*Alternativa:* valor negativo para despesa. Dispensa a coluna, mas um sinal trocado por engano viraria receita em silêncio.

*Alternativa:* uma tabela por tipo. O extrato precisaria unir as duas em toda consulta.

`id` (uuid), `user_id`, `category_id`, `type`, `amount numeric(12,2)`, `occurred_on date`, `description` opcional e `created_at`. Sem `updated_at`, pois nada é atualizado. `CHECK` de valor positivo, intervalo da data e tamanho da descrição.

As chaves estrangeiras usam `on delete restrict`. Com `cascade`, apagar um usuário apagaria seus lançamentos.

Índices em `category_id`, usado ao excluir categoria, e em `(user_id, occurred_on)`, para as consultas futuras por período.

### 2. Imutabilidade por trigger

Um trigger recusa `UPDATE` e `DELETE` em cada linha, e outro recusa `TRUNCATE`. O Drizzle não representa triggers no schema, então eles vão em uma migration SQL escrita à mão, criada com `drizzle-kit generate --custom`.

*Alternativa:* só não criar as operações. Um erro futuro no código ou um comando manual alteraria o histórico.

*Alternativa:* retirar permissões com `REVOKE`. A aplicação usa o usuário dono da tabela, que pode devolvê-las a si mesmo.

### 3. Valor em `numeric(12,2)`

Decimal exato, com as duas casas do real fixadas na coluna. No TypeScript o valor é sempre texto (`"3.50"`), como o Drizzle o devolve, para nunca passar por ponto flutuante.

O PostgreSQL arredonda casas excedentes em silêncio em vez de recusá-las, por isso a validação precisa barrá-las antes. O campo da tela é texto no formato brasileiro e vai ao servidor como foi digitado. `parseAmount()` o converte pelos dígitos, e `formatAmount()` exibe. As duas ficam em `src/lib/money.ts`.

Somas futuras devem ser feitas no banco, com `sum()`, que é exato.

*Alternativa:* inteiro em centavos. Chegou a ser implementado e foi descartado por decisão do usuário antes de ir para produção.

### 4. Data como texto `AAAA-MM-DD`

Coluna `date` lida como string. Converter para `Date` traria fuso horário e poderia deslocar um dia. O dia sugerido vem do navegador, porque o servidor do Render usa UTC e já estaria no dia seguinte à noite no Brasil.

### 5. Chave de idempotência

O formulário gera um uuid, que vira o `id` do gasto, e só o troca após um sucesso. A inserção usa `on conflict do nothing`:

- se o `id` já existe e pertence ao usuário com os mesmos dados, responde sucesso;
- se os dados são diferentes ou o dono é outro, recusa sem detalhes.

Comparar os dados evita informar sucesso quando o usuário mudou um campo depois de uma falha de rede.

*Alternativa:* só desabilitar o botão no envio. Não cobre resposta perdida, e aqui a duplicata não poderia ser removida.

### 6. Exclusão de categoria

A chave estrangeira decide: `deleteCategory()` tenta excluir e traduz a violação para "em uso". Uma verificação prévia deixaria uma brecha para lançamentos feitos entre ela e a exclusão. Do lado do gasto, a mesma violação vira "a categoria não existe mais".

### 7. Interface

`/gastos/novo` é um Server Component que chama `requireUser()` e carrega as categorias. O seletor tem busca e mostra cada subcategoria como `Lazer / Restaurante`. A confirmação é um modal com o resumo.

## Risks / Trade-offs

- [Lançamento errado não tem correção] → resumo com confirmação. Aceito pelo usuário, que dispensou o estorno.
- [Sem listagem, o usuário não consegue conferir o que lançou] → a mensagem de sucesso repete valor, data e categoria; a listagem virá em outra mudança.
- [Gasto de teste em produção não pode ser removido] → verificações que gravam gastos rodam só em banco temporário.

## Migration Plan

1. Aplicar `npm run db:migrate` em produção antes do push. As migrations só acrescentam estruturas.
2. Fazer o push.

Para reverter, volta-se o código; a tabela pode permanecer.
