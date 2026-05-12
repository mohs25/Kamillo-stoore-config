import db from '../database/connection.js';
import ApiError from '../utils/ApiError.js';

export const listPrices = (query = {}) => {
  const filters = [];
  const params = {};
  if (query.delivery_company_id) {
    filters.push('sp.delivery_company_id = @delivery_company_id');
    params.delivery_company_id = Number(query.delivery_company_id);
  }
  if (query.wilaya) {
    filters.push('sp.wilaya = @wilaya');
    params.wilaya = query.wilaya;
  }
  if (query.delivery_type) {
    filters.push('sp.delivery_type = @delivery_type');
    params.delivery_type = query.delivery_type;
  }
  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  return db.prepare(`
    SELECT sp.*, dc.name AS company_name
    FROM shipping_prices sp
    JOIN delivery_companies dc ON dc.id = sp.delivery_company_id
    ${where}
    ORDER BY dc.name, sp.wilaya, sp.delivery_type
  `).all(params);
};

export const upsertPrice = (payload) => {
  try {
    const existing = db.prepare(`
      SELECT id FROM shipping_prices
      WHERE delivery_company_id = @delivery_company_id AND wilaya = @wilaya AND delivery_type = @delivery_type
    `).get(payload);
    if (existing) {
      db.prepare(`
        UPDATE shipping_prices SET price = @price, updated_at = CURRENT_TIMESTAMP
        WHERE id = @id
      `).run({ ...payload, id: existing.id });
      return db.prepare('SELECT * FROM shipping_prices WHERE id = ?').get(existing.id);
    }
    const result = db.prepare(`
      INSERT INTO shipping_prices (delivery_company_id, wilaya, delivery_type, price)
      VALUES (@delivery_company_id, @wilaya, @delivery_type, @price)
    `).run(payload);
    return db.prepare('SELECT * FROM shipping_prices WHERE id = ?').get(result.lastInsertRowid);
  } catch (error) {
    if (error?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      throw new ApiError(409, 'Shipping price already exists for this company, wilaya, and delivery type');
    }
    throw error;
  }
};

export const deletePrice = (id) => {
  const price = db.prepare('SELECT id FROM shipping_prices WHERE id = ?').get(id);
  if (!price) throw new ApiError(404, 'Shipping price not found');
  db.prepare('DELETE FROM shipping_prices WHERE id = ?').run(id);
  return { id };
};

export const calculateShipping = (deliveryCompanyId, wilaya, deliveryType = 'home') => {
  const price = db.prepare(`
    SELECT price FROM shipping_prices
    WHERE delivery_company_id = ? AND wilaya = ? AND delivery_type = ?
  `).get(deliveryCompanyId, wilaya, deliveryType);
  return price ? price.price : null;
};
