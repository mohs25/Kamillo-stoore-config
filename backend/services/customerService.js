import db from '../database/connection.js';
import ApiError from '../utils/ApiError.js';
import { getPagination, pagedResponse } from '../utils/pagination.js';
import { logActivity } from './activityService.js';

export const getCustomer = (id) => {
  const customer = db.prepare('SELECT * FROM customers WHERE id = ? AND is_deleted = 0').get(id);
  if (!customer) throw new ApiError(404, 'Customer not found');
  return customer;
};

export const listCustomers = (query = {}) => {
  const { page, limit, offset } = getPagination(query);
  const filters = ['is_deleted = 0'];
  const params = {};

  if (query.search) {
    filters.push('(full_name LIKE @search OR phone1 LIKE @search OR phone2 LIKE @search)');
    params.search = `%${query.search}%`;
  }
  if (query.wilaya) {
    filters.push('wilaya = @wilaya');
    params.wilaya = query.wilaya;
  }

  const where = `WHERE ${filters.join(' AND ')}`;
  const rows = db.prepare(`
    SELECT *
    FROM customers
    ${where}
    ORDER BY created_at DESC
    LIMIT @limit OFFSET @offset
  `).all({ ...params, limit, offset });
  const { total } = db.prepare(`SELECT COUNT(*) AS total FROM customers ${where}`).get(params);

  return pagedResponse(rows, total, page, limit);
};

export const createCustomer = (payload, actorId) => {
  const result = db.prepare(`
    INSERT INTO customers (full_name, phone1, phone2, wilaya, municipality, address, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    payload.full_name,
    payload.phone1,
    payload.phone2 || null,
    payload.wilaya || null,
    payload.municipality || null,
    payload.address || null,
    payload.notes || null
  );

  logActivity({
    userId: actorId,
    action: 'create',
    entityType: 'customer',
    entityId: result.lastInsertRowid,
    details: { full_name: payload.full_name, phone1: payload.phone1 }
  });

  return getCustomer(result.lastInsertRowid);
};

export const updateCustomer = (id, payload, actorId) => {
  getCustomer(id);
  db.prepare(`
    UPDATE customers
    SET
      full_name = ?,
      phone1 = ?,
      phone2 = ?,
      wilaya = ?,
      municipality = ?,
      address = ?,
      notes = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    payload.full_name,
    payload.phone1,
    payload.phone2 || null,
    payload.wilaya || null,
    payload.municipality || null,
    payload.address || null,
    payload.notes || null,
    id
  );

  logActivity({
    userId: actorId,
    action: 'update',
    entityType: 'customer',
    entityId: id,
    details: { full_name: payload.full_name }
  });

  return getCustomer(id);
};

export const deleteCustomer = (id, actorId) => {
  getCustomer(id);
  db.prepare(`
    UPDATE customers
    SET is_deleted = 1, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(id);

  logActivity({
    userId: actorId,
    action: 'delete',
    entityType: 'customer',
    entityId: id
  });

  return { message: 'Customer deleted successfully' };
};

export const getCustomerHistory = (id) => {
  const customer = getCustomer(id);
  const sales = db.prepare(`
    SELECT id, invoice_number, status, total, created_at, returned_at
    FROM sales
    WHERE customer_id = ?
    ORDER BY created_at DESC
    LIMIT 100
  `).all(id);
  const orders = db.prepare(`
    SELECT id, order_number, status, total, shipping_cost, delivery_company, created_at
    FROM orders
    WHERE customer_id = ?
    ORDER BY created_at DESC
    LIMIT 100
  `).all(id);

  return { customer, sales, orders };
};
