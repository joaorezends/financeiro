import { Alert } from "antd";
import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/current-user";
import { listCategories } from "@/lib/categories";
import { toCategoryOptions } from "@/lib/category-options";
import { getDb } from "@/lib/db";
import { getStatement, PAGE_SIZE, parseStatementQuery } from "@/lib/statement";
import { StatementView } from "./statement-view";

export const metadata: Metadata = { title: "Extrato | Financeiro" };

export default async function StatementPage({ searchParams }: PageProps<"/extrato">) {
  await requireUser();
  const db = getDb();
  const categories = await listCategories(db);
  const { query, ignored } = parseStatementQuery(await searchParams, categories);
  const statement = await getStatement(db, query);
  return (
    <main className="mx-auto max-w-5xl p-6">
      <Link href="/">Voltar ao início</Link>
      <h1 className="my-4 text-2xl font-semibold">Extrato</h1>
      {ignored && (
        <Alert
          type="warning"
          showIcon
          title="Parte do endereço era inválida e foi ignorada. Confira os filtros."
          className="mb-4"
        />
      )}
      <StatementView
        query={{ ...query, page: statement.page }}
        statement={statement}
        pageSize={PAGE_SIZE}
        categoryOptions={toCategoryOptions(categories)}
      />
    </main>
  );
}
