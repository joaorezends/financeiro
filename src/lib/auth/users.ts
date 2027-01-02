import "server-only";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { sessions, userRole, users } from "@/db/schema";
import type { Db } from "@/lib/db";
import { hashPassword, verifyPassword } from "./password";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Informe um email válido").max(254, "Informe um email válido"));

export const newPasswordSchema = z
  .string()
  .min(8, "A senha deve ter pelo menos 8 caracteres")
  .max(128, "A senha deve ter no máximo 128 caracteres");

/** Lança erro se os dados forem inválidos ou o email já existir. */
export async function createUser(db: Db, rawEmail: string, rawPassword: string) {
  const email = emailSchema.parse(rawEmail);
  const passwordHash = await hashPassword(newPasswordSchema.parse(rawPassword));
  const [user] = await db
    .insert(users)
    .values({ email, passwordHash })
    .onConflictDoNothing({ target: users.email })
    .returning({ id: users.id, email: users.email });
  if (!user) throw new Error(`Já existe um usuário com o email ${email}`);
  return user;
}

/** Troca a senha e revoga todas as sessões do usuário. */
export async function resetPassword(db: Db, rawEmail: string, rawPassword: string) {
  const email = emailSchema.parse(rawEmail);
  const passwordHash = await hashPassword(newPasswordSchema.parse(rawPassword));
  await db.transaction(async (tx) => {
    const [user] = await tx
      .update(users)
      .set({ passwordHash, updatedAt: sql`now()` })
      .where(eq(users.email, email))
      .returning({ id: users.id });
    if (!user) throw new Error(`Não existe usuário com o email ${email}`);
    await tx
      .update(sessions)
      .set({ revokedAt: sql`coalesce(${sessions.revokedAt}, now())` })
      .where(eq(sessions.userId, user.id));
  });
}

export const roleSchema = z.enum(userRole.enumValues, {
  error: `Papel inválido. Use ${userRole.enumValues.join(" ou ")}`,
});

export async function setRole(db: Db, rawEmail: string, rawRole: string) {
  const email = emailSchema.parse(rawEmail);
  const role = roleSchema.parse(rawRole.trim().toLowerCase());
  const [user] = await db
    .update(users)
    .set({ role, updatedAt: sql`now()` })
    .where(eq(users.email, email))
    .returning({ email: users.email, role: users.role });
  if (!user) throw new Error(`Não existe usuário com o email ${email}`);
  return user;
}

let dummyHash: Promise<string> | undefined;

/** Faz o mesmo trabalho com email inexistente, para não revelar contas pelo tempo. */
export async function authenticate(db: Db, email: string, password: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  dummyHash ??= hashPassword("usuario-inexistente");
  const valid = await verifyPassword(password, user?.passwordHash ?? (await dummyHash));
  return user && valid ? { id: user.id } : null;
}
