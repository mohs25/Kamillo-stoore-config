import db from '../database/connection.js';
import { getProvider, getActiveProviders } from './delivery/index.js';
import * as deliveryService from './deliveryService.js';

const logDelivery = (params) => {
  db.prepare(`
    INSERT INTO delivery_logs (order_id, provider, action, request_body, response_body, status_code, success, error_message)
    VALUES (@order_id, @provider, @action, @request_body, @response_body, @status_code, @success, @error_message)
  `).run({
    order_id: params.order_id || null,
    provider: params.provider || '',
    action: params.action || '',
    request_body: params.request_body ? JSON.stringify(params.request_body) : null,
    response_body: params.response_body ? JSON.stringify(params.response_body).slice(0, 5000) : null,
    status_code: params.status_code || null,
    success: params.success ? 1 : 0,
    error_message: params.error_message ? String(params.error_message).slice(0, 2000) : null
  });
};

export const sendToDelivery = async (orderId, userId) => {
  const order = db.prepare(`
    SELECT o.*, c.full_name AS customer_name, c.phone1 AS customer_phone
    FROM orders o
    JOIN customers c ON c.id = o.customer_id
    WHERE o.id = ?
  `).get(orderId);
  if (!order) throw new Error('Order not found');
  if (order.sent_to_delivery) throw new Error('Order already sent to delivery company');

  const provider = getProvider(order.delivery_company);
  if (!provider) throw new Error(`No delivery provider found for ${order.delivery_company}`);
  if (!provider.enabled) throw new Error(`Delivery provider ${order.delivery_company} is not configured (missing API key)`);

  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);

  const orderPayload = {
    customer_name: order.customer_name,
    customer_phone: order.customer_phone,
    wilaya: order.wilaya,
    municipality: order.municipality,
    delivery_address: order.delivery_address,
    total_weight: order.total_weight,
    shipping_cost: order.shipping_cost,
    delivery_type: order.delivery_type || 'home',
    notes: order.notes,
    items: items.map((i) => ({
      product_name: i.product_name,
      quantity: i.quantity,
      unit_price: i.unit_price
    }))
  };

  let result;
  try {
    result = await provider.createShipment(orderPayload);
  } catch (error) {
    logDelivery({
      order_id: orderId,
      provider: provider.name,
      action: 'create_shipment',
      request_body: orderPayload,
      response_body: null,
      status_code: error.status || 500,
      success: false,
      error_message: error.message
    });
    throw error;
  }

  db.prepare(`
    UPDATE orders SET
      tracking_number = @tracking_number,
      delivery_barcode = @barcode,
      delivery_label_path = @label_url,
      shipment_status = @status,
      sent_to_delivery = 1,
      delivery_provider_id = (SELECT id FROM delivery_companies WHERE name = @delivery_company),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = @id
  `).run({
    id: orderId,
    tracking_number: result?.tracking_number || null,
    barcode: result?.barcode || null,
    label_url: result?.label_url || null,
    status: result?.status || 'in_transit',
    delivery_company: order.delivery_company
  });

  logDelivery({
    order_id: orderId,
    provider: provider.name,
    action: 'create_shipment',
    request_body: orderPayload,
    response_body: result,
    status_code: 200,
    success: true
  });

  return db.prepare(`
    SELECT id, order_number, tracking_number, delivery_barcode, delivery_label_path, shipment_status, sent_to_delivery
    FROM orders WHERE id = ?
  `).get(orderId);
};

export const syncShipmentStatus = async (orderId) => {
  const order = db.prepare('SELECT id, tracking_number, delivery_company FROM orders WHERE id = ? AND sent_to_delivery = 1').get(orderId);
  if (!order || !order.tracking_number) throw new Error('Order not sent to delivery or missing tracking number');

  const provider = getProvider(order.delivery_company);
  if (!provider) throw new Error(`No provider for ${order.delivery_company}`);

  try {
    const result = await provider.getShipmentStatus(order.tracking_number);
    db.prepare('UPDATE orders SET shipment_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(result.status, orderId);

    logDelivery({
      order_id: orderId,
      provider: provider.name,
      action: 'sync_status',
      request_body: { tracking: order.tracking_number },
      response_body: result,
      status_code: 200,
      success: true
    });

    return result.status;
  } catch (error) {
    logDelivery({
      order_id: orderId,
      provider: provider.name,
      action: 'sync_status',
      request_body: { tracking: order.tracking_number },
      response_body: null,
      status_code: error.status || 500,
      success: false,
      error_message: error.message
    });
    throw error;
  }
};

export const syncAllPendingStatuses = async () => {
  const orders = db.prepare(`
    SELECT id, tracking_number, delivery_company
    FROM orders
    WHERE sent_to_delivery = 1
      AND shipment_status NOT IN ('delivered', 'failed')
      AND tracking_number IS NOT NULL
  `).all();

  const results = [];
  for (const order of orders) {
    try {
      const status = await syncShipmentStatus(order.id);
      results.push({ order_id: order.id, status, success: true });
    } catch (error) {
      results.push({ order_id: order.id, error: error.message, success: false });
    }
  }
  return results;
};

export const getDeliveryLabel = async (orderId, format = 'pdf') => {
  const order = db.prepare('SELECT id, tracking_number, delivery_company, delivery_label_path FROM orders WHERE id = ? AND sent_to_delivery = 1').get(orderId);
  if (!order) throw new Error('Order not found or not sent to delivery');

  if (order.delivery_label_path && format === 'pdf') {
    return { url: order.delivery_label_path, format };
  }

  const provider = getProvider(order.delivery_company);
  if (!provider) throw new Error(`No provider for ${order.delivery_company}`);

  try {
    const result = await provider.getLabel(order.tracking_number, format);
    return result;
  } catch (error) {
    logDelivery({
      order_id: orderId,
      provider: provider.name,
      action: 'get_label',
      request_body: { tracking: order.tracking_number, format },
      status_code: error.status || 500,
      success: false,
      error_message: error.message
    });
    throw error;
  }
};

export const getDeliveryLogs = (orderId) => {
  return db.prepare(`
    SELECT * FROM delivery_logs WHERE order_id = ? ORDER BY created_at DESC LIMIT 50
  `).all(orderId);
};
