import asyncHandler from '../utils/asyncHandler.js';
import { getDashboard } from '../services/dashboardService.js';

export const dashboard = asyncHandler((_req, res) => res.json(getDashboard()));
