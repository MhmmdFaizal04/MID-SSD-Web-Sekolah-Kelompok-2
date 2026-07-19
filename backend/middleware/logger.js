const { query } = require('../config/database');
const logger = require('../config/logger');

/**
 * Activity logger middleware — logs to DB and winston.
 * Call after the action is performed.
 */
async function logActivity(userId, action, module, entityId, entityType, oldValues, newValues, req, status = 'Success') {
  try {
    const ip = req.ip || req.connection?.remoteAddress || 'unknown';
    const userAgent = req.headers['user-agent'] || '';
    await query(
      `INSERT INTO activity_logs (user_id, action, module, entity_id, entity_type, old_values, new_values, ip_address, user_agent, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [userId, action, module, entityId, entityType,
       oldValues ? JSON.stringify(oldValues) : null,
       newValues ? JSON.stringify(newValues) : null,
       ip, userAgent, status]
    );
  } catch (err) {
    logger.error(`Failed to write activity log: ${err.message}`);
  }
}

module.exports = { logActivity };
