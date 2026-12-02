const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS groq_accounts (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email_or_label TEXT NOT NULL DEFAULT '',
    api_key_encrypted TEXT NOT NULL,
    api_key_hash TEXT NOT NULL UNIQUE,
    key_preview TEXT NOT NULL,
    priority INTEGER NOT NULL DEFAULT 100,
    enabled INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'active',
    cooldown_until TEXT,
    last_error TEXT,
    last_checked_at TEXT,
    last_used_at TEXT,
    whisper_limit_audio_seconds INTEGER,
    whisper_remaining_audio_seconds INTEGER,
    whisper_reset_audio_seconds_at TEXT,
    whisper_limit_requests INTEGER,
    whisper_remaining_requests INTEGER,
    whisper_reset_requests_at TEXT,
    llm_limit_tokens INTEGER,
    llm_remaining_tokens INTEGER,
    llm_reset_tokens_at TEXT,
    llm_limit_requests INTEGER,
    llm_remaining_requests INTEGER,
    llm_reset_requests_at TEXT,
    plan_type TEXT NOT NULL DEFAULT 'free',
    credit_budget_usd DOUBLE PRECISION,
    total_audio_seconds_used DOUBLE PRECISION NOT NULL DEFAULT 0,
    total_tokens_used INTEGER NOT NULL DEFAULT 0,
    total_requests_used INTEGER NOT NULL DEFAULT 0,
    estimated_cost_usd DOUBLE PRECISION NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS groq_usage_logs (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES groq_accounts(id) ON DELETE CASCADE,
    endpoint TEXT NOT NULL,
    model TEXT NOT NULL,
    status_code INTEGER,
    success INTEGER NOT NULL,
    audio_seconds DOUBLE PRECISION NOT NULL DEFAULT 0,
    tokens_used INTEGER NOT NULL DEFAULT 0,
    estimated_cost_usd DOUBLE PRECISION NOT NULL DEFAULT 0,
    remaining_audio_seconds INTEGER,
    remaining_tokens INTEGER,
    remaining_requests INTEGER,
    failover_from_account_id TEXT,
    error_message TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS gateway_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_groq_accounts_priority ON groq_accounts(priority, created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_groq_usage_logs_created ON groq_usage_logs(created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_groq_usage_logs_account ON groq_usage_logs(account_id, created_at DESC)`,
];

function convertPgParamsToSqlite(sql, params = []) {
  const orderedParams = [];
  const convertedSql = sql.replace(/\$(\d+)/g, (_, numStr) => {
    const idx = parseInt(numStr, 10) - 1;
    orderedParams.push(params[idx] === undefined ? null : params[idx]);
    return '?';
  });
  return { sql: convertedSql, params: orderedParams };
}

class GatewayDatabase {
  constructor() {
    this.engine = null; // 'postgres' | 'sqlite'
    this.pgPool = null;
    this.sqliteDb = null;
    this.sqlitePath = null;
    this.initialized = false;
    this.initPromise = null;
    this.lastFallbackReason = null;
  }

  async init() {
    if (this.initialized) return this.getStatus();
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      const databaseUrl = (process.env.DATABASE_URL || '').trim();
      const forceSqlite = process.env.GATEWAY_DB_ENGINE === 'sqlite';

      if (databaseUrl && !forceSqlite) {
        try {
          const pool = new Pool({
            connectionString: databaseUrl,
            connectionTimeoutMillis: 4000,
            idleTimeoutMillis: 30000,
          });
          await pool.query('SELECT 1');
          this.pgPool = pool;
          this.engine = 'postgres';
          await this.runSchemaMigrations();
          this.initialized = true;
          console.log('[DB] Conectado a PostgreSQL para el API Gateway de Groq');
          return this.getStatus();
        } catch (err) {
          this.lastFallbackReason = err.message;
          console.warn(`[DB] No se pudo conectar a PostgreSQL (${err.message}). Activando fallback automático a SQLite local.`);
          if (this.pgPool) {
            await this.pgPool.end().catch(() => {});
            this.pgPool = null;
          }
        }
      }

      this.initSqlite();
      await this.runSchemaMigrations();
      this.initialized = true;
      console.log(`[DB] Modo SQLite local activo en ${this.sqlitePath}`);
      return this.getStatus();
    })();

    try {
      return await this.initPromise;
    } catch (err) {
      this.initPromise = null;
      throw err;
    }
  }

  initSqlite() {
    const { DatabaseSync } = require('node:sqlite');
    const configured = process.env.SQLITE_DB_PATH || path.join(__dirname, '..', '..', 'data', 'gateway.db');
    this.sqlitePath = path.isAbsolute(configured)
      ? configured
      : path.resolve(path.join(__dirname, '..', '..'), configured);

    fs.mkdirSync(path.dirname(this.sqlitePath), { recursive: true });
    this.sqliteDb = new DatabaseSync(this.sqlitePath);
    this.sqliteDb.exec('PRAGMA foreign_keys = ON;');
    this.sqliteDb.exec('PRAGMA journal_mode = WAL;');
    this.engine = 'sqlite';
  }

  async runSchemaMigrations() {
    for (const stmt of SCHEMA_STATEMENTS) {
      if (this.engine === 'postgres') {
        await this.pgPool.query(stmt);
      } else {
        this.sqliteDb.exec(stmt);
      }
    }
  }

  async ensureInitialized() {
    if (!this.initialized) {
      await this.init();
    }
  }

  async query(sql, params = []) {
    await this.ensureInitialized();
    if (this.engine === 'postgres') {
      const result = await this.pgPool.query(sql, params);
      return result.rows;
    }
    const { sql: sqliteSql, params: sqliteParams } = convertPgParamsToSqlite(sql, params);
    const stmt = this.sqliteDb.prepare(sqliteSql);
    return stmt.all(...sqliteParams);
  }

  async get(sql, params = []) {
    const rows = await this.query(sql, params);
    return rows[0] || null;
  }

  async run(sql, params = []) {
    await this.ensureInitialized();
    if (this.engine === 'postgres') {
      const result = await this.pgPool.query(sql, params);
      return { changes: result.rowCount || 0 };
    }
    const { sql: sqliteSql, params: sqliteParams } = convertPgParamsToSqlite(sql, params);
    const stmt = this.sqliteDb.prepare(sqliteSql);
    const info = stmt.run(...sqliteParams);
    return { changes: Number(info.changes || 0) };
  }

  getStatus() {
    return {
      engine: this.engine || 'uninitialized',
      initialized: this.initialized,
      postgresConfigured: Boolean((process.env.DATABASE_URL || '').trim()),
      sqlitePath: this.engine === 'sqlite' ? this.sqlitePath : null,
      fallbackReason: this.lastFallbackReason,
    };
  }

  async close() {
    if (this.pgPool) {
      await this.pgPool.end().catch(() => {});
      this.pgPool = null;
    }
    if (this.sqliteDb) {
      this.sqliteDb.close();
      this.sqliteDb = null;
    }
    this.initialized = false;
    this.initPromise = null;
    this.engine = null;
  }
}

const database = new GatewayDatabase();
module.exports = { database, GatewayDatabase, convertPgParamsToSqlite };
