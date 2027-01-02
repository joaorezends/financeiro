import "server-only";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { users } from "@/db/schema";
import { getDb } from "@/lib/db";
import { verifyAccessToken } from "./access-token";
import { accessCookieName } from "./cookies";

/** Exige sessão. Chame em toda página, leitura de dados e Server Action protegida. */
export const requireUser = cache(async () => {
  const store = await cookies();
  const claims = await verifyAccessToken(store.get(accessCookieName())?.value);
  if (!claims) redirect("/login");
  return claims;
});

/** Lê o papel do banco, não do token, para que um rebaixamento valha na hora. */
export const isAdmin = cache(async () => {
  const { userId } = await requireUser();
  const [user] = await getDb().select({ role: users.role }).from(users).where(eq(users.id, userId));
  return user?.role === "admin";
});

/** Exige administrador. Para os demais, a página ou operação parece não existir. */
export async function requireAdmin() {
  const claims = await requireUser();
  if (!(await isAdmin())) notFound();
  return claims;
}
