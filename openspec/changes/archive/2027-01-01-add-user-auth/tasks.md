# Tasks

## 1. Banco e migrations

- [x] 1.1 Instalar as dependências da proposta e configurar o Vitest com o alias `@/`, incluindo `npm test` no `npm run check`; verificar com um teste simples passando
- [x] 1.2 Criar `src/db/schema.ts` com `users`, `sessions` e `refresh_tokens`, e expor o Drizzle em `src/lib/db.ts`; verificar com `npm run typecheck`
- [x] 1.3 Configurar `drizzle.config.ts` e os scripts `db:generate` e `db:migrate`, e gerar a primeira migration; verificar com teste que a aplica no PGlite e confirma email único e em minúsculas
- [x] 1.4 Documentar banco, migrations e `JWT_SECRET` em `README.md` e `.env.example`; verificar executando os comandos documentados no banco da nuvem indicado pelo usuário

## 2. Senhas e usuários

- [x] 2.1 Implementar hash e verificação com Argon2id; verificar com testes de senha correta, senha errada, salts distintos e hash malformado
- [x] 2.2 Implementar a criação de usuário e o comando `npm run user:create` com senha oculta; verificar com testes de email repetido e tamanho da senha, e executando o comando
- [x] 2.3 Implementar `npm run user:reset-password`, revogando as sessões; verificar com testes de senha antiga recusada, sessões revogadas e email inexistente
- [x] 2.4 Documentar os dois comandos no `README.md`; verificar seguindo o texto

## 3. Sessão

- [x] 3.1 Implementar emissão e verificação do JWT, com validação de `JWT_SECRET`; verificar com testes de token expirado, adulterado, com outro algoritmo e com segredo curto
- [x] 3.2 Implementar criação, rotação e revogação de sessão; verificar com testes de uso único, janela de 10 segundos, reutilização, 7 dias sem uso e limite de 30 dias
- [x] 3.3 Implementar gravação e remoção dos cookies; verificar com testes dos atributos em desenvolvimento e produção
- [x] 3.4 Implementar `requireUser()`; verificar com testes de sessão válida e ausente

## 4. Login, saída e bloqueio

- [x] 4.1 Implementar as Server Actions de entrar e sair; verificar com testes de sucesso, mensagem idêntica nas duas falhas e revogação ao sair
- [x] 4.2 Criar a tela `/login` com antd, em pt-BR, com erros por campo e estado de envio; verificar no navegador
- [x] 4.3 Criar `src/proxy.ts` com bloqueio, renovação e redirecionamentos; verificar com testes de cada cenário de acesso e renovação da spec, incluindo POST
- [x] 4.4 Proteger a raiz com `requireUser()` e incluir o botão "Sair"; verificar no navegador

## 5. Limite de requisições

- [x] 5.1 Implementar o contador em memória com janela, descarte de vencidos e teto de chaves; verificar com testes de limite, janela seguinte e chaves independentes
- [x] 5.2 Implementar a leitura do IP com `TRUSTED_PROXY_HOPS`; verificar com testes de cabeçalho forjado, ausente e com vários proxies
- [x] 5.3 Aplicar o limite em `src/proxy.ts` antes do acesso ao banco; verificar com testes de 429, `Retry-After`, visitante e sessão
- [x] 5.4 Limitar o login a 6 tentativas em 15 minutos por email e IP; verificar com testes de bloqueio, fim da janela e contagem zerada no sucesso
- [x] 5.5 Exibir os avisos de limite na tela de login; verificar no navegador
- [x] 5.6 Documentar `TRUSTED_PROXY_HOPS` e o deploy no Render em `README.md` e `.env.example`; verificar que os valores descritos correspondem aos testes

## 6. Verificação final

- [x] 6.1 Percorrer no banco da nuvem indicado pelo usuário: raiz sem sessão, login, renovação, duas renovações simultâneas e saída; verificar cada resultado contra a spec
- [x] 6.2 Confirmar que os arquivos enviados ao navegador não contêm código de banco, segredos nem tokens; verificar com busca em `.next/static`
- [x] 6.3 Executar `npm run check` e `npm run build`; verificar que ambos passam
- [x] 6.4 Revisar as instruções de IA com a skill `instrucoes-ia`; verificar que comandos e caminhos citados existem
