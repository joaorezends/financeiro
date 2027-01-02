import { userRole } from "@/db/schema";
import { setRole } from "@/lib/auth/users";
import { getDb } from "@/lib/db";
import { runCommand } from "./terminal";

runCommand("Definir papel", async (ask) => {
  const email = await ask("Email");
  const user = await setRole(getDb(), email, await ask(`Papel (${userRole.enumValues.join(" ou ")})`));
  return `${user.email} agora tem o papel ${user.role}.`;
});
