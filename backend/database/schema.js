import bcrypt from 'bcryptjs';
import db from './connection.js';
import env from '../config/env.js';

const defaultSettings = {
  company_name: 'Local ERP',
  company_logo: '',
  theme_mode: 'light',
  default_language: 'en',
  currency: 'DZD',
  backup_enabled: 'false',
  print_header: '',
  print_footer: '',
  print_show_logo: 'true',
  print_show_phone: 'true',
  print_show_notes: 'true',
  print_paper_size: 'a4',
  print_phone: ''
};

export const initDatabase = () => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'employee')),
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      phone1 TEXT NOT NULL,
      phone2 TEXT,
      wilaya TEXT,
      municipality TEXT,
      address TEXT,
      notes TEXT,
      is_deleted INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      sku TEXT UNIQUE,
      barcode TEXT UNIQUE,
      category TEXT,
      description TEXT,
      image_path TEXT,
      stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
      min_stock_alert INTEGER NOT NULL DEFAULT 0 CHECK (min_stock_alert >= 0),
      retail_price REAL NOT NULL DEFAULT 0 CHECK (retail_price >= 0),
      half_wholesale_price REAL NOT NULL DEFAULT 0 CHECK (half_wholesale_price >= 0),
      wholesale_price REAL NOT NULL DEFAULT 0 CHECK (wholesale_price >= 0),
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
      infinite_stock INTEGER NOT NULL DEFAULT 0,
      pieces_per_pack INTEGER,
      piece_weight REAL,
      pack_weight REAL,
      box_weight REAL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT NOT NULL UNIQUE,
      customer_id INTEGER,
      user_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'returned')),
      subtotal REAL NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
      discount REAL NOT NULL DEFAULT 0 CHECK (discount >= 0),
      total REAL NOT NULL DEFAULT 0 CHECK (total >= 0),
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      returned_at TEXT,
      return_reason TEXT,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      sku TEXT NOT NULL,
      pricing_type TEXT NOT NULL CHECK (pricing_type IN ('retail', 'half_wholesale', 'wholesale')),
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      unit_price REAL NOT NULL CHECK (unit_price >= 0),
      line_total REAL NOT NULL CHECK (line_total >= 0),
      FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      customer_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'shipped', 'delivered', 'returned', 'cancelled')),
      delivery_address TEXT,
      wilaya TEXT,
      municipality TEXT,
      delivery_type TEXT DEFAULT 'home' CHECK (delivery_type IN ('home', 'office')),
      shipping_cost REAL NOT NULL DEFAULT 0 CHECK (shipping_cost >= 0),
      delivery_company TEXT,
      delivery_provider_id INTEGER,
      tracking_number TEXT,
      shipment_status TEXT NOT NULL DEFAULT 'pending',
      delivery_barcode TEXT,
      delivery_label_path TEXT,
      sent_to_delivery INTEGER NOT NULL DEFAULT 0,
      total_weight REAL,
      subtotal REAL NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
      discount REAL NOT NULL DEFAULT 0 CHECK (discount >= 0),
      total REAL NOT NULL DEFAULT 0 CHECK (total >= 0),
      notes TEXT,
      stock_applied INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      sku TEXT NOT NULL,
      pricing_type TEXT NOT NULL CHECK (pricing_type IN ('retail', 'half_wholesale', 'wholesale')),
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      unit_price REAL NOT NULL CHECK (unit_price >= 0),
      line_total REAL NOT NULL CHECK (line_total >= 0),
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS inventory_movements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      user_id INTEGER,
      type TEXT NOT NULL CHECK (type IN ('initial_stock', 'sale', 'sale_return', 'order', 'order_return', 'manual_adjustment', 'correction')),
      quantity INTEGER NOT NULL,
      before_quantity INTEGER NOT NULL,
      after_quantity INTEGER NOT NULL,
      reason TEXT,
      reference_type TEXT,
      reference_id INTEGER,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products(id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id INTEGER,
      details TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS delivery_companies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      is_active INTEGER NOT NULL DEFAULT 1,
      provider_type TEXT,
      api_config TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS shipping_prices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      delivery_company_id INTEGER NOT NULL,
      wilaya TEXT NOT NULL,
      delivery_type TEXT NOT NULL DEFAULT 'home' CHECK (delivery_type IN ('home', 'office')),
      price REAL NOT NULL DEFAULT 0 CHECK (price >= 0),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (delivery_company_id) REFERENCES delivery_companies(id) ON DELETE CASCADE,
      UNIQUE(delivery_company_id, wilaya, delivery_type)
    );

    CREATE TABLE IF NOT EXISTS delivery_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER,
      provider TEXT NOT NULL,
      action TEXT NOT NULL,
      request_body TEXT,
      response_body TEXT,
      status_code INTEGER,
      success INTEGER NOT NULL DEFAULT 0,
      error_message TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS print_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      paper_size TEXT NOT NULL DEFAULT 'a4',
      show_logo INTEGER NOT NULL DEFAULT 1,
      show_phone INTEGER NOT NULL DEFAULT 1,
      show_notes INTEGER NOT NULL DEFAULT 1,
      header_text TEXT,
      footer_text TEXT,
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
    CREATE INDEX IF NOT EXISTS idx_customers_search ON customers(full_name, phone1);
    CREATE INDEX IF NOT EXISTS idx_products_search ON products(name, sku, barcode);
    CREATE INDEX IF NOT EXISTS idx_products_low_stock ON products(stock_quantity, min_stock_alert);
    CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at);
    CREATE INDEX IF NOT EXISTS idx_sales_status ON sales(status);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
    CREATE INDEX IF NOT EXISTS idx_inventory_product ON inventory_movements(product_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_activity_created_at ON activity_logs(created_at);
  `);

  const admin = db.prepare('SELECT id FROM users WHERE username = ?').get(env.SEED_ADMIN_USERNAME);
  if (!admin) {
    const passwordHash = bcrypt.hashSync(env.SEED_ADMIN_PASSWORD, 12);
    db.prepare(`
      INSERT INTO users (full_name, username, password_hash, role, status)
      VALUES (?, ?, ?, 'admin', 'active')
    `).run(env.SEED_ADMIN_FULL_NAME, env.SEED_ADMIN_USERNAME, passwordHash);
  }

  const upsertSetting = db.prepare(`
    INSERT INTO settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO NOTHING
  `);
  for (const [key, value] of Object.entries(defaultSettings)) {
    upsertSetting.run(key, value);
  }

  const seedCategory = db.prepare('INSERT OR IGNORE INTO categories (name) VALUES (?)');
  for (const name of ['إلكترونيات', 'ملابس', 'مواد غذائية', 'منزل', 'صحة وجمال', 'أثاث', 'رياضة', 'كتب', 'ألعاب', 'أخرى']) {
    seedCategory.run(name);
  }

  const seedCompany = db.prepare('INSERT OR IGNORE INTO delivery_companies (name, provider_type) VALUES (?, ?)');
  const companies = [
    ['Yalidine', 'yalidine'],
    ['Nord et Ouest', 'nord_et_ouest'],
    ['Coursa / Casa Tour', null],
    ['ZR Express', 'zr_express'],
    ['EMS البريد السريع', 'ems']
  ];
  for (const [name, providerType] of companies) {
    seedCompany.run(name, providerType);
  }

  const existingTemplate = db.prepare('SELECT id FROM print_templates LIMIT 1').get();
  if (!existingTemplate) {
    db.prepare(`
      INSERT INTO print_templates (name, paper_size, is_default)
      VALUES (?, ?, 1)
    `).run('القالب الافتراضي', 'a4');
  }
};
