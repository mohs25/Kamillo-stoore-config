import asyncHandler from '../utils/asyncHandler.js';
import * as settingsService from '../services/settingsService.js';

export const get = asyncHandler((_req, res) => res.json(settingsService.getSettings()));
export const update = asyncHandler((req, res) => res.json(settingsService.updateSettings(req.body, req.user.id)));
