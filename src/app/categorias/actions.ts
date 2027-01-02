"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/current-user";
import { CategoryError, categorySchema, deleteCategory, saveCategory } from "@/lib/categories";
import { getDb } from "@/lib/db";

/** Objeto vazio significa sucesso. */
export type CategoryResult = {
  message?: string;
  fieldErrors?: { name?: string[]; parentId?: string[] };
};

async function run(action: () => Promise<void>): Promise<CategoryResult> {
  try {
    await action();
  } catch (error) {
    if (!(error instanceof CategoryError)) throw error;
    return error.field
      ? { fieldErrors: { [error.field]: [error.message] } }
      : { message: error.message };
  } finally {
    // Também na recusa: ela indica que a tela pode estar desatualizada.
    revalidatePath("/categorias");
  }
  return {};
}

export async function saveCategoryAction(input: unknown): Promise<CategoryResult> {
  await requireAdmin();
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    const { name, parentId } = z.flattenError(parsed.error).fieldErrors;
    return name || parentId ? { fieldErrors: { name, parentId } } : { message: "Dados inválidos" };
  }
  return run(() => saveCategory(getDb(), parsed.data));
}

export async function deleteCategoryAction(input: unknown): Promise<CategoryResult> {
  await requireAdmin();
  const id = z.uuid().safeParse(input);
  if (!id.success) return { message: "Dados inválidos" };
  return run(() => deleteCategory(getDb(), id.data));
}
