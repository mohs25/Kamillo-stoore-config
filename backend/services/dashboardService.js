import db from '../database/connection.js';
import { listLowStock } from './inventoryService.js';
import { listRecentActivity } from './activityService.js';

const firstValue = (sql, params = {}) => {
  const row = db.prepare(sql).get(params);
  return Object.values(row || { value: 0 })[0] || 0;
};

export const getDashboard = () => {
  const totalSales = firstValue("SELECT COALESCE(SUM(total), 0) AS value FROM sales WHERE status = 'completed'");
  const dailySales = firstValue("SELECT COALESCE(SUM(total), 0) AS value FROM sales WHERE status = 'completed' AND date(created_at) = date('now', 'localtime')");
  const monthlySales = firstValue("SELECT COALESCE(SUM(total), 0) AS value FROM sales WHERE status = 'completed' AND strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now', 'localtime')");
  const totalOrders = firstValue('SELECT COUNT(*) AS value FROM orders');
  const pendingOrders = firstValue("SELECT COUNT(*) AS value FROM orders WHERE status IN ('pending', 'confirmed', 'shipped')");
  const deliveredOrders = firstValue("SELECT COUNT(*) AS value FROM orders WHERE status = 'delivered'");
  const lowStockProducts = firstValue("SELECT COUNT(*) AS value FROM products WHERE status = 'active' AND stock_quantity <= min_stock_alert");
  const totalCustomers = firstValue('SELECT COUNT(*) AS value FROM customers WHERE is_deleted = 0');

  const latestSales = db.prepare(`
    SELECT s.id, s.invoice_number, s.total, s.status, s.created_at, c.full_name AS customer_name
    FROM sales s
    LEFT JOIN customers c ON c.id = s.customer_id
    ORDER BY s.created_at DESC
    LIMIT 8
  `).all();

  const latestOrders = db.prepare(`
    SELECT o.id, o.order_number, o.status, o.total, o.created_at, c.full_name AS customer_name
    FROM orders o
    JOIN customers c ON c.id = o.customer_id
    ORDER BY o.created_at DESC
    LIMIT 8
  `).all();

  const topProducts = db.prepare(`
    SELECT
      si.product_id,
      si.product_name AS name,
      si.sku,
      SUM(si.quantity) AS quantity_sold,
      SUM(si.line_total) AS revenue
    FROM sale_items si
    JOIN sales s ON s.id = si.sale_id
    WHERE s.status = 'completed'
    GROUP BY si.product_id, si.product_name, si.sku
    ORDER BY quantity_sold DESC
    LIMIT 8
  `).all();

  const salesTrend = db.prepare(`
    SELECT date(created_at) AS date, COALESCE(SUM(total), 0) AS total
    FROM sales
    WHERE status = 'completed' AND date(created_at) >= date('now', '-13 days')
    GROUP BY date(created_at)
    ORDER BY date(created_at) ASC
  `).all();

  return {
    stats: {
      totalSales,
      dailySales,
      monthlySales,
      totalOrders,
      pendingOrders,
      deliveredOrders,
      lowStockProducts,
      totalCustomers
    },
    latestSales,
    latestOrders,
    lowStockAlerts: listLowStock().slice(0, 10),
    topProducts,
    recentActivity: listRecentActivity(12),
    salesTrend
  };
};
