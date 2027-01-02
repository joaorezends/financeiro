import { afterEach, expect, test, vi } from "vitest";
import { expiredSessionCookies, sessionCookies } from "./cookies";

const expiresAt = new Date(Date.now() + 86_400_000);
const session = { userId: "u", sessionId: "s", sessionExpiresAt: expiresAt };

afterEach(() => vi.unstubAllEnvs());

test("em produção, cookies são HttpOnly, Secure, Lax e __Host-", async () => {
  vi.stubEnv("NODE_ENV", "production");
  const cookies = await sessionCookies({ ...session, refresh: { token: "t", expiresAt } });
  expect(cookies.map((c) => c.name)).toEqual(["__Host-access_token", "__Host-refresh_token"]);
  for (const cookie of [...cookies, ...expiredSessionCookies()]) {
    expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "lax", path: "/" });
  }
  expect(expiredSessionCookies().every((c) => c.maxAge === 0 && c.value === "")).toBe(true);
});

test("em desenvolvimento, dispensa Secure; sem refresh novo, não mexe no cookie dele", async () => {
  vi.stubEnv("NODE_ENV", "development");
  const cookies = await sessionCookies(session);
  expect(cookies).toHaveLength(1);
  expect(cookies[0]).toMatchObject({ name: "access_token", httpOnly: true, secure: false });
});
