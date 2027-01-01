---
name: instrucoes-ia
description: Cria ou ajusta as instruções de IA do projeto (CLAUDE.md, rules, skills, hooks, subagentes, openspec/config.yaml). Use quando um pedido estabelecer uma convenção não documentada, conflitar com uma instrução existente, ou quando o usuário pedir para documentar ou lembrar algo para a IA.
---

# Manter as instruções de IA

1. Procure o tema em `CLAUDE.md`, `.claude/`, e `openspec/config.yaml`. Prefira ajustar o que existe a criar outro arquivo.
2. Verifique se vale documentar: só o que se repetirá e não é óbvio pelo código. Pedido pontual não vira instrução.
3. Escolha o lugar pela primeira linha que servir:

| Conteúdo | Lugar |
| --- | --- |
| Precisa acontecer ou ser bloqueado sempre, sem depender do modelo | Hook ou permissão em `.claude/settings.json` |
| O que o sistema faz (comportamento, regra de negócio) | Spec, por uma mudança do OpenSpec |
| Como escrever proposta, design, specs ou tarefas | `openspec/config.yaml` |
| Convenção ligada a certos arquivos | `.claude/rules/<tema>.md` com `paths` |
| Procedimento com vários passos, usado de vez em quando | `.claude/skills/<nome>/SKILL.md` |
| Trabalho isolado, com contexto ou ferramentas próprias | Subagente em `.claude/agents/<nome>.md` |
| Serviço externo que a IA precisa consultar | Servidor MCP em `.mcp.json` |
| Vale para toda sessão | `CLAUDE.md` |
| Preferência pessoal, não do projeto | `CLAUDE.local.md` ou memória, fora do git |

4. Em conflito, substitua a instrução antiga; não deixe as duas versões. Se não estiver claro se o pedido muda a regra ou é uma exceção, pergunte.
5. Escreva curto e verificável. Inclua o motivo só quando ele ajudar a decidir casos novos. Mantenha `CLAUDE.md` abaixo de 200 linhas.
6. Não edite os blocos gerados em `AGENTS.md` nem as skills `openspec*`: são reescritos por `next dev` e `openspec update`.
7. Hook, permissão e servidor MCP mudam o que é executado na máquina: confirme com o usuário antes de criar, a menos que ele tenha pedido.
