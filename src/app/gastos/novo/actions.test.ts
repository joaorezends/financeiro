import { beforeAll, expect, test, vi } from "vitest";
import { transactions } from "@/db/schema";
import { signAccessToken } from "@/lib/auth/access-token";
import { createUser } from "@/lib/auth/users";
import { listCategories, saveCategory } from "@/lib/categories";
import { createTestDb } from "@/test/db";
import { registerExpenseAction } from "./actions";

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
  expect(Object.values(result.fieldErrors!).filter(Boolean)).toHaveLength(2);
  const missing = { ...input, id: crypto.randomUUID(), categoryId: crypto.randomUUID() };
  expect((await registerExpenseAction(missing)).fieldErrors?.categoryId).toEqual([
    "Esta categoria não existe mais",
  ]);
  expect(await registerExpenseAction({ ...input, id: "x" })).toEqual({ message: "Dados inválidos" });
  expect((await registerExpenseAction(null)).message).toBe("Dados inválidos");
});
