import { env } from './env.js';

export function createCorsOptions(corsUrl = env.CORS_URL) {
  const allowedOrigin = (corsUrl || '').trim().replace(/\/+$/, '');

  return {
    origin(origin, callback) {
      if (!origin || origin.replace(/\/+$/, '') === allowedOrigin) {
        return callback(null, true);
      }

      const err = new Error(`CORS policy blocked request from origin: ${origin}`);
      err.statusCode = 403;
      err.code = 'CORS_NOT_ALLOWED';
      return callback(err);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    optionsSuccessStatus: 204,
    maxAge: 86400,
  };
}

export const corsOptions = createCorsOptions();
