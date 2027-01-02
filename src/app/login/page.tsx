import { Card } from "antd";
import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar | Financeiro" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Card title="Financeiro" className="w-full max-w-sm">
        <LoginForm />
      </Card>
    </main>
  );
}
