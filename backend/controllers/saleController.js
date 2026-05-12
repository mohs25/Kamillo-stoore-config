import asyncHandler from '../utils/asyncHandler.js';
import * as saleService from '../services/saleService.js';

export const list = asyncHandler((req, res) => res.json(saleService.listSales(req.query)));
export const get = asyncHandler((req, res) => res.json(saleService.getSale(req.params.id)));
export const create = asyncHandler((req, res) => res.status(201).json(saleService.createSale(req.body, req.user.id)));
export const returnSale = asyncHandler((req, res) => res.json(saleService.returnSale(req.params.id, req.body.reason, req.user.id)));
export const invoice = asyncHandler((req, res) => res.json(saleService.getInvoice(req.params.id)));
