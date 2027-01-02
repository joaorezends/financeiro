import { createUser } from "@/lib/auth/users";
import { getDb } from "@/lib/db";
import { askNewPassword, runCommand } from "./terminal";

runCommand("Criar usuário", async (ask) => {
  const email = await ask("Email");
  const user = await createUser(getDb(), email, await askNewPassword(ask));
  return `Usuário ${user.email} criado.`;
});
