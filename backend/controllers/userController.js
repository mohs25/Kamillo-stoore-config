import asyncHandler from '../utils/asyncHandler.js';
import * as userService from '../services/userService.js';

export const list = asyncHandler((req, res) => res.json(userService.listUsers(req.query)));
export const get = asyncHandler((req, res) => res.json(userService.getUser(req.params.id)));
export const create = asyncHandler((req, res) => res.status(201).json(userService.createUser(req.body, req.user.id)));
export const update = asyncHandler((req, res) => res.json(userService.updateUser(req.params.id, req.body, req.user.id)));
export const disable = asyncHandler((req, res) => res.json(userService.disableUser(req.params.id, req.user.id)));
export const resetPassword = asyncHandler((req, res) => res.json(userService.resetPassword(req.params.id, req.body.password, req.user.id)));
