import Database from 'better-sqlite3'
import { join } from 'path'
import { mkdirSync, existsSync } from 'fs'

export interface QueryResult {
  rows: any[]
  changes: number
  lastInsertRowid: number | bigint
}

export class DatabaseManager {
  private db: Database.Database | null = null
  private dbPath: string

  constructor(dbPath: string) {
    this.dbPath = dbPath
  }

  async initialize(): Promise<void> {
    const dir = join(this.dbPath, '..')
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true })
    }

    this.db = new Database(this.dbPath)
    this.db.pragma('journal_mode = WAL')
    this.db.pragma('foreign_keys = ON')
    this.db.pragma('busy_timeout = 5000')

    await this.runMigrations()
  }

  private async runMigrations(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized')

    const migrations = [
      // Migration 1: Core tables
      `
        CREATE TABLE IF NOT EXISTS companies (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          trade_name TEXT,
          gstin TEXT UNIQUE,
          pan TEXT,
          address TEXT,
          city TEXT,
          state TEXT,
          pincode TEXT,
          phone TEXT,
          email TEXT,
          website TEXT,
          logo_path TEXT,
          invoice_prefix TEXT DEFAULT 'INV',
          invoice_start_number INTEGER DEFAULT 1,
          gst_type TEXT DEFAULT 'regular' CHECK (gst_type IN ('regular', 'composition', 'unregistered')),
          is_active INTEGER DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `,
      `
        CREATE TABLE IF NOT EXISTS parties (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          company_id INTEGER NOT NULL,
          name TEXT NOT NULL,
          trade_name TEXT,
          gstin TEXT,
          pan TEXT,
          address TEXT,
          city TEXT,
          state TEXT,
          pincode TEXT,
          phone TEXT,
          email TEXT,
          contact_person TEXT,
          party_type TEXT DEFAULT 'customer' CHECK (party_type IN ('customer', 'supplier', 'both')),
          credit_limit REAL DEFAULT 0,
          credit_days INTEGER DEFAULT 0,
          opening_balance REAL DEFAULT 0,
          opening_balance_type TEXT DEFAULT 'dr' CHECK (opening_balance_type IN ('dr', 'cr')),
          is_active INTEGER DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
        )
      `,
      `
        CREATE TABLE IF NOT EXISTS units (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          company_id INTEGER NOT NULL,
          name TEXT NOT NULL,
          short_name TEXT NOT NULL,
          decimals INTEGER DEFAULT 2,
          is_active INTEGER DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
        )
      `,
      `
        CREATE TABLE IF NOT EXISTS tax_groups (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          company_id INTEGER NOT NULL,
          name TEXT NOT NULL,
          description TEXT,
          is_active INTEGER DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
        )
      `,
      `
        CREATE TABLE IF NOT EXISTS tax_group_rates (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          tax_group_id INTEGER NOT NULL,
          tax_type TEXT NOT NULL CHECK (tax_type IN ('cgst', 'sgst', 'igst', 'cess')),
          rate REAL NOT NULL DEFAULT 0,
          FOREIGN KEY (tax_group_id) REFERENCES tax_groups(id) ON DELETE CASCADE
        )
      `,
      `
        CREATE TABLE IF NOT EXISTS items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          company_id INTEGER NOT NULL,
          name TEXT NOT NULL,
          sku TEXT,
          barcode TEXT,
          unit_id INTEGER,
          tax_group_id INTEGER,
          hsn_sac TEXT,
          description TEXT,
          item_type TEXT DEFAULT 'goods' CHECK (item_type IN ('goods', 'service')),
          sale_rate REAL DEFAULT 0,
          purchase_rate REAL DEFAULT 0,
          mrp REAL DEFAULT 0,
          opening_stock REAL DEFAULT 0,
          opening_stock_value REAL DEFAULT 0,
          reorder_level REAL DEFAULT 0,
          is_active INTEGER DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
          FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE SET NULL,
          FOREIGN KEY (tax_group_id) REFERENCES tax_groups(id) ON DELETE SET NULL
        )
      `,
      // Migration 2: Transaction tables
      `
        CREATE TABLE IF NOT EXISTS vouchers (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          company_id INTEGER NOT NULL,
          voucher_type TEXT NOT NULL CHECK (voucher_type IN ('sales', 'purchase', 'receipt', 'payment', 'journal', 'credit_note', 'debit_note', 'delivery_note', 'purchase_order', 'sales_order')),
          voucher_number TEXT NOT NULL,
          voucher_date DATE NOT NULL,
          party_id INTEGER,
          reference TEXT,
          narration TEXT,
          subtotal REAL DEFAULT 0,
          total_tax REAL DEFAULT 0,
          total_discount REAL DEFAULT 0,
          round_off REAL DEFAULT 0,
          grand_total REAL DEFAULT 0,
          status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'confirmed', 'cancelled')),
          is_editable INTEGER DEFAULT 1,
          created_by INTEGER,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
          FOREIGN KEY (party_id) REFERENCES parties(id) ON DELETE SET NULL,
          UNIQUE(company_id, voucher_type, voucher_number)
        )
      `,
      `
        CREATE TABLE IF NOT EXISTS voucher_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          voucher_id INTEGER NOT NULL,
          item_id INTEGER,
          description TEXT,
          hsn_sac TEXT,
          quantity REAL DEFAULT 0,
          unit_id INTEGER,
          rate REAL DEFAULT 0,
          discount_percent REAL DEFAULT 0,
          discount_amount REAL DEFAULT 0,
          taxable_amount REAL DEFAULT 0,
          cgst_rate REAL DEFAULT 0,
          cgst_amount REAL DEFAULT 0,
          sgst_rate REAL DEFAULT 0,
          sgst_amount REAL DEFAULT 0,
          igst_rate REAL DEFAULT 0,
          igst_amount REAL DEFAULT 0,
          cess_rate REAL DEFAULT 0,
          cess_amount REAL DEFAULT 0,
          total_amount REAL DEFAULT 0,
          sort_order INTEGER DEFAULT 0,
          FOREIGN KEY (voucher_id) REFERENCES vouchers(id) ON DELETE CASCADE,
          FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE SET NULL,
          FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE SET NULL
        )
      `,
      `
        CREATE TABLE IF NOT EXISTS ledger_entries (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          company_id INTEGER NOT NULL,
          voucher_id INTEGER,
          voucher_type TEXT,
          voucher_number TEXT,
          voucher_date DATE NOT NULL,
          party_id INTEGER,
          account_name TEXT NOT NULL,
          debit REAL DEFAULT 0,
          credit REAL DEFAULT 0,
          narration TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
          FOREIGN KEY (voucher_id) REFERENCES vouchers(id) ON DELETE SET NULL,
          FOREIGN KEY (party_id) REFERENCES parties(id) ON DELETE SET NULL
        )
      `,
      // Migration 3: Stock tracking
      `
        CREATE TABLE IF NOT EXISTS stock_movements (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          company_id INTEGER NOT NULL,
          item_id INTEGER NOT NULL,
          voucher_id INTEGER,
          voucher_type TEXT,
          voucher_number TEXT,
          voucher_date DATE NOT NULL,
          movement_type TEXT NOT NULL CHECK (movement_type IN ('in', 'out', 'adjustment')),
          quantity REAL NOT NULL,
          rate REAL DEFAULT 0,
          value REAL DEFAULT 0,
          batch_no TEXT,
          expiry_date DATE,
          narration TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
          FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE,
          FOREIGN KEY (voucher_id) REFERENCES vouchers(id) ON DELETE SET NULL
        )
      `,
      // Migration 4: Settings
      `
        CREATE TABLE IF NOT EXISTS app_settings (
          key TEXT PRIMARY KEY,
          value TEXT,
          description TEXT,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `,
      // Migration 5: Indexes for performance
      `CREATE INDEX IF NOT EXISTS idx_parties_company ON parties(company_id)`,
      `CREATE INDEX IF NOT EXISTS idx_parties_gstin ON parties(gstin)`,
      `CREATE INDEX IF NOT EXISTS idx_items_company ON items(company_id)`,
      `CREATE INDEX IF NOT EXISTS idx_items_barcode ON items(barcode)`,
      `CREATE INDEX IF NOT EXISTS idx_vouchers_company_date ON vouchers(company_id, voucher_date)`,
      `CREATE INDEX IF NOT EXISTS idx_vouchers_party ON vouchers(party_id)`,
      `CREATE INDEX IF NOT EXISTS idx_voucher_items_voucher ON voucher_items(voucher_id)`,
      `CREATE INDEX IF NOT EXISTS idx_ledger_company_date ON ledger_entries(company_id, voucher_date)`,
      `CREATE INDEX IF NOT EXISTS idx_ledger_party ON ledger_entries(party_id)`,
      `CREATE INDEX IF NOT EXISTS idx_stock_item_date ON stock_movements(item_id, voucher_date)`,
    ]

    for (const migration of migrations) {
      this.db.exec(migration)
    }

    // Insert default data
    this.insertDefaults()
  }

  private insertDefaults(): void {
    if (!this.db) return

    // Default units
    const defaultUnits = [
      { name: 'Piece', short_name: 'PCS', decimals: 0 },
      { name: 'Kilogram', short_name: 'KG', decimals: 3 },
      { name: 'Gram', short_name: 'G', decimals: 3 },
      { name: 'Meter', short_name: 'MTR', decimals: 2 },
      { name: 'Liter', short_name: 'LTR', decimals: 3 },
      { name: 'Box', short_name: 'BOX', decimals: 0 },
      { name: 'Dozen', short_name: 'DOZ', decimals: 0 },
    ]

    const insertUnit = this.db.prepare(`
      INSERT OR IGNORE INTO units (company_id, name, short_name, decimals)
      VALUES (1, ?, ?, ?)
    `)

    for (const unit of defaultUnits) {
      insertUnit.run(unit.name, unit.short_name, unit.decimals)
    }

    // Default tax groups
    const taxGroups = [
      { name: 'GST 5%', rates: { cgst: 2.5, sgst: 2.5, igst: 5, cess: 0 } },
      { name: 'GST 12%', rates: { cgst: 6, sgst: 6, igst: 12, cess: 0 } },
      { name: 'GST 18%', rates: { cgst: 9, sgst: 9, igst: 18, cess: 0 } },
      { name: 'GST 28%', rates: { cgst: 14, sgst: 14, igst: 28, cess: 0 } },
      { name: 'GST 0% (Exempt)', rates: { cgst: 0, sgst: 0, igst: 0, cess: 0 } },
      { name: 'GST 3% (Gold)', rates: { cgst: 1.5, sgst: 1.5, igst: 3, cess: 0 } },
      { name: 'GST 5% (Cess)', rates: { cgst: 2.5, sgst: 2.5, igst: 5, cess: 15 } },
    ]

    const insertTaxGroup = this.db.prepare(`
      INSERT OR IGNORE INTO tax_groups (company_id, name, description)
      VALUES (1, ?, ?)
    `)
    const insertTaxRate = this.db.prepare(`
      INSERT OR IGNORE INTO tax_group_rates (tax_group_id, tax_type, rate)
      VALUES (?, ?, ?)
    `)

    for (const tg of taxGroups) {
      const info = insertTaxGroup.run(tg.name, `Standard ${tg.name} tax group`)
      const taxGroupId = info.lastInsertRowid
      if (taxGroupId) {
        insertTaxRate.run(taxGroupId, 'cgst', tg.rates.cgst)
        insertTaxRate.run(taxGroupId, 'sgst', tg.rates.sgst)
        insertTaxRate.run(taxGroupId, 'igst', tg.rates.igst)
        insertTaxRate.run(taxGroupId, 'cess', tg.rates.cess)
      }
    }

    // Default app settings
    const settings = [
      { key: 'theme', value: 'light', description: 'UI theme' },
      { key: 'language', value: 'en', description: 'App language' },
      { key: 'date_format', value: 'DD/MM/YYYY', description: 'Date display format' },
      { key: 'currency_symbol', value: '₹', description: 'Currency symbol' },
      { key: 'decimal_places', value: '2', description: 'Decimal places for amounts' },
      { key: 'auto_backup', value: 'true', description: 'Enable auto backup' },
      { key: 'backup_interval_days', value: '7', description: 'Backup interval in days' },
    ]

    const insertSetting = this.db.prepare(`
      INSERT OR IGNORE INTO app_settings (key, value, description)
      VALUES (?, ?, ?)
    `)

    for (const s of settings) {
      insertSetting.run(s.key, s.value, s.description)
    }
  }

  query(sql: string, params: any[] = []): QueryResult {
    if (!this.db) throw new Error('Database not initialized')
    const stmt = this.db.prepare(sql)
    const rows = stmt.all(...params)
    return {
      rows,
      changes: stmt.changes,
      lastInsertRowid: stmt.lastInsertRowid,
    }
  }

  run(sql: string, params: any[] = []): QueryResult {
    if (!this.db) throw new Error('Database not initialized')
    const stmt = this.db.prepare(sql)
    const result = stmt.run(...params)
    return {
      rows: [],
      changes: result.changes,
      lastInsertRowid: result.lastInsertRowid,
    }
  }

  transaction(queries: { query: string; params?: any[] }[]): QueryResult {
    if (!this.db) throw new Error('Database not initialized')
    const transaction = this.db.transaction((queries) => {
      const results: QueryResult[] = []
      for (const { query, params } of queries) {
        const stmt = this.db!.prepare(query)
        const result = stmt.run(...(params || []))
        results.push({
          rows: [],
          changes: result.changes,
          lastInsertRowid: result.lastInsertRowid,
        })
      }
      return results
    })
    const results = transaction(queries)
    return {
      rows: results,
      changes: results.reduce((sum, r) => sum + r.changes, 0),
      lastInsertRowid: results[results.length - 1]?.lastInsertRowid ?? 0,
    }
  }

  getOne(sql: string, params: any[] = []): any {
    if (!this.db) throw new Error('Database not initialized')
    const stmt = this.db.prepare(sql)
    return stmt.get(...params)
  }

  close(): void {
    this.db?.close()
    this.db = null
  }

  getDatabase(): Database.Database | null {
    return this.db
  }
}