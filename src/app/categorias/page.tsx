import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/current-user";
import { listCategories } from "@/lib/categories";
import { getDb } from "@/lib/db";
import { CategoryManager } from "./category-manager";

export const metadata: Metadata = { title: "Categorias | Financeiro" };

export default async function CategoriesPage() {
  await requireAdmin();
  return (
    <main className="mx-auto max-w-3xl p-6">
      <Link href="/">Voltar ao início</Link>
      <CategoryManager categories={await listCategories(getDb())} />
    </main>
  );
}
