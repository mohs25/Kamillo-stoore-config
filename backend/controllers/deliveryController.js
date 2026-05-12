import asyncHandler from '../utils/asyncHandler.js';
import * as deliveryService from '../services/deliveryService.js';

export const list = asyncHandler((_req, res) => res.json(deliveryService.listCompanies()));

export const get = asyncHandler((req, res) => res.json(deliveryService.getCompany(Number(req.params.id))));

export const updateConfig = asyncHandler((req, res) => {
  const result = deliveryService.updateCompanyConfig(Number(req.params.id), req.body);
  res.json(result);
});
