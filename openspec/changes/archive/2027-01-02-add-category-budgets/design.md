# Design

## Context

Comportamento em `specs/`. Já existem `requireAdmin()`, dinheiro em `numeric(12,2)`, consulta pelo endereço (extrato) e triggers de imutabilidade em `transactions`. Ainda não há log de alterações.

## Goals / Non-Goals

**Goals:**

- Acompanhar um campo novo deve exigir só declará-lo em um lugar.
- O log não pode ser esquecido nem divergir do dado.

**Non-Goals:**

- Desfazer alterações a partir do log.
- Ligar o log aos cadastros já existentes agora.

## Decisions

### 1. Tabela `budgets`

`id`, `category_id` (`on delete restrict`), `month` (`date`, sempre dia 1, garantido por `CHECK`), `amount numeric(12,2)` de zero em diante, `created_at` e `updated_at`. Restrição única em `(category_id, month)`, que também resolve criações simultâneas.

Um trigger recusa `UPDATE` de `category_id` ou `month`.

*Alternativa:* colunas separadas de mês e ano. Dificulta ordenar e comparar períodos, e um `date` se junta direto com `transactions.occurred_on` quando houver comparação com o gasto.

### 2. Tabela `change_logs`, genérica

`id`, `entity_type` (enum, por enquanto só `budget`), `entity_id`, `action` (`create` ou `update`), `changes` (`jsonb`), `user_id` e `created_at`, com índice em `(entity_type, entity_id, created_at)`. Triggers recusam alterar, excluir e esvaziar.

`changes` guarda um item por campo alterado:

```json
{ "amount": { "from": "800.00", "to": "900.00" } }
```

Os valores ficam como texto, para dinheiro não virar ponto flutuante no JSON.

*Alternativa:* colunas `old_amount` e `new_amount`. Cada campo novo exigiria migration.

*Alternativa:* uma linha por campo. Também é flexível, mas separa o que foi uma única alteração e exige juntar linhas para exibir.

*Alternativa:* uma tabela de log por cadastro. Permitiria chave estrangeira para o orçamento, porém repetiria a estrutura a cada cadastro. Sem exclusão de orçamentos, o vínculo não se perde.

### 3. Gravação do log na aplicação, em um só ponto

`recordChange(tx, { entityType, entityId, userId, before, after })` compara os campos acompanhados da entidade e grava um registro se algo mudou. Recebe a transação de quem altera, portanto os dois são gravados juntos. Cada entidade declara seus campos com rótulo e formato de exibição, e a tela de histórico usa a mesma declaração.

Um campo que deixe de existir na declaração ainda aparece no histórico, com o nome técnico e o valor como gravado.

*Alternativa:* trigger no banco que compara as linhas. Não seria esquecido, mas o banco não conhece o usuário da sessão, e seria preciso passá-lo a cada transação.

### 4. Alterações simultâneas

A linha do orçamento é lida com bloqueio (`for update`) antes de alterar. Assim o "valor anterior" do log é sempre o que de fato estava gravado. O horário do registro é o do momento da gravação (`clock_timestamp()`), não o do início da transação, para que a ordem seja a real quando uma alteração espera a outra.

### 5. Interface

`/orcamentos?mes=2027-03` segue o padrão do extrato, com seletor de mês. O mesmo modal cria e altera; na alteração, a categoria aparece só como texto. Na criação, o seletor oferece apenas categorias ainda sem orçamento no mês.

O histórico é uma página própria, `/orcamentos/[id]/historico`, para ser lida no servidor como as demais consultas.

## Risks / Trade-offs

- [`entity_id` não tem chave estrangeira] → o log é gravado na mesma transação da entidade, e não há exclusão de orçamentos.
- [Alteração feita direto no banco não gera log] → aceito; o log cobre a aplicação.
- [Orçamento criado na categoria errada não pode ser removido] → o valor pode ser zerado, e isso fica no histórico.
- [Usuário com alterações no log não pode ser apagado] → mesma situação de quem tem lançamentos.

## Migration Plan

1. Aplicar `npm run db:migrate` em produção antes do push. Só acrescenta estruturas.
2. Fazer o push.

Para reverter, volta-se o código; as tabelas podem permanecer.
