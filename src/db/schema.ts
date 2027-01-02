import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  check,
  date,
  index,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const timestamptz = (name: string) => timestamp(name, { withTimezone: true });

export const userRole = pgEnum("user_role", ["user", "admin"]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    role: userRole("role").notNull().default("user"),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
    updatedAt: timestamptz("updated_at").notNull().defaultNow(),
  },
  (t) => [check("users_email_normalized", sql`${t.email} = lower(btrim(${t.email}))`)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
    expiresAt: timestamptz("expires_at").notNull(),
    revokedAt: timestamptz("revoked_at"),
  },
  (t) => [index("sessions_user_id_idx").on(t.userId)],
);

export const refreshTokens = pgTable(
  "refresh_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
    expiresAt: timestamptz("expires_at").notNull(),
    usedAt: timestamptz("used_at"),
  },
  (t) => [index("refresh_tokens_session_id_idx").on(t.sessionId)],
);

// NULL não conta como repetido em índice único; este valor representa "sem pai".
const NO_PARENT = sql.raw("'00000000-0000-0000-0000-000000000000'::uuid");

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    parentId: uuid("parent_id").references((): AnyPgColumn => categories.id, {
      onDelete: "restrict",
    }),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
    updatedAt: timestamptz("updated_at").notNull().defaultNow(),
  },
  (t) => [
    check(
      "categories_name_valid",
      sql`${t.name} = btrim(${t.name}) and char_length(${t.name}) between 1 and 60`,
    ),
    check("categories_not_own_parent", sql`${t.parentId} <> ${t.id}`),
    uniqueIndex("categories_parent_name_unique").on(
      sql`coalesce(${t.parentId}, ${NO_PARENT})`,
      sql`lower(${t.name})`,
    ),
  ],
);

export const transactionType = pgEnum("transaction_type", ["expense", "income"]);

/**
 * Lançamentos do extrato. O valor é sempre positivo; `type` diz se sai ou entra.
 * Imutável: triggers recusam UPDATE, DELETE e TRUNCATE (ver migrations).
 */
export const transactions = pgTable(
  "transactions",
  {
    // Gerado pelo formulário: evita duplicar o lançamento em um reenvio.
    id: uuid("id").primaryKey(),
    // Registro de quem lançou; não restringe quem pode ver.
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    // Obrigatória em despesas e ausente em receitas.
    categoryId: uuid("category_id").references(() => categories.id, { onDelete: "restrict" }),
    type: transactionType("type").notNull(),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    occurredOn: date("occurred_on", { mode: "string" }).notNull(),
    description: text("description"),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
  },
  (t) => [
    check(
      "transactions_category_by_type",
      sql`(${t.type} = 'expense') = (${t.categoryId} is not null)`,
    ),
    check("transactions_amount_valid", sql`${t.amount} > 0`),
    check("transactions_occurred_on_valid", sql`${t.occurredOn} between '1900-01-01' and '2100-12-31'`),
    check(
      "transactions_description_valid",
      sql`${t.description} = btrim(${t.description}) and char_length(${t.description}) between 1 and 200`,
    ),
    index("transactions_category_id_idx").on(t.categoryId),
    index("transactions_occurred_on_idx").on(t.occurredOn),
  ],
);

/**
 * Orçamento mensal de uma categoria. `month` é o dia 1 do mês.
 * Um trigger recusa trocar a categoria ou o mês (ver migrations).
 */
export const budgets = pgTable(
  "budgets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    month: date("month", { mode: "string" }).notNull(),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
    updatedAt: timestamptz("updated_at").notNull().defaultNow(),
  },
  (t) => [
    unique("budgets_category_id_month_unique").on(t.categoryId, t.month),
    check(
      "budgets_month_valid",
      sql`extract(day from ${t.month}) = 1 and ${t.month} between '1900-01-01' and '2100-12-31'`,
    ),
    check("budgets_amount_valid", sql`${t.amount} >= 0`),
    index("budgets_month_idx").on(t.month),
  ],
);

export const changeLogEntity = pgEnum("change_log_entity", ["budget"]);
export const changeLogAction = pgEnum("change_log_action", ["create", "update"]);

/** Campos alterados, pelo nome da propriedade. Valores em texto, para não perder precisão. */
export type Changes = Record<string, { from: string | null; to: string | null }>;

/**
 * Histórico de alterações de qualquer cadastro; grave com `recordChange()`.
 * Imutável: triggers recusam UPDATE, DELETE e TRUNCATE (ver migrations).
 */
export const changeLogs = pgTable(
  "change_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    entityType: changeLogEntity("entity_type").notNull(),
    // Sem chave estrangeira: aponta para a tabela indicada por `entity_type`.
    entityId: uuid("entity_id").notNull(),
    action: changeLogAction("action").notNull(),
    changes: jsonb("changes").$type<Changes>().notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    // now() é o início da transação e erraria a ordem de quem esperou um bloqueio.
    createdAt: timestamptz("created_at").notNull().default(sql`clock_timestamp()`),
  },
  (t) => [
    check("change_logs_changes_valid", sql`jsonb_typeof(${t.changes}) = 'object' and ${t.changes} <> '{}'`),
    index("change_logs_entity_idx").on(t.entityType, t.entityId, t.createdAt),
  ],
);
