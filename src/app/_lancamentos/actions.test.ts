import { eq } from "drizzle-orm";
import { beforeAll, expect, test, vi } from "vitest";
import { transactions } from "@/db/schema";
import { signAccessToken } from "@/lib/auth/access-token";
import { createUser } from "@/lib/auth/users";
import { listCategories, saveCategory } from "@/lib/categories";
import { createTestDb } from "@/test/db";
import { registerExpenseAction, registerIncomeAction } from "./actions";

const mocks = vi.hoisted(() => ({ getDb: vi.fn(), token: undefined as string | undefined }));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => mocks.token && { value: mocks.token } }),
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));

let db: Awaited<ReturnType<typeof createTestDb>>;
let userId: string;
let input: Record<string, unknown>;

beforeAll(async () => {
  db = await createTestDb();
  mocks.getDb.mockReturnValue(db);
  userId = (await createUser(db, "ana@exemplo.com", "senha-da-ana")).id;
  await saveCategory(db, { name: "Casa", parentId: null });
  const [{ id: categoryId }] = await listCategories(db);
  input = { id: crypto.randomUUID(), amount: "3,50", occurredOn: "2030-01-01", categoryId };
});

test("visitante não grava", async () => {
  await expect(registerExpenseAction(input)).rejects.toThrow("redirect:/login");
  await expect(registerIncomeAction(input)).rejects.toThrow("redirect:/login");
  expect(await db.select().from(transactions)).toEqual([]);
});

test("usuário comum grava sempre em nome próprio", async () => {
  const claims = { userId, sessionId: "s" };
  mocks.token = await signAccessToken(claims, new Date(Date.now() + 86_400_000));
  const other = crypto.randomUUID();
  expect(await registerExpenseAction({ ...input, userId: other })).toEqual({});
  expect(await db.select().from(transactions)).toMatchObject([{ userId, type: "expense", amount: "3.50" }]);
});

test("erros voltam por campo", async () => {
  const result = await registerExpenseAction({ ...input, amount: "0", occurredOn: "x" });
  expect(Object.keys(result.fieldErrors!)).toEqual(["amount", "occurredOn"]);
  const missing = { ...input, id: crypto.randomUUID(), categoryId: crypto.randomUUID() };
  expect((await registerExpenseAction(missing)).fieldErrors?.categoryId).toBe(
    "Esta categoria não existe mais",
  );
  expect(await registerExpenseAction({ ...input, id: "x" })).toEqual({ message: "Dados inválidos" });
  expect((await registerExpenseAction(null)).message).toBe("Dados inválidos");
});

test("ganho é receita sem categoria, mesmo que o navegador diga outra coisa", async () => {
  const income = { ...input, id: crypto.randomUUID(), type: "expense", amount: "5.000,00" };
  expect(await registerIncomeAction(income)).toEqual({});
  expect(await registerIncomeAction(income)).toEqual({});
  expect(await db.select().from(transactions).where(eq(transactions.id, income.id))).toMatchObject([
    { userId, type: "income", categoryId: null, amount: "5000.00", occurredOn: "2030-01-01" },
  ]);
  const invalid = { ...income, id: crypto.randomUUID(), amount: "1,999", occurredOn: "2026-02-30" };
  expect(Object.keys((await registerIncomeAction(invalid)).fieldErrors!)).toEqual([
    "amount",
    "occurredOn",
  ]);
  // O mesmo id não pode virar um gasto.
  expect((await registerExpenseAction(income)).message).toContain("já foi gravado");
});

test("gasto sem categoria é recusado", async () => {
  const result = await registerExpenseAction({ ...input, id: crypto.randomUUID(), categoryId: undefined });
  expect(result.fieldErrors).toEqual({ categoryId: "Escolha a categoria" });
});
