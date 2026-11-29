# Documentação de Arquitetura — Vacina Alagoas

**Projeto Integrador IV – B**  
**Revisão:** 29/11/2026  
**Escopo:** consulta pública de pontos de vacinação, autenticação administrativa, CRUD de vacinas e gerenciamento de vínculos com unidades de saúde.

## 1. Contexto e objetivos

O **Vacina Alagoas** é um sistema web acadêmico que reúne municípios, pontos de vacinação e referências documentais, permitindo consultas pelo público e manutenção controlada de dados por um administrador.

O problema abordado é a dispersão de informações sobre locais de vacinação. A solução propõe consulta centralizada por município e administração de um catálogo de vacinas com vínculos documentados às unidades. **Não há acesso a estoque em tempo real nem integração com agendamento ou prontuário.** O projeto não é uma fonte oficial de atendimento.

## 2. Requisitos funcionais

| Código | Requisito |
|---|---|
| RF01 | Listar municípios cadastrados. |
| RF02 | Consultar um município pelo ID. |
| RF03 | Consultar pontos de vacinação vinculados a um município. |
| RF04 | Pesquisar municípios e filtrar unidades na interface pública. |
| RF05 | Mostrar endereço, contato, horário, fonte e data quando disponíveis. |
| RF06 | Mostrar vacinas vinculadas às unidades, sem inferir estoque. |
| RF07 | Autenticar administradores e encerrar sessões. |
| RF08 | Permitir listar, cadastrar, editar e excluir vacinas pelo painel. |
| RF09 | Impedir exclusão de vacina que ainda possua vínculo. |
| RF10 | Permitir cadastrar, consultar, editar e remover vínculos vacina/unidade. |
| RF11 | Exigir fonte HTTPS e data de conferência nos vínculos. |
| RF12 | Exibir indicadores administrativos de municípios, unidades e vacinas. |
| RF13 | Responder a erros de validação e autorização por HTTP/JSON. |
| RF14 | Disponibilizar Swagger para consulta das operações documentadas. |

## 3. Requisitos não funcionais

- **RNF01 — Manutenibilidade:** arquitetura em camadas, módulos organizados por responsabilidade.
- **RNF02 — Interoperabilidade:** API REST com requisições HTTP e respostas JSON.
- **RNF03 — Persistência:** PostgreSQL com integridade referencial entre tabelas.
- **RNF04 — Segurança de entrada:** validação de IDs, payloads, URLs e datas; SQL parametrizado.
- **RNF05 — Controle de acesso:** operações administrativas exigem sessão autenticada.
- **RNF06 — Proteção de credenciais:** hash de senha com `scrypt`, salt e segredos fora do frontend.
- **RNF07 — Usabilidade:** interfaces responsivas e mensagens para operações e erros.
- **RNF08 — Testabilidade:** Jest/Supertest e verificações locais com o PostgreSQL real.
- **RNF09 — Rastreabilidade de dados:** origem e data de conferência em unidades e vínculos.
- **RNF10 — Confiabilidade informacional:** apresentar explicitamente que vínculo documentado não representa disponibilidade atual.

## 4. Arquitetura adotada

A aplicação utiliza um **monólito modular em camadas**, não microserviços independentes:

```text
Navegador
├── Área pública: /                  (HTML/CSS/JS)
└── Painel administrativo: /admin    (HTML/CSS/JS)
          |
          | HTTP + Fetch API + cookie de sessão no /admin
          v
Express — src/app.js
          |
          v
Routes + Middlewares (validação e autenticação)
          |
          v
Controllers (entrada/saída HTTP)
          |
          v
Services (regras de negócio)
          |
          v
Repositories (SQL parametrizado)
          |
          v
PostgreSQL — vaccination_alagoas
          ^
          |
DBeaver (cliente de administração, separado do backend)
```

Essa escolha facilita a compreensão acadêmica do fluxo cliente-servidor e o isolamento de regras de negócio. O DBeaver **não recebe requisições do site**: tanto ele quanto a API acessam diretamente o PostgreSQL.

## 5. Responsabilidade das camadas

### 5.1. Rotas (`src/routes/`)

Encaminham URLs aos Controllers e conectam middlewares. Os módulos são:

- `cityRoutes.js`: consultas de municípios.
- `vaccinationRoutes.js`: consultas de pontos de vacinação.
- `adminAuthRoutes.js`: login, consulta de sessão e logout.
- `adminVaccineRoutes.js`: CRUD de vacinas.
- `adminVaccinationLinkRoutes.js`: vínculos vacina/unidade.

### 5.2. Controllers (`src/controllers/`)

Interpretam parâmetros HTTP, delegam aos Services e constroem respostas JSON. Exemplos administrativos: `adminAuthController.js`, `adminVaccineController.js` e `adminVaccinationLinkController.js`. SQL não deve ser executado diretamente no Controller.

### 5.3. Services (`src/services/`)

Aplicam as regras de negócio:

- Verificação de existência de municípios e unidades.
- Validação de nomes, descrições e IDs positivos de vacinas.
- Impedimento de exclusão de vacina vinculada.
- Prevenção de vínculos duplicados.
- Exigência de endereço HTTPS e data válida de conferência nos vínculos; datas futuras são rejeitadas.
- Autenticação e gestão do prazo de validade das sessões.

### 5.4. Repositories (`src/repositories/`)

Concentram o SQL de leitura e alteração, usando `pg` e parâmetros `$1`, `$2` etc., sem interpolar dados externos na consulta. Abrangem cidades, pontos, vacinas, autenticação e vínculos.

### 5.5. Middlewares (`src/middlewares/`)

- `validateId.js`: valida identificadores de rotas públicas.
- `requireAdmin.js`: verifica o cookie e a sessão administrativa.
- `adminWriteGuard.js`: verifica origem, cabeçalho customizado e conteúdo JSON nas alterações.
- `notFound.js` e `errorHandler.js`: tratam rotas inexistentes e erros.

### 5.6. Frontend (`public/`)

A área pública usa `public/index.html`, `public/css/style.css` e `public/js/app.js`. O painel usa `public/admin/index.html`, `public/admin/admin.css` e `public/admin/admin.js`. As interfaces consomem a API por `fetch`; não há conexão SQL direta no navegador.

## 6. Endpoints implementados

| Método | Rota | Área | Descrição |
|---|---|---|---|
| GET | `/cities` | Pública | Listar municípios |
| GET | `/cities/:id` | Pública | Consultar município |
| GET | `/vaccination-points/:cityId` | Pública | Listar unidades do município |
| POST | `/admin/auth/login` | Autenticação | Iniciar sessão |
| GET | `/admin/auth/me` | Administrativa | Consultar usuário autenticado |
| POST | `/admin/auth/logout` | Autenticação | Encerrar sessão |
| GET | `/admin/vaccines` | Administrativa | Listar catálogo |
| GET | `/admin/vaccines/:id` | Administrativa | Consultar vacina |
| POST | `/admin/vaccines` | Administrativa | Cadastrar vacina |
| PUT | `/admin/vaccines/:id` | Administrativa | Editar vacina |
| DELETE | `/admin/vaccines/:id` | Administrativa | Excluir vacina sem vínculos |
| GET | `/admin/vaccination-links` | Administrativa | Listar associações |
| POST | `/admin/vaccination-links` | Administrativa | Criar associação |
| PUT | `/admin/vaccination-links/:pointId/:vaccineId` | Administrativa | Editar fonte/data |
| DELETE | `/admin/vaccination-links/:pointId/:vaccineId` | Administrativa | Remover associação |

O corpo de resposta segue o padrão:

```json
{"success": true, "data": []}
```

ou, em caso de erro:

```json
{"success": false, "message": "Descrição do erro."}
```

As respostas podem utilizar HTTP **200/201, 400, 401, 403, 404, 409, 415, 429 e 500**, conforme o caso. Os endpoints administrativos são protegidos no **backend**; esconder botões no HTML não constitui autenticação.

## 7. Fluxos principais

### 7.1. Consultar unidades de uma cidade

1. Usuário seleciona o município no site público.
2. Frontend executa `GET /vaccination-points/:cityId`.
3. Route e Service validam o identificador e a existência da cidade.
4. Repository consulta `vaccination_points` e as possíveis associações com `vaccines`.
5. Controller retorna JSON; frontend mostra os registros.
6. Se não houver vacina associada, a interface deve informar **ausência de informação cadastrada**, nunca falta de estoque.

### 7.2. Autenticar administrador

1. Usuário acessa `/admin` e informa credenciais no formulário.
2. Backend consulta `admin_users` e compara a senha com o hash `scrypt`.
3. Se válida, gera token aleatório; armazena **o hash SHA-256 do token** em `admin_sessions` com prazo de oito horas.
4. Navegador recebe cookie de sessão `HttpOnly`, `SameSite=Strict`, com caminho `/admin`.
5. Middleware `requireAdmin` valida a sessão para requisições subsequentes.
6. Logout exclui a sessão do banco e limpa o cookie.

### 7.3. Cadastrar ou editar vacina

1. Administrador autenticado usa o formulário do painel.
2. Frontend envia JSON para `/admin/vaccines` ou `/admin/vaccines/:id`, com o cabeçalho `X-Vacina-Admin: 1`.
3. Backend valida sessão, origem, tipo de conteúdo e campos.
4. Repository grava o registro em `vaccines`.
5. Painel atualiza a listagem após sucesso.
6. Exclusão é recusada se houver associação com unidade.

### 7.4. Associar vacina a uma unidade

1. Administrador escolhe cidade, ponto e vacina já cadastrados.
2. Informa URL HTTPS de fonte e data em formato `AAAA-MM-DD`.
3. API verifica identificadores, fonte, data, existência de registros e duplicidade.
4. Repository cria ou atualiza o registro de `vaccination_point_vaccines`.
5. A área pública pode exibir o nome da vacina entre as associações daquela unidade.

**Não há verificação automática do conteúdo das fontes externas**: é responsabilidade de quem cadastra confirmar que a publicação realmente documenta a associação pretendida.

## 8. Modelagem de dados

```text
cities (1) ────── (N) vaccination_points
                           |
                           | (1:N)
                           v
                 vaccination_point_vaccines
                           ^
                           | (N:1)
                       vaccines

admin_users (1) ── (N) admin_sessions
```

| Tabela | Campos principais e função |
|---|---|
| `cities` | Identificador, nome, UF, código IBGE, fonte e data |
| `vaccination_points` | Cidade, nome da unidade, endereço, bairro, contato, horário, fonte e data |
| `vaccines` | Nome e descrição das vacinas |
| `vaccination_point_vaccines` | `vaccination_point_id`, `vaccine_id`, `source_url`, `verified_at` |
| `admin_users` | Usuário, hash de senha, status e datas de controle |
| `admin_sessions` | Hash do token, administrador responsável e data de expiração |

O vínculo entre pontos e vacinas é uma relação **muitos-para-muitos**. Há índice exclusivo por nome normalizado para evitar duplicidades de vacinas que diferem só em maiúsculas/minúsculas.

## 9. Dados iniciais e importação do calendário

A base inicial foi montada com **3 municípios e 7 pontos**: Maceió (3), Arapiraca (2), Porto Calvo (2). O script `database/seed_vaccination_points.sql` registra URLs de fonte e a data de conferência documental **25/11/2026**. O cadastro e as IDs podem variar em instalações posteriores.

O catálogo de vacinas foi importado em lote a partir de um arquivo SQL com **22 entradas de tipos/apresentações** referenciadas ao Calendário Nacional de Vacinação de 2026 do Ministério da Saúde:

- **Fonte:** https://www.gov.br/saude/pt-br/vacinacao/calendario
- **Arquivo:** `database/seed_vacinas_calendario_2026.sql`
- **Proteção contra duplicações:** o script ignora nomes já presentes.
- **Limitação:** não importa o calendário por idades, doses, histórico individual, estoques ou relações automáticas com unidades.

Um nome no catálogo não significa que uma unidade ofereça a vacina. Um vínculo documentado não prova disponibilidade atual de doses.

## 10. Estratégia de testes e validação

Os testes usam **Jest + Supertest**, com simulações onde apropriado, cobrindo consultas públicas, autenticação, CRUD, páginas e gerenciamento de vínculos.

- Resultado de terminal diretamente compartilhado: **50 testes aprovados em 6 suítes**, após a implementação do CRUD visual.
- Módulo de vínculos acrescentou **19 cenários** de testes ao pacote anterior.
- O desenvolvedor confirmou o funcionamento das funcionalidades e a execução de seus testes locais; a contagem final depende da versão instalada.

Para verificar a instalação atual:

```powershell
npm.cmd test
```

Também houve verificações manuais dos fluxos no navegador e acesso ao PostgreSQL real, importante porque testes com mocks não verificam a conexão real com o banco.

## 11. Segurança e limitações

**Medidas implementadas:** senhas com scrypt, sessões com token aleatório e hash no banco, cookie `HttpOnly`/`SameSite=Strict`, autenticação obrigatória nos endpoints administrativos, verificação de origem e cabeçalho de escrita, validações e queries parametrizadas.

**Limitações:** o limitador de tentativas é básico e local ao processo; não há auditoria completa de mudanças administrativas, sincronização com bases oficiais, confirmação automática de fontes, consulta de doses em tempo real ou auditoria externa de segurança. O cookie marcado como `Secure` requer implantação com HTTPS adequado. Para produção, são necessárias revisão abrangente de CSRF, controle operacional de contas, proteção de credenciais, HTTPS, logs e manutenção contínua.

**Qualidade dos dados:** ausência de vínculo não significa falta de vacina; fonte publicada não garante oferta permanente; fonte e data requerem revalidação; registros não cobrem todos os municípios e unidades do estado.

## 12. Documentação e melhorias opcionais

- O Swagger em `/api-docs/` foi originalmente desenvolvido para os três endpoints públicos; ampliar a especificação para cobrir todas as rotas administrativas é uma melhoria documental.
- Realizar revisão de acessibilidade conforme WCAG; o layout responsivo, por si só, não comprova conformidade.
- Manter backups regulares do PostgreSQL, com testes de restauração.
- Criar histórico de alterações (auditoria) e procedimento de revisão periódica das fontes.
- Expandir municípios e pontos apenas com dados verificáveis.
- Preparar hospedagem e segurança antes de qualquer implantação pública.

## 13. Conclusão

O Vacina Alagoas demonstra integração entre interface web, API REST, autenticação, CRUD, persistência relacional e testes automatizados. A arquitetura em camadas permite evoluir as funcionalidades de consulta para administração sem misturar SQL, regras de negócio e interface.

O projeto foi validado localmente pelo desenvolvedor. Seu uso público, contudo, exige atenção especial à segurança operacional e à qualidade dos dados de saúde: **informação de vacina cadastrada ou associada não equivale a disponibilidade em tempo real**.
