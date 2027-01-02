import { SignJWT } from "jose";
import { afterEach, expect, test, vi } from "vitest";
import { signAccessToken, verifyAccessToken } from "./access-token";

const claims = { userId: "u1", sessionId: "s1" };
const inOneDay = () => new Date(Date.now() + 86_400_000);

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

test("token válido devolve usuário e sessão", async () => {
  expect(await verifyAccessToken(await signAccessToken(claims, inOneDay()))).toEqual(claims);
});

test("expira em 15 minutos", async () => {
  vi.useFakeTimers();
  const token = await signAccessToken(claims, inOneDay());
  vi.advanceTimersByTime(14 * 60_000);
  expect(await verifyAccessToken(token)).toEqual(claims);
  vi.advanceTimersByTime(61_000);
  expect(await verifyAccessToken(token)).toBeNull();
});

test("não dura mais que a sessão", async () => {
  vi.useFakeTimers();
  const token = await signAccessToken(claims, new Date(Date.now() + 60_000));
  vi.advanceTimersByTime(61_000);
  expect(await verifyAccessToken(token)).toBeNull();
});

test("recusa token ausente, adulterado ou com outro algoritmo", async () => {
  const [header, , signature] = (await signAccessToken(claims, inOneDay())).split(".");
  const payload = Buffer.from(JSON.stringify({ sub: "outro", sid: "s1" })).toString("base64url");
  const hs512 = await new SignJWT({ sid: "s1" })
    .setProtectedHeader({ alg: "HS512" })
    .setSubject("u1")
    .setIssuer("financeiro")
    .setAudience("financeiro-web")
    .setExpirationTime("5m")
    .sign(new TextEncoder().encode(process.env.JWT_SECRET));
  expect(await verifyAccessToken(undefined)).toBeNull();
  expect(await verifyAccessToken(`${header}.${payload}.${signature}`)).toBeNull();
  expect(await verifyAccessToken(hs512)).toBeNull();
});

test("segredo curto é erro de configuração", async () => {
  vi.stubEnv("JWT_SECRET", "curto");
  await expect(signAccessToken(claims, inOneDay())).rejects.toThrow("JWT_SECRET");
  await expect(verifyAccessToken("x")).rejects.toThrow("JWT_SECRET");
});
