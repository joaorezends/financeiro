# Design

## Context

O projeto tem só a página inicial e um pool `pg` em `src/lib/db.ts`, ainda sem uso. Motivação em `proposal.md`; comportamento em `specs/`. O PostgreSQL ficará na nuvem e a aplicação será hospedada no Render, com deploy automático a partir do GitHub.

Restrições do Next.js 16 que definem o desenho:

- Server Components leem cookies, mas não gravam. A renovação precisa ocorrer antes da renderização.
- `proxy.ts` (antigo `middleware`) roda em Node.js, portanto pode acessar o PostgreSQL.
- Server Actions são endpoints POST públicos: uma action pode ser chamada a partir de qualquer rota, inclusive `/login`. O proxy sozinho não as protege.

## Goals / Non-Goals

**Goals:**

- Negação por padrão: página nova já nasce protegida.
- Duas camadas independentes: proxy e verificação junto ao acesso aos dados.
- Testes automatizados sem exigir PostgreSQL instalado.

**Non-Goals:**

- Separar o backend em outro serviço.
- Revogação instantânea do token de acesso.

## Decisions

### 1. Backend dentro do Next.js, sem API pública

Leituras em Server Components e escritas em Server Actions. Não haverá rotas `/api`. Módulos de banco e autenticação importam `server-only`, o que faz o build falhar se forem parar no navegador. Segredos nunca usam o prefixo `NEXT_PUBLIC_`.

O navegador sempre precisa alcançar algum endpoint; "não exposto" significa que código, banco e segredos ficam no servidor e que toda operação exige sessão.

*Alternativa:* API separada em rede privada. Acrescenta um serviço para operar, sem ganho para uma aplicação pessoal.

### 2. Duas camadas de verificação

- `src/proxy.ts` cobre todas as rotas, exceto estáticos do Next e favicon. Verifica o JWT, renova se necessário e redireciona.
- `requireUser()` verifica o JWT de novo em toda página, leitura e Server Action protegida. É a garantia real; o proxy cuida da navegação.

Um layout não serve como ponto de verificação, pois não é renderizado de novo a cada navegação.

### 3. Token de acesso JWT, refresh token opaco

- **Acesso:** JWT HS256 assinado com `jose`, 15 minutos. Contém apenas `sub`, `sid`, `iat`, `exp`, `iss` e `aud`. O algoritmo aceito é fixado na verificação.
- **Refresh:** 256 bits aleatórios. O banco guarda só o SHA-256, suficiente porque o valor já tem entropia alta.

*Alternativa:* refresh também em JWT. Como ele precisa ser consultado no banco para rotação e revogação, a assinatura não agregaria nada.

*Alternativa:* `localStorage`. Exporia os tokens a qualquer XSS.

### 4. Cookies

`HttpOnly`, `SameSite=Lax`, `Path=/`, sem `Domain`. Em produção, `Secure` e prefixo `__Host-`. `Lax` em vez de `Strict` para que links externos abram a aplicação já autenticada. Contra CSRF somam-se o `SameSite` e a comparação entre `Origin` e `Host` que o Next faz nas Server Actions.

O refresh usa `Path=/` porque a renovação pode ocorrer em qualquer rota.

### 5. Renovação no proxy

Com acesso ausente ou expirado e refresh presente, o proxy rotaciona o token, grava os cookies na resposta e os repassa nos cabeçalhos da requisição em andamento, para que a renderização já veja o token novo. Funciona igualmente em POST.

A documentação do Next recomenda evitar banco no proxy por desempenho. Aqui a consulta ocorre no máximo uma vez a cada 15 minutos por sessão.

*Alternativa:* redirecionar para uma rota de renovação. Complica o envio de formulários e cria um GET que altera estado.

### 6. Rotação, concorrência e reutilização

Em uma transação, um `UPDATE` condicionado a "ainda não usado, não revogado e não expirado" decide quem rotaciona. Quem perde a disputa:

- até 10 segundos após a troca, recebe só um novo token de acesso, sem mexer no cookie de refresh;
- depois disso, é tratado como reutilização e toda a sessão é revogada.

Os horários são calculados pelo relógio do banco.

### 7. Modelo de dados

- `users`: `id` (uuid), `email` (único, com `CHECK` de minúsculas), `password_hash`, `created_at`, `updated_at`.
- `sessions`: `id` (uuid, o `sid` do JWT), `user_id`, `created_at`, `expires_at` (limite de 30 dias), `revoked_at`.
- `refresh_tokens`: `id`, `session_id`, `token_hash` (único), `created_at`, `expires_at` (7 dias, limitado ao fim da sessão), `used_at`.

Exclusão em cascata a partir de `users`. Separar sessão de token torna a revogação um único `UPDATE`.

### 8. Hash de senha: Argon2id nativo do Node

`crypto.argon2` do Node 26, com 19 MiB, 2 iterações e paralelismo 1 (mínimo recomendado pela OWASP). O hash é gravado com os parâmetros, permitindo aumentá-los depois. Para email inexistente, verifica-se contra um hash fictício.

*Alternativa:* pacote `argon2`, binário nativo de terceiros desnecessário aqui. Se a API do Node se mostrar instável, `crypto.scrypt` é o substituto.

### 9. Drizzle e migrations

Schema em `src/db/schema.ts`, migrations SQL geradas por `drizzle-kit generate`, versionadas em `drizzle/` e aplicadas por `npm run db:migrate`. `drizzle-kit push` não é usado, pois altera o banco sem deixar histórico. Migration já aplicada não é editada.

As migrations são um passo explícito, não executado na inicialização da aplicação.

### 10. Testes

Vitest com PGlite (PostgreSQL em WebAssembly) aplicando as migrations reais. Cobre rotação, reutilização e expiração sem servidor de banco. O PGlite tem uma única conexão, então a disputa simultânea precisa ser conferida também em PostgreSQL real.

### 11. Limite de requisições no proxy, em memória

O proxy conta em janela fixa de 1 minuto antes de qualquer acesso ao banco. A chave é o `sid` quando o JWT é válido e o IP nos demais casos, inclusive com token expirado. Assim, um visitante abusivo não bloqueia quem está autenticado. Entradas vencidas são descartadas e o número de chaves tem teto, para não esgotar a memória.

O `X-Forwarded-For` pode ser forjado pelo cliente. `TRUSTED_PROXY_HOPS` informa quantos proxies confiáveis existem à frente da aplicação, e o IP é lido contando da direita. Com o padrão `0`, o cabeçalho é ignorado e todos os visitantes sem sessão dividem um único limite, o que é seguro, porém mais restritivo.

O Render não documenta a cadeia do `X-Forwarded-For`. Por isso o padrão seguro é `0`, e a aplicação registra uma vez no log quantos endereços recebeu, para o valor ser definido com base no ambiente real.

O login usa o mesmo contador, com chave de email e IP, na própria Server Action. A tentativa é contada antes de verificar a senha, para que envios simultâneos não passem do limite.

*Alternativa:* contadores no PostgreSQL. Funcionaria com várias instâncias, mas acrescentaria uma ida à nuvem por requisição.

*Alternativa:* Redis. Mais um serviço para operar, sem necessidade com uma instância.

### 12. PostgreSQL na nuvem

O modo TLS vem da `DATABASE_URL`. Pela internet usa-se `sslmode=verify-full`, que valida o certificado. Na rede interna do Render o certificado é autoassinado e `verify-full` não funciona; ali usa-se `uselibpqcompat=true&sslmode=require`, pois o `pg` trata `require` sozinho como `verify-full`. O pool é pequeno, pois provedores limitam conexões. As transações funcionam também atrás de um pooler em modo transação, desde que não se usem recursos de sessão. Os testes automatizados usam só o PGlite e nunca `DATABASE_URL`, para não tocar em dados reais.

### 13. Comandos do operador

`user:create` e `user:reset-password` rodam no terminal com a `DATABASE_URL` do ambiente e mostram o servidor de destino antes de gravar. A redefinição troca o hash e revoga as sessões na mesma transação.

## Risks / Trade-offs

- [Um ataque distribuído por muitos IPs contorna as 6 tentativas por IP] → Argon2id e senha forte; contar só por email permitiria a qualquer um bloquear o dono da conta.
- [Enquanto `TRUSTED_PROXY_HOPS` for `0`, a contagem de login vale só por email e pode ser usada para bloquear o dono] → ajustar a variável após o primeiro deploy.
- [Contadores em memória zeram ao reiniciar e não são compartilhados entre instâncias] → suficiente com uma instância no Render; trocar o armazenamento se a aplicação for escalada.
- [Latência e queda da rede até o banco na nuvem] → a maioria das requisições não consulta o banco para autenticar; hospedar a aplicação na mesma região do banco.
- [Após sair ou redefinir a senha, um token de acesso copiado vale por até 15 minutos] → aceito em troca de não consultar o banco a cada requisição.
- [Resposta de renovação perdida faz o navegador reapresentar o token antigo] → a sessão é revogada e o usuário entra de novo.
- [Vazamento de `JWT_SECRET` permite forjar sessões] → mínimo de 32 bytes validado ao usar; trocar o segredo invalida os tokens de acesso emitidos.
- [Página nova sem `requireUser()`] → o proxy ainda bloqueia, e a regra fica nas instruções de IA.

## Migration Plan

1. Criar o banco no provedor e definir `DATABASE_URL`, `JWT_SECRET` e, conforme a hospedagem, `TRUSTED_PROXY_HOPS`.
2. Executar `npm run db:migrate`.
3. Criar o primeiro usuário com `npm run user:create`.
4. Publicar. No Render, `npm run db:migrate` vai no comando de pre-deploy, disponível em planos pagos; no gratuito, é executado manualmente antes do push.

Não há dados existentes. Para reverter, volta-se o código; as tabelas podem permanecer sem uso.
