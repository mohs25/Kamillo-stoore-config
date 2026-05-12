import db from '../database/connection.js';

export const logActivity = ({ userId = null, action, entityType, entityId = null, details = null }, database = db) => {
  database.prepare(`
    INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
    VALUES (?, ?, ?, ?, ?)
  `).run(userId, action, entityType, entityId, details ? JSON.stringify(details) : null);
};

export const listRecentActivity = (limit = 20) => db.prepare(`
  SELECT
    a.id,
    a.action,
    a.entity_type,
    a.entity_id,
    a.details,
    a.created_at,
    u.full_name AS user_name
  FROM activity_logs a
  LEFT JOIN users u ON u.id = a.user_id
  ORDER BY a.created_at DESC
  LIMIT ?
`).all(limit);
