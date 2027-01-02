import { NextRequest } from "next/server";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { sql } from "drizzle-orm";
import { refreshTokens, users } from "@/db/schema";
import { signAccessToken } from "@/lib/auth/access-token";
import { createSession, revokeSession } from "@/lib/auth/session";
import { createTestDb } from "@/test/db";
import { proxy } from "./proxy";

const getDb = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db", () => ({ getDb }));

let db: Awaited<ReturnType<typeof createTestDb>>;
let userId: string;
let ip = 0;

beforeAll(async () => {
  db = await createTestDb();
  [{ id: userId }] = await db
    .insert(users)
    .values({ email: "ana@exemplo.com", passwordHash: "x" })
    .returning();
  vi.stubEnv("TRUSTED_PROXY_HOPS", "1");
});
beforeEach(() => {
  ip++;
  getDb.mockReset().mockReturnValue(db);
});

const call = (path: string, cookies: Record<string, string> = {}, method = "GET", from = `10.0.0.${ip}`) =>
  proxy(
    new NextRequest(new URL(path, "http://localhost"), {
      method,
      headers: {
        "x-forwarded-for": from,
        cookie: Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join("; "),
      },
    }),
  );
const destination = (r: Response) => {
  const location = r.headers.get("location");
  return location && new URL(location).pathname;
};
const passed = (r: Response) => r.headers.get("x-middleware-next") === "1";
const session = async () => {
  const s = await createSession(db, userId);
  return { ...s, access: await signAccessToken(s, s.sessionExpiresAt), token: s.refresh!.token };
};

test("sem sessão, tudo leva ao login, menos o próprio login", async () => {
  for (const method of ["GET", "POST"]) {
    const response = await call("/qualquer", {}, method);
    expect([response.status, destination(response)]).toEqual([303, "/login"]);
  }
  expect(passed(await call("/login"))).toBe(true);
  expect(passed(await call("/login", {}, "POST"))).toBe(true);
});

test("com sessão, passa sem consultar o banco e sai do login", async () => {
  const { access } = await session();
  getDb.mockClear();
  expect(passed(await call("/", { access_token: access }))).toBe(true);
  expect(destination(await call("/login", { access_token: access }))).toBe("/");
  expect(getDb).not.toHaveBeenCalled();
});

test.each(["GET", "POST"])("renova em %s e repassa o token à requisição", async (method) => {
  const { token } = await session();
  const response = await call("/", { access_token: "expirado", refresh_token: token }, method);
  expect(passed(response)).toBe(true);
  const access = response.cookies.get("access_token")!.value;
  expect(response.cookies.get("refresh_token")!.value).not.toBe(token);
  expect(response.headers.get("x-middleware-request-cookie")).toContain(access);
});

test("renovação simultânea não emite segundo refresh token", async () => {
  const { token } = await session();
  const responses = await Promise.all([
    call("/", { refresh_token: token }),
    call("/", { refresh_token: token }),
  ]);
  expect(responses.every(passed)).toBe(true);
  expect(responses.filter((r) => r.cookies.get("refresh_token"))).toHaveLength(1);
});

test("sessão revogada ou token reutilizado limpa os cookies e leva ao login", async () => {
  const revoked = await session();
  await revokeSession(db, revoked.sessionId);
  const reused = await session();
  await db.update(refreshTokens).set({ usedAt: sql`now() - interval '1 minute'` });
  for (const { token } of [revoked, reused]) {
    const response = await call("/", { refresh_token: token });
    expect(destination(response)).toBe("/login");
    expect(response.cookies.get("refresh_token")).toMatchObject({ value: "", maxAge: 0 });
  }
});

test("visitante: 61ª requisição recebe 429, sem afetar sessão nem outro IP", async () => {
  const { access, token } = await session();
  for (let i = 0; i < 60; i++) expect((await call("/login")).status).toBe(200);
  getDb.mockClear();
  const blocked = await call("/", { refresh_token: token });
  expect(blocked.status).toBe(429);
  expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);
  expect(getDb).not.toHaveBeenCalled();
  expect((await call("/login", {}, "GET", `9.9.9.9, 10.0.0.${ip}`)).status).toBe(429);
  expect((await call("/login", {}, "GET", "10.1.1.1")).status).toBe(200);
  expect(passed(await call("/", { access_token: access }))).toBe(true);
});

test("sessão: 301ª requisição recebe 429", async () => {
  const { access } = await session();
  for (let i = 0; i < 300; i++) await call("/", { access_token: access });
  expect((await call("/", { access_token: access })).status).toBe(429);
});
