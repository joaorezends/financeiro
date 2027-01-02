# Design

## Context

Comportamento em `specs/`. Hoje `users` não tem papel, e `requireUser()` valida só o JWT, sem consultar o banco. Server Actions são endpoints públicos, portanto esconder link ou tela não protege nada. O PostgreSQL de produção é a versão 18, já tem dados, e a `main` publica automaticamente no Render.

## Goals / Non-Goals

**Goals:**

- Uma única forma de exigir administrador, reutilizável nos próximos cadastros.
- Regras de integridade garantidas também no banco, sempre que possível.

**Non-Goals:**

- Permissões granulares ou papéis configuráveis.

## Decisions

### 1. Papel em coluna de `users`

`role` com enum do PostgreSQL (`user`, `admin`), `not null` e padrão `user`. Com o valor padrão, os usuários existentes recebem papel sem passo extra e a versão publicada hoje continua funcionando após a migration.

*Alternativa:* booleano `is_admin`. Mais simples, mas um terceiro papel exigiria refazer a coluna.

### 2. Papel lido do banco, não do JWT

`requireAdmin()` chama `requireUser()` e consulta o papel. Custa uma consulta por página ou operação de administrador, que são raras, e faz o rebaixamento valer na hora. A raiz também consulta o papel para decidir se mostra o link.

*Alternativa:* papel no JWT. Um administrador rebaixado manteria acesso por até 15 minutos.

Sem permissão, a resposta é `notFound()`. O `forbidden()` do Next ainda é experimental e revelaria que a página existe.

### 3. Comando `user:set-role`

Segue o formato dos comandos atuais: mostra o banco de destino e pede email e papel. Evita uma tela de gestão de usuários para uma operação rara.

### 4. Tabela `categories`

`id` (uuid), `name`, `parent_id` (referência opcional à própria tabela, `on delete restrict`), `created_at` e `updated_at`.

No banco:

- `CHECK` de nome aparado, com 1 a 60 caracteres, e de `parent_id <> id`.
- Índice único sobre `parent_id` e `lower(name)`. Como `NULL` não conta como igual em índice único, as categorias principais usam um uuid fixo no lugar, via `coalesce`.
- `restrict` impede excluir categoria com subcategorias mesmo que a aplicação falhe.

### 5. Dois níveis, verificados na aplicação

O limite depende de outras linhas, o que um `CHECK` não alcança. Cada gravação roda em transação com um advisory lock, que coloca em fila as alterações de categorias. Sem ele, duas edições simultâneas poderiam formar três níveis ou um ciclo. A disputa é irrelevante para um cadastro de baixo volume.

*Alternativa:* trigger. Garante no banco, mas esconde regra de negócio fora do TypeScript.

*Alternativa:* profundidade livre. Atende ao exemplo pedido, porém complica a tela, os relatórios e a prevenção de ciclos. A tabela já suporta mais níveis, caso se decida liberar.

### 6. Interface

`/categorias` é um Server Component que chama `requireAdmin()`, carrega a lista e passa ao cliente só `id`, `name` e `parentId`. Tabela em árvore do antd, modal único para criar e editar, e confirmação para excluir. O seletor oferece apenas categorias principais e fica desabilitado, com explicação, para quem já tem subcategorias.

As Server Actions devolvem erros por campo, como no login, e revalidam a página.

## Risks / Trade-offs

- [Nenhum administrador após o deploy] → a promoção pelo comando faz parte do plano de migração.
- [Sessão anterior ao deploy] → continua válida, pois o JWT não muda.
- [Exclusão quando existirem gastos] → fora desta mudança; a de gastos deve impedir a exclusão de categoria em uso.
- [`Alimentacao` e `Alimentação` são nomes distintos] → aceito; comparar sem acentos exigiria uma extensão do banco.

## Migration Plan

1. Aplicar `npm run db:migrate` em produção antes do push. A migration só acrescenta estruturas.
2. Fazer o push, que publica no Render.
3. Promover o administrador com `npm run user:set-role`.

Para reverter, volta-se o código; a coluna e a tabela podem permanecer.
