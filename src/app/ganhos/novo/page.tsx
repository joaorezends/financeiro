import { Card } from "antd";
import type { Metadata } from "next";
import Link from "next/link";
import { TransactionForm } from "@/app/_lancamentos/transaction-form";
import { requireUser } from "@/lib/auth/current-user";

export const metadata: Metadata = { title: "Lançar ganho | Financeiro" };

export default async function NewIncomePage() {
  await requireUser();
  return (
    <main className="mx-auto max-w-lg p-6">
      <Link href="/">Voltar ao início</Link>
      <Card title="Lançar ganho" className="mt-4">
        <TransactionForm kind="income" />
      </Card>
    </main>
  );
}
