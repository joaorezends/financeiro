@AGENTS.md

# Financeiro

Aplicação full stack de gestão financeira pessoal. O backend vive no próprio Next.js e não é exposto: código de servidor, banco e segredos nunca chegam ao navegador.

Responda e documente em pt-BR. Identificadores no código em inglês.

## Comandos

- `npm run dev`: servidor de desenvolvimento
- `npm run check`: lint, tipos, testes e validação do OpenSpec; rode antes de concluir qualquer mudança
- `npm run build`: rode também ao mexer em rotas, cache, layout ou configuração
- `npm test -- <arquivo>`: só um arquivo de teste
- `npx openspec <comando>`: a CLI é dependência local; onde uma skill disser `openspec`, use `npx openspec`
- Se `node` não estiver no PATH: `. ~/.nvm/nvm.sh`

## Fluxo de trabalho

- Funcionalidade nova ou mudança de comportamento passa pelo OpenSpec: `openspec-propose`, aprovação do usuário, `openspec-apply-change`, `openspec-archive-change`.
- Correção pontual, ajuste de texto, configuração ou refatoração sem mudança de comportamento pode ser feita direto.
- `openspec/specs/` é a fonte da verdade sobre o que o sistema faz. Não repita esse conteúdo em instruções de IA.
- Push na `main` publica em produção no Render. Só faça push quando o usuário pedir, e avise se houver migration ou variável de ambiente nova a aplicar antes.

## Manutenção das instruções de IA

Em todo pedido, compare o que foi pedido com estas instruções. Se o pedido estabelecer uma convenção ainda não documentada, ou conflitar com uma documentada, use a skill `instrucoes-ia` e ajuste a documentação na mesma tarefa. O pedido atual do usuário prevalece sobre o documentado. Informe na resposta o que foi alterado nas instruções.
