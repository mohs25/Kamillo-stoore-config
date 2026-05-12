import db from '../database/connection.js';
import ApiError from '../utils/ApiError.js';
import { generateDocumentNumber } from '../utils/documentNumbers.js';
import { getPagination, pagedResponse } from '../utils/pagination.js';
import { adjustStock } from './inventoryService.js';
import { logActivity } from './activityService.js';

const priceColumnByType = {
  retail: 'retail_price',
  half_wholesale: 'half_wholesale_price',
  wholesale: 'wholesale_price'
};

const stockStatuses = new Set(['confirmed', 'shipped', 'delivered']);
const terminalReleaseStatuses = new Set(['returned', 'cancelled']);

const fetchItems = (items, database = db) => {
  const productStatement = database.prepare(`
    SELECT id, name, sku, stock_quantity, retail_price, half_wholesale_price, wholesale_price, status, infinite_stock, piece_weight, pack_weight
    FROM products
    WHERE id = ?
  `);

  return items.map((item) => {
    const product = productStatement.get(item.product_id);
    if (!product || product.status !== 'active') throw new ApiError(404, `Product ${item.product_id} is unavailable`);
    const unitPrice = product[priceColumnByType[item.pricing_type]];
    return {
      product,
      product_id: item.product_id,
      quantity: item.quantity,
      pricing_type: item.pricing_type,
      unit_price: unitPrice,
      line_total: unitPrice * item.quantity
    };
  });
};

const calculateTotalWeight = (items) => {
  let totalWeight = 0;
  for (const item of items) {
    if (item.product.pack_weight) {
      totalWeight += item.product.pack_weight * item.quantity;
    } else if (item.product.piece_weight) {
      totalWeight += item.product.piece_weight * item.quantity;
    }
  }
  return totalWeight || null;
};

const applyOrderStock = (orderId, userId, reason = 'Order confirmed') => {
  const items = db.prepare('SELECT product_id, product_name, quantity FROM order_items WHERE order_id = ?').all(orderId);
  for (const item of items) {
    const product = db.prepare('SELECT stock_quantity, infinite_stock FROM products WHERE id = ?').get(item.product_id);
    if (!product.infinite_stock) {
      if (product.stock_quantity < item.quantity) {
        throw new ApiError(409, `Insufficient stock for ${item.product_name}`);
      }
      adjustStock({
        productId: item.product_id,
        delta: -item.quantity,
        type: 'order',
        reason,
        referenceType: 'order',
        referenceId: orderId,
        userId
      }, db);
    }
  }
};

const releaseOrderStock = (orderId, userId, reason = 'Order returned or cancelled') => {
  const items = db.prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?').all(orderId);
  for (const item of items) {
    const product = db.prepare('SELECT infinite_stock FROM products WHERE id = ?').get(item.product_id);
    if (!product.infinite_stock) {
      adjustStock({
        productId: item.product_id,
        delta: item.quantity,
        type: 'order_return',
        reason,
        referenceType: 'order',
        referenceId: orderId,
        userId
      }, db);
    }
  }
};

export const getOrder = (id) => {
  const order = db.prepare(`
    SELECT o.*, c.full_name AS customer_name, c.phone1 AS customer_phone, u.full_name AS employee_name
    FROM orders o
    JOIN customers c ON c.id = o.customer_id
    JOIN users u ON u.id = o.user_id
    WHERE o.id = ?
  `).get(id);
  if (!order) throw new ApiError(404, 'Order not found');

  const items = db.prepare(`
    SELECT oi.*, p.image_path
    FROM order_items oi
    LEFT JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = ?
    ORDER BY oi.id ASC
  `).all(id);

  return { ...order, items };
};

export const listOrders = (query = {}) => {
  const { page, limit, offset } = getPagination(query);
  const filters = [];
  const params = {};

  if (query.status) {
    filters.push('o.status = @status');
    params.status = query.status;
  }
  if (query.customer_id) {
    filters.push('o.customer_id = @customer_id');
    params.customer_id = Number(query.customer_id);
  }
  if (query.search) {
    filters.push('(o.order_number LIKE @search OR c.full_name LIKE @search OR c.phone1 LIKE @search OR o.delivery_company LIKE @search)');
    params.search = `%${query.search}%`;
  }
  if (query.start_date) {
    filters.push('date(o.created_at) >= date(@start_date)');
    params.start_date = query.start_date;
  }
  if (query.end_date) {
    filters.push('date(o.created_at) <= date(@end_date)');
    params.end_date = query.end_date;
  }

  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  const rows = db.prepare(`
    SELECT
      o.id,
      o.order_number,
      o.status,
      o.total,
      o.shipping_cost,
      o.delivery_company,
      o.delivery_type,
      o.total_weight,
      o.wilaya,
      o.municipality,
      o.created_at,
      o.updated_at,
      c.full_name AS customer_name,
      u.full_name AS employee_name
    FROM orders o
    JOIN customers c ON c.id = o.customer_id
    JOIN users u ON u.id = o.user_id
    ${where}
    ORDER BY o.created_at DESC
    LIMIT @limit OFFSET @offset
  `).all({ ...params, limit, offset });
  const { total } = db.prepare(`
    SELECT COUNT(*) AS total
    FROM orders o
    JOIN customers c ON c.id = o.customer_id
    ${where}
  `).get(params);

  return pagedResponse(rows, total, page, limit);
};

export const createOrder = (payload, actorId) => {
  const transaction = db.transaction(() => {
    const customer = db.prepare('SELECT * FROM customers WHERE id = ? AND is_deleted = 0').get(payload.customer_id);
    if (!customer) throw new ApiError(404, 'Customer not found');

    const items = fetchItems(payload.items, db);
    const subtotal = items.reduce((sum, item) => sum + item.line_total, 0);
    if (payload.discount > subtotal) throw new ApiError(422, 'Discount cannot exceed subtotal');
    const totalWeight = calculateTotalWeight(items);
    const total = subtotal - payload.discount + payload.shipping_cost;
    const status = payload.status || 'pending';
    const stockApplied = stockStatuses.has(status) ? 1 : 0;

    if (stockApplied) {
      for (const item of items) {
        if (item.product.stock_quantity < item.quantity) throw new ApiError(409, `Insufficient stock for ${item.product.name}`);
      }
    }

    const orderResult = db.prepare(`
      INSERT INTO orders (
        order_number,
        customer_id,
        user_id,
        status,
        delivery_address,
        wilaya,
        municipality,
        delivery_type,
        shipping_cost,
        delivery_company,
        tracking_number,
        shipment_status,
        total_weight,
        subtotal,
        discount,
        total,
        notes,
        stock_applied
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      generateDocumentNumber('ORD'),
      payload.customer_id,
      actorId,
      status,
      payload.delivery_address || customer.address || null,
      payload.wilaya || customer.wilaya || null,
      payload.municipality || customer.municipality || null,
      payload.delivery_type || 'home',
      payload.shipping_cost,
      payload.delivery_company || null,
      payload.tracking_number || null,
      payload.shipment_status || 'pending',
      totalWeight,
      subtotal,
      payload.discount,
      total,
      payload.notes || null,
      stockApplied
    );

    const itemStatement = db.prepare(`
      INSERT INTO order_items (
        order_id,
        product_id,
        product_name,
        sku,
        pricing_type,
        quantity,
        unit_price,
        line_total
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const item of items) {
      itemStatement.run(
        orderResult.lastInsertRowid,
        item.product_id,
        item.product.name,
        item.product.sku || '',
        item.pricing_type,
        item.quantity,
        item.unit_price,
        item.line_total
      );
    }

    if (stockApplied) {
      applyOrderStock(orderResult.lastInsertRowid, actorId, 'Order created with stock-applied status');
    }

    logActivity({
      userId: actorId,
      action: 'create',
      entityType: 'order',
      entityId: orderResult.lastInsertRowid,
      details: { status, total }
    }, db);

    return getOrder(orderResult.lastInsertRowid);
  });

  return transaction();
};

export const updateOrder = (id, payload, actorId) => {
  const transaction = db.transaction(() => {
    const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!existing) throw new ApiError(404, 'Order not found');
    if (existing.status === 'returned' || existing.status === 'cancelled') {
      throw new ApiError(409, 'Terminal orders cannot be edited');
    }

    const shippingCost = payload.shipping_cost ?? existing.shipping_cost;
    const discount = payload.discount ?? existing.discount;
    if (discount > existing.subtotal) throw new ApiError(422, 'Discount cannot exceed subtotal');
    const total = existing.subtotal - discount + shippingCost;

    db.prepare(`
      UPDATE orders
      SET
        delivery_address = COALESCE(@delivery_address, delivery_address),
        wilaya = COALESCE(@wilaya, wilaya),
        municipality = COALESCE(@municipality, municipality),
        delivery_type = COALESCE(@delivery_type, delivery_type),
        shipping_cost = @shipping_cost,
        delivery_company = COALESCE(@delivery_company, delivery_company),
        tracking_number = COALESCE(@tracking_number, tracking_number),
        shipment_status = COALESCE(@shipment_status, shipment_status),
        discount = @discount,
        total = @total,
        notes = COALESCE(@notes, notes),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = @id
    `).run({
      id,
      delivery_address: payload.delivery_address ?? null,
      wilaya: payload.wilaya ?? null,
      municipality: payload.municipality ?? null,
      delivery_type: payload.delivery_type ?? null,
      shipping_cost: shippingCost,
      delivery_company: payload.delivery_company ?? null,
      tracking_number: payload.tracking_number ?? null,
      shipment_status: payload.shipment_status ?? null,
      discount,
      total,
      notes: payload.notes ?? null
    });

    logActivity({
      userId: actorId,
      action: 'update',
      entityType: 'order',
      entityId: id,
      details: payload
    }, db);

    return getOrder(id);
  });

  return transaction();
};

export const updateOrderStatus = (id, status, actorId) => {
  const transaction = db.transaction(() => {
    const order = db.prepare('SELECT id, status, stock_applied FROM orders WHERE id = ?').get(id);
    if (!order) throw new ApiError(404, 'Order not found');
    if (order.status === status) return getOrder(id);
    if (terminalReleaseStatuses.has(order.status)) {
      throw new ApiError(409, 'Terminal orders cannot change status');
    }

    if (!order.stock_applied && stockStatuses.has(status)) {
      applyOrderStock(id, actorId, `Order status changed to ${status}`);
      order.stock_applied = 1;
    }

    if (order.stock_applied && terminalReleaseStatuses.has(status)) {
      releaseOrderStock(id, actorId, `Order status changed to ${status}`);
      order.stock_applied = 0;
    }

    db.prepare(`
      UPDATE orders
      SET status = ?, stock_applied = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(status, order.stock_applied, id);

    logActivity({
      userId: actorId,
      action: 'status_change',
      entityType: 'order',
      entityId: id,
      details: { from: order.status, to: status }
    }, db);

    return getOrder(id);
  });

  return transaction();
};
