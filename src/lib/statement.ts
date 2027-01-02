import "server-only";
import { aliasedTable, and, between, desc, eq, inArray, or, sql } from "drizzle-orm";
import { type StatementQuery, TYPE_PARAMS, type TransactionType } from "@/app/extrato/query";
import { categories, transactions, users } from "@/db/schema";
import type { Category } from "@/lib/categories";
import { categoryLabel } from "@/lib/category-options";
import type { Db } from "@/lib/db";
import { dateSchema } from "@/lib/transactions";

export const PAGE_SIZE = 50;

// O formato sueco é AAAA-MM-DD.
const brazilianDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" });

/** Dia atual em Brasília; o servidor roda em UTC. */
export const todayInBrazil = (now = new Date()) => brazilianDay.format(now);

type SearchParams = Record<string, string | string[] | undefined>;

/** Lê os filtros do endereço. `ignored` avisa que algum era inválido. */
export function parseStatementQuery(
  params: SearchParams,
  categoryList: Category[],
  now?: Date,
): { query: StatementQuery; ignored: boolean } {
  const { de, ate, tipo, categoria, pagina } = params;
  let ignored = false;

  const today = todayInBrazil(now);
  let period = { from: `${today.slice(0, 8)}01`, to: today };
  if (de !== undefined || ate !== undefined) {
    const from = dateSchema.safeParse(de);
    const to = dateSchema.safeParse(ate);
    if (from.success && to.success && from.data <= to.data) {
      period = { from: from.data, to: to.data };
    } else ignored = true;
  }

  const type = (Object.keys(TYPE_PARAMS) as TransactionType[]).find(
    (key) => TYPE_PARAMS[key] === tipo,
  );
  if (tipo !== undefined && !type) ignored = true;

  // Ganhos não têm categoria, então os dois filtros juntos não fazem sentido.
  const categoryId =
    type === "income" ? undefined : categoryList.find(({ id }) => id === categoria)?.id;
  if (categoria !== undefined && !categoryId) ignored = true;

  const validPage = typeof pagina === "string" && /^[1-9]\d{0,5}$/.test(pagina);
  if (pagina !== undefined && !validPage) ignored = true;

  return {
    query: { ...period, type, categoryId, page: validPage ? Number(pagina) : 1 },
    ignored,
  };
}

/** Lançamentos de todos os usuários que atendem aos filtros, com os totais. */
export async function getStatement(db: Db, query: StatementQuery) {
  const { from, to, type, categoryId } = query;
  const where = and(
    between(transactions.occurredOn, from, to),
    type && eq(transactions.type, type),
    categoryId
      ? or(
          eq(transactions.categoryId, categoryId),
          inArray(
            transactions.categoryId,
            db
              .select({ id: categories.id })
              .from(categories)
              .where(eq(categories.parentId, categoryId)),
          ),
        )
      : undefined,
  );
  const parents = aliasedTable(categories, "parents");
  const isIncome = sql`${transactions.type} = 'income'`;

  return db.transaction(
    async (tx) => {
      const [{ count, ...totals }] = await tx
        .select({
          count: sql<number>`count(*)::int`,
          income: sql<string>`coalesce(sum(${transactions.amount}) filter (where ${isIncome}), 0)::text`,
          expense: sql<string>`coalesce(sum(${transactions.amount}) filter (where not ${isIncome}), 0)::text`,
          result: sql<string>`coalesce(sum(case when ${isIncome} then ${transactions.amount} else -${transactions.amount} end), 0)::text`,
        })
        .from(transactions)
        .where(where);

      const page = Math.min(query.page, Math.max(1, Math.ceil(count / PAGE_SIZE)));
      const rows = await tx
        .select({
          id: transactions.id,
          occurredOn: transactions.occurredOn,
          type: transactions.type,
          amount: transactions.amount,
          description: transactions.description,
          categoryName: categories.name,
          parentName: parents.name,
          createdBy: users.email,
        })
        .from(transactions)
        .innerJoin(users, eq(users.id, transactions.userId))
        .leftJoin(categories, eq(categories.id, transactions.categoryId))
        .leftJoin(parents, eq(parents.id, categories.parentId))
        .where(where)
        .orderBy(desc(transactions.occurredOn), desc(transactions.createdAt), desc(transactions.id))
        .limit(PAGE_SIZE)
        .offset((page - 1) * PAGE_SIZE);

      return {
        totals,
        count,
        page,
        rows: rows.map(({ categoryName, parentName, ...row }) => ({
          ...row,
          category: categoryName && categoryLabel(categoryName, parentName),
        })),
      };
    },
    // Lista e totais precisam vir do mesmo instante.
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}

export type Statement = Awaited<ReturnType<typeof getStatement>>;
