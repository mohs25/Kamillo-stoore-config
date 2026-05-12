import asyncHandler from '../utils/asyncHandler.js';
import * as customerService from '../services/customerService.js';

export const list = asyncHandler((req, res) => res.json(customerService.listCustomers(req.query)));
export const get = asyncHandler((req, res) => res.json(customerService.getCustomer(req.params.id)));
export const create = asyncHandler((req, res) => res.status(201).json(customerService.createCustomer(req.body, req.user.id)));
export const update = asyncHandler((req, res) => res.json(customerService.updateCustomer(req.params.id, req.body, req.user.id)));
export const remove = asyncHandler((req, res) => res.json(customerService.deleteCustomer(req.params.id, req.user.id)));
export const history = asyncHandler((req, res) => res.json(customerService.getCustomerHistory(req.params.id)));
