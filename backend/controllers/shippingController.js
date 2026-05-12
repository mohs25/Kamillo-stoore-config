import asyncHandler from '../utils/asyncHandler.js';
import * as shippingService from '../services/shippingService.js';

export const list = asyncHandler((req, res) => res.json(shippingService.listPrices(req.query)));

export const upsert = asyncHandler((req, res) => res.json(shippingService.upsertPrice(req.body)));

export const remove = asyncHandler((req, res) => res.json(shippingService.deletePrice(Number(req.params.id))));

export const calculate = asyncHandler((req, res) => {
  const { delivery_company_id, wilaya, delivery_type } = req.query;
  const price = shippingService.calculateShipping(Number(delivery_company_id), wilaya, delivery_type || 'home');
  res.json({ price });
});
