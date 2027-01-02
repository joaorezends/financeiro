# user-auth Specification

## Purpose

Garante que somente usuários autenticados por email e senha acessem a aplicação e define como a sessão é criada, renovada e encerrada.

## Requirements

### Requirement: Acesso negado por padrão
O sistema SHALL exigir sessão válida em toda página e operação, exceto na tela de login e nos arquivos estáticos necessários para exibi-la.

#### Scenario: Visitante abre uma página protegida
- **WHEN** um visitante sem sessão abre a raiz ou qualquer outra página protegida
- **THEN** o sistema o redireciona para `/login` sem enviar conteúdo da página protegida

#### Scenario: Operação chamada diretamente sem sessão
- **WHEN** uma requisição sem sessão válida tenta executar uma operação protegida do servidor, sem passar pela interface
- **THEN** a operação não é executada e nenhum dado é retornado

#### Scenario: Token adulterado
- **WHEN** uma requisição traz um token de acesso com assinatura inválida e nenhum refresh token válido
- **THEN** o sistema a trata como requisição sem sessão

### Requirement: Login com email e senha
O sistema SHALL autenticar o usuário por email e senha e, em caso de sucesso, criar uma sessão e redirecioná-lo para a raiz. O email MUST ser comparado sem diferenciar maiúsculas de minúsculas e sem espaços nas extremidades.

#### Scenario: Credenciais corretas
- **WHEN** o usuário envia email e senha corretos
- **THEN** o sistema cria a sessão e o redireciona para `/`

#### Scenario: Email com outra grafia
- **WHEN** o usuário cadastrado como `ana@exemplo.com` envia ` Ana@Exemplo.com ` e a senha correta
- **THEN** o login é aceito

#### Scenario: Campos inválidos
- **WHEN** o usuário envia email em formato inválido ou senha vazia
- **THEN** o sistema indica o campo com problema e não cria sessão

#### Scenario: Usuário já autenticado abre o login
- **WHEN** um usuário com sessão válida abre `/login`
- **THEN** o sistema o redireciona para `/`

### Requirement: Falha de login sem revelar contas
O sistema MUST responder da mesma forma quando o email não existe e quando a senha está errada, sem diferença perceptível no tempo de resposta.

#### Scenario: Senha errada
- **WHEN** o usuário envia um email cadastrado com senha errada
- **THEN** o sistema exibe "Email ou senha inválidos" e não cria sessão

#### Scenario: Email não cadastrado
- **WHEN** o visitante envia um email não cadastrado
- **THEN** o sistema exibe a mesma mensagem, após realizar o mesmo trabalho de verificação de senha

### Requirement: Tokens protegidos no navegador
O sistema SHALL entregar os tokens somente em cookies `HttpOnly`, `SameSite=Lax` e, em produção, `Secure`. Os tokens MUST NOT aparecer em URL, corpo de resposta ou armazenamento acessível por JavaScript.

#### Scenario: Cookies após o login
- **WHEN** o login é concluído em produção
- **THEN** o token de acesso e o refresh token chegam em cookies com `HttpOnly`, `Secure` e `SameSite=Lax`

#### Scenario: Leitura por script
- **WHEN** um script da página lê `document.cookie`, `localStorage` e `sessionStorage`
- **THEN** nenhum dos tokens é encontrado

### Requirement: Renovação transparente da sessão
O token de acesso SHALL expirar em 15 minutos. Com um refresh token válido, o sistema SHALL renovar a sessão sem pedir novo login e sem interromper a requisição em andamento.

#### Scenario: Token de acesso expirado
- **WHEN** o usuário navega com token de acesso expirado e refresh token válido
- **THEN** a página solicitada é exibida e o navegador recebe um novo token de acesso e um novo refresh token

#### Scenario: Envio de formulário com token expirado
- **WHEN** o usuário envia um formulário com token de acesso expirado e refresh token válido
- **THEN** a operação é executada uma única vez, sem perda dos dados enviados

### Requirement: Duração máxima da sessão
A sessão SHALL terminar após 7 dias sem uso ou 30 dias após o login, o que ocorrer primeiro.

#### Scenario: Sessão sem uso
- **WHEN** o usuário volta depois de mais de 7 dias sem usar a aplicação
- **THEN** o sistema o redireciona para `/login`

#### Scenario: Limite absoluto
- **WHEN** passam 30 dias desde o login, mesmo com uso contínuo
- **THEN** a sessão não é mais renovada e o usuário precisa entrar novamente

### Requirement: Refresh token de uso único
Cada refresh token SHALL ser substituído ao ser usado. A reapresentação de um token já substituído MUST revogar toda a sessão a que ele pertence, exceto em requisições simultâneas dentro de 10 segundos da troca.

#### Scenario: Reutilização de token antigo
- **WHEN** um refresh token é apresentado mais de 10 segundos após ter sido substituído
- **THEN** o sistema revoga a sessão e nenhum refresh token dela volta a funcionar

#### Scenario: Requisições simultâneas
- **WHEN** duas abas enviam o mesmo refresh token ao mesmo tempo
- **THEN** ambas são atendidas, somente um novo refresh token é emitido e a sessão continua ativa

### Requirement: Encerramento da sessão
O sistema SHALL permitir que o usuário saia, revogando a sessão atual e removendo os cookies. Sessões em outros dispositivos MUST NOT ser afetadas.

#### Scenario: Usuário sai
- **WHEN** o usuário autenticado aciona "Sair"
- **THEN** os cookies são removidos, o refresh token deixa de funcionar e ele é levado para `/login`

### Requirement: Credenciais protegidas no banco
O sistema MUST armazenar a senha somente como hash próprio para senhas, com salt individual, e o refresh token somente como hash. Dois usuários MUST NOT ter o mesmo email.

#### Scenario: Conteúdo armazenado
- **WHEN** as tabelas de usuários e de refresh tokens são consultadas
- **THEN** não há senha nem refresh token em formato utilizável

#### Scenario: Email repetido
- **WHEN** se tenta criar um usuário com email já cadastrado, ainda que com outra grafia de maiúsculas
- **THEN** a criação é recusada

### Requirement: Criação de usuário pelo operador
O sistema SHALL oferecer um comando de terminal para criar usuário com email e senha. A aplicação web MUST NOT oferecer cadastro. A senha MUST ter entre 8 e 128 caracteres.

#### Scenario: Usuário criado
- **WHEN** o operador executa o comando e informa email e senha válidos
- **THEN** o usuário é criado e consegue entrar, e a senha não aparece na tela nem no histórico do terminal

#### Scenario: Senha curta
- **WHEN** o operador informa uma senha com menos de 8 caracteres
- **THEN** o comando recusa e explica o motivo

### Requirement: Redefinição de senha pelo operador
O sistema SHALL oferecer um comando de terminal para definir nova senha para um usuário existente, com as mesmas regras de tamanho da criação. A redefinição MUST revogar todas as sessões do usuário.

#### Scenario: Senha redefinida
- **WHEN** o operador informa um email cadastrado e uma nova senha válida
- **THEN** a nova senha passa a funcionar, a anterior deixa de funcionar e nenhuma sessão anterior pode ser renovada

#### Scenario: Email não cadastrado
- **WHEN** o operador informa um email não cadastrado
- **THEN** o comando avisa que o usuário não existe e não altera nada
