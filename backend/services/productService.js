import db from '../database/connection.js';
import ApiError from '../utils/ApiError.js';
import { getPagination, pagedResponse } from '../utils/pagination.js';
import { logActivity } from './activityService.js';

const conflictMessage = (error) => {
  if (error?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    throw new ApiError(409, 'Product SKU or barcode already exists');
  }
  throw error;
};

export const getProduct = (id) => {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!product) throw new ApiError(404, 'Product not found');
  return product;
};

export const listProducts = (query = {}) => {
  const { page, limit, offset } = getPagination(query);
  const filters = [];
  const params = {};

  if (query.search) {
    filters.push('(name LIKE @search OR barcode LIKE @search)');
    params.search = `%${query.search}%`;
  }
  if (query.category) {
    filters.push('category = @category');
    params.category = query.category;
  }
  if (query.status) {
    filters.push('status = @status');
    params.status = query.status;
  } else {
    filters.push("status = 'active'");
  }
  if (query.low_stock === 'true') {
    filters.push('stock_quantity <= min_stock_alert');
  }

  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  const rows = db.prepare(`
    SELECT *
    FROM products
    ${where}
    ORDER BY name ASC
    LIMIT @limit OFFSET @offset
  `).all({ ...params, limit, offset });
  const { total } = db.prepare(`SELECT COUNT(*) AS total FROM products ${where}`).get(params);

  return pagedResponse(rows, total, page, limit);
};

export const createProduct = (payload, actorId) => {
  const transaction = db.transaction(() => {
    try {
      const result = db.prepare(`
        INSERT INTO products (
          name,
          sku,
          barcode,
          category,
          description,
          image_path,
          stock_quantity,
          min_stock_alert,
          retail_price,
          half_wholesale_price,
          wholesale_price,
          status,
          pieces_per_pack,
          piece_weight,
          pack_weight,
          box_weight
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        payload.name,
        payload.sku || null,
        payload.barcode || null,
        payload.category || null,
        payload.description || null,
        payload.image_path || null,
        payload.stock_quantity || 0,
        payload.min_stock_alert || 0,
        payload.retail_price,
        payload.half_wholesale_price,
        payload.wholesale_price,
        payload.status,
        payload.pieces_per_pack || null,
        payload.piece_weight || null,
        payload.pack_weight || null,
        payload.box_weight || null
      );

      if (payload.stock_quantity > 0) {
        db.prepare(`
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
          VALUES (?, ?, 'initial_stock', ?, 0, ?, 'Initial product stock', 'product', ?)
        `).run(result.lastInsertRowid, actorId, payload.stock_quantity, payload.stock_quantity, result.lastInsertRowid);
      }

      logActivity({
        userId: actorId,
        action: 'create',
        entityType: 'product',
        entityId: result.lastInsertRowid,
        details: { sku: payload.sku, name: payload.name }
      }, db);

      return getProduct(result.lastInsertRowid);
    } catch (error) {
      conflictMessage(error);
    }
  });

  return transaction();
};

export const updateProduct = (id, payload, actorId) => {
  getProduct(id);
  const allowed = [
    'name',
    'sku',
    'barcode',
    'category',
    'description',
    'image_path',
    'min_stock_alert',
    'retail_price',
    'half_wholesale_price',
    'wholesale_price',
    'status',
    'pieces_per_pack',
    'piece_weight',
    'pack_weight',
    'box_weight'
  ];
  const fields = [];
  const params = { id };

  for (const key of allowed) {
    if (payload[key] !== undefined) {
      fields.push(`${key} = @${key}`);
      params[key] = payload[key] === '' ? null : payload[key];
    }
  }

  if (!fields.length) return getProduct(id);

  try {
    db.prepare(`
      UPDATE products
      SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = @id
    `).run(params);

    logActivity({
      userId: actorId,
      action: 'update',
      entityType: 'product',
      entityId: id,
      details: payload
    });

    return getProduct(id);
  } catch (error) {
    conflictMessage(error);
  }
};

export const updateProductImage = (id, filePath, actorId) => {
  getProduct(id);
  db.prepare(`
    UPDATE products
    SET image_path = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(filePath, id);

  logActivity({
    userId: actorId,
    action: 'upload_image',
    entityType: 'product',
    entityId: id,
    details: { image_path: filePath }
  });

  return getProduct(id);
};

export const disableProduct = (id, actorId) => {
  getProduct(id);
  db.prepare(`
    UPDATE products
    SET status = 'disabled', updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(id);

  logActivity({
    userId: actorId,
    action: 'disable',
    entityType: 'product',
    entityId: id
  });

  return getProduct(id);
};

export const listCategories = () => {
  return db.prepare('SELECT id, name FROM categories ORDER BY name ASC').all();
};

export const createCategory = (name) => {
  try {
    const result = db.prepare('INSERT INTO categories (name) VALUES (?)').run(name);
    return { id: result.lastInsertRowid, name };
  } catch (error) {
    if (error?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      throw new ApiError(409, 'Category already exists');
    }
    throw error;
  }
};
