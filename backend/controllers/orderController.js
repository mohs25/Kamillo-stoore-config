import asyncHandler from '../utils/asyncHandler.js';
import * as orderService from '../services/orderService.js';

export const list = asyncHandler((req, res) => res.json(orderService.listOrders(req.query)));
export const get = asyncHandler((req, res) => res.json(orderService.getOrder(req.params.id)));
export const create = asyncHandler((req, res) => res.status(201).json(orderService.createOrder(req.body, req.user.id)));
export const update = asyncHandler((req, res) => res.json(orderService.updateOrder(req.params.id, req.body, req.user.id)));
export const updateStatus = asyncHandler((req, res) => res.json(orderService.updateOrderStatus(req.params.id, req.body.status, req.user.id)));
