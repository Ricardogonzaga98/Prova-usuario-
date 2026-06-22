# 🚀 Sistema de Usuários — Microsserviços

Arquitetura baseada em microsserviços com Node.js + Express, contendo autenticação JWT, CORS configurado e documentação Swagger em cada serviço.

---

## 📐 Arquitetura

```
Cliente (Frontend / Postman)
        │
        ▼
┌──────────────────┐
│   API Gateway    │  :3000  ← Ponto único de entrada
│  (proxy + CORS)  │
└────────┬─────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌────────┐ ┌──────────┐
│  Auth  │ │  User    │
│Service │ │ Service  │
│ :3001  │ │  :3002   │
└────────┘ └──────────┘
```

---

## 📦 Serviços

| Serviço       | Porta | Responsabilidade              |
|---------------|-------|-------------------------------|
| API Gateway   | 3000  | Proxy, CORS, roteamento       |
| Auth Service  | 3001  | Login, JWT, refresh, logout   |
| User Service  | 3002  | CRUD completo de usuários     |

---

## 🚀 Como executar

### Opção 1 — Manual (desenvolvimento)

```bash
# 1. Instalar dependências de todos os serviços
cd api-gateway && npm install
cd ../auth-service && npm install
cd ../user-service && npm install

# 2. Rodar cada serviço em um terminal separado
cd auth-service && node src/server.js
cd user-service && node src/server.js
cd api-gateway  && node src/server.js
```

### Opção 2 — Concurrently (tudo de uma vez)

```bash
npm install          # instala concurrently na raiz
npm run dev:all      # sobe os 3 serviços simultaneamente
```

### Opção 3 — Docker Compose

```bash
docker-compose up --build
```

---

## 📚 Documentação Swagger

| Serviço       | URL                                      |
|---------------|------------------------------------------|
| Gateway (unificada) | http://localhost:3000/api-docs     |
| Auth Service  | http://localhost:3001/api-docs           |
| User Service  | http://localhost:3002/api-docs           |

---

## 🔑 Endpoints

### Via API Gateway (recomendado)

#### Auth Service  →  prefixo `/auth`
| Método | Rota                        | Descrição                    | Auth |
|--------|-----------------------------|------------------------------|------|
| POST   | /auth/api/auth/login        | Login — obtém tokens JWT     | ❌   |
| POST   | /auth/api/auth/refresh      | Renova o access token        | ❌   |
| POST   | /auth/api/auth/logout       | Logout — invalida token      | ✅   |
| GET    | /auth/api/auth/validate     | Valida token atual           | ✅   |

#### User Service  →  prefixo `/users`
| Método | Rota                        | Descrição                    | Auth | Role    |
|--------|-----------------------------|------------------------------|------|---------|
| GET    | /users/api/users/me         | Perfil do usuário logado     | ✅   | any     |
| GET    | /users/api/users            | Lista todos (paginado)       | ✅   | admin   |
| GET    | /users/api/users/:id        | Busca por ID                 | ✅   | any     |
| POST   | /users/api/users            | Cria novo usuário            | ✅   | any     |
| PUT    | /users/api/users/:id        | Atualiza usuário             | ✅   | any     |
| DELETE | /users/api/users/:id        | Remove usuário (soft delete) | ✅   | admin   |

---

## 🔐 Fluxo de Autenticação

```
1. POST /auth/api/auth/login
   Body: { "email": "admin@sistema.com", "password": "admin123" }
   
   Resposta: { accessToken, refreshToken, expiresIn, user }

2. Usar o accessToken em todas as requisições:
   Header: Authorization: Bearer <accessToken>

3. Quando o accessToken expirar (24h):
   POST /auth/api/auth/refresh
   Body: { "refreshToken": "<refreshToken>" }

4. Para sair:
   POST /auth/api/auth/logout
   Body: { "refreshToken": "<refreshToken>" }
```

---

## 👤 Usuário padrão (seed)

```
Email: admin@sistema.com
Senha: admin123
Role:  admin
```

---

## ⚙️ Variáveis de ambiente

### api-gateway/.env
```env
PORT=3000
AUTH_SERVICE_URL=http://localhost:3001
USER_SERVICE_URL=http://localhost:3002
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:4200
```

### auth-service/.env
```env
PORT=3001
JWT_SECRET=sua_chave_secreta_super_segura
JWT_EXPIRES_IN=24h
JWT_REFRESH_EXPIRES_IN=7d
NODE_ENV=development
```

### user-service/.env
```env
PORT=3002
JWT_SECRET=sua_chave_secreta_super_segura
NODE_ENV=development
```

> ⚠️ **Importante**: `JWT_SECRET` deve ser idêntico no Auth Service e no User Service!

---

## 🗂️ Estrutura de arquivos

```
microservices/
├── docker-compose.yml
├── package.json              ← scripts para rodar tudo
│
├── api-gateway/
│   ├── Dockerfile
│   ├── .env
│   ├── package.json
│   └── src/
│       └── server.js         ← proxy + CORS + Swagger unificado
│
├── auth-service/
│   ├── Dockerfile
│   ├── .env
│   ├── package.json
│   ├── config/
│   │   ├── cors.config.js
│   │   └── swagger.config.js
│   └── src/
│       ├── server.js
│       ├── controllers/
│       │   └── auth.controller.js
│       ├── middlewares/
│       │   └── auth.middleware.js
│       ├── routes/
│       │   └── auth.routes.js
│       └── utils/
│           ├── database.js
│           └── jwt.utils.js
│
└── user-service/
    ├── Dockerfile
    ├── .env
    ├── package.json
    ├── config/
    │   ├── cors.config.js
    │   └── swagger.config.js
    └── src/
        ├── server.js
        ├── controllers/
        │   └── user.controller.js
        ├── middlewares/
        │   └── auth.middleware.js
        ├── routes/
        │   └── user.routes.js
        └── utils/
            └── database.js
```

---

## 🛡️ Segurança implementada

- ✅ JWT com access token (24h) + refresh token (7d)
- ✅ Rotação de refresh token a cada renovação
- ✅ Senhas com hash bcrypt (salt 12)
- ✅ Soft delete de usuários
- ✅ RBAC — controle por roles (admin / user)
- ✅ Validação de inputs com express-validator
- ✅ CORS configurado com allowlist
- ✅ Cabeçalhos OPTIONS tratados (preflight)

---

## 🔄 Para conectar um banco real (PostgreSQL / MongoDB)

Substitua o arquivo `src/utils/database.js` de cada serviço pela integração com seu banco.
Sugestões: **Prisma ORM** (PostgreSQL/MySQL) ou **Mongoose** (MongoDB).
