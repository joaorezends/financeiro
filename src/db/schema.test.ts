import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { beforeAll, expect, test } from "vitest";
import { createTestDb } from "@/test/db";
import { categories, users } from "./schema";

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

test("usuário anterior aos papéis vira comum, sem perder dados", async () => {
  const pg = new PGlite();
  const migration = (name: string) => readFileSync(`./drizzle/${name}.sql`, "utf8");
  await pg.exec(migration("0000_create_auth_tables"));
  await pg.exec("insert into users (email, password_hash) values ('antiga@exemplo.com', 'x')");
  await pg.exec(migration("0001_add_user_role"));
  const { rows } = await pg.query("select email, role from users");
  expect(rows).toEqual([{ email: "antiga@exemplo.com", role: "user" }]);
});

test("o banco barra categorias inválidas por conta própria", async () => {
  const insert = (name: string, parentId?: string) =>
    db.insert(categories).values({ name, parentId }).returning();
  const [lazer] = await insert("Lazer");
  const [casa] = await insert("Casa");
  await insert("Outros", lazer.id);
  await insert("Outros", casa.id);
  await expect(insert("LAZER")).rejects.toThrow();
  await expect(insert("outros", lazer.id)).rejects.toThrow();
  for (const name of ["", " Casa 2 ", "a".repeat(61)]) await expect(insert(name)).rejects.toThrow();
  const byId = eq(categories.id, lazer.id);
  await expect(db.update(categories).set({ parentId: lazer.id }).where(byId)).rejects.toThrow();
  await expect(db.delete(categories).where(byId)).rejects.toThrow();
});
