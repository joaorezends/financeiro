import { afterEach, expect, test, vi } from "vitest";
import { getClientIp } from "./client-ip";

const ip = (forwarded?: string) =>
  getClientIp(new Headers(forwarded ? { "x-forwarded-for": forwarded } : {}));

afterEach(() => vi.unstubAllEnvs());

test("sem proxy confiável, ignora o cabeçalho", () => {
  expect(ip("1.1.1.1")).toBe(ip("2.2.2.2"));
});

test("valor forjado à esquerda não muda o resultado", () => {
  vi.stubEnv("TRUSTED_PROXY_HOPS", "1");
  expect(ip("9.9.9.9, 1.1.1.1")).toBe("1.1.1.1");
  expect(ip("8.8.8.8, 7.7.7.7, 1.1.1.1")).toBe("1.1.1.1");
});

test("vários proxies e cabeçalho ausente ou curto", () => {
  vi.stubEnv("TRUSTED_PROXY_HOPS", "2");
  expect(ip("9.9.9.9, 1.1.1.1, 10.0.0.1")).toBe("1.1.1.1");
  expect(ip("10.0.0.1")).toBe(ip());
});
