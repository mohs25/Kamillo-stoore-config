import asyncHandler from '../utils/asyncHandler.js';
import * as authService from '../services/authService.js';

export const login = asyncHandler((req, res) => {
  res.json(authService.login(req.body));
});

export const me = asyncHandler((req, res) => {
  res.json(authService.getCurrentUser(req.user.id));
});
