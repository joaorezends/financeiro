import { Alert, Card } from "antd";
import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/current-user";
import { listCategories } from "@/lib/categories";
import { getDb } from "@/lib/db";
import { ExpenseForm } from "./expense-form";

export const metadata: Metadata = { title: "Lançar gasto | Financeiro" };

export default async function NewExpensePage() {
  await requireUser();
  const categories = await listCategories(getDb());
  return (
    <main className="mx-auto max-w-lg p-6">
      <Link href="/">Voltar ao início</Link>
      <Card title="Lançar gasto" className="mt-4">
        {categories.length > 0 ? (
          <ExpenseForm categories={categories} />
        ) : (
          <Alert
            type="info"
            showIcon
            title="Ainda não há categorias"
            description="Um administrador precisa cadastrá-las antes do primeiro lançamento."
          />
        )}
      </Card>
    </main>
  );
}
