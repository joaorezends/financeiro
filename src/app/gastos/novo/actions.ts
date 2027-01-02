"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db";
import { registerTransaction, TransactionError, transactionSchema } from "@/lib/transactions";

type Field = "amount" | "occurredOn" | "categoryId" | "description";

/** Objeto vazio significa sucesso. */
export type ExpenseResult = {
  message?: string;
  fieldErrors?: Partial<Record<Field, string[]>>;
};

export async function registerExpenseAction(input: unknown): Promise<ExpenseResult> {
  const { userId } = await requireUser();
  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) {
    // Os erros usam os nomes da entrada; o tipo inferido é o da saída.
    const error = parsed.error as z.ZodError<unknown> as z.ZodError<z.input<typeof transactionSchema>>;
    const { amount, occurredOn, categoryId, description } = z.flattenError(error).fieldErrors;
    return amount || occurredOn || categoryId || description
      ? { fieldErrors: { amount, occurredOn, categoryId, description } }
      : { message: "Dados inválidos" };
  }
  try {
    await registerTransaction(getDb(), userId, { ...parsed.data, type: "expense" });
  } catch (error) {
    if (!(error instanceof TransactionError)) throw error;
    return error.field
      ? { fieldErrors: { [error.field]: [error.message] } }
      : { message: error.message };
  }
  return {};
}
