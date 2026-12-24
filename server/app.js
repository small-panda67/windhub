import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import fs from 'node:fs';
import path from 'node:path';
import { config, ROOT } from './config.js';
import { sendError } from './utils.js';
import publicRoutes from './routes/public.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/user.js';
import adminRoutes from './routes/admin.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

const allowList = new Set(config.corsOrigin);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowList.has(origin)) return callback(null, true);
    return callback(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

if (config.nodeEnv !== 'test') {
  app.use(morgan(config.nodeEnv === 'production' ? 'combined' : 'dev', {
    skip: (req) => req.path === '/api/health',
  }));
}

const skipLimit = () => config.nodeEnv === 'test';

app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 1200,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: skipLimit,
  message: { ok: false, error: { code: 'RATE_LIMITED', message: '请求过于频繁，请稍后再试' } },
}));

app.use('/api/auth/login', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: skipLimit,
  message: { ok: false, error: { code: 'RATE_LIMITED', message: '登录尝试过于频繁，请 15 分钟后再试' } },
}));

app.use('/api/user/login', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: skipLimit,
  message: { ok: false, error: { code: 'RATE_LIMITED', message: '登录尝试过于频繁，请 15 分钟后再试' } },
}));

app.use('/api/user/send-code', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: skipLimit,
  message: { ok: false, error: { code: 'RATE_LIMITED', message: '验证码请求过于频繁，请稍后再试' } },
}));

const uploadDir = path.resolve(ROOT, config.uploadDir);
fs.mkdirSync(uploadDir, { recursive: true });
app.use('/uploads', express.static(uploadDir, {
  maxAge: '7d',
  setHeaders(res) {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  },
}));

app.use('/api', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api', (req, res) => {
  res.status(404).json({
    ok: false,
    error: { code: 'NOT_FOUND', message: `接口不存在：${req.method} ${req.originalUrl}` },
  });
});

const distDir = path.resolve(ROOT, 'client/dist');
const indexHtml = path.join(distDir, 'index.html');
if (fs.existsSync(indexHtml)) {
  app.use(express.static(distDir, {
    maxAge: '1h',
    setHeaders(res, filePath) {
      if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    },
  }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    return res.sendFile(indexHtml);
  });
} else {
  app.get('/', (_req, res) => {
    res.status(503).type('text/plain; charset=utf-8').send(
      '前端尚未构建。请先运行 npm run build:web，或用 npm run dev 同时启动前端开发服务器。',
    );
  });
}

app.use((req, res) => {
  res.status(404).json({
    ok: false,
    error: { code: 'NOT_FOUND', message: `页面或资源不存在：${req.method} ${req.originalUrl}` },
  });
});

app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ ok: false, error: { code: 'PAYLOAD_TOO_LARGE', message: '请求体过大，图片请使用上传接口' } });
  }
  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({ ok: false, error: { code: 'BAD_REQUEST', message: '请求体不是合法的 JSON' } });
  }
  return sendError(res, err);
});

export default app;
