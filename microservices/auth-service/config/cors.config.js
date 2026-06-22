const corsOptions = {
  origin: (origin, callback) => {
    // Permite requisições sem origin (mobile apps, Postman, curl)
    if (!origin) return callback(null, true);

    const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map(o => o.trim())
      .filter(Boolean);

    // Em desenvolvimento, libera tudo
    if (process.env.NODE_ENV === 'development') {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    callback(new Error(`CORS bloqueado: origem ${origin} não permitida`));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Service-Key'],
  exposedHeaders: ['Authorization', 'X-Total-Count'],
  credentials: true,
  maxAge: 86400 // 24h de cache do preflight
};

module.exports = { corsOptions };
