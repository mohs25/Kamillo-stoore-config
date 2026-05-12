import asyncHandler from '../utils/asyncHandler.js';
import * as backupService from '../services/backupService.js';

export const create = asyncHandler(async (req, res) => res.status(201).json(await backupService.createBackup(req.user.id)));
export const list = asyncHandler((_req, res) => res.json(backupService.listBackups()));
export const restore = asyncHandler((req, res) => res.json(backupService.restoreBackup(req.body.filename, req.user.id)));
