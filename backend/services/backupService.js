import fs from 'fs';
import path from 'path';
import db from '../database/connection.js';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import { logActivity } from './activityService.js';

const backupName = () => {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  return `erp-backup-${stamp}.sqlite`;
};

export const createBackup = async (actorId) => {
  const filename = backupName();
  const destination = path.join(env.BACKUP_DIR, filename);
  await db.backup(destination);

  logActivity({
    userId: actorId,
    action: 'create',
    entityType: 'backup',
    details: { filename }
  });

  return {
    filename,
    path: destination,
    size: fs.statSync(destination).size,
    created_at: new Date().toISOString()
  };
};

export const listBackups = () => {
  if (!fs.existsSync(env.BACKUP_DIR)) return [];

  return fs.readdirSync(env.BACKUP_DIR)
    .filter((file) => file.endsWith('.sqlite'))
    .map((file) => {
      const fullPath = path.join(env.BACKUP_DIR, file);
      const stats = fs.statSync(fullPath);
      return {
        filename: file,
        size: stats.size,
        created_at: stats.birthtime.toISOString(),
        modified_at: stats.mtime.toISOString()
      };
    })
    .sort((a, b) => b.modified_at.localeCompare(a.modified_at));
};

export const restoreBackup = (filename, actorId) => {
  const source = path.join(env.BACKUP_DIR, filename);
  if (!source.startsWith(env.BACKUP_DIR) || !fs.existsSync(source)) {
    throw new ApiError(404, 'Backup file not found');
  }

  const restoreMarker = path.join(env.BACKUP_DIR, `restore-${Date.now()}.pending.json`);
  fs.writeFileSync(restoreMarker, JSON.stringify({
    source,
    target: env.DB_FILE,
    requested_at: new Date().toISOString(),
    requested_by: actorId
  }, null, 2));

  logActivity({
    userId: actorId,
    action: 'restore_requested',
    entityType: 'backup',
    details: { filename, restoreMarker }
  });

  return {
    message: 'Restore request saved. Stop the server, copy the selected backup over the database file, then start the server again.',
    filename,
    database: env.DB_FILE,
    marker: restoreMarker
  };
};
