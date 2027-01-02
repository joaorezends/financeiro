import "server-only";
import { jwtVerify, SignJWT } from "jose";

export const ACCESS_TOKEN_SECONDS = 15 * 60;

const ALGORITHM = "HS256";
const ISSUER = "financeiro";
const AUDIENCE = "financeiro-web";

export type SessionClaims = { userId: string; sessionId: string };

function getSecret(): Uint8Array {
  const secret = new TextEncoder().encode(process.env.JWT_SECRET ?? "");
  if (secret.length < 32) {
    throw new Error("JWT_SECRET precisa ter pelo menos 32 bytes. Veja .env.example.");
  }
  return secret;
}

/** O token nunca dura mais que a sessão. */
export async function signAccessToken(
  claims: SessionClaims,
  sessionExpiresAt: Date,
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const sessionEnd = Math.floor(sessionExpiresAt.getTime() / 1000);
  return new SignJWT({ sid: claims.sessionId })
    .setProtectedHeader({ alg: ALGORITHM })
    .setSubject(claims.userId)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt(now)
    .setExpirationTime(Math.min(now + ACCESS_TOKEN_SECONDS, sessionEnd))
    .sign(getSecret());
}

export async function verifyAccessToken(token: string | undefined): Promise<SessionClaims | null> {
  const secret = getSecret();
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: [ALGORITHM],
      issuer: ISSUER,
      audience: AUDIENCE,
      requiredClaims: ["sub", "sid", "exp"],
    });
    if (typeof payload.sid !== "string" || !payload.sub) return null;
    return { userId: payload.sub, sessionId: payload.sid };
  } catch {
    return null;
  }
}
