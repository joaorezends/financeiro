import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool } from "pg";
import * as schema from "@/db/schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

// Reaproveita o pool entre recarregamentos do servidor de desenvolvimento.
const globalForDb = globalThis as unknown as { pool?: Pool };

function getPool(): Pool {
  if (!globalForDb.pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL não definida. Veja .env.example.");
    }
    globalForDb.pool = new Pool({ connectionString, max: 5 });
    // Sem este tratamento, a queda de uma conexão ociosa derruba o processo.
    globalForDb.pool.on("error", (error) => {
      console.error("Conexão ociosa com o banco encerrada:", error.message);
    });
  }
  return globalForDb.pool;
}

export function getDb(): Db {
  return drizzle(getPool(), { schema });
}

export async function closeDb(): Promise<void> {
  await globalForDb.pool?.end();
  globalForDb.pool = undefined;
}
