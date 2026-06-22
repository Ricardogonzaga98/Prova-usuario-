require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { createProxyMiddleware } = require('http-proxy-middleware');
const swaggerUi = require('swagger-ui-express');

const app = express();
const PORT = process.env.PORT || 3000;
const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:3001';
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://localhost:3002';

// ─── CORS ─────────────────────────────────────────────────────────────────────
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',').map(o => o.trim()).filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || process.env.NODE_ENV === 'development') return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error(`Origem bloqueada pelo CORS: ${origin}`));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Service-Key'],
  exposedHeaders: ['Authorization', 'X-Total-Count'],
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions)); // Habilita preflight em todas as rotas
app.use(morgan('combined'));

// ─── Middleware de log de rotas ────────────────────────────────────────────────
app.use((req, res, next) => {
  console.log(`[GATEWAY] ${new Date().toISOString()} → ${req.method} ${req.originalUrl}`);
  next();
});

// ─── Swagger Unificado do Gateway ─────────────────────────────────────────────
const swaggerDocument = {
  openapi: '3.0.0',
  info: {
    title: '🚀 API Gateway — Sistema de Usuários',
    version: '1.0.0',
    description: `
## Microsserviços disponíveis

| Serviço       | URL direta                    | Via Gateway             |
|---------------|-------------------------------|-------------------------|
| Auth Service  | http://localhost:3001/api-docs | /auth/*                |
| User Service  | http://localhost:3002/api-docs | /users/*               |

## Fluxo de autenticação
1. \`POST /auth/api/auth/login\` → obtém **accessToken** e **refreshToken**
2. Use o **accessToken** no header: \`Authorization: Bearer <token>\`
3. Quando expirar: \`POST /auth/api/auth/refresh\`
4. Para sair: \`POST /auth/api/auth/logout\`
    `,
    contact: { name: 'Dev Team', email: 'dev@empresa.com' }
  },
  servers: [{ url: 'http://localhost:3000', description: 'API Gateway (ponto único de entrada)' }],
  components: {
    securitySchemes: {
      BearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
    }
  },
  paths: {
    '/auth/api/auth/login': {
      post: {
        summary: 'Login — obtém tokens JWT',
        tags: ['🔐 Auth Service'],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', format: 'email', example: 'admin@sistema.com' }, password: { type: 'string', example: 'admin123' } } } } }
        },
        responses: { 200: { description: 'Login realizado — retorna accessToken e refreshToken' }, 401: { description: 'Credenciais inválidas' } }
      }
    },
    '/auth/api/auth/refresh': {
      post: {
        summary: 'Renova o access token',
        tags: ['🔐 Auth Service'],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { refreshToken: { type: 'string' } } } } } },
        responses: { 200: { description: 'Tokens renovados' }, 401: { description: 'Refresh token inválido' } }
      }
    },
    '/auth/api/auth/logout': {
      post: { summary: 'Logout', tags: ['🔐 Auth Service'], security: [{ BearerAuth: [] }], responses: { 200: { description: 'Logout realizado' } } }
    },
    '/auth/api/auth/validate': {
      get: { summary: 'Valida token JWT', tags: ['🔐 Auth Service'], security: [{ BearerAuth: [] }], responses: { 200: { description: 'Token válido' }, 401: { description: 'Token inválido' } } }
    },
    '/users/api/users': {
      get: { summary: 'Lista usuários (paginado)', tags: ['👤 User Service'], security: [{ BearerAuth: [] }], parameters: [{ in: 'query', name: 'page', schema: { type: 'integer', default: 1 } }, { in: 'query', name: 'limit', schema: { type: 'integer', default: 10 } }, { in: 'query', name: 'search', schema: { type: 'string' } }], responses: { 200: { description: 'Lista de usuários' }, 401: { description: 'Não autenticado' } } },
      post: {
        summary: 'Cria novo usuário',
        tags: ['👤 User Service'],
        security: [{ BearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['name', 'email', 'password'], properties: { name: { type: 'string', example: 'João Silva' }, email: { type: 'string', example: 'joao@email.com' }, password: { type: 'string', example: 'senha123' }, role: { type: 'string', enum: ['admin', 'user'], default: 'user' } } } } } },
        responses: { 201: { description: 'Usuário criado' }, 409: { description: 'E-mail já cadastrado' } }
      }
    },
    '/users/api/users/me': {
      get: { summary: 'Perfil do usuário autenticado', tags: ['👤 User Service'], security: [{ BearerAuth: [] }], responses: { 200: { description: 'Perfil do usuário' } } }
    },
    '/users/api/users/{id}': {
      get: { summary: 'Busca usuário por ID', tags: ['👤 User Service'], security: [{ BearerAuth: [] }], parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Dados do usuário' }, 404: { description: 'Não encontrado' } } },
      put: { summary: 'Atualiza usuário', tags: ['👤 User Service'], security: [{ BearerAuth: [] }], parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }], requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { name: { type: 'string' }, email: { type: 'string' }, password: { type: 'string' } } } } } }, responses: { 200: { description: 'Usuário atualizado' } } },
      delete: { summary: 'Remove usuário (soft delete)', tags: ['👤 User Service'], security: [{ BearerAuth: [] }], parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Removido' }, 403: { description: 'Apenas admins' } } }
    }
  }
};

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, {
  customCss: '.swagger-ui .topbar { background-color: #0f3460; }',
  customSiteTitle: '🚀 API Gateway Docs',
  swaggerOptions: { persistAuthorization: true }
}));

// ─── Proxy: Auth Service ───────────────────────────────────────────────────────
app.use('/auth', createProxyMiddleware({
  target: AUTH_SERVICE_URL,
  changeOrigin: true,
  pathRewrite: { '^/auth': '' },
  on: {
    error: (err, req, res) => {
      console.error('[GATEWAY → AUTH] Erro:', err.message);
      res.status(503).json({ success: false, message: 'Auth Service indisponível' });
    }
  }
}));

// ─── Proxy: User Service ──────────────────────────────────────────────────────
app.use('/users', createProxyMiddleware({
  target: USER_SERVICE_URL,
  changeOrigin: true,
  pathRewrite: { '^/users': '' },
  on: {
    error: (err, req, res) => {
      console.error('[GATEWAY → USER] Erro:', err.message);
      res.status(503).json({ success: false, message: 'User Service indisponível' });
    }
  }
}));

// ─── Health Check do Gateway ──────────────────────────────────────────────────
app.get('/health', async (req, res) => {
  const check = async (url, name) => {
    try {
      const response = await fetch(`${url}/health`, { signal: AbortSignal.timeout(3000) });
      const data = await response.json();
      return { service: name, status: data.status || 'online' };
    } catch {
      return { service: name, status: 'offline' };
    }
  };

  const [auth, user] = await Promise.all([
    check(AUTH_SERVICE_URL, 'auth-service'),
    check(USER_SERVICE_URL, 'user-service')
  ]);

  const allOnline = [auth, user].every(s => s.status === 'online');

  res.status(allOnline ? 200 : 207).json({
    service: 'api-gateway',
    status: allOnline ? 'online' : 'degraded',
    timestamp: new Date().toISOString(),
    services: [auth, user]
  });
});

// ─── 404 ──────────────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Rota não encontrada no gateway',
    availableRoutes: ['/auth/*', '/users/*', '/health', '/api-docs']
  });
});

app.listen(PORT, () => {
  console.log(`\n🚀 API Gateway rodando na porta ${PORT}`);
  console.log(`📚 Documentação unificada: http://localhost:${PORT}/api-docs`);
  console.log(`❤️  Health check: http://localhost:${PORT}/health`);
  console.log(`\n🔗 Rotas proxy:`);
  console.log(`   /auth/* → ${AUTH_SERVICE_URL}`);
  console.log(`   /users/* → ${USER_SERVICE_URL}\n`);
});

module.exports = app;
