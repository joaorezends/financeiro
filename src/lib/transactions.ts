import "server-only";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { transactions } from "@/db/schema";
import type { Db } from "@/lib/db";
import { isForeignKeyViolation } from "@/lib/db-error";
import { describeAmountError, parseAmount } from "@/lib/money";

/** Dia no formato AAAA-MM-DD. */
export const dateSchema = z.iso
  .date("Informe uma data válida")
  .refine((date) => date >= "1900-01-01" && date <= "2100-12-31", {
    error: "A data deve estar entre 1900 e 2100",
  });

/** Campos do formulário; `amount` chega como foi digitado. */
const fields = {
  id: z.uuid(),
  amount: z.string("Informe o valor").superRefine((text, context) => {
    const message = describeAmountError(text);
    if (message) context.addIssue({ code: "custom", message });
  }),
  occurredOn: dateSchema,
  description: z
    .string()
    .trim()
    .max(200, "A descrição deve ter no máximo 200 caracteres")
    .optional(),
};

const normalize = <T extends { amount: string; description?: string }>(input: T) => ({
  ...input,
  amount: parseAmount(input.amount)!,
  description: input.description || null,
});

// O tipo vem do esquema, nunca do navegador.
export const expenseSchema = z
  .object({ ...fields, categoryId: z.uuid("Escolha a categoria") })
  .transform((input) => ({ ...normalize(input), type: "expense" as const }));

export const incomeSchema = z
  .object(fields)
  .transform((input) => ({ ...normalize(input), type: "income" as const, categoryId: null }));

export type NewTransaction = z.output<typeof expenseSchema> | z.output<typeof incomeSchema>;

/** Regra de negócio violada; a mensagem pode ser mostrada ao usuário. */
export class TransactionError extends Error {
  constructor(
    message: string,
    readonly field?: "categoryId",
  ) {
    super(message);
  }
}

/** Grava o lançamento. Repetir a chamada com os mesmos dados não gera outro. */
export async function registerTransaction(
  db: Db,
  userId: string,
  input: NewTransaction,
): Promise<void> {
  const values = { ...input, userId };
  let inserted: { id: string }[];
  try {
    inserted = await db
      .insert(transactions)
      .values(values)
      .onConflictDoNothing({ target: transactions.id })
      .returning({ id: transactions.id });
  } catch (error) {
    if (isForeignKeyViolation(error, "transactions_category_id_categories_id_fk")) {
      throw new TransactionError("Esta categoria não existe mais", "categoryId");
    }
    throw error;
  }
  if (inserted.length > 0) return;

  const [existing] = await db.select().from(transactions).where(eq(transactions.id, input.id));
  if (existing?.userId !== userId) {
    throw new TransactionError("Não foi possível concluir o lançamento. Recarregue a página.");
  }
  const same =
    existing.type === values.type &&
    existing.amount === values.amount &&
    existing.occurredOn === values.occurredOn &&
    existing.categoryId === values.categoryId &&
    existing.description === values.description;
  if (!same) {
    throw new TransactionError(
      "Este lançamento já foi gravado com os dados anteriores. Recarregue a página para fazer outro.",
    );
  }
}
