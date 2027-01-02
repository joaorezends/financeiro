import "server-only";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { budgets } from "@/db/schema";
import { listCategories } from "@/lib/categories";
import { toCategoryOptions } from "@/lib/category-options";
import { recordChange } from "@/lib/change-log";
import type { Db } from "@/lib/db";
import { isForeignKeyViolation } from "@/lib/db-error";
import { describeAmountError, parseAmount } from "@/lib/money";
import { todayInBrazil } from "@/lib/statement";

/** Mês no formato AAAA-MM, como no endereço. No banco, é o dia 1 do mês. */
const monthSchema = z
  .string()
  .regex(/^(19|20)\d{2}-(0[1-9]|1[0-2])$|^2100-(0[1-9]|1[0-2])$/, "Informe um mês válido");

const firstDay = (month: string) => `${month}-01`;

/** Lê o mês do endereço. Sem ele, ou se for inválido, usa o atual em Brasília. */
export function parseBudgetMonth(
  param: string | string[] | undefined,
  now?: Date,
): { month: string; ignored: boolean } {
  const parsed = monthSchema.safeParse(param);
  if (parsed.success) return { month: parsed.data, ignored: false };
  return { month: todayInBrazil(now).slice(0, 7), ignored: param !== undefined };
}

// Chega como foi digitado.
const amountSchema = z
  .string("Informe o valor")
  .superRefine((text, context) => {
    const message = describeAmountError(text, { allowZero: true });
    if (message) context.addIssue({ code: "custom", message });
  })
  .transform((text) => parseAmount(text)!);

export const newBudgetSchema = z.object({
  categoryId: z.uuid("Escolha a categoria"),
  month: monthSchema,
  amount: amountSchema,
});

// Sem categoria nem mês: eles não mudam, e o Zod descarta o que vier a mais.
export const budgetAmountSchema = z.object({ id: z.uuid(), amount: amountSchema });

/** Regra de negócio violada; a mensagem pode ser mostrada ao usuário. */
export class BudgetError extends Error {
  constructor(
    message: string,
    readonly field?: "categoryId",
  ) {
    super(message);
  }
}

export async function createBudget(
  db: Db,
  userId: string,
  { categoryId, month, amount }: z.output<typeof newBudgetSchema>,
): Promise<void> {
  try {
    await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(budgets)
        .values({ categoryId, month: firstDay(month), amount })
        .onConflictDoNothing({ target: [budgets.categoryId, budgets.month] })
        .returning({ id: budgets.id });
      if (!created) {
        throw new BudgetError("Esta categoria já tem orçamento neste mês", "categoryId");
      }
      await recordChange(tx, {
        entityType: "budget",
        entityId: created.id,
        userId,
        before: null,
        after: { amount },
      });
    });
  } catch (error) {
    if (isForeignKeyViolation(error, "budgets_category_id_categories_id_fk")) {
      throw new BudgetError("Esta categoria não existe mais", "categoryId");
    }
    throw error;
  }
}

export async function updateBudgetAmount(
  db: Db,
  userId: string,
  { id, amount }: z.output<typeof budgetAmountSchema>,
): Promise<void> {
  await db.transaction(async (tx) => {
    const [before] = await tx
      .select({ amount: budgets.amount })
      .from(budgets)
      .where(eq(budgets.id, id))
      .for("update");
    if (!before) throw new BudgetError("Este orçamento não existe mais");
    if (before.amount === amount) return;
    await tx.update(budgets).set({ amount, updatedAt: sql`now()` }).where(eq(budgets.id, id));
    await recordChange(tx, {
      entityType: "budget",
      entityId: id,
      userId,
      before,
      after: { amount },
    });
  });
}

/** Orçamentos do mês e categorias que ainda não têm um, na ordem das categorias. */
export async function getMonthBudgets(db: Db, month: string) {
  const rows = await db
    .select({ id: budgets.id, categoryId: budgets.categoryId, amount: budgets.amount })
    .from(budgets)
    .where(eq(budgets.month, firstDay(month)));
  // Lidas depois: uma categoria com orçamento não pode ser excluída nesse meio-tempo.
  const options = toCategoryOptions(await listCategories(db));
  const byCategory = new Map(rows.map(({ categoryId, ...budget }) => [categoryId, budget]));
  return {
    budgets: options.flatMap(({ value, label }) => {
      const budget = byCategory.get(value);
      return budget ? [{ ...budget, category: label }] : [];
    }),
    available: options.filter(({ value }) => !byCategory.has(value)),
  };
}

export type Budget = Awaited<ReturnType<typeof getMonthBudgets>>["budgets"][number];

export async function getBudget(db: Db, id: string) {
  const [budget] = await db
    .select({ categoryId: budgets.categoryId, month: budgets.month, amount: budgets.amount })
    .from(budgets)
    .where(eq(budgets.id, id));
  if (!budget) return undefined;
  const options = toCategoryOptions(await listCategories(db));
  return {
    category: options.find(({ value }) => value === budget.categoryId)!.label,
    month: budget.month.slice(0, 7),
    amount: budget.amount,
  };
}
