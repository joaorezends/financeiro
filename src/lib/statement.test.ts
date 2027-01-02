import { beforeAll, describe, expect, test } from "vitest";
import { type StatementQuery, statementHref } from "@/app/extrato/query";
import { categories, transactions, users } from "@/db/schema";
import { createTestDb } from "@/test/db";
import type { Category } from "./categories";
import { getStatement, parseStatementQuery } from "./statement";

const lazer: Category = { id: crypto.randomUUID(), name: "Lazer", parentId: null };
const restaurante: Category = { id: crypto.randomUUID(), name: "Restaurante", parentId: lazer.id };
const casa: Category = { id: crypto.randomUUID(), name: "Casa", parentId: null };
const list = [lazer, restaurante, casa];

describe("filtros do endereço", () => {
  const now = new Date("2027-03-15T12:00:00Z");
  const march = { from: "2027-03-01", to: "2027-03-15" };
  const parse = (params: Parameters<typeof parseStatementQuery>[0], at = now) =>
    parseStatementQuery(params, list, at);

  test.each([
    ["2027-03-15T12:00:00Z", "2027-03-01", "2027-03-15"],
    ["2027-03-01T12:00:00Z", "2027-03-01", "2027-03-01"],
    // 22h de 31/03 em Brasília.
    ["2027-04-01T01:00:00Z", "2027-03-01", "2027-03-31"],
    ["2028-01-01T02:59:00Z", "2027-12-01", "2027-12-31"],
  ])("em %s abre de %s a %s", (at, from, to) => {
    expect(parse({}, new Date(at))).toMatchObject({ query: { from, to, page: 1 }, ignored: false });
  });

  test("lê o que statementHref escreve", () => {
    const full: StatementQuery = {
      from: "2030-01-01",
      to: "2030-12-31",
      type: "expense",
      categoryId: restaurante.id,
      page: 3,
    };
    const params = Object.fromEntries(new URL(statementHref(full), "http://x").searchParams);
    expect(parse(params)).toEqual({ query: full, ignored: false });
  });

  test.each([
    { de: "2027-02-30", ate: "2027-03-01" },
    { de: "2027-02-01" },
    { ate: "2027-02-01" },
    { de: "2027-02-02", ate: "2027-02-01" },
    { de: ["2027-02-01", "2027-02-02"], ate: "2027-02-03" },
  ])("período inválido %j volta ao inicial, mantendo o tipo", (params) => {
    expect(parse({ ...params, tipo: "gasto" })).toMatchObject({
      query: { ...march, type: "expense" },
      ignored: true,
    });
  });

  test.each([
    { tipo: "outro" },
    { categoria: crypto.randomUUID() },
    { categoria: "x" },
    { pagina: "0" },
    { pagina: "1e9" },
    { tipo: "ganho", categoria: lazer.id },
  ])("filtro inválido %j é ignorado", (params) => {
    const { query, ignored } = parse(params);
    expect(ignored).toBe(true);
    expect(query).toMatchObject({ ...march, page: 1 });
    expect(query.categoryId).toBeUndefined();
  });
});

describe("consulta", () => {
  let db: Awaited<ReturnType<typeof createTestDb>>;
  let ana: string;
  let bia: string;
  let clock = 0;

  beforeAll(async () => {
    db = await createTestDb();
    const rows = await db
      .insert(users)
      .values(["ana", "bia"].map((name) => ({ email: `${name}@exemplo.com`, passwordHash: "x" })))
      .returning();
    [ana, bia] = rows.map(({ id }) => id);
    await db.insert(categories).values(list);
  });

  const add = (
    occurredOn: string,
    amount: string,
    category: Category | null,
    description: string,
    userId = ana,
  ) =>
    db.insert(transactions).values({
      id: crypto.randomUUID(),
      userId,
      type: category ? "expense" : "income",
      categoryId: category?.id ?? null,
      amount,
      occurredOn,
      description,
      createdAt: new Date(Date.UTC(2026, 0, 1) + clock++ * 1000),
    });
  const get = (from: string, to: string, filters: Partial<StatementQuery> = {}) =>
    getStatement(db, { from, to, page: 1, ...filters });
  const descriptions = async (...args: Parameters<typeof get>) =>
    (await get(...args)).rows.map((row) => row.description);

  test("inclui os limites, de todos os usuários, do mais recente ao mais antigo", async () => {
    await add("2027-01-31", "1", casa, "antes");
    await add("2027-02-28", "0.30", restaurante, "fim");
    await add("2027-02-01", "0.10", null, "início 1");
    await add("2027-02-01", "0.20", null, "início 2", bia);
    await add("2027-03-01", "1", casa, "depois");
    const { rows, totals, count } = await get("2027-02-01", "2027-02-28");
    expect(rows.map((r) => r.description)).toEqual(["fim", "início 2", "início 1"]);
    expect(rows[0]).toMatchObject({
      category: "Lazer / Restaurante",
      amount: "0.30",
      type: "expense",
      createdBy: "ana@exemplo.com",
    });
    expect(rows[1]).toMatchObject({ category: null, type: "income", createdBy: "bia@exemplo.com" });
    expect({ ...totals, count }).toEqual({ income: "0.30", expense: "0.30", result: "0.00", count: 3 });
  });

  test("filtra por tipo e categoria, e os totais acompanham", async () => {
    await add("2028-01-01", "10", lazer, "lazer");
    await add("2028-01-02", "20", restaurante, "restaurante", bia);
    await add("2028-01-03", "40", casa, "casa");
    await add("2028-01-04", "5", null, "ganho");
    const year = ["2028-01-01", "2028-12-31"] as const;
    expect(await descriptions(...year, { type: "income" })).toEqual(["ganho"]);
    expect(await descriptions(...year, { type: "expense" })).toEqual(["casa", "restaurante", "lazer"]);
    expect(await descriptions(...year, { categoryId: restaurante.id })).toEqual(["restaurante"]);
    const main = await get(...year, { categoryId: lazer.id });
    expect(main.rows.map((r) => r.description)).toEqual(["restaurante", "lazer"]);
    expect(main.totals).toEqual({ income: "0", expense: "30.00", result: "-30.00" });
    expect((await get(...year)).totals.result).toBe("-65.00");
  });

  test("divide 120 lançamentos em três páginas, com os mesmos totais", async () => {
    await db.insert(transactions).values(
      Array.from({ length: 120 }, () => ({
        id: crypto.randomUUID(),
        userId: ana,
        type: "income" as const,
        amount: "0.01",
        occurredOn: "2029-01-01",
        createdAt: new Date(0),
      })),
    );
    const day = ["2029-01-01", "2029-01-01"] as const;
    const pages = await Promise.all([1, 2, 3].map((page) => get(...day, { page })));
    expect(pages.map(({ rows }) => rows.length)).toEqual([50, 50, 20]);
    expect(new Set(pages.flatMap(({ rows }) => rows.map(({ id }) => id))).size).toBe(120);
    expect(pages.map(({ totals }) => totals.income)).toEqual(["1.20", "1.20", "1.20"]);
    expect(await get(...day, { page: 99 })).toMatchObject({ page: 3 });
  });

  test("período vazio tem totais zerados", async () => {
    expect(await get("2050-01-01", "2050-01-31")).toEqual({
      rows: [],
      count: 0,
      page: 1,
      totals: { income: "0", expense: "0", result: "0" },
    });
  });
});
