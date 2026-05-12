import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import db from '../database/connection.js';
import ApiError from '../utils/ApiError.js';

export const authenticate = (req, _res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new ApiError(401, 'Authentication token is required');
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    const user = db.prepare(`
      SELECT id, full_name, username, role, status, created_at, updated_at
      FROM users
      WHERE id = ?
    `).get(payload.sub);

    if (!user || user.status !== 'active') {
      throw new ApiError(401, 'User account is unavailable');
    }

    req.user = user;
    next();
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(401, 'Invalid or expired authentication token');
  }
};

export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication is required');
  }

  if (!roles.includes(req.user.role)) {
    throw new ApiError(403, 'You do not have permission to perform this action');
  }

  next();
};
