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

const fetchItemsWithPrices = (items, database = db) => {
  const productStatement = database.prepare(`
    SELECT id, name, sku, stock_quantity, retail_price, half_wholesale_price, wholesale_price, status, infinite_stock
    FROM products
    WHERE id = ?
  `);

  return items.map((item) => {
    const product = productStatement.get(item.product_id);
    if (!product || product.status !== 'active') {
      throw new ApiError(404, `Product ${item.product_id} is unavailable`);
    }

    // Skip stock check for infinite stock products
    if (!product.infinite_stock && product.stock_quantity < item.quantity) {
      throw new ApiError(409, `Insufficient stock for ${product.name}`);
    }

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

export const getSale = (id) => {
  const sale = db.prepare(`
    SELECT s.*, c.full_name AS customer_name, c.phone1 AS customer_phone, u.full_name AS employee_name
    FROM sales s
    LEFT JOIN customers c ON c.id = s.customer_id
    JOIN users u ON u.id = s.user_id
    WHERE s.id = ?
  `).get(id);
  if (!sale) throw new ApiError(404, 'Sale not found');

  const items = db.prepare(`
    SELECT si.*, p.image_path
    FROM sale_items si
    LEFT JOIN products p ON p.id = si.product_id
    WHERE si.sale_id = ?
    ORDER BY si.id ASC
  `).all(id);

  return { ...sale, items };
};

export const listSales = (query = {}) => {
  const { page, limit, offset } = getPagination(query);
  const filters = [];
  const params = {};

  if (query.status) {
    filters.push('s.status = @status');
    params.status = query.status;
  }
  if (query.customer_id) {
    filters.push('s.customer_id = @customer_id');
    params.customer_id = Number(query.customer_id);
  }
  if (query.start_date) {
    filters.push('date(s.created_at) >= date(@start_date)');
    params.start_date = query.start_date;
  }
  if (query.end_date) {
    filters.push('date(s.created_at) <= date(@end_date)');
    params.end_date = query.end_date;
  }
  if (query.search) {
    filters.push('(s.invoice_number LIKE @search OR c.full_name LIKE @search OR c.phone1 LIKE @search)');
    params.search = `%${query.search}%`;
  }

  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  const rows = db.prepare(`
    SELECT
      s.id,
      s.invoice_number,
      s.status,
      s.subtotal,
      s.discount,
      s.total,
      s.created_at,
      s.returned_at,
      c.full_name AS customer_name,
      u.full_name AS employee_name
    FROM sales s
    LEFT JOIN customers c ON c.id = s.customer_id
    JOIN users u ON u.id = s.user_id
    ${where}
    ORDER BY s.created_at DESC
    LIMIT @limit OFFSET @offset
  `).all({ ...params, limit, offset });
  const { total } = db.prepare(`
    SELECT COUNT(*) AS total
    FROM sales s
    LEFT JOIN customers c ON c.id = s.customer_id
    ${where}
  `).get(params);

  return pagedResponse(rows, total, page, limit);
};

export const createSale = (payload, actorId) => {
  const transaction = db.transaction(() => {
    if (payload.customer_id) {
      const customer = db.prepare('SELECT id FROM customers WHERE id = ? AND is_deleted = 0').get(payload.customer_id);
      if (!customer) throw new ApiError(404, 'Customer not found');
    }

    const items = fetchItemsWithPrices(payload.items, db);

    const subtotal = items.reduce((sum, item) => sum + item.line_total, 0);
    if (payload.discount > subtotal) {
      throw new ApiError(422, 'Discount cannot exceed subtotal');
    }
    const total = subtotal - payload.discount;

    const saleResult = db.prepare(`
      INSERT INTO sales (invoice_number, customer_id, user_id, subtotal, discount, total, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(generateDocumentNumber('INV'), payload.customer_id || null, actorId, subtotal, payload.discount, total, payload.notes || null);

    const itemStatement = db.prepare(`
      INSERT INTO sale_items (
        sale_id,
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

    const deductStock = db.prepare(`
      UPDATE products SET stock_quantity = stock_quantity - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND stock_quantity >= ?
    `);

    for (const item of items) {
      itemStatement.run(
        saleResult.lastInsertRowid,
        item.product_id,
        item.product.name,
        item.product.sku || '',
        item.pricing_type,
        item.quantity,
        item.unit_price,
        item.line_total
      );
      if (!item.product.infinite_stock) {
        const result = deductStock.run(item.quantity, item.product_id, item.quantity);
        if (result.changes === 0) throw new ApiError(409, `Insufficient stock for ${item.product.name}`);

        const { stock_quantity: afterStock } = db.prepare('SELECT stock_quantity FROM products WHERE id = ?').get(item.product_id);
        db.prepare(`
          INSERT INTO inventory_movements (product_id, user_id, type, quantity, before_quantity, after_quantity, reason, reference_type, reference_id)
          VALUES (?, ?, 'sale', ?, ?, ?, 'Sale completed', 'sale', ?)
        `).run(item.product_id, actorId, -item.quantity, item.product.stock_quantity, afterStock, saleResult.lastInsertRowid);
      }
    }

    logActivity({
      userId: actorId,
      action: 'create',
      entityType: 'sale',
      entityId: saleResult.lastInsertRowid,
      details: { invoice_number: saleResult.lastInsertRowid, total }
    }, db);

    return getSale(saleResult.lastInsertRowid);
  });

  return transaction();
};

export const returnSale = (id, reason, actorId) => {
  const transaction = db.transaction(() => {
    const sale = db.prepare('SELECT id, status FROM sales WHERE id = ?').get(id);
    if (!sale) throw new ApiError(404, 'Sale not found');
    if (sale.status === 'returned') throw new ApiError(409, 'Sale has already been returned');

    const items = db.prepare('SELECT product_id, quantity FROM sale_items WHERE sale_id = ?').all(id);
    for (const item of items) {
      const product = db.prepare('SELECT infinite_stock FROM products WHERE id = ?').get(item.product_id);
      if (product && !product.infinite_stock) {
        adjustStock({
          productId: item.product_id,
          delta: item.quantity,
          type: 'sale_return',
          reason,
          referenceType: 'sale',
          referenceId: id,
          userId: actorId
        }, db);
      }
    }

    db.prepare(`
      UPDATE sales
      SET status = 'returned', returned_at = CURRENT_TIMESTAMP, return_reason = ?
      WHERE id = ?
    `).run(reason, id);

    logActivity({
      userId: actorId,
      action: 'return',
      entityType: 'sale',
      entityId: id,
      details: { reason }
    }, db);

    return getSale(id);
  });

  return transaction();
};

export const getInvoice = (id) => {
  const sale = getSale(id);
  const settings = Object.fromEntries(db.prepare('SELECT key, value FROM settings').all().map((row) => [row.key, row.value]));
  return { sale, settings };
};
