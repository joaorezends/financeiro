import { expect, test } from "vitest";
import { hashPassword, verifyPassword } from "./password";

test("aceita a senha correta e recusa a errada", async () => {
  const hash = await hashPassword("senha-correta");
  expect(hash).toMatch(/^\$argon2id\$/);
  expect(hash).not.toContain("senha-correta");
  expect(await verifyPassword("senha-correta", hash)).toBe(true);
  expect(await verifyPassword("senha-errada", hash)).toBe(false);
});

test("a mesma senha gera hashes diferentes", async () => {
  expect(await hashPassword("igual-igual")).not.toBe(await hashPassword("igual-igual"));
});

test("hash malformado é recusado", async () => {
  expect(await verifyPassword("x", "")).toBe(false);
  expect(await verifyPassword("x", "texto-puro")).toBe(false);
});
