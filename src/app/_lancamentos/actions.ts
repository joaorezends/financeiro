"use server";

import type { z } from "zod";
import { requireUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db";
import {
  expenseSchema,
  incomeSchema,
  type NewTransaction,
  registerTransaction,
  TransactionError,
} from "@/lib/transactions";

export type TransactionField = "amount" | "occurredOn" | "categoryId" | "description";

/** Objeto vazio significa sucesso. */
export type TransactionResult = {
  message?: string;
  fieldErrors?: Partial<Record<TransactionField, string>>;
};

const FIELDS: TransactionField[] = ["amount", "occurredOn", "categoryId", "description"];

async function register(schema: z.ZodType<NewTransaction>, input: unknown): Promise<TransactionResult> {
  const { userId } = await requireUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: TransactionResult["fieldErrors"] = {};
    for (const { path, message } of parsed.error.issues) {
      const field = FIELDS.find((name) => name === path[0]);
      if (field) fieldErrors[field] ??= message;
    }
    return Object.keys(fieldErrors).length > 0 ? { fieldErrors } : { message: "Dados inválidos" };
  }
  try {
    await registerTransaction(getDb(), userId, parsed.data);
  } catch (error) {
    if (!(error instanceof TransactionError)) throw error;
    return error.field
      ? { fieldErrors: { [error.field]: error.message } }
      : { message: error.message };
  }
  return {};
}

export async function registerExpenseAction(input: unknown): Promise<TransactionResult> {
  return register(expenseSchema, input);
}

export async function registerIncomeAction(input: unknown): Promise<TransactionResult> {
  return register(incomeSchema, input);
}
