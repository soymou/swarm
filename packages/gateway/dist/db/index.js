import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { config } from "../config.js";
import * as schema from "./schema.js";
let _db = null;
export function getDb() {
    if (_db)
        return _db;
    const dbDir = join(config.dataDir, "db");
    mkdirSync(dbDir, { recursive: true });
    const sqlite = new Database(join(dbDir, "swarm.db"));
    sqlite.run("PRAGMA journal_mode = WAL");
    sqlite.run("PRAGMA foreign_keys = ON");
    _db = drizzle(sqlite, { schema });
    // Run migrations inline (simple approach for MVP)
    sqlite.run(`
    CREATE TABLE IF NOT EXISTS nodes (
      node_id TEXT PRIMARY KEY,
      gateway_id TEXT NOT NULL,
      api_key_hash TEXT NOT NULL,
      metadata TEXT,
      connected_at INTEGER,
      last_seen_at INTEGER,
      created_at INTEGER NOT NULL
    )
  `);
    sqlite.run(`
    CREATE TABLE IF NOT EXISTS agents (
      agent_id TEXT PRIMARY KEY,
      node_id TEXT NOT NULL REFERENCES nodes(node_id),
      name TEXT NOT NULL,
      description TEXT,
      permissions TEXT,
      metadata TEXT,
      created_at INTEGER NOT NULL
    )
  `);
    sqlite.run(`
    CREATE TABLE IF NOT EXISTS sessions (
      session_id TEXT PRIMARY KEY,
      members TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )
  `);
    sqlite.run(`
    CREATE TABLE IF NOT EXISTS memory (
      id TEXT PRIMARY KEY,
      namespace TEXT NOT NULL,
      key TEXT NOT NULL,
      permissions TEXT,
      size INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )
  `);
    sqlite.run(`
    CREATE TABLE IF NOT EXISTS peers (
      gateway_id TEXT PRIMARY KEY,
      peer_url TEXT NOT NULL,
      added_at INTEGER NOT NULL
    )
  `);
    sqlite.run(`
    CREATE TABLE IF NOT EXISTS api_keys (
      key_hash TEXT PRIMARY KEY,
      node_id TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )
  `);
    sqlite.run(`CREATE INDEX IF NOT EXISTS idx_memory_ns_key ON memory(namespace, key)`);
    sqlite.run(`CREATE INDEX IF NOT EXISTS idx_agents_node ON agents(node_id)`);
    return _db;
}
//# sourceMappingURL=index.js.map