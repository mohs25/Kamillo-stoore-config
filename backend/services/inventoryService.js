import db from '../database/connection.js';
import ApiError from '../utils/ApiError.js';
import { getPagination, pagedResponse } from '../utils/pagination.js';
import { logActivity } from './activityService.js';

export const adjustStock = ({
  productId,
  delta,
  type,
  reason = null,
  referenceType = null,
  referenceId = null,
  userId = null
}, database = db) => {
  const product = database.prepare('SELECT id, stock_quantity, infinite_stock FROM products WHERE id = ?').get(productId);
  if (!product) throw new ApiError(404, 'Product not found');

  // Don't adjust stock for infinite stock products (except initial_stock)
  if (product.infinite_stock && type !== 'initial_stock' && type !== 'manual_adjustment') {
    return { beforeQuantity: product.stock_quantity, afterQuantity: product.stock_quantity };
  }

  const beforeQuantity = product.stock_quantity;
  const afterQuantity = beforeQuantity + delta;
  if (afterQuantity < 0) {
    throw new ApiError(409, 'Insufficient stock for this product');
  }

  database.prepare(`
    UPDATE products
    SET stock_quantity = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(afterQuantity, productId);

  database.prepare(`
    INSERT INTO inventory_movements (
      product_id,
      user_id,
      type,
      quantity,
      before_quantity,
      after_quantity,
      reason,
      reference_type,
      reference_id
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(productId, userId, type, delta, beforeQuantity, afterQuantity, reason, referenceType, referenceId);

  return { beforeQuantity, afterQuantity };
};

export const listMovements = (query = {}) => {
  const { page, limit, offset } = getPagination(query);
  const filters = [];
  const params = {};

  if (query.product_id) {
    filters.push('m.product_id = @product_id');
    params.product_id = Number(query.product_id);
  }
  if (query.type) {
    filters.push('m.type = @type');
    params.type = query.type;
  }
  if (query.start_date) {
    filters.push('date(m.created_at) >= date(@start_date)');
    params.start_date = query.start_date;
  }
  if (query.end_date) {
    filters.push('date(m.created_at) <= date(@end_date)');
    params.end_date = query.end_date;
  }

  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  const rows = db.prepare(`
    SELECT
      m.*,
      p.name AS product_name,
      p.sku,
      u.full_name AS user_name
    FROM inventory_movements m
    JOIN products p ON p.id = m.product_id
    LEFT JOIN users u ON u.id = m.user_id
    ${where}
    ORDER BY m.created_at DESC
    LIMIT @limit OFFSET @offset
  `).all({ ...params, limit, offset });
  const { total } = db.prepare(`
    SELECT COUNT(*) AS total
    FROM inventory_movements m
    ${where}
  `).get(params);

  return pagedResponse(rows, total, page, limit);
};

export const listLowStock = () => db.prepare(`
  SELECT id, name, sku, barcode, category, stock_quantity, min_stock_alert
  FROM products
  WHERE status = 'active' AND stock_quantity <= min_stock_alert
  ORDER BY stock_quantity ASC, name ASC
`).all();

export const manualAdjustment = (payload, actorId) => {
  const transaction = db.transaction(() => {
    const product = db.prepare('SELECT id, name, stock_quantity FROM products WHERE id = ?').get(payload.product_id);
    if (!product) throw new ApiError(404, 'Product not found');

    const delta = payload.mode === 'set' ? payload.quantity - product.stock_quantity : payload.quantity;
    adjustStock({
      productId: payload.product_id,
      delta,
      type: 'manual_adjustment',
      reason: payload.reason,
      referenceType: 'manual_adjustment',
      referenceId: null,
      userId: actorId
    }, db);

    logActivity({
      userId: actorId,
      action: 'adjust_stock',
      entityType: 'product',
      entityId: payload.product_id,
      details: { mode: payload.mode, quantity: payload.quantity, delta, reason: payload.reason }
    }, db);

    return db.prepare('SELECT * FROM products WHERE id = ?').get(payload.product_id);
  });

  return transaction();
};
