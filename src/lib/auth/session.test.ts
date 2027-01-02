import { eq, sql } from "drizzle-orm";
import { beforeAll, beforeEach, expect, test } from "vitest";
import { refreshTokens, sessions, users } from "@/db/schema";
import { createTestDb } from "@/test/db";
import { createSession, revokeSession, rotateSession } from "./session";
import { authenticate, createUser, resetPassword } from "./users";

let db: Awaited<ReturnType<typeof createTestDb>>;
let userId: string;

beforeAll(async () => {
  db = await createTestDb();
});
beforeEach(async () => {
  await db.delete(users);
  userId = (await createUser(db, " Ana@Exemplo.com ", "senha-da-ana")).id;
});

const login = async () => {
  const session = await createSession(db, userId);
  return { ...session, token: session.refresh!.token };
};
/** Faz a sessão parecer `interval` mais velha. */
const age = async (interval: string) => {
  const i = sql.raw(`interval '${interval}'`);
  await db.update(sessions).set({ expiresAt: sql`${sessions.expiresAt} - ${i}` });
  await db.update(refreshTokens).set({
    expiresAt: sql`${refreshTokens.expiresAt} - ${i}`,
    usedAt: sql`${refreshTokens.usedAt} - ${i}`,
  });
};

test("cria usuário com email normalizado e recusa repetido ou senha fora do tamanho", async () => {
  expect(await authenticate(db, "ana@exemplo.com", "senha-da-ana")).toEqual({ id: userId });
  expect(await authenticate(db, "ana@exemplo.com", "errada")).toBeNull();
  expect(await authenticate(db, "ninguem@exemplo.com", "senha-da-ana")).toBeNull();
  await expect(createUser(db, "ANA@exemplo.com", "outra-senha")).rejects.toThrow("Já existe");
  await expect(createUser(db, "bia@exemplo.com", "1234567")).rejects.toThrow("8 caracteres");
  await expect(createUser(db, "bia@exemplo.com", "a".repeat(129))).rejects.toThrow("128");
  await expect(createUser(db, "bia@exemplo.com", "12345678")).resolves.toBeTruthy();
});

test("banco não guarda senha nem refresh token legíveis", async () => {
  const { token } = await login();
  const dump = JSON.stringify([await db.select().from(users), await db.select().from(refreshTokens)]);
  expect(dump).not.toContain("senha-da-ana");
  expect(dump).not.toContain(token);
});

test("troca o token e mantém a sessão", async () => {
  const first = await login();
  const second = await rotateSession(db, first.token);
  expect(second).toMatchObject({ userId, sessionId: first.sessionId });
  expect(second!.refresh!.token).not.toBe(first.token);
  expect(await rotateSession(db, second!.refresh!.token)).not.toBeNull();
});

test("requisições simultâneas emitem um único refresh token", async () => {
  const { token } = await login();
  const results = await Promise.all([rotateSession(db, token), rotateSession(db, token)]);
  expect(results.every(Boolean)).toBe(true);
  expect(results.filter((r) => r!.refresh)).toHaveLength(1);
});

test("reutilização após 10 segundos revoga a sessão inteira", async () => {
  const first = await login();
  const second = await rotateSession(db, first.token);
  await age("11 seconds");
  expect(await rotateSession(db, first.token)).toBeNull();
  expect(await rotateSession(db, second!.refresh!.token)).toBeNull();
});

test("expira após 7 dias sem uso", async () => {
  const a = await login();
  await age("6 days 23 hours");
  const renewed = await rotateSession(db, a.token);
  expect(renewed).not.toBeNull();
  await age("7 days 1 minute");
  expect(await rotateSession(db, renewed!.refresh!.token)).toBeNull();
});

test("termina 30 dias após o login, mesmo em uso", async () => {
  let { token } = await login();
  for (let day = 0; day < 30; day += 6) {
    const renewed = await rotateSession(db, token);
    token = renewed!.refresh!.token;
    await age("6 days");
  }
  expect(await rotateSession(db, token)).toBeNull();
});

test("token desconhecido é recusado", async () => {
  expect(await rotateSession(db, "nao-existe")).toBeNull();
});

test("sair revoga só a sessão atual", async () => {
  const here = await login();
  const elsewhere = await login();
  await revokeSession(db, here.sessionId);
  expect(await rotateSession(db, here.token)).toBeNull();
  expect(await rotateSession(db, elsewhere.token)).not.toBeNull();
});

test("redefinir a senha troca a credencial e revoga todas as sessões", async () => {
  const a = await login();
  const b = await login();
  await resetPassword(db, "ANA@exemplo.com", "senha-nova");
  expect(await authenticate(db, "ana@exemplo.com", "senha-da-ana")).toBeNull();
  expect(await authenticate(db, "ana@exemplo.com", "senha-nova")).toEqual({ id: userId });
  expect(await rotateSession(db, a.token)).toBeNull();
  expect(await rotateSession(db, b.token)).toBeNull();
  await expect(resetPassword(db, "x@exemplo.com", "senha-nova")).rejects.toThrow("Não existe");
});

test("login limpa as sessões vencidas do usuário", async () => {
  const old = await login();
  await age("31 days");
  await login();
  expect(await db.select().from(sessions).where(eq(sessions.id, old.sessionId))).toHaveLength(0);
});
