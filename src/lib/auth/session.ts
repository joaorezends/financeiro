import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull, lt, sql } from "drizzle-orm";
import { refreshTokens, sessions } from "@/db/schema";
import type { Db } from "@/lib/db";
import type { SessionClaims } from "./access-token";

// Todos os horários usam o relógio do banco.
const sessionExpiry = sql`now() + interval '30 days'`;
const refreshExpiry = (sessionEnd: Date) =>
  sql`least(now() + interval '7 days', ${sessionEnd.toISOString()}::timestamptz)`;
const withinGrace = sql<boolean>`${refreshTokens.usedAt} > now() - interval '10 seconds'`;

export type ActiveSession = SessionClaims & {
  sessionExpiresAt: Date;
  /** Ausente quando outra requisição simultânea já recebeu o novo token. */
  refresh?: { token: string; expiresAt: Date };
};

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

async function issueRefreshToken(db: Db, sessionId: string, sessionEnd: Date) {
  const token = randomBytes(32).toString("base64url");
  const [row] = await db
    .insert(refreshTokens)
    .values({ sessionId, tokenHash: hashToken(token), expiresAt: refreshExpiry(sessionEnd) })
    .returning({ expiresAt: refreshTokens.expiresAt });
  return { token, expiresAt: row.expiresAt };
}

export async function createSession(db: Db, userId: string): Promise<ActiveSession> {
  return db.transaction(async (tx) => {
    await tx
      .delete(sessions)
      .where(and(eq(sessions.userId, userId), lt(sessions.expiresAt, sql`now()`)));
    const [session] = await tx
      .insert(sessions)
      .values({ userId, expiresAt: sessionExpiry })
      .returning();
    const refresh = await issueRefreshToken(tx, session.id, session.expiresAt);
    return { userId, sessionId: session.id, sessionExpiresAt: session.expiresAt, refresh };
  });
}

/** Troca o refresh token. Devolve null se ele não valer mais. */
export async function rotateSession(db: Db, token: string): Promise<ActiveSession | null> {
  const tokenHash = hashToken(token);
  return db.transaction(async (tx) => {
    // Entre requisições simultâneas, só uma encontra o token ainda não usado.
    const [claimed] = await tx
      .update(refreshTokens)
      .set({ usedAt: sql`now()` })
      .from(sessions)
      .where(
        and(
          eq(refreshTokens.tokenHash, tokenHash),
          isNull(refreshTokens.usedAt),
          gt(refreshTokens.expiresAt, sql`now()`),
          eq(sessions.id, refreshTokens.sessionId),
          isNull(sessions.revokedAt),
          gt(sessions.expiresAt, sql`now()`),
        ),
      )
      .returning({
        userId: sessions.userId,
        sessionId: sessions.id,
        sessionExpiresAt: sessions.expiresAt,
      });
    if (claimed) {
      const refresh = await issueRefreshToken(tx, claimed.sessionId, claimed.sessionExpiresAt);
      return { ...claimed, refresh };
    }

    const [used] = await tx
      .select({
        userId: sessions.userId,
        sessionId: sessions.id,
        sessionExpiresAt: sessions.expiresAt,
        withinGrace,
      })
      .from(refreshTokens)
      .innerJoin(sessions, eq(sessions.id, refreshTokens.sessionId))
      .where(
        and(
          eq(refreshTokens.tokenHash, tokenHash),
          sql`${refreshTokens.usedAt} is not null`,
          isNull(sessions.revokedAt),
          gt(sessions.expiresAt, sql`now()`),
        ),
      );
    if (!used) return null;
    if (used.withinGrace) {
      const { userId, sessionId, sessionExpiresAt } = used;
      return { userId, sessionId, sessionExpiresAt };
    }
    // Token antigo reapresentado: pode ter sido copiado.
    await revokeSession(tx, used.sessionId);
    return null;
  });
}

export async function revokeSession(db: Db, sessionId: string): Promise<void> {
  await db
    .update(sessions)
    .set({ revokedAt: sql`now()` })
    .where(and(eq(sessions.id, sessionId), isNull(sessions.revokedAt)));
}
