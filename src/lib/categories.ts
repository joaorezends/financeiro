import "server-only";
import { and, eq, isNull, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { categories } from "@/db/schema";
import type { Db } from "@/lib/db";
import { isForeignKeyViolation } from "@/lib/db-error";

export type Category = { id: string; name: string; parentId: string | null };

export const categorySchema = z.object({
  id: z.uuid().optional(),
  name: z
    .string()
    .trim()
    .min(1, "Informe o nome")
    .max(60, "O nome deve ter no máximo 60 caracteres"),
  parentId: z.uuid().nullable(),
});

/** Regra de negócio violada; a mensagem pode ser mostrada ao usuário. */
export class CategoryError extends Error {
  constructor(
    message: string,
    readonly field?: "name" | "parentId",
  ) {
    super(message);
  }
}

const columns = { id: categories.id, name: categories.name, parentId: categories.parentId };

export async function listCategories(db: Db): Promise<Category[]> {
  const rows = await db.select(columns).from(categories);
  return rows.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

/** Enfileira as gravações: o limite de dois níveis depende de outras linhas. */
function withLock<T>(db: Db, action: (tx: Db) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('categories'))`);
    return action(tx);
  });
}

async function findCategory(db: Db, id: string): Promise<Category | undefined> {
  const [row] = await db.select(columns).from(categories).where(eq(categories.id, id));
  return row;
}

async function hasChildren(db: Db, id: string): Promise<boolean> {
  const rows = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.parentId, id))
    .limit(1);
  return rows.length > 0;
}

/** Cria a categoria, ou altera a existente quando há `id`. */
export async function saveCategory(db: Db, input: z.infer<typeof categorySchema>): Promise<void> {
  const { id, name, parentId } = input;
  await withLock(db, async (tx) => {
    if (id && !(await findCategory(tx, id))) {
      throw new CategoryError("Esta categoria não existe mais");
    }

    if (parentId) {
      if (parentId === id) {
        throw new CategoryError("A categoria não pode pertencer a si mesma", "parentId");
      }
      const parent = await findCategory(tx, parentId);
      if (!parent) throw new CategoryError("A categoria principal não existe mais", "parentId");
      if (parent.parentId) {
        throw new CategoryError(
          `"${parent.name}" já é uma subcategoria, e só há dois níveis`,
          "parentId",
        );
      }
      if (id && (await hasChildren(tx, id))) {
        throw new CategoryError(
          "Esta categoria tem subcategorias e não pode pertencer a outra",
          "parentId",
        );
      }
    }

    const [duplicate] = await tx
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(
          sql`lower(${categories.name}) = lower(${name})`,
          parentId ? eq(categories.parentId, parentId) : isNull(categories.parentId),
          id ? ne(categories.id, id) : undefined,
        ),
      );
    if (duplicate) throw new CategoryError("Já existe uma categoria com este nome", "name");

    if (id) {
      await tx
        .update(categories)
        .set({ name, parentId, updatedAt: sql`now()` })
        .where(eq(categories.id, id));
    } else {
      await tx.insert(categories).values({ name, parentId });
    }
  });
}

export async function deleteCategory(db: Db, id: string): Promise<void> {
  await withLock(db, async (tx) => {
    if (await hasChildren(tx, id)) {
      throw new CategoryError("Mova ou exclua as subcategorias antes de excluir esta categoria");
    }
    await tx.delete(categories).where(eq(categories.id, id));
  }).catch((error) => {
    if (isForeignKeyViolation(error, "transactions_category_id_categories_id_fk")) {
      throw new CategoryError("Esta categoria tem lançamentos e não pode ser excluída");
    }
    if (isForeignKeyViolation(error, "budgets_category_id_categories_id_fk")) {
      throw new CategoryError("Esta categoria tem orçamentos e não pode ser excluída");
    }
    throw error;
  });
}
