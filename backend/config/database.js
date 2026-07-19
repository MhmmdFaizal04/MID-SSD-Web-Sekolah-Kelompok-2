const { Pool } = require('pg');
const logger = require('./logger');

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME     || 'websekolah',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'websekolah_secret_2024',
  max: 20,                   // Maximum pool connections
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  statement_timeout: 30000,
});

pool.on('connect', () => {
  logger.debug('New PostgreSQL connection established');
});

pool.on('error', (err) => {
  logger.error(`PostgreSQL pool error: ${err.message}`);
});

async function testConnection() {
  const client = await pool.connect();
  try {
    const result = await client.query('SELECT NOW() AS now, current_database() AS db');
    logger.info(`✅ PostgreSQL connected: ${result.rows[0].db} at ${result.rows[0].now}`);
  } finally {
    client.release();
  }
}

/**
 * Execute a query with optional values.
 * Returns rows from the result.
 */
async function query(text, params) {
  const start = Date.now();
  const result = await pool.query(text, params);
  const duration = Date.now() - start;
  logger.debug(`Query executed in ${duration}ms: ${text.substring(0, 80)}`);
  return result;
}

/**
 * Get a client for transaction use.
 * Remember to call client.release() after use.
 */
async function getClient() {
  return pool.connect();
}

module.exports = { pool, query, getClient, testConnection };
