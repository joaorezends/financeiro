import { resetPassword } from "@/lib/auth/users";
import { getDb } from "@/lib/db";
import { askNewPassword, runCommand } from "./terminal";

runCommand("Redefinir senha", async (ask) => {
  const email = await ask("Email");
  await resetPassword(getDb(), email, await askNewPassword(ask));
  return "Senha redefinida. Todas as sessões do usuário foram encerradas.";
});
