import { Button, Card } from "antd";
import Link from "next/link";
import { isAdmin, requireUser } from "@/lib/auth/current-user";
import { logout } from "./login/actions";

export default async function Home() {
  await requireUser();
  const admin = await isAdmin();
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Card
        title="Financeiro"
        className="w-full max-w-md"
        extra={
          <form action={logout}>
            <Button htmlType="submit">Sair</Button>
          </form>
        }
      >
        <p>Você está conectado.</p>
        <Link href="/extrato" className="mt-4 block">
          Extrato
        </Link>
        <Link href="/gastos/novo" className="mt-2 block">
          Lançar gasto
        </Link>
        <Link href="/ganhos/novo" className="mt-2 block">
          Lançar ganho
        </Link>
        <Link href="/orcamentos" className="mt-2 block">
          Orçamentos
        </Link>
        {admin && (
          <Link href="/categorias" className="mt-2 block">
            Categorias de gastos
          </Link>
        )}
      </Card>
    </main>
  );
}
