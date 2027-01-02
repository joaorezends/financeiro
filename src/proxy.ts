import { type NextRequest, NextResponse } from "next/server";
import { verifyAccessToken } from "@/lib/auth/access-token";
import {
  accessCookieName,
  expiredSessionCookies,
  refreshCookieName,
  sessionCookies,
} from "@/lib/auth/cookies";
import { rotateSession } from "@/lib/auth/session";
import { getClientIp } from "@/lib/client-ip";
import { getDb } from "@/lib/db";
import { TOO_MANY_REQUESTS } from "@/lib/messages";
import { createRateLimiter } from "@/lib/rate-limit";

const sessionLimiter = createRateLimiter({ limit: 300, windowMs: 60_000 });
const visitorLimiter = createRateLimiter({ limit: 60, windowMs: 60_000 });

export async function proxy(request: NextRequest) {
  const claims = await verifyAccessToken(request.cookies.get(accessCookieName())?.value);

  const retryAfter = claims
    ? sessionLimiter.hit(claims.sessionId)
    : visitorLimiter.hit(getClientIp(request.headers));
  if (retryAfter > 0) {
    // O Next só repassa a mensagem à tela se o tipo for exatamente text/plain.
    return new NextResponse(TOO_MANY_REQUESTS, {
      status: 429,
      headers: { "Content-Type": "text/plain", "Retry-After": String(retryAfter) },
    });
  }

  const isLogin = request.nextUrl.pathname === "/login";
  const isRead = request.method === "GET" || request.method === "HEAD";

  // O envio do login cria a própria sessão; não depende da anterior.
  if (isLogin && !isRead) return NextResponse.next();

  const refreshToken = request.cookies.get(refreshCookieName())?.value;
  const renewed = !claims && refreshToken ? await rotateSession(getDb(), refreshToken) : null;
  const authenticated = Boolean(claims ?? renewed);

  let newCookies: Awaited<ReturnType<typeof sessionCookies>> = [];
  if (renewed) newCookies = await sessionCookies(renewed);
  else if (!claims && refreshToken) newCookies = expiredSessionCookies();

  let response: NextResponse;
  if (authenticated === isLogin) {
    // 303 faz o navegador seguir com GET, sem reenviar o corpo.
    response = NextResponse.redirect(new URL(isLogin ? "/" : "/login", request.url), 303);
  } else {
    // A renderização em andamento precisa enxergar o token recém-emitido.
    for (const { name, value } of newCookies) request.cookies.set(name, value);
    response = NextResponse.next({ request: { headers: request.headers } });
  }
  for (const cookie of newCookies) response.cookies.set(cookie);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static/|_next/image|favicon\\.ico$).*)"],
};
