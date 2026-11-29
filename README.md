# Vacina Alagoas — Consulta de pontos de vacinação e gerenciamento de vacinas

**Projeto Integrador IV – B**  
**Documentação atualizada em:** 29/11/2026  
**Situação:** aplicação funcional em ambiente local, com painel administrativo, CRUD de vacinas e gerenciamento de vínculos vacina/unidade.

## 1. Sobre o projeto

O **Vacina Alagoas** é uma aplicação web acadêmica para consultar municípios de Alagoas, localizar pontos de vacinação cadastrados e apresentar informações documentadas sobre vacinas associadas às unidades. O sistema possui duas áreas:

- **Pública (`/`):** consulta de municípios, unidades e informações disponíveis.
- **Administrativa (`/admin`):** login, painel de indicadores, CRUD de vacinas e gerenciamento de vínculos entre vacinas e unidades, incluindo fonte e data de verificação.

A solução usa **HTML/CSS/JavaScript + Fetch API**, **Node.js/Express**, **PostgreSQL** e arquitetura em camadas (*Routes → Controllers → Services → Repositories*). O DBeaver é utilizado para administrar o PostgreSQL, mas **não é uma dependência em execução do site**: o backend consulta diretamente o banco.

> **Aviso de saúde pública:** projeto independente e acadêmico, sem vínculo oficial com órgãos de saúde. Vacina cadastrada no catálogo ou associada a uma unidade **não significa dose disponível em estoque**, atendimento garantido ou elegibilidade confirmada. Antes de se deslocar, consulte a unidade ou a Secretaria Municipal de Saúde. O sistema **não informa disponibilidade em tempo real** nem realiza agendamentos.

## 2. Funcionalidades implementadas

### Área pública

- Listagem e pesquisa de municípios cadastrados.
- Consulta dos pontos de vacinação por município, com filtros na interface.
- Exibição de endereço, bairro, telefone, horário, fonte e data de conferência, conforme os dados disponíveis.
- Exibição das vacinas **associadas no banco** a cada ponto; ausência de associação é apresentada como informação não cadastrada, e **não** como falta de vacina na unidade.
- Layout responsivo e tratamento de estados de carregamento, lista vazia e falha de consulta.

### Área administrativa

- Login por usuário e senha; logout e consulta da sessão autenticada.
- Senhas armazenadas com **scrypt e salt**, sem salvar a senha original.
- Sessões armazenadas no PostgreSQL com **hash do token**, prazo de oito horas e cookie `HttpOnly`/`SameSite=Strict`.
- CRUD de vacinas: listar, consultar por ID, cadastrar, editar e excluir.
- Bloqueio de exclusão de vacina que ainda está vinculada a uma unidade.
- Gerenciamento dos vínculos vacina/unidade: cadastrar, listar, editar fonte/data e remover associação.
- Registro obrigatório de **fonte HTTPS** e **data da conferência** para os vínculos.
- Dashboard com contagens de municípios, unidades, vacinas cadastradas e vacinas vinculadas, conforme a consulta feita à API.
- Rotas administrativas protegidas por autenticação e verificações adicionais para requisições de alteração.

## 3. Tecnologias

| Camada | Tecnologias |
|---|---|
| Frontend | HTML5, CSS3, JavaScript, Fetch API |
| Backend | Node.js, Express, `pg`, `dotenv`, `cors` |
| Banco de dados | PostgreSQL 18 (ambiente de desenvolvimento) |
| Administração do banco | DBeaver (ferramenta opcional) |
| Autenticação | `crypto.scrypt` e `crypto.randomBytes` do Node.js; sessões no PostgreSQL |
| Documentação da API | `swagger-jsdoc`, `swagger-ui-express`, OpenAPI |
| Testes | Jest e Supertest |

## 4. Estrutura de pastas

```text
projeto-vacinacao/
├── database/
│   ├── schema.sql
│   ├── seed.sql
│   ├── seed_vaccination_points.sql
│   ├── admin_schema.sql
│   ├── admin_sessions.sql
│   ├── admin_vaccines_index.sql
│   ├── VERIFICAR_ESTRUTURA_VINCULOS.sql
│   └── seed_vacinas_calendario_2026.sql
├── public/
│   ├── index.html
│   ├── css/style.css
│   ├── js/app.js
│   └── admin/
│       ├── index.html
│       ├── admin.css
│       └── admin.js
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/database.js
│   ├── routes/
│   │   ├── cityRoutes.js
│   │   ├── vaccinationRoutes.js
│   │   ├── adminAuthRoutes.js
│   │   ├── adminVaccineRoutes.js
│   │   └── adminVaccinationLinkRoutes.js
│   ├── controllers/
│   ├── services/
│   ├── repositories/
│   ├── middlewares/
│   ├── errors/AppError.js
│   └── docs/swagger.js
├── scripts/
│   ├── createAdmin.js
│   └── checkDatabase.js
├── tests/
│   ├── cities.test.js
│   ├── vaccinationPoints.test.js
│   ├── adminAuth.test.js
│   ├── adminPage.test.js
│   ├── adminVaccines.test.js
│   ├── adminCrudPage.test.js
│   ├── adminVaccinationLinks.test.js
│   └── adminLinksPage.test.js
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── README.md
└── DOCUMENTACAO_ARQUITETURA.md
```

A árvore apresenta os **arquivos principais** da versão desenvolvida. Scripts auxiliares de verificação e backups podem estar presentes localmente. O arquivo `seed_vacinas_calendario_2026.sql` deve ser mantido em `database/` para reproduzir a importação feita no DBeaver.

## 5. Requisitos e configuração

- Node.js e npm (projeto desenvolvido com Node.js 26).
- PostgreSQL em execução (desenvolvimento com PostgreSQL 18).
- Um terminal PowerShell; VS Code e DBeaver são recomendados.

No diretório do projeto, instale as dependências:

```powershell
cd "C:\Users\edson\Documents\projeto-vacinacao"
npm.cmd ci
```

Configure `.env` conforme `.env.example`, sem publicar credenciais:

```env
NODE_ENV=development
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=vaccination_alagoas
DB_USER=postgres
DB_PASSWORD=SUA_SENHA_LOCAL
CORS_ORIGIN=http://localhost:3000
```

**Se o `.env` já está funcionando, não o substitua.** Nunca envie o `.env`, senhas, cookies de sessão ou tokens ao repositório.

## 6. Banco de dados: criação e importação inicial

> **Não execute esta seção no banco que já está funcionando.** Ela existe para orientar uma **instalação nova** ou recuperação controlada, com backup prévio.

No DBeaver, conecte-se ao PostgreSQL e crie o banco `vaccination_alagoas` caso ele ainda não exista. Em seguida, conecte o Editor SQL **a esse banco** e execute, na ordem:

1. `database/schema.sql` — tabelas `cities`, `vaccination_points`, `vaccines` e `vaccination_point_vaccines`.
2. `database/seed.sql` — municípios iniciais.
3. `database/seed_vaccination_points.sql` — unidades iniciais.
4. `database/admin_schema.sql` — tabela `admin_users`.
5. `database/admin_sessions.sql` — tabela `admin_sessions`.
6. `database/admin_vaccines_index.sql` — índice que evita nomes repetidos no catálogo, sem diferenciar maiúsculas/minúsculas.
7. `database/seed_vacinas_calendario_2026.sql` — importação do catálogo de vacinas, se desejada.

No Editor SQL do DBeaver, cole o **conteúdo** do arquivo, não apenas seu nome, e use **Alt + X** para executar o script completo. Não cole SQL diretamente no PowerShell.

**Importação do calendário:** o arquivo de 2026 contém **22 entradas de tipos/apresentações de vacinas**, com referência ao [Calendário Nacional de Vacinação do Ministério da Saúde](https://www.gov.br/saude/pt-br/vacinacao/calendario). A importação evita duplicar nomes já existentes. Isso significa que o **total final** no catálogo pode ser diferente de 22 se havia registros anteriores; a importação não cria um calendário de doses por idade.

### Criar a primeira conta administrativa

Com o banco e a configuração `.env` prontos, execute em um terminal interativo:

```powershell
node scripts/createAdmin.js gestor
```

O comando solicita a senha de forma interativa. Utilize uma senha forte e exclusiva; não a escreva no código ou em instruções SQL. O script impede nome de administrador duplicado.

### Conferir tabelas e volumes no DBeaver

```sql
SELECT (SELECT COUNT(*) FROM public.cities) AS municipios,
       (SELECT COUNT(*) FROM public.vaccination_points) AS pontos,
       (SELECT COUNT(*) FROM public.vaccines) AS vacinas_catalogo,
       (SELECT COUNT(*) FROM public.vaccination_point_vaccines) AS vinculos;
```

Os dados iniciais incluem **3 municípios** e **7 pontos** (Maceió: 3; Arapiraca: 2; Porto Calvo: 2). Os totais podem mudar após novas operações no painel. **Os IDs não são fixos** entre instalações.

## 7. Iniciar a aplicação

```powershell
npm.cmd run dev
```

Ou, sem modo de desenvolvimento:

```powershell
npm.cmd start
```

| Endereço local | Uso |
|---|---|
| `http://localhost:3000/` | Consulta pública |
| `http://localhost:3000/admin` | Login e gerenciamento administrativo |
| `http://localhost:3000/api-docs/` | Swagger/OpenAPI (escopo documentado no projeto) |
| `http://localhost:3000/cities` | Exemplo de endpoint público |

O acesso pelo celular na mesma rede pode ser feito com o IPv4 do computador, mas **não use credenciais administrativas por HTTP em redes não confiáveis**. O projeto foi validado como aplicação local; isso não equivale a uma publicação segura na internet.

## 8. Endpoints REST

### Consultas públicas

| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/cities` | Lista municípios |
| GET | `/cities/:id` | Detalhes de um município |
| GET | `/vaccination-points/:cityId` | Unidades do município, com nomes das vacinas associadas quando houver |

### Autenticação administrativa

| Método | Endpoint | Descrição |
|---|---|---|
| POST | `/admin/auth/login` | Autentica usuário e inicia sessão |
| GET | `/admin/auth/me` | Consulta o usuário autenticado |
| POST | `/admin/auth/logout` | Encerra a sessão |

### CRUD de vacinas (autenticação obrigatória)

| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/admin/vaccines` | Lista vacinas |
| GET | `/admin/vaccines/:id` | Consulta vacina por ID |
| POST | `/admin/vaccines` | Cadastra vacina |
| PUT | `/admin/vaccines/:id` | Edita vacina |
| DELETE | `/admin/vaccines/:id` | Exclui vacina sem vínculos |

### Associação vacina/unidade (autenticação obrigatória)

| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/admin/vaccination-links` | Lista vínculos cadastrados |
| POST | `/admin/vaccination-links` | Cadastra vínculo, com fonte e data |
| PUT | `/admin/vaccination-links/:pointId/:vaccineId` | Edita fonte e data do vínculo |
| DELETE | `/admin/vaccination-links/:pointId/:vaccineId` | Remove vínculo |

O corpo utilizado no cadastro de um vínculo é:

```json
{
  "pointId": 1,
  "vaccineId": 1,
  "sourceUrl": "https://exemplo.gov.br/publicacao-oficial",
  "verifiedAt": "2026-11-29"
}
```

**Exemplo ilustrativo:** os IDs e a URL acima **não representam uma associação verificada**. Para cadastrar dados reais, substitua-os por registros existentes e uma fonte oficial que sustente o vínculo.

A API usa respostas como `{"success": true, "data": ...}` em caso de sucesso e `{"success": false, "message": "..."}` em erros. Os principais status incluem **200, 201, 400, 401, 403, 404, 409, 415, 429 e 500**, conforme a operação.

**Segurança das alterações:** rotas de escrita exigem sessão válida, cabeçalho `X-Vacina-Admin: 1`, origem permitida e JSON nos métodos POST/PUT. O painel adiciona esses requisitos automaticamente. Chamadas diretas à API devem respeitá-los.

**Swagger:** a documentação original cobre os endpoints públicos de consulta. A existência dos endpoints administrativos nesta versão não significa que todos já tenham descrições OpenAPI completas.

## 9. Modelagem do PostgreSQL

| Tabela | Responsabilidade |
|---|---|
| `cities` | Municípios, código IBGE e referências |
| `vaccination_points` | Unidades, localização, contatos e fontes |
| `vaccines` | Catálogo com nome e descrição das vacinas |
| `vaccination_point_vaccines` | Vínculo de unidade e vacina com fonte e data de conferência |
| `admin_users` | Usuários administrativos e hashes de senha |
| `admin_sessions` | Hashes de tokens de sessão e expiração |

As relações principais são `cities (1:N) vaccination_points` e `vaccination_points (N:N) vaccines` por meio da tabela de vínculos.

**Cuidado com o significado dos dados:** a importação do catálogo é diferente do registro de oferta em uma unidade; e uma oferta documentada **não prova estoque atual**.

## 10. Testes e validação

Execute:

```powershell
npm.cmd test
```

Durante a evolução, o resultado compartilhado no terminal confirmou **50 testes aprovados em 6 suítes** para o sistema até o CRUD visual. O módulo posterior de associação adicionou **19 testes** (backend e página); seu funcionamento foi confirmado pelo desenvolvedor após a instalação. Para saber a contagem **exata da instalação atual**, execute novamente `npm.cmd test`.

Testes e verificações incluem consultas HTTP, autenticação, permissões, erros, CRUD, interface administrativa e vínculos. Os testes Jest empregam simulações de banco em cenários apropriados; **a execução bem-sucedida dos testes automatizados não substitui a verificação com o PostgreSQL real**, que também foi realizada no desenvolvimento.

Verificações adicionais:

```powershell
node scripts/checkDatabase.js
```

No navegador, confira a página pública, `/admin`, o login/logout, o cadastro/edição/exclusão de vacinas e a criação/edição/remoção dos vínculos.

## 11. Fontes e limitações

- A base inicial contém **Maceió, Arapiraca e Porto Calvo**, com sete pontos ao todo, não todas as unidades do estado.
- Os pontos iniciais foram cadastrados a partir de fontes públicas em `seed_vaccination_points.sql`, conferidas documentalmente em **25/11/2026**. Essa data **não** garante que a informação esteja atualizada hoje.
- O catálogo foi importado do calendário público de 2026, **sem** esquema de idades, doses ou elegibilidade individual.
- Um vínculo vacina/unidade exige fonte HTTPS e data, mas o sistema **não verifica automaticamente a autenticidade ou atualidade da publicação**. O administrador deve conferir se o conteúdo sustenta o registro.
- Horários e contatos ausentes ou não confirmados devem permanecer sem informação; não substitua por dados fictícios na área pública.
- O sistema não consulta estoque, não agenda atendimentos e não substitui orientações oficiais.
- Não há auditoria completa de alterações administrativas nem garantia de segurança para hospedagem pública sem revisão adicional.

## 12. Segurança, publicação e boas práticas

- Mantenha `.env`, senhas, cookies, tokens e backups com dados sensíveis fora do Git.
- Utilize autenticação para todas as alterações e valide os dados no backend.
- Faça backups periódicos do banco; teste a restauração antes de depender deles.
- Antes de publicar na internet, implemente **HTTPS**, configuração de cookies apropriada ao ambiente, proteção robusta contra tentativas de login, revisão de CSRF, logs/auditoria e atualizações de dependências.
- Revalide periodicamente as fontes oficiais e informe datas de conferência ao usuário.

## 13. Documentação complementar

Consulte [DOCUMENTACAO_ARQUITETURA.md](DOCUMENTACAO_ARQUITETURA.md) para detalhes sobre camadas, fluxos, autenticação, modelagem e decisões técnicas.
#   V a c i n a s - A l a g o a s  
 #   V a c i n a s - A l a g o a s  
 #   V a c i n a s - A l a g o a s  
 #   V a c i n a s - A l a g o a s  
 #   V a c i n a s - A l a g o a s  
 