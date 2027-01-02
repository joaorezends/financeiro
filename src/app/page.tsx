import { Button, Card } from "antd";
import { requireUser } from "@/lib/auth/current-user";
import { logout } from "./login/actions";

export default async function Home() {
  await requireUser();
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
        Você está conectado.
      </Card>
    </main>
  );
}
