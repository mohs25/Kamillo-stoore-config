import bcrypt from 'bcryptjs';
import db from '../database/connection.js';
import ApiError from '../utils/ApiError.js';
import { getPagination, pagedResponse } from '../utils/pagination.js';
import { logActivity } from './activityService.js';

const publicFields = `
  id,
  full_name,
  username,
  role,
  status,
  created_at,
  updated_at
`;

const toConflict = (error) => {
  if (error?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    throw new ApiError(409, 'Username already exists');
  }
  throw error;
};

export const listUsers = (query = {}) => {
  const { page, limit, offset } = getPagination(query);
  const filters = [];
  const params = {};

  if (query.search) {
    filters.push('(full_name LIKE @search OR username LIKE @search)');
    params.search = `%${query.search}%`;
  }
  if (query.role) {
    filters.push('role = @role');
    params.role = query.role;
  }
  if (query.status) {
    filters.push('status = @status');
    params.status = query.status;
  }

  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  const rows = db.prepare(`
    SELECT ${publicFields}
    FROM users
    ${where}
    ORDER BY created_at DESC
    LIMIT @limit OFFSET @offset
  `).all({ ...params, limit, offset });
  const { total } = db.prepare(`SELECT COUNT(*) AS total FROM users ${where}`).get(params);

  return pagedResponse(rows, total, page, limit);
};

export const getUser = (id) => {
  const user = db.prepare(`SELECT ${publicFields} FROM users WHERE id = ?`).get(id);
  if (!user) throw new ApiError(404, 'Employee not found');
  return user;
};

export const createUser = (payload, actorId) => {
  const passwordHash = bcrypt.hashSync(payload.password, 12);
  try {
    const result = db.prepare(`
      INSERT INTO users (full_name, username, password_hash, role, status)
      VALUES (?, ?, ?, ?, ?)
    `).run(payload.full_name, payload.username, passwordHash, payload.role, payload.status);

    logActivity({
      userId: actorId,
      action: 'create',
      entityType: 'employee',
      entityId: result.lastInsertRowid,
      details: { username: payload.username, role: payload.role }
    });

    return getUser(result.lastInsertRowid);
  } catch (error) {
    toConflict(error);
  }
};

export const updateUser = (id, payload, actorId) => {
  getUser(id);
  const fields = [];
  const params = { id };

  for (const key of ['full_name', 'username', 'role', 'status']) {
    if (payload[key] !== undefined) {
      fields.push(`${key} = @${key}`);
      params[key] = payload[key];
    }
  }

  if (!fields.length) return getUser(id);

  try {
    db.prepare(`
      UPDATE users
      SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = @id
    `).run(params);

    logActivity({
      userId: actorId,
      action: 'update',
      entityType: 'employee',
      entityId: id,
      details: payload
    });

    return getUser(id);
  } catch (error) {
    toConflict(error);
  }
};

export const disableUser = (id, actorId) => {
  const user = getUser(id);
  if (user.role === 'admin') {
    const { activeAdmins } = db.prepare(`
      SELECT COUNT(*) AS activeAdmins FROM users WHERE role = 'admin' AND status = 'active'
    `).get();
    if (activeAdmins <= 1) throw new ApiError(409, 'At least one active admin account is required');
  }

  db.prepare(`
    UPDATE users
    SET status = 'disabled', updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(id);

  logActivity({
    userId: actorId,
    action: 'disable',
    entityType: 'employee',
    entityId: id,
    details: { username: user.username }
  });

  return getUser(id);
};

export const resetPassword = (id, password, actorId) => {
  getUser(id);
  const passwordHash = bcrypt.hashSync(password, 12);
  db.prepare(`
    UPDATE users
    SET password_hash = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(passwordHash, id);

  logActivity({
    userId: actorId,
    action: 'reset_password',
    entityType: 'employee',
    entityId: id
  });

  return { message: 'Password reset successfully' };
};
