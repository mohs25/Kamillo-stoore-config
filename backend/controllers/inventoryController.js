import asyncHandler from '../utils/asyncHandler.js';
import * as inventoryService from '../services/inventoryService.js';

export const movements = asyncHandler((req, res) => res.json(inventoryService.listMovements(req.query)));
export const lowStock = asyncHandler((_req, res) => res.json(inventoryService.listLowStock()));
export const adjust = asyncHandler((req, res) => res.json(inventoryService.manualAdjustment(req.body, req.user.id)));
