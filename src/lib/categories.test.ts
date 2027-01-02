import { beforeAll, beforeEach, expect, test } from "vitest";
import { categories } from "@/db/schema";
import { createTestDb } from "@/test/db";
import { categorySchema, deleteCategory, listCategories, saveCategory } from "./categories";

let db: Awaited<ReturnType<typeof createTestDb>>;
beforeAll(async () => {
  db = await createTestDb();
});
beforeEach(async () => {
  await db.delete(categories);
});

const add = async (name: string, parentId: string | null = null) => {
  await saveCategory(db, { name, parentId });
  return (await listCategories(db)).find((c) => c.name === name && c.parentId === parentId)!.id;
};
const names = async () => (await listCategories(db)).map((c) => c.name);

test("cria dois níveis e lista em ordem alfabética", async () => {
  const lazer = await add("Lazer");
  await add("Viagem", lazer);
  await add("Restaurante", lazer);
  await add("Água");
  await add("Casa");
  expect(await names()).toEqual(["Água", "Casa", "Lazer", "Restaurante", "Viagem"]);
});

test("recusa terceiro nível, criando ou movendo", async () => {
  const lazer = await add("Lazer");
  const casa = await add("Casa");
  const restaurante = await add("Restaurante", lazer);
  await expect(add("Pizzaria", restaurante)).rejects.toThrow("dois níveis");
  await expect(saveCategory(db, { id: lazer, name: "Lazer", parentId: casa })).rejects.toThrow(
    "tem subcategorias",
  );
});

test("gravações simultâneas não formam ciclo", async () => {
  const a = await add("A");
  const b = await add("B");
  const results = await Promise.allSettled([
    saveCategory(db, { id: a, name: "A", parentId: b }),
    saveCategory(db, { id: b, name: "B", parentId: a }),
  ]);
  expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
});

test("recusa pai igual a si mesma ou inexistente", async () => {
  const id = await add("Lazer");
  await expect(saveCategory(db, { id, name: "Lazer", parentId: id })).rejects.toThrow("si mesma");
  await expect(add("X", crypto.randomUUID())).rejects.toThrow("não existe mais");
  expect(await names()).toEqual(["Lazer"]);
});

test("nome é único por nível, sem diferenciar maiúsculas", async () => {
  const lazer = await add("Lazer");
  const casa = await add("Casa");
  await add("Outros", lazer);
  await add("Outros", casa);
  await expect(add("OUTROS", lazer)).rejects.toThrow("Já existe");
  await expect(add("lazer")).rejects.toThrow("Já existe");
  await expect(saveCategory(db, { id: casa, name: "Lazer", parentId: null })).rejects.toThrow("Já existe");
  await saveCategory(db, { id: casa, name: "CASA", parentId: null });
});

test("move e renomeia; não recria categoria excluída", async () => {
  const lazer = await add("Lazer");
  const alimentacao = await add("Alimentação");
  const id = await add("Restaurante", lazer);
  await saveCategory(db, { id, name: "Restaurantes", parentId: alimentacao });
  expect(await listCategories(db)).toContainEqual({ id, name: "Restaurantes", parentId: alimentacao });
  await deleteCategory(db, id);
  await expect(saveCategory(db, { id, name: "Restaurantes", parentId: null })).rejects.toThrow(
    "não existe mais",
  );
  expect(await names()).toEqual(["Alimentação", "Lazer"]);
});

test("só exclui categoria sem subcategorias", async () => {
  const lazer = await add("Lazer");
  const viagem = await add("Viagem", lazer);
  await expect(deleteCategory(db, lazer)).rejects.toThrow("subcategorias");
  await deleteCategory(db, viagem);
  await deleteCategory(db, lazer);
  expect(await names()).toEqual([]);
});

test("valida o nome", () => {
  const parse = (name: string) => categorySchema.safeParse({ name, parentId: null });
  expect(parse("  Lazer ").data?.name).toBe("Lazer");
  for (const name of ["", "   ", "a".repeat(61)]) expect(parse(name).success).toBe(false);
});
