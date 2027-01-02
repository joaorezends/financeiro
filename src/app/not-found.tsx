import { Result } from "antd";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Result
        status="404"
        title="Página não encontrada"
        extra={<Link href="/">Voltar ao início</Link>}
      />
    </main>
  );
}
