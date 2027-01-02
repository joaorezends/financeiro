import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { eq, sql } from "drizzle-orm";
import { beforeAll, expect, test } from "vitest";
import { categories, transactions, users } from "@/db/schema";
import { createTestDb } from "@/test/db";
import { deleteCategory, listCategories, saveCategory } from "./categories";
import { expenseSchema, registerTransaction } from "./transactions";

let db: Awaited<ReturnType<typeof createTestDb>>;
let ana: string;
let bia: string;
let categoryId: string;

beforeAll(async () => {
  db = await createTestDb();
  const rows = await db
    .insert(users)
    .values(["ana", "bia"].map((name) => ({ email: `${name}@exemplo.com`, passwordHash: "x" })))
    .returning();
  [ana, bia] = rows.map((row) => row.id);
  await saveCategory(db, { name: "Restaurante", parentId: null });
  [{ id: categoryId }] = await listCategories(db);
});

const form = (changes: object = {}) => ({
  id: crypto.randomUUID(),
  amount: "45,90",
  occurredOn: "2026-10-01",
  categoryId,
  description: " Almoço ",
  ...changes,
});
const register = async (input: object, userId = ana) =>
  registerTransaction(db, userId, expenseSchema.parse(input));
const find = (id: string) => db.select().from(transactions).where(eq(transactions.id, id));

test("grava o valor exato com duas casas, com data passada ou futura", async () => {
  for (const occurredOn of ["1999-12-31", "2026-10-01", "2099-01-01"]) {
    const input = form({ amount: "3,50", occurredOn });
    await register(input);
    expect(await find(input.id)).toMatchObject([
      { userId: ana, categoryId, type: "expense", amount: "3.50", occurredOn, description: "Almoço" },
    ]);
  }
  const { rows } = await db.execute(
    sql`select format_type(atttypid, atttypmod) as type from pg_attribute where attrelid = 'transactions'::regclass and attname = 'amount'`,
  );
  expect(rows).toEqual([{ type: "numeric(12,2)" }]);
});

test("descrição vazia vira ausente", async () => {
  for (const description of [undefined, "", "   "]) {
    const input = form({ description });
    await register(input);
    expect((await find(input.id))[0].description).toBeNull();
  }
});

test.each([
  ["amount", "0"],
  ["amount", "-1"],
  ["amount", "1,999"],
  ["amount", 45.9],
  ["amount", "10.000.000.000,00"],
  ["occurredOn", "2026-02-30"],
  ["occurredOn", "1899-12-31"],
  ["occurredOn", "2101-01-01"],
  ["occurredOn", "01/10/2026"],
  ["categoryId", undefined],
  ["description", "a".repeat(201)],
])("recusa %s = %j", (field, value) => {
  const result = expenseSchema.safeParse(form({ [field]: value }));
  expect(result.error?.issues.map((issue) => issue.path[0])).toContain(field);
});

test("categoria inexistente é recusada", async () => {
  const input = form({ categoryId: crypto.randomUUID() });
  await expect(register(input)).rejects.toMatchObject({ field: "categoryId" });
  expect(await find(input.id)).toEqual([]);
});

test("reenvio, mesmo simultâneo, grava uma vez; ids distintos gravam dois", async () => {
  const input = form({ description: "repetido" });
  await Promise.all([register(input), register(input)]);
  await register(input);
  expect(await find(input.id)).toHaveLength(1);
  await register({ ...input, id: crypto.randomUUID() });
  const all = await db.select().from(transactions).where(eq(transactions.description, "repetido"));
  expect(all).toHaveLength(2);
});

test("mesmo id com outros dados ou de outro usuário é recusado", async () => {
  const input = form();
  await register(input);
  await expect(register({ ...input, amount: "46,00" })).rejects.toThrow("já foi gravado");
  await expect(register(input, bia)).rejects.toThrow("Não foi possível");
  expect(await find(input.id)).toMatchObject([{ userId: ana, amount: "45.90" }]);
});

test("o banco recusa alterar, excluir e esvaziar", async () => {
  await register(form());
  const before = await db.select().from(transactions);
  const immutable = { cause: { message: expect.stringContaining("imutáveis") } };
  await expect(db.update(transactions).set({ amount: "1" })).rejects.toMatchObject(immutable);
  await expect(db.update(transactions).set({ description: null })).rejects.toMatchObject(immutable);
  await expect(db.delete(transactions)).rejects.toMatchObject(immutable);
  await expect(db.execute(sql`truncate transactions`)).rejects.toMatchObject(immutable);
  await expect(db.execute(sql`truncate users cascade`)).rejects.toMatchObject(immutable);
  await expect(db.delete(users).where(eq(users.id, ana))).rejects.toThrow();
  expect(await db.select().from(transactions)).toEqual(before);
});

test("o banco recusa valores fora das regras", async () => {
  const valid = { userId: ana, categoryId, type: "expense" as const, amount: "1", occurredOn: "2026-01-01" };
  for (const invalid of [
    { amount: "0" },
    { amount: "-1" },
    { amount: "10000000000" },
    { occurredOn: "2101-01-01" },
    { description: "" },
    { categoryId: null },
    { type: "income" as const },
    { description: "a".repeat(201) },
  ]) {
    const values = { ...valid, ...invalid, id: crypto.randomUUID() };
    await expect(db.insert(transactions).values(values)).rejects.toThrow();
  }
});

test("categoria com lançamentos pode ser renomeada, mas não excluída", async () => {
  await register(form());
  await expect(deleteCategory(db, categoryId)).rejects.toThrow("tem lançamentos");
  await saveCategory(db, { id: categoryId, name: "Restaurantes", parentId: null });
  expect(await db.select().from(categories)).toMatchObject([{ name: "Restaurantes" }]);
});

test("a migration de ganhos preserva os gastos existentes e a imutabilidade", async () => {
  const pg = new PGlite();
  const files = readdirSync("./drizzle").filter((name) => name.endsWith(".sql")).sort();
  const run = (names: string[]) =>
    names.reduce(
      (previous, name) =>
        previous.then(() => pg.exec(readFileSync(`./drizzle/${name}`, "utf8")).then(() => undefined)),
      Promise.resolve<void>(undefined),
    );
  await run(files.filter((name) => name < "0005"));
  await pg.exec(`
    with u as (insert into users (email, password_hash) values ('a@exemplo.com', 'x') returning id),
         c as (insert into categories (name) values ('Casa') returning id)
    insert into transactions (id, user_id, category_id, type, amount, occurred_on)
    select gen_random_uuid(), u.id, c.id, 'expense', 3.50, '2026-01-01' from u, c`);
  const read = async () => (await pg.query("select * from transactions")).rows;
  const before = await read();
  await run(files.filter((name) => name >= "0005"));
  expect(await read()).toEqual(before);
  await expect(pg.exec("delete from transactions")).rejects.toThrow("imutáveis");
});
