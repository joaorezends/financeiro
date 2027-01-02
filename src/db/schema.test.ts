import { beforeAll, expect, test } from "vitest";
import { createTestDb } from "@/test/db";
import { users } from "./schema";

let db: Awaited<ReturnType<typeof createTestDb>>;
beforeAll(async () => {
  db = await createTestDb();
});

test("email é único", async () => {
  await db.insert(users).values({ email: "ana@exemplo.com", passwordHash: "x" });
  await expect(
    db.insert(users).values({ email: "ana@exemplo.com", passwordHash: "x" }),
  ).rejects.toThrow();
});

test("email precisa estar normalizado", async () => {
  for (const email of ["Bia@exemplo.com", " bia@exemplo.com "]) {
    await expect(db.insert(users).values({ email, passwordHash: "x" })).rejects.toThrow();
  }
});
