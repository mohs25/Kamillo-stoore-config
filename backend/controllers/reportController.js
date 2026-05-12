import asyncHandler from '../utils/asyncHandler.js';
import { toCsv } from '../utils/csv.js';
import { getReport } from '../services/reportService.js';

export const report = asyncHandler((req, res) => {
  const type = req.params.type || 'daily_sales';
  const rows = getReport(type, req.query);
  if (req.query.format === 'csv') {
    res.header('Content-Type', 'text/csv');
    res.attachment(`${type}.csv`);
    res.send(toCsv(rows));
    return;
  }
  res.json({ type, data: rows });
});
