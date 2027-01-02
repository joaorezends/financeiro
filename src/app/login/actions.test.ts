import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { createUser } from "@/lib/auth/users";
import { rotateSession } from "@/lib/auth/session";
import { createTestDb } from "@/test/db";
import { login, logout } from "./actions";

const mocks = vi.hoisted(() => ({ getDb: vi.fn(), jar: new Map<string, string>() }));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({
    get: (name: string) => (mocks.jar.has(name) ? { value: mocks.jar.get(name) } : undefined),
    set: ({ name, value }: { name: string; value: string }) =>
      value ? mocks.jar.set(name, value) : mocks.jar.delete(name),
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));

let db: Awaited<ReturnType<typeof createTestDb>>;
let email: string;
let count = 0;

beforeAll(async () => {
  db = await createTestDb();
  mocks.getDb.mockReturnValue(db);
});
beforeEach(async () => {
  mocks.jar.clear();
  email = `ana${count++}@exemplo.com`;
  await createUser(db, email, "senha-certa");
});
afterEach(() => void vi.useRealTimers());

const succeed = () =>
  expect(login({ email, password: "senha-certa" })).rejects.toThrow("redirect:/");

test("credenciais corretas criam a sessão e levam à raiz", async () => {
  await succeed();
  expect([...mocks.jar.keys()]).toEqual(["access_token", "refresh_token"]);
});

test("senha errada e email inexistente têm a mesma resposta", async () => {
  const wrong = await login({ email, password: "errada" });
  expect(wrong).toEqual({ message: "Email ou senha inválidos" });
  expect(await login({ email: "ninguem@exemplo.com", password: "errada" })).toEqual(wrong);
  expect(mocks.jar.size).toBe(0);
});

test("campos inválidos são indicados", async () => {
  const { fieldErrors } = await login({ email: "invalido", password: "" });
  expect(fieldErrors).toMatchObject({ email: ["Informe um email válido"], password: ["Informe a senha"] });
  expect((await login(null)).message ?? "sem sessão").toBe("sem sessão");
});

test("a 7ª tentativa é recusada mesmo com a senha certa, e liberada após 15 minutos", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  for (let i = 0; i < 6; i++) await login({ email, password: "errada" });
  const blocked = await login({ email, password: "senha-certa" });
  expect(blocked.message).toBe("Muitas tentativas de login. Tente novamente em 15 minutos.");
  vi.setSystemTime(Date.now() + 15 * 60_000);
  await succeed();
});

test("email inexistente também é bloqueado", async () => {
  const input = { email: "fantasma@exemplo.com", password: "errada" };
  for (let i = 0; i < 6; i++) await login(input);
  expect((await login(input)).message).toContain("Muitas tentativas");
});

test("sucesso zera a contagem", async () => {
  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < 5; i++) await login({ email, password: "errada" });
    await succeed();
  }
});

test("sair revoga a sessão e remove os cookies", async () => {
  await succeed();
  const token = mocks.jar.get("refresh_token")!;
  await expect(logout()).rejects.toThrow("redirect:/login");
  expect(mocks.jar.size).toBe(0);
  expect(await rotateSession(db, token)).toBeNull();
});

test("sair sem sessão só leva ao login", async () => {
  await expect(logout()).rejects.toThrow("redirect:/login");
});
