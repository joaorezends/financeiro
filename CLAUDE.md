@AGENTS.md

# Financeiro

Responda e documente em pt-BR. Identificadores no código em inglês.

## Comandos

- `npm run dev`: servidor de desenvolvimento
- `npm run check`: lint, tipos e validação do OpenSpec; rode antes de concluir qualquer mudança
- `npm run build`: rode também ao mexer em rotas, cache, layout ou configuração
- `npx openspec <comando>`: a CLI é dependência local; onde uma skill disser `openspec`, use `npx openspec`
- Se `node` não estiver no PATH: `. ~/.nvm/nvm.sh`

## Fluxo de trabalho

- Funcionalidade nova ou mudança de comportamento passa pelo OpenSpec: `openspec-propose`, aprovação do usuário, `openspec-apply-change`, `openspec-archive-change`.
- Correção pontual, ajuste de texto, configuração ou refatoração sem mudança de comportamento pode ser feita direto.
- `openspec/specs/` é a fonte da verdade sobre o que o sistema faz. Não repita esse conteúdo em instruções de IA.

## Manutenção das instruções de IA

Em todo pedido, compare o que foi pedido com estas instruções. Se o pedido estabelecer uma convenção ainda não documentada, ou conflitar com uma documentada, use a skill `instrucoes-ia` e ajuste a documentação na mesma tarefa. O pedido atual do usuário prevalece sobre o documentado. Informe na resposta o que foi alterado nas instruções.
