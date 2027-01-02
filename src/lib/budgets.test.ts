import { eq, sql } from "drizzle-orm";
import { beforeAll, beforeEach, expect, test } from "vitest";
import { budgets, categories, changeLogs, users } from "@/db/schema";
import { createTestDb } from "@/test/db";
import {
  budgetAmountSchema,
  createBudget,
  getBudget,
  getMonthBudgets,
  newBudgetSchema,
  parseBudgetMonth,
  updateBudgetAmount,
} from "./budgets";
import { deleteCategory } from "./categories";
import { listChanges } from "./change-log";

let db: Awaited<ReturnType<typeof createTestDb>>;
let ana: string, bia: string, lazer: string, restaurante: string, casa: string;
beforeAll(async () => {
  db = await createTestDb();
  const people = ["ana@exemplo.com", "bia@exemplo.com"];
  [ana, bia] = (
    await db.insert(users).values(people.map((email) => ({ email, passwordHash: "x" }))).returning()
  ).map(({ id }) => id);
  const category = async (name: string, parentId?: string) =>
    (await db.insert(categories).values({ name, parentId }).returning())[0].id;
  lazer = await category("Lazer");
  restaurante = await category("Restaurante", lazer);
  casa = await category("Casa");
});
beforeEach(async () => {
  await db.delete(budgets);
});

const MONTH = "2027-03";
const list = async (month = MONTH) =>
  (await getMonthBudgets(db, month)).budgets.map((b) => `${b.category} ${b.amount}`);
const create = async (categoryId: string, amount = "800.00", month = MONTH) => {
  await createBudget(db, ana, { categoryId, month, amount });
  const [row] = await db.select().from(budgets).where(eq(budgets.categoryId, categoryId));
  return row.id;
};
const logCount = () => db.$count(changeLogs);

test("lista o mês na ordem das categorias e informa as que faltam", async () => {
  await create(restaurante, "300.00");
  await create(lazer);
  expect(await list()).toEqual(["Lazer 800.00", "Lazer / Restaurante 300.00"]);
  expect((await getMonthBudgets(db, MONTH)).available).toEqual([{ value: casa, label: "Casa" }]);
  expect(await list("2027-04")).toEqual([]);
});

test("um por categoria e mês, também em criações simultâneas", async () => {
  await create(lazer);
  await expect(create(lazer, "1.00")).rejects.toMatchObject({
    message: "Esta categoria já tem orçamento neste mês",
    field: "categoryId",
  });
  await create(lazer, "1.00", "2028-03");
  expect(await list()).toEqual(["Lazer 800.00"]);
  const results = await Promise.allSettled([create(casa), create(casa)]);
  expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
});

test("recusa categoria inexistente", async () => {
  await expect(create(crypto.randomUUID())).rejects.toMatchObject({ field: "categoryId" });
});

test("altera o valor e registra cada mudança com o autor", async () => {
  const id = await create(lazer);
  await updateBudgetAmount(db, bia, { id, amount: "900.00" });
  await updateBudgetAmount(db, bia, { id, amount: "900.00" });
  await updateBudgetAmount(db, ana, { id, amount: "0.00" });
  expect(await getBudget(db, id)).toEqual({ category: "Lazer", month: MONTH, amount: "0.00" });
  const entries = await listChanges(db, "budget", id);
  expect(entries.map(({ createdBy, action }) => `${createdBy} ${action}`)).toEqual([
    "ana@exemplo.com update",
    "bia@exemplo.com update",
    "ana@exemplo.com create",
  ]);
});

test("orçamento inexistente", async () => {
  const id = crypto.randomUUID();
  await expect(updateBudgetAmount(db, ana, { id, amount: "1.00" })).rejects.toThrow("não existe");
  expect(await getBudget(db, id)).toBeUndefined();
});

test("sem o registro no histórico, nada é gravado", async () => {
  const id = await create(lazer);
  const count = await logCount();
  // Autor inexistente faz a gravação do histórico falhar.
  const ghost = crypto.randomUUID();
  await expect(updateBudgetAmount(db, ghost, { id, amount: "900.00" })).rejects.toThrow();
  await expect(
    createBudget(db, ghost, { categoryId: casa, month: MONTH, amount: "1.00" }),
  ).rejects.toThrow();
  expect(await list()).toEqual(["Lazer 800.00"]);
  expect(await logCount()).toBe(count);
});

test("o banco barra orçamentos inválidos por conta própria", async () => {
  const id = await create(lazer);
  const insert = (month: string, amount: string) =>
    db.insert(budgets).values({ categoryId: casa, month, amount });
  await expect(insert("2027-03-02", "1.00")).rejects.toThrow();
  await expect(insert("2101-01-01", "1.00")).rejects.toThrow();
  await expect(insert("2027-03-01", "-0.01")).rejects.toThrow();
  await expect(
    db.insert(budgets).values({ categoryId: lazer, month: "2027-03-01", amount: "1.00" }),
  ).rejects.toThrow();
  for (const change of [{ categoryId: casa }, { month: "2027-04-01" }]) {
    await expect(
      db.update(budgets).set(change).where(eq(budgets.id, id)),
    ).rejects.toMatchObject({ cause: { message: expect.stringContaining("não podem mudar") } });
  }
  await db.update(budgets).set({ updatedAt: sql`now()` }).where(eq(budgets.id, id));
});

test("categoria com orçamento não pode ser excluída", async () => {
  await create(casa);
  await expect(deleteCategory(db, casa)).rejects.toThrow("tem orçamentos");
});

test("valida a entrada e ignora categoria e mês na alteração", () => {
  const input = { categoryId: lazer, month: MONTH, amount: "1.234,5" };
  expect(newBudgetSchema.parse(input).amount).toBe("1234.50");
  expect(newBudgetSchema.parse({ ...input, amount: "0" }).amount).toBe("0.00");
  for (const amount of ["-1", "1,999", "10.000.000.000", "abc", "", null])
    expect(newBudgetSchema.safeParse({ ...input, amount }).success).toBe(false);
  for (const month of ["2027-13", "2027-3", "2027-03-01", "1899-12", "2101-01", null])
    expect(newBudgetSchema.safeParse({ ...input, month }).success).toBe(false);
  const id = crypto.randomUUID();
  expect(budgetAmountSchema.parse({ ...input, id })).toEqual({ id, amount: "1234.50" });
});

test("lê o mês do endereço; sem ele, usa o atual em Brasília", () => {
  const now = new Date("2027-04-01T01:00:00Z");
  expect(parseBudgetMonth("2030-12", now)).toEqual({ month: "2030-12", ignored: false });
  expect(parseBudgetMonth(undefined, now)).toEqual({ month: "2027-03", ignored: false });
  for (const param of ["2027-13", "", "x", ["2027-01", "2027-02"]])
    expect(parseBudgetMonth(param, now)).toEqual({ month: "2027-03", ignored: true });
});
