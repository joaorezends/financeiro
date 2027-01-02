import { sql } from "drizzle-orm";
import { beforeAll, expect, test } from "vitest";
import { type Changes, changeLogs, users } from "@/db/schema";
import { createTestDb } from "@/test/db";
import { diffFields, listChanges, recordChange } from "./change-log";

let db: Awaited<ReturnType<typeof createTestDb>>;
let userId: string;
beforeAll(async () => {
  db = await createTestDb();
  const [user] = await db
    .insert(users)
    .values({ email: "ana@exemplo.com", passwordHash: "x" })
    .returning();
  userId = user.id;
});

const history = async (entityId: string) =>
  (await listChanges(db, "budget", entityId)).map(({ action, createdBy, changes }) => ({
    action,
    createdBy,
    changes: changes.map(({ label, from, to }) => [label, from, to].join("|").replace(/\u00a0/g, " ")),
  }));
const insert = (entityId: string, changes: Changes, createdAt?: Date) =>
  db
    .insert(changeLogs)
    .values({ entityType: "budget", entityId, action: "update", userId, changes, createdAt });

test("compara só os campos acompanhados, e guarda só os que mudaram", () => {
  const fields = ["amount", "note"];
  const before = { amount: "800.00", note: "a", other: "1" };
  expect(diffFields(fields, before, { amount: "900.00", note: null, other: "2" })).toEqual({
    amount: { from: "800.00", to: "900.00" },
    note: { from: "a", to: null },
  });
  expect(diffFields(fields, before, { amount: "800.00", note: "b" })).toEqual({
    note: { from: "a", to: "b" },
  });
  expect(diffFields(fields, before, before)).toEqual({});
  expect(diffFields(fields, null, { amount: "1.00", note: null })).toEqual({
    amount: { from: null, to: "1.00" },
  });
});

test("registra criação e alteração, do mais recente ao mais antigo", async () => {
  const entityId = crypto.randomUUID();
  const record = (before: string | null, after: string) =>
    recordChange(db, {
      entityType: "budget",
      entityId,
      userId,
      before: before === null ? null : { amount: before },
      after: { amount: after },
    });
  await record(null, "800.00");
  await record("800.00", "900.00");
  await record("900.00", "900.00");
  const createdBy = "ana@exemplo.com";
  expect(await history(entityId)).toEqual([
    { action: "update", createdBy, changes: ["Valor|R$ 800,00|R$ 900,00"] },
    { action: "create", createdBy, changes: ["Valor||R$ 800,00"] },
  ]);
  expect(await history(crypto.randomUUID())).toEqual([]);
});

test("um registro comporta vários campos, mesmo os que não são mais acompanhados", async () => {
  const entityId = crypto.randomUUID();
  await insert(entityId, {
    tag: { from: "a", to: "b" },
    amount: { from: "1.00", to: "2.00" },
  });
  expect(await history(entityId)).toMatchObject([
    { changes: ["Valor|R$ 1,00|R$ 2,00", "tag|a|b"] },
  ]);
});

test("mostra a hora de Brasília", async () => {
  const entityId = crypto.randomUUID();
  await insert(entityId, { amount: { from: "1.00", to: "2.00" } }, new Date("2027-04-01T01:30:00Z"));
  const [entry] = await listChanges(db, "budget", entityId);
  expect(entry.createdAt).toBe("31/03/2027, 22:30");
});

test("o banco recusa registro vazio e qualquer mudança no histórico", async () => {
  const entityId = crypto.randomUUID();
  await expect(insert(entityId, {})).rejects.toThrow();
  await insert(entityId, { amount: { from: "1.00", to: "2.00" } });
  for (const command of [
    sql`update change_logs set action = 'create'`,
    sql`delete from change_logs`,
    sql`truncate change_logs`,
  ]) {
    await expect(db.execute(command)).rejects.toMatchObject({
      cause: { message: expect.stringContaining("permanente") },
    });
  }
  expect(await history(entityId)).toHaveLength(1);
});
