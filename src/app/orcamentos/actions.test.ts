import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { budgets, categories } from "@/db/schema";
import { signAccessToken } from "@/lib/auth/access-token";
import { createUser, setRole } from "@/lib/auth/users";
import { createTestDb } from "@/test/db";
import { createBudgetAction, updateBudgetAmountAction } from "./actions";

const mocks = vi.hoisted(() => ({ getDb: vi.fn(), token: undefined as string | undefined }));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => mocks.token && { value: mocks.token } }),
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
  notFound: () => {
    throw new Error("404");
  },
}));

const email = "ana@exemplo.com";
const month = "2027-03";
let db: Awaited<ReturnType<typeof createTestDb>>;
let lazer: string, casa: string, id: string;

beforeAll(async () => {
  db = await createTestDb();
  mocks.getDb.mockReturnValue(db);
  await createUser(db, email, "senha-da-ana");
  const names = ["Lazer", "Casa"].map((name) => ({ name }));
  [lazer, casa] = (await db.insert(categories).values(names).returning()).map((row) => row.id);
  const [budget] = await db
    .insert(budgets)
    .values({ categoryId: lazer, month: `${month}-01`, amount: "800.00" })
    .returning();
  id = budget.id;
});
beforeEach(async () => {
  const user = (await db.query.users.findFirst())!;
  mocks.token = await signAccessToken(
    { userId: user.id, sessionId: "s" },
    new Date(Date.now() + 86_400_000),
  );
  await setRole(db, email, "user");
});

const attempts = () => [
  createBudgetAction({ categoryId: casa, month, amount: "1,00" }),
  updateBudgetAmountAction({ id, amount: "1,00" }),
];
const rows = () =>
  db.select({ categoryId: budgets.categoryId, amount: budgets.amount }).from(budgets);

test("usuário comum e visitante não gravam nada", async () => {
  for (const result of await Promise.allSettled(attempts()))
    expect(result).toMatchObject({ reason: { message: "404" } });
  mocks.token = undefined;
  for (const result of await Promise.allSettled(attempts()))
    expect(result).toMatchObject({ reason: { message: "redirect:/login" } });
  expect(await rows()).toEqual([{ categoryId: lazer, amount: "800.00" }]);
});

test("administrador grava, e os erros voltam no campo certo", async () => {
  await setRole(db, email, "admin");
  const create = (input: object) =>
    createBudgetAction({ categoryId: casa, month, amount: "1,00", ...input });
  expect(await create({ amount: "-1" })).toEqual({
    fieldErrors: { amount: ["Informe um valor como 1.234,56"] },
  });
  expect(await create({ categoryId: undefined })).toEqual({
    fieldErrors: { categoryId: ["Escolha a categoria"] },
  });
  expect(await create({ categoryId: lazer })).toEqual({
    fieldErrors: { categoryId: ["Esta categoria já tem orçamento neste mês"] },
  });
  expect(await create({ month: "x" })).toEqual({ message: "Dados inválidos" });
  expect(await createBudgetAction(null)).toEqual({ message: "Dados inválidos" });
  expect(await updateBudgetAmountAction({ id: "x", amount: "1" })).toEqual({
    message: "Dados inválidos",
  });
  expect(await create({})).toEqual({});
  // Categoria e mês enviados na alteração são ignorados.
  expect(
    await updateBudgetAmountAction({ id, amount: "900", categoryId: casa, month: "2030-01" }),
  ).toEqual({});
  expect(await rows()).toEqual(
    expect.arrayContaining([
      { categoryId: lazer, amount: "900.00" },
      { categoryId: casa, amount: "1.00" },
    ]),
  );
});
