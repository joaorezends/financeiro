import { Alert } from "antd";
import type { Metadata } from "next";
import Link from "next/link";
import { isAdmin, requireUser } from "@/lib/auth/current-user";
import { getMonthBudgets, parseBudgetMonth } from "@/lib/budgets";
import { getDb } from "@/lib/db";
import { BudgetManager } from "./budget-manager";

export const metadata: Metadata = { title: "Orçamentos | Financeiro" };

export default async function BudgetsPage({ searchParams }: PageProps<"/orcamentos">) {
  await requireUser();
  const { month, ignored } = parseBudgetMonth((await searchParams).mes);
  const { budgets, available } = await getMonthBudgets(getDb(), month);
  return (
    <main className="mx-auto max-w-3xl p-6">
      <Link href="/">Voltar ao início</Link>
      <h1 className="my-4 text-2xl font-semibold">Orçamentos</h1>
      {ignored && (
        <Alert
          type="warning"
          showIcon
          title="O mês do endereço era inválido e foi ignorado. Mostrando o mês atual."
          className="mb-4"
        />
      )}
      <BudgetManager
        month={month}
        budgets={budgets}
        available={available}
        canEdit={await isAdmin()}
      />
    </main>
  );
}
