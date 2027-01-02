# user-roles Specification

## Purpose

Distingue administradores de usuários comuns, para que cadastros compartilhados por toda a aplicação só sejam alterados por quem tem essa responsabilidade.

## Requirements

### Requirement: Papel do usuário
Todo usuário SHALL ter exatamente um papel: comum ou administrador. Usuários já existentes e recém-criados MUST ser comuns até que o operador os promova.

#### Scenario: Usuário recém-criado
- **WHEN** o operador cria um usuário
- **THEN** ele é comum e não acessa áreas de administrador

#### Scenario: Usuário anterior à mudança
- **WHEN** um usuário criado antes da existência de papéis entra na aplicação
- **THEN** ele continua entrando normalmente, como usuário comum

### Requirement: Definição de papel pelo operador
O sistema SHALL oferecer um comando de terminal para definir o papel de um usuário existente. A aplicação web MUST NOT permitir alterar papéis.

#### Scenario: Promoção
- **WHEN** o operador define como administrador um email cadastrado
- **THEN** o usuário passa a acessar as áreas de administrador

#### Scenario: Email não cadastrado
- **WHEN** o operador informa um email não cadastrado
- **THEN** o comando avisa que o usuário não existe e não altera nada

#### Scenario: Papel inválido
- **WHEN** o operador informa um papel diferente dos existentes
- **THEN** o comando recusa e mostra as opções

### Requirement: Áreas restritas a administradores
O sistema SHALL verificar o papel no servidor a cada página e operação restrita. Para o usuário comum, a página MUST parecer inexistente e a operação MUST NOT ser executada.

#### Scenario: Usuário comum abre uma página restrita
- **WHEN** um usuário comum abre o endereço de uma página de administrador
- **THEN** o sistema responde como página não encontrada, sem revelar o conteúdo

#### Scenario: Usuário comum chama a operação diretamente
- **WHEN** um usuário comum envia uma requisição a uma operação de administrador, sem passar pela interface
- **THEN** a operação não é executada

#### Scenario: Administrador rebaixado
- **WHEN** o operador torna comum um administrador com sessão aberta
- **THEN** a próxima página ou operação restrita já é negada, sem novo login
