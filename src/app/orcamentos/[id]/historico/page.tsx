import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ChangeHistory } from "@/components/change-history";
import { requireUser } from "@/lib/auth/current-user";
import { getBudget } from "@/lib/budgets";
import { listChanges } from "@/lib/change-log";
import { getDb } from "@/lib/db";
import { formatAmount } from "@/lib/money";
import { budgetsHref, formatMonth } from "../../query";

export const metadata: Metadata = { title: "Histórico do orçamento | Financeiro" };

export default async function BudgetHistoryPage({
  params,
}: PageProps<"/orcamentos/[id]/historico">) {
  await requireUser();
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const db = getDb();
  const budget = await getBudget(db, id.data);
  if (!budget) notFound();
  return (
    <main className="mx-auto max-w-4xl p-6">
      <Link href={budgetsHref(budget.month)}>Voltar aos orçamentos</Link>
      <h1 className="mt-4 text-2xl font-semibold">Histórico do orçamento</h1>
      <p className="mt-1 mb-4">
        {budget.category}, {formatMonth(budget.month)}. Valor atual: {formatAmount(budget.amount)}
      </p>
      <ChangeHistory entries={await listChanges(db, "budget", id.data)} />
    </main>
  );
}
