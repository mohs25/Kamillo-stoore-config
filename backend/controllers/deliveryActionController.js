import asyncHandler from '../utils/asyncHandler.js';
import * as deliveryActionService from '../services/deliveryActionService.js';

export const sendToDelivery = asyncHandler(async (req, res) => {
  const result = await deliveryActionService.sendToDelivery(Number(req.params.id), req.user?.id);
  res.json(result);
});

export const syncStatus = asyncHandler(async (req, res) => {
  const status = await deliveryActionService.syncShipmentStatus(Number(req.params.id));
  res.json({ status });
});

export const syncAll = asyncHandler(async (req, res) => {
  const results = await deliveryActionService.syncAllPendingStatuses();
  res.json({ synced: results.length, results });
});

export const getLabel = asyncHandler(async (req, res) => {
  const format = req.query.format || 'pdf';
  const result = await deliveryActionService.getDeliveryLabel(Number(req.params.id), format);
  res.json(result);
});

export const getLogs = asyncHandler((req, res) => {
  const logs = deliveryActionService.getDeliveryLogs(Number(req.params.id));
  res.json(logs);
});
