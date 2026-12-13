# ECOT11A – Sistema de Gestão de Estoque da Construtora

Sistema web para controle de estoque de materiais de obra, com três perfis de acesso (RBAC): **Almoxarifado**, **Engenharia** e **Administrativo**.

O repositório tem duas partes:
1. **Protótipo HTML** (`docs/prototipo.html`): abre direto no navegador, sem instalar nada.
2. **Sistema completo** (`backend/` + `frontend/`): API NestJS, banco PostgreSQL e interface React.

## Protótipo HTML (demonstração rápida)

Basta abrir o arquivo `docs/prototipo.html` no navegador (clique duas vezes). Não precisa de Node, Docker nem internet.

Se o GitHub Pages estiver ativado, também fica disponível online em:
`https://diskdevil11.github.io/Projeto_estoque_obras/`

**Usuários de demonstração** (senha `12345678` para todos):

| CPF | Perfil |
|---|---|
| `11111111111` | Administrativo |
| `22222222222` | Almoxarifado |
| `33333333333` | Engenharia |

Os dados ficam no `localStorage` do navegador. O link "Restaurar dados de demonstração", na tela de login, volta ao estado inicial.

> No protótipo as senhas ficam em texto puro no `localStorage`, apenas para demonstração. No sistema completo elas usam hash Argon2 no backend.

## Funcionalidades
- Cadastro de usuários com confirmação da função pelo Administrativo (RF03). No sistema completo, o primeiro usuário cadastrado vira Administrativo automaticamente.
- Login (JWT com validade de 7 dias e senhas com Argon2 no sistema completo).
- Edição de perfil (nome e senha).
- Painel de criticidade: vermelho (crítico), amarelo (reposição sugerida) e verde (normal) (RF05).
- CRUD de materiais: criação com código único gerado pelo sistema e imutável (RN01), edição de nome e categoria, exclusão lógica.
- Botão "movimentar" com janela diferente por perfil (RF02):
  - **Almoxarifado:** entrada e saída de quantidade (bloqueia valor zero, negativo ou estoque insuficiente).
  - **Engenharia:** altera estoque mínimo e máximo.
  - **Administrativo:** marca "solicitado" e informa a previsão de entrega.
- Histórico das alterações dos últimos 30 dias (RF01).

## Tecnologias
| Camada | Tecnologia |
|---|---|
| Protótipo | HTML + CSS + JavaScript (localStorage) |
| Front-end | React + Vite + TypeScript + Tailwind CSS |
| Back-end | Node.js + NestJS (TypeScript) |
| Banco de dados | PostgreSQL (TypeORM) |
| Infra | Docker Compose + GitHub Actions |

## Estrutura
```
backend/    API NestJS (auth, materials)
frontend/   Aplicação React
docs/       prototipo.html (protótipo navegável)
```

## Sistema completo

### Pré-requisitos
- [Node.js](https://nodejs.org) 20 ou superior
- [Docker Desktop](https://www.docker.com/products/docker-desktop) (em execução)
- Git

> **Windows/PowerShell:** se o `npm` for bloqueado, rode uma vez:
> `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`

### Como rodar (desenvolvimento)

Use três terminais, todos na pasta do projeto.

**1. Configurar variáveis de ambiente** (só na primeira vez)
```bash
# Windows (PowerShell)
copy .env.example .env
copy .env backend\.env

# Linux / macOS
cp .env.example .env
cp .env backend/.env
```

**2. Instalar dependências** (só na primeira vez)
```bash
cd backend && npm install
cd ../frontend && npm install
```

**3. Subir o banco de dados** (terminal 1, na raiz)
```bash
docker compose up db redis
```

**4. Subir o backend** (terminal 2)
```bash
cd backend
npm run start:dev
```
A API fica em `http://localhost:3000/api`.

**5. Subir o frontend** (terminal 3)
```bash
cd frontend
npm run dev
```
Acesse `http://localhost:5173`.

### Primeiro acesso
1. Na tela de login, clique em **Criar conta** e cadastre o primeiro usuário. Ele vira **Administrativo** já confirmado.
2. Entre com o CPF e a senha cadastrados.
3. Cadastre materiais em **+ Novo material**.
4. Para criar os demais perfis, cadastre novos usuários e confirme-os na aba **Usuários** (Administrativo).

### Variáveis de ambiente (`.env`)
| Variável | Descrição |
|---|---|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Credenciais do PostgreSQL |
| `JWT_SECRET` | Segredo para assinar os tokens (troque em produção) |

### Endpoints principais
| Método | Rota | Perfil |
|---|---|---|
| POST | `/api/auth/register` · `/api/auth/login` | público |
| GET / PATCH | `/api/auth/me` | autenticado |
| GET | `/api/auth/users` | Administrativo |
| PATCH | `/api/auth/confirm/:id` | Administrativo |
| GET | `/api/materials` · `/api/materials/history/30d` | todos |
| POST | `/api/materials` | Engenharia, Administrativo |
| PATCH | `/api/materials/:cod` | Engenharia, Administrativo |
| DELETE | `/api/materials/:cod` | Administrativo |
| POST | `/api/materials/:cod/movements` | Almoxarifado |
| PATCH | `/api/materials/:cod/limits` | Engenharia |
| PATCH | `/api/materials/:cod/request` | Administrativo |

### Rodar tudo com Docker
```bash
cp .env.example .env
docker compose up --build
```
Frontend em `http://localhost:8080` e API em `http://localhost:3000/api`.

### Problemas comuns
- **`docker_engine ... cannot find the file`:** o Docker Desktop não está aberto.
- **Backend não conecta ao banco:** confira se o `docker compose up db redis` está rodando e se existe `backend/.env`.
- **Erro com `argon2` no `npm install`:** rode `npm rebuild argon2` dentro de `backend`.

## Pendências (fora do escopo atual)
- Redis para token e rascunho de 30 minutos
- Criptografia AES-256-GCM do histórico e backup de 2 meses
- Gráficos, relatórios e alertas automáticos de reposição
- Migrations no lugar de `synchronize: true`; testes automatizados

Autor: Pedro Augusto Gomes de Oliveira Rosa – 2020003040
