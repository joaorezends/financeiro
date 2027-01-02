import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { signAccessToken } from "@/lib/auth/access-token";
import { isAdmin, requireAdmin } from "@/lib/auth/current-user";
import { createUser, setRole } from "@/lib/auth/users";
import { listCategories } from "@/lib/categories";
import { createTestDb } from "@/test/db";
import { deleteCategoryAction, saveCategoryAction } from "./actions";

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
let db: Awaited<ReturnType<typeof createTestDb>>;

beforeAll(async () => {
  db = await createTestDb();
  mocks.getDb.mockReturnValue(db);
  await createUser(db, email, "senha-da-ana");
});
beforeEach(async () => {
  const user = (await db.query.users.findFirst())!;
  mocks.token = await signAccessToken(
    { userId: user.id, sessionId: "s" },
    new Date(Date.now() + 86_400_000),
  );
  await setRole(db, email, "user");
});

const attempts = [
  () => saveCategoryAction({ name: "Lazer", parentId: null }),
  () => deleteCategoryAction(crypto.randomUUID()),
  () => requireAdmin(),
];

test("usuário comum recebe 404 em todas as operações", async () => {
  for (const attempt of attempts) await expect(attempt()).rejects.toThrow("404");
  expect(await isAdmin()).toBe(false);
  expect(await listCategories(db)).toEqual([]);
});

test("visitante é levado ao login", async () => {
  mocks.token = undefined;
  for (const attempt of attempts) await expect(attempt()).rejects.toThrow("redirect:/login");
});

test("administrador grava; rebaixado, perde o acesso com a mesma sessão", async () => {
  await setRole(db, " ANA@exemplo.com", "Admin ");
  expect(await saveCategoryAction({ name: "Lazer", parentId: null })).toEqual({});
  expect(await saveCategoryAction({ name: "lazer", parentId: null })).toEqual({
    fieldErrors: { name: ["Já existe uma categoria com este nome"] },
  });
  expect((await saveCategoryAction({ name: " ", parentId: null })).fieldErrors?.name).toEqual([
    "Informe o nome",
  ]);
  expect(await saveCategoryAction(null)).toEqual({ message: "Dados inválidos" });
  expect(await deleteCategoryAction("x")).toEqual({ message: "Dados inválidos" });
  const [lazer] = await listCategories(db);
  await setRole(db, email, "user");
  await expect(deleteCategoryAction(lazer.id)).rejects.toThrow("404");
  expect(await listCategories(db)).toHaveLength(1);
});

test("papel inválido ou email desconhecido não altera nada", async () => {
  await expect(setRole(db, email, "chefe")).rejects.toThrow("user ou admin");
  await expect(setRole(db, "x@exemplo.com", "admin")).rejects.toThrow("Não existe");
  expect(await isAdmin()).toBe(false);
});
