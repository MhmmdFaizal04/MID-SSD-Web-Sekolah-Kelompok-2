require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const client = require('prom-client');

const logger = require('./config/logger');
const { testConnection } = require('./config/database');
const { testRedis } = require('./config/redis');

// Routes
const authRoutes       = require('./routes/auth');
const userRoutes       = require('./routes/users');
const studentRoutes    = require('./routes/students');
const teacherRoutes    = require('./routes/teachers');
const classRoutes      = require('./routes/classes');
const subjectRoutes    = require('./routes/subjects');
const journalRoutes    = require('./routes/journals');
const bkRoutes         = require('./routes/bk');
const academicRoutes   = require('./routes/academic');
const dashboardRoutes  = require('./routes/dashboard');
const parentRoutes     = require('./routes/parent');

const app = express();
const PORT = process.env.PORT || 5000;

// ========================
// PROMETHEUS METRICS
// ========================
const collectDefaultMetrics = client.collectDefaultMetrics;
collectDefaultMetrics({ timeout: 5000 });

const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.5, 1, 2, 5],
});

const httpRequestTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
});

// ========================
// MIDDLEWARE
// ========================
app.use(helmet({
  contentSecurityPolicy: false, // Disabled for API
  crossOriginEmbedderPolicy: false,
}));

app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// HTTP Logging
app.use(morgan('combined', {
  stream: { write: (msg) => logger.http(msg.trim()) },
  skip: (req) => req.url === '/api/health' || req.url === '/api/metrics',
}));

// Request duration tracking
app.use((req, res, next) => {
  const end = httpRequestDuration.startTimer();
  res.on('finish', () => {
    const labels = {
      method: req.method,
      route: req.route?.path || req.path,
      status_code: res.statusCode,
    };
    end(labels);
    httpRequestTotal.inc(labels);
  });
  next();
});

// Global rate limiter — trust nginx proxy
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: { success: false, message: 'Terlalu banyak request, coba lagi nanti.' },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false }, // trust nginx X-Forwarded-For
});
app.set('trust proxy', 1);
app.use('/api/', globalLimiter);

// ========================
// ROUTES
// ========================
app.use('/api/auth',      authRoutes);
app.use('/api/users',     userRoutes);
app.use('/api/students',  studentRoutes);
app.use('/api/teachers',  teacherRoutes);
app.use('/api/classes',   classRoutes);
app.use('/api/subjects',  subjectRoutes);
app.use('/api/journals',  journalRoutes);
app.use('/api/bk',        bkRoutes);
app.use('/api/academic',  academicRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/parent',    parentRoutes);

// Health check
app.get('/api/health', async (req, res) => {
  res.json({
    status: 'UP',
    timestamp: new Date().toISOString(),
    service: 'WebSekolah API',
    version: '1.0.0',
  });
});

// Prometheus metrics endpoint
app.get('/api/metrics', async (req, res) => {
  try {
    res.set('Content-Type', client.register.contentType);
    res.end(await client.register.metrics());
  } catch (err) {
    res.status(500).end(err.message);
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan.' });
});

// Global error handler
app.use((err, req, res, next) => {
  logger.error(`${err.status || 500} - ${err.message} - ${req.originalUrl} - ${req.method} - ${req.ip}`);
  res.status(err.status || 500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' ? 'Terjadi kesalahan server.' : err.message,
  });
});

// ========================
// START SERVER
// ========================
async function startServer() {
  try {
    await testConnection();
    await testRedis();
    app.listen(PORT, '0.0.0.0', () => {
      logger.info(`✅ WebSekolah API running on port ${PORT}`);
      logger.info(`📊 Metrics available at /api/metrics`);
    });
  } catch (err) {
    logger.error(`❌ Failed to start server: ${err.message}`);
    process.exit(1);
  }
}

startServer();

module.exports = app;
