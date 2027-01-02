import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { z } from "zod";
import { closeDb } from "@/lib/db";

let muted = false;
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!muted) process.stdout.write(chunk);
    done();
  },
});

/** Executa um comando interativo, mostrando antes o banco de destino. */
export async function runCommand(
  title: string,
  action: (ask: (label: string, options?: { hidden?: boolean }) => Promise<string>) => Promise<string>,
) {
  const rl = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
  const lines = rl[Symbol.asyncIterator]();

  async function ask(label: string, { hidden = false } = {}) {
    process.stdout.write(`${label}: `);
    muted = hidden;
    const { value, done } = await lines.next();
    muted = false;
    if (hidden) process.stdout.write("\n");
    if (done) throw new Error("Cancelado");
    return value as string;
  }

  try {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não definida. Veja .env.example.");
    const { host, pathname } = new URL(process.env.DATABASE_URL);
    console.log(`${title}\nBanco: ${host}${pathname}`);
    console.log(await action(ask));
  } catch (error) {
    const message =
      error instanceof z.ZodError
        ? error.issues.map((issue) => issue.message).join("\n")
        : error instanceof Error
          ? error.message
          : String(error);
    console.error(`Erro: ${message}`);
    process.exitCode = 1;
  } finally {
    rl.close();
    await closeDb();
  }
}

export async function askNewPassword(
  ask: (label: string, options?: { hidden?: boolean }) => Promise<string>,
) {
  const password = await ask("Senha (mínimo de 8 caracteres)", { hidden: true });
  if ((await ask("Repita a senha", { hidden: true })) !== password) {
    throw new Error("As senhas não são iguais");
  }
  return password;
}
