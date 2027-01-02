"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { expiredSessionCookies, sessionCookies } from "@/lib/auth/cookies";
import { requireUser } from "@/lib/auth/current-user";
import { createSession, revokeSession } from "@/lib/auth/session";
import { authenticate, emailSchema } from "@/lib/auth/users";
import { getClientIp } from "@/lib/client-ip";
import { getDb } from "@/lib/db";
import { createRateLimiter } from "@/lib/rate-limit";

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Informe a senha").max(128, "A senha deve ter no máximo 128 caracteres"),
});

const attempts = createRateLimiter({ limit: 6, windowMs: 15 * 60_000 });

export type LoginResult = {
  message?: string;
  fieldErrors?: { email?: string[]; password?: string[] };
};

/** Única Server Action que não exige sessão. */
export async function login(input: unknown): Promise<LoginResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const { email, password } = parsed.data;

  // Conta antes de verificar, para envios simultâneos não passarem do limite.
  const attemptKey = `${getClientIp(await headers())}|${email}`;
  const retryAfter = attempts.hit(attemptKey);
  if (retryAfter > 0) {
    const minutes = Math.ceil(retryAfter / 60);
    return {
      message: `Muitas tentativas de login. Tente novamente em ${minutes} ${minutes === 1 ? "minuto" : "minutos"}.`,
    };
  }

  const db = getDb();
  const user = await authenticate(db, email, password);
  if (!user) return { message: "Email ou senha inválidos" };
  attempts.reset(attemptKey);

  const store = await cookies();
  for (const cookie of await sessionCookies(await createSession(db, user.id))) store.set(cookie);
  redirect("/");
}

export async function logout(): Promise<void> {
  const { sessionId } = await requireUser();
  await revokeSession(getDb(), sessionId);
  const store = await cookies();
  for (const cookie of expiredSessionCookies()) store.set(cookie);
  redirect("/login");
}
