"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/current-user";
import {
  BudgetError,
  budgetAmountSchema,
  createBudget,
  newBudgetSchema,
  updateBudgetAmount,
} from "@/lib/budgets";
import { getDb } from "@/lib/db";

/** Objeto vazio significa sucesso. */
export type BudgetResult = {
  message?: string;
  fieldErrors?: { categoryId?: string[]; amount?: string[] };
};

async function run(action: () => Promise<void>): Promise<BudgetResult> {
  try {
    await action();
  } catch (error) {
    if (!(error instanceof BudgetError)) throw error;
    return error.field
      ? { fieldErrors: { [error.field]: [error.message] } }
      : { message: error.message };
  } finally {
    // Também na recusa: ela indica que a tela pode estar desatualizada.
    revalidatePath("/orcamentos");
  }
  return {};
}

export async function createBudgetAction(input: unknown): Promise<BudgetResult> {
  const { userId } = await requireAdmin();
  const parsed = newBudgetSchema.safeParse(input);
  if (!parsed.success) {
    const { categoryId, amount } = z.flattenError(parsed.error).fieldErrors;
    return categoryId || amount
      ? { fieldErrors: { categoryId, amount } }
      : { message: "Dados inválidos" };
  }
  return run(() => createBudget(getDb(), userId, parsed.data));
}

export async function updateBudgetAmountAction(input: unknown): Promise<BudgetResult> {
  const { userId } = await requireAdmin();
  const parsed = budgetAmountSchema.safeParse(input);
  if (!parsed.success) {
    const { amount } = z.flattenError(parsed.error).fieldErrors;
    return amount ? { fieldErrors: { amount } } : { message: "Dados inválidos" };
  }
  return run(() => updateBudgetAmount(getDb(), userId, parsed.data));
}
