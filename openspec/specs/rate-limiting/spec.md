# rate-limiting Specification

## Purpose

Limita o volume de requisições que cada cliente pode fazer à aplicação, para conter abuso sem atrapalhar o uso normal.

## Requirements

### Requirement: Limite de requisições em toda a aplicação
O sistema SHALL limitar as requisições a páginas e operações em janelas de 1 minuto: 300 por sessão autenticada e 60 por endereço IP para quem não tem sessão. Arquivos estáticos MUST NOT contar.

#### Scenario: Uso dentro do limite
- **WHEN** um cliente faz requisições abaixo do limite
- **THEN** todas são atendidas normalmente

#### Scenario: Visitante excede o limite
- **WHEN** um IP sem sessão faz a 61ª requisição dentro da mesma janela
- **THEN** o sistema a recusa sem executar a operação nem consultar o banco

#### Scenario: Sessão excede o limite
- **WHEN** uma sessão autenticada faz a 301ª requisição dentro da mesma janela
- **THEN** o sistema a recusa sem executar a operação

#### Scenario: Janela seguinte
- **WHEN** a janela em que o limite foi excedido termina
- **THEN** o cliente volta a ser atendido

### Requirement: Limite de tentativas de login
O sistema SHALL aceitar no máximo 6 tentativas de login sem sucesso em 15 minutos para a mesma combinação de email e endereço IP. Um login bem-sucedido MUST zerar a contagem. O bloqueio MUST ser igual para emails cadastrados e não cadastrados.

#### Scenario: Tentativas esgotadas
- **WHEN** ocorre a 7ª tentativa dentro de 15 minutos após 6 falhas, mesmo com a senha correta
- **THEN** o login é recusado sem verificar a senha e a tela informa quanto tempo aguardar

#### Scenario: Fim do bloqueio
- **WHEN** passam 15 minutos da primeira falha
- **THEN** o usuário pode tentar novamente

#### Scenario: Login antes do limite
- **WHEN** o usuário erra a senha algumas vezes e acerta antes de esgotar as tentativas
- **THEN** ele entra e a contagem volta a zero

### Requirement: Resposta de limite excedido
Ao recusar por excesso de requisições, o sistema SHALL responder com status 429 e o cabeçalho `Retry-After` em segundos. A tela de login SHALL informar que houve requisições demais e que é preciso aguardar.

#### Scenario: Requisição recusada
- **WHEN** uma requisição excede o limite
- **THEN** a resposta tem status 429 e `Retry-After` com o tempo restante da janela

#### Scenario: Envio do login recusado
- **WHEN** o envio do formulário de login excede o limite
- **THEN** a tela continua utilizável e exibe a mensagem para aguardar

### Requirement: Limites independentes por cliente
O consumo de um cliente MUST NOT reduzir o limite de outro. O endereço IP MUST vir de fonte confiável; um valor informado pelo próprio cliente MUST NOT permitir contornar o limite.

#### Scenario: Visitante abusivo e usuário autenticado
- **WHEN** um visitante sem sessão esgota o próprio limite
- **THEN** os usuários autenticados continuam sendo atendidos

#### Scenario: Cabeçalho de IP forjado
- **WHEN** um visitante varia o cabeçalho de IP a cada requisição
- **THEN** as requisições continuam contando para o mesmo limite
