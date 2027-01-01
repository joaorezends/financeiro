import "server-only";
import { Pool } from "pg";

// Reaproveita o pool entre recarregamentos do servidor de desenvolvimento.
const globalForDb = globalThis as unknown as { pool?: Pool };

export function getDb(): Pool {
  if (!globalForDb.pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL não definida. Veja .env.example.");
    }
    globalForDb.pool = new Pool({ connectionString });
  }
  return globalForDb.pool;
}
