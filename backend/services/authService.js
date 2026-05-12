import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../database/connection.js';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import { logActivity } from './activityService.js';

const publicUserFields = `
  id,
  full_name,
  username,
  role,
  status,
  created_at,
  updated_at
`;

const createToken = (user) => jwt.sign(
  {
    sub: user.id,
    role: user.role,
    username: user.username
  },
  env.JWT_SECRET,
  { expiresIn: env.JWT_EXPIRES_IN }
);

export const login = ({ username, password }) => {
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!user || user.status !== 'active') {
    throw new ApiError(401, 'Invalid username or password');
  }

  const isValidPassword = bcrypt.compareSync(password, user.password_hash);
  if (!isValidPassword) {
    throw new ApiError(401, 'Invalid username or password');
  }

  const safeUser = db.prepare(`SELECT ${publicUserFields} FROM users WHERE id = ?`).get(user.id);
  logActivity({
    userId: user.id,
    action: 'login',
    entityType: 'auth',
    entityId: user.id,
    details: { username: user.username }
  });

  return {
    token: createToken(user),
    user: safeUser
  };
};

export const getCurrentUser = (userId) => {
  const user = db.prepare(`SELECT ${publicUserFields} FROM users WHERE id = ?`).get(userId);
  if (!user) throw new ApiError(404, 'User not found');
  return user;
};
