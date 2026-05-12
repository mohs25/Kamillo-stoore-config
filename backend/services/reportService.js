import db from '../database/connection.js';

const dateFilters = (alias, query) => {
  const filters = [];
  const params = {};
  if (query.start_date) {
    filters.push(`date(${alias}.created_at) >= date(@start_date)`);
    params.start_date = query.start_date;
  }
  if (query.end_date) {
    filters.push(`date(${alias}.created_at) <= date(@end_date)`);
    params.end_date = query.end_date;
  }
  return { filters, params };
};

export const dailySalesReport = (query = {}) => {
  const { filters, params } = dateFilters('s', query);
  filters.push("s.status = 'completed'");
  const where = `WHERE ${filters.join(' AND ')}`;
  return db.prepare(`
    SELECT
      date(s.created_at) AS date,
      COUNT(*) AS sales_count,
      COALESCE(SUM(s.subtotal), 0) AS subtotal,
      COALESCE(SUM(s.discount), 0) AS discounts,
      COALESCE(SUM(s.total), 0) AS total
    FROM sales s
    ${where}
    GROUP BY date(s.created_at)
    ORDER BY date(s.created_at) DESC
  `).all(params);
};

export const monthlySalesReport = () => db.prepare(`
  SELECT
    strftime('%Y-%m', created_at) AS month,
    COUNT(*) AS sales_count,
    COALESCE(SUM(total), 0) AS total
  FROM sales
  WHERE status = 'completed'
  GROUP BY strftime('%Y-%m', created_at)
  ORDER BY month DESC
  LIMIT 24
`).all();

export const topProductsReport = (query = {}) => {
  const { filters, params } = dateFilters('s', query);
  filters.push("s.status = 'completed'");
  const where = `WHERE ${filters.join(' AND ')}`;
  return db.prepare(`
    SELECT
      si.product_id,
      si.product_name AS name,
      si.sku,
      SUM(si.quantity) AS quantity_sold,
      SUM(si.line_total) AS revenue
    FROM sale_items si
    JOIN sales s ON s.id = si.sale_id
    ${where}
    GROUP BY si.product_id, si.product_name, si.sku
    ORDER BY quantity_sold DESC
    LIMIT 100
  `).all(params);
};

export const employeePerformanceReport = (query = {}) => {
  const filters = ["s.status = 'completed'"];
  const params = {};
  if (query.start_date) {
    filters.push('date(s.created_at) >= date(@start_date)');
    params.start_date = query.start_date;
  }
  if (query.end_date) {
    filters.push('date(s.created_at) <= date(@end_date)');
    params.end_date = query.end_date;
  }
  const joinFilter = filters.length ? `AND ${filters.join(' AND ')}` : '';
  return db.prepare(`
    SELECT
      u.id AS user_id,
      u.full_name,
      u.username,
      COUNT(s.id) AS sales_count,
      COALESCE(SUM(s.total), 0) AS revenue
    FROM users u
    LEFT JOIN sales s ON s.user_id = u.id ${joinFilter}
    GROUP BY u.id, u.full_name, u.username
    ORDER BY revenue DESC
  `).all(params);
};

export const inventoryReport = () => db.prepare(`
  SELECT
    id,
    name,
    sku,
    barcode,
    category,
    stock_quantity,
    min_stock_alert,
    retail_price,
    half_wholesale_price,
    wholesale_price,
    CASE WHEN stock_quantity <= min_stock_alert THEN 1 ELSE 0 END AS is_low_stock
  FROM products
  WHERE status = 'active'
  ORDER BY is_low_stock DESC, name ASC
`).all();

export const returnedSalesReport = (query = {}) => {
  const { filters, params } = dateFilters('s', query);
  filters.push("s.status = 'returned'");
  const where = `WHERE ${filters.join(' AND ')}`;
  return db.prepare(`
    SELECT
      s.id,
      s.invoice_number,
      s.total,
      s.created_at,
      s.returned_at,
      s.return_reason,
      c.full_name AS customer_name,
      u.full_name AS employee_name
    FROM sales s
    LEFT JOIN customers c ON c.id = s.customer_id
    JOIN users u ON u.id = s.user_id
    ${where}
    ORDER BY s.returned_at DESC
  `).all(params);
};

export const revenueAnalytics = () => db.prepare(`
  SELECT
    date(created_at) AS date,
    COALESCE(SUM(CASE WHEN status = 'completed' THEN total ELSE 0 END), 0) AS revenue,
    COALESCE(SUM(CASE WHEN status = 'returned' THEN total ELSE 0 END), 0) AS returned_value,
    COUNT(CASE WHEN status = 'completed' THEN 1 END) AS completed_sales,
    COUNT(CASE WHEN status = 'returned' THEN 1 END) AS returned_sales
  FROM sales
  WHERE date(created_at) >= date('now', '-60 days')
  GROUP BY date(created_at)
  ORDER BY date(created_at) ASC
`).all();

export const getReport = (type, query = {}) => {
  const reports = {
    daily_sales: () => dailySalesReport(query),
    monthly_sales: () => monthlySalesReport(query),
    top_products: () => topProductsReport(query),
    employee_performance: () => employeePerformanceReport(query),
    inventory: () => inventoryReport(query),
    returned_sales: () => returnedSalesReport(query),
    revenue: () => revenueAnalytics(query)
  };
  return reports[type] ? reports[type]() : dailySalesReport(query);
};
