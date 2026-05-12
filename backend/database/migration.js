import db from './connection.js';

const columnExists = (table, column) => {
  const cols = db.prepare(`PRAGMA table_info('${table}')`).all();
  return cols.some((c) => c.name === column);
};

export const runMigrations = () => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_version (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const { version } = db.prepare('SELECT COALESCE(MAX(version), 0) AS version FROM schema_version').get();

  if (version < 1) {
    db.transaction(() => {
      if (!columnExists('products', 'infinite_stock')) {
        db.exec('ALTER TABLE products ADD COLUMN infinite_stock INTEGER NOT NULL DEFAULT 0');
      }

      if (!columnExists('orders', 'tracking_number')) {
        db.exec('ALTER TABLE orders ADD COLUMN tracking_number TEXT');
      }
      if (!columnExists('orders', 'shipment_status')) {
        db.exec("ALTER TABLE orders ADD COLUMN shipment_status TEXT NOT NULL DEFAULT 'pending'");
      }

      db.exec(`
        CREATE TABLE IF NOT EXISTS categories (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL UNIQUE,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `);

      db.exec(`
        CREATE TABLE IF NOT EXISTS delivery_companies (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL UNIQUE,
          is_active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `);

      db.exec(`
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
        )
      `);

      const insertCompany = db.prepare('INSERT OR IGNORE INTO delivery_companies (name) VALUES (?)');
      for (const name of ['Yalidine', 'Nord et Ouest', 'Coursa / Casa Tour', 'ZR Express', 'EMS البريد السريع']) {
        insertCompany.run(name);
      }

      const existingPrintTemplate = db.prepare('SELECT id FROM print_templates LIMIT 1').get();
      if (!existingPrintTemplate) {
        db.prepare(`
          INSERT INTO print_templates (name, paper_size, is_default)
          VALUES (?, ?, 1)
        `).run('القالب الافتراضي', 'a4');
      }

      const insertCategory = db.prepare('INSERT OR IGNORE INTO categories (name) VALUES (?)');
      for (const name of ['إلكترونيات', 'ملابس', 'مواد غذائية', 'منزل', 'صحة وجمال', 'أثاث', 'رياضة', 'كتب', 'ألعاب', 'أخرى']) {
        insertCategory.run(name);
      }

      db.prepare('INSERT INTO schema_version (version) VALUES (1)').run();
    })();
  }

  if (version < 2) {
    db.transaction(() => {
      if (!columnExists('products', 'pieces_per_pack')) db.exec('ALTER TABLE products ADD COLUMN pieces_per_pack INTEGER');
      if (!columnExists('products', 'piece_weight')) db.exec('ALTER TABLE products ADD COLUMN piece_weight REAL');
      if (!columnExists('products', 'pack_weight')) db.exec('ALTER TABLE products ADD COLUMN pack_weight REAL');
      if (!columnExists('products', 'box_weight')) db.exec('ALTER TABLE products ADD COLUMN box_weight REAL');
      if (!columnExists('orders', 'total_weight')) db.exec('ALTER TABLE orders ADD COLUMN total_weight REAL');
      if (!columnExists('orders', 'delivery_type')) db.exec("ALTER TABLE orders ADD COLUMN delivery_type TEXT DEFAULT 'home'");

      db.exec(`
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
        )
      `);

      db.prepare('INSERT INTO schema_version (version) VALUES (2)').run();
    })();
  }

  if (version < 3) {
    db.transaction(() => {
      if (!columnExists('delivery_companies', 'provider_type')) db.exec('ALTER TABLE delivery_companies ADD COLUMN provider_type TEXT');
      if (!columnExists('delivery_companies', 'api_config')) db.exec('ALTER TABLE delivery_companies ADD COLUMN api_config TEXT');
      if (!columnExists('delivery_companies', 'updated_at')) db.exec('ALTER TABLE delivery_companies ADD COLUMN updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
      if (!columnExists('orders', 'sent_to_delivery')) db.exec('ALTER TABLE orders ADD COLUMN sent_to_delivery INTEGER NOT NULL DEFAULT 0');
      if (!columnExists('orders', 'delivery_barcode')) db.exec('ALTER TABLE orders ADD COLUMN delivery_barcode TEXT');
      if (!columnExists('orders', 'delivery_label_path')) db.exec('ALTER TABLE orders ADD COLUMN delivery_label_path TEXT');
      if (!columnExists('orders', 'delivery_provider_id')) db.exec('ALTER TABLE orders ADD COLUMN delivery_provider_id INTEGER');

      db.exec(`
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
        )
      `);

      const updateCompany = db.prepare('UPDATE delivery_companies SET provider_type = ? WHERE name = ?');
      updateCompany.run('yalidine', 'Yalidine');
      updateCompany.run('nord_et_ouest', 'Nord et Ouest');
      updateCompany.run('zr_express', 'ZR Express');
      updateCompany.run('ems', 'EMS البريد السريع');

      db.prepare('INSERT INTO schema_version (version) VALUES (3)').run();
    })();
  }
};
