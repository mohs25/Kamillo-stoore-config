import db from '../database/connection.js';
import { logActivity } from './activityService.js';

export const getSettings = () => {
  const rows = db.prepare('SELECT key, value, updated_at FROM settings ORDER BY key ASC').all();
  return Object.fromEntries(rows.map((row) => [row.key, row.value]));
};

export const updateSettings = (payload, actorId) => {
  const transaction = db.transaction(() => {
    const statement = db.prepare(`
      INSERT INTO settings (key, value, updated_at)
      VALUES (?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(key) DO UPDATE SET
        value = excluded.value,
        updated_at = CURRENT_TIMESTAMP
    `);

    for (const [key, value] of Object.entries(payload)) {
      statement.run(key, value === null || value === undefined ? '' : String(value));
    }

    logActivity({
      userId: actorId,
      action: 'update',
      entityType: 'settings',
      details: Object.keys(payload)
    }, db);

    return getSettings();
  });

  return transaction();
};
