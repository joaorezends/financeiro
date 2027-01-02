import "server-only";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { transactions, transactionType } from "@/db/schema";
import type { Db } from "@/lib/db";
import { isForeignKeyViolation } from "@/lib/db-error";
import { describeAmountError, parseAmount } from "@/lib/money";

/** Entrada do formulário; `amount` chega como foi digitado. */
export const transactionSchema = z
  .object({
    id: z.uuid(),
    amount: z.string("Informe o valor").superRefine((text, context) => {
      const message = describeAmountError(text);
      if (message) context.addIssue({ code: "custom", message });
    }),
    occurredOn: z.iso
      .date("Informe uma data válida")
      .refine((date) => date >= "1900-01-01" && date <= "2100-12-31", {
        error: "A data deve estar entre 1900 e 2100",
      }),
    categoryId: z.uuid("Escolha a categoria"),
    description: z
      .string()
      .trim()
      .max(200, "A descrição deve ter no máximo 200 caracteres")
      .optional(),
  })
  .transform(({ amount, description, ...rest }) => ({
    ...rest,
    amount: parseAmount(amount)!,
    description: description || null,
  }));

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
  input: z.output<typeof transactionSchema> & { type: (typeof transactionType.enumValues)[number] },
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
