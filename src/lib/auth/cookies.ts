import "server-only";
import { ACCESS_TOKEN_SECONDS, signAccessToken } from "./access-token";
import type { ActiveSession } from "./session";

const isProduction = () => process.env.NODE_ENV === "production";

// O prefixo __Host- faz o navegador exigir Secure, Path=/ e ausência de Domain.
const cookieName = (name: string) => (isProduction() ? `__Host-${name}` : name);

export const accessCookieName = () => cookieName("access_token");
export const refreshCookieName = () => cookieName("refresh_token");

const baseOptions = () => ({
  httpOnly: true,
  secure: isProduction(),
  sameSite: "lax" as const,
  path: "/",
});

/** Cookies a gravar para a sessão. Vale para o proxy e para Server Actions. */
export async function sessionCookies(session: ActiveSession) {
  const cookies = [
    {
      name: accessCookieName(),
      value: await signAccessToken(session, session.sessionExpiresAt),
      ...baseOptions(),
      maxAge: ACCESS_TOKEN_SECONDS,
    },
  ];
  if (session.refresh) {
    const seconds = Math.floor((session.refresh.expiresAt.getTime() - Date.now()) / 1000);
    cookies.push({
      name: refreshCookieName(),
      value: session.refresh.token,
      ...baseOptions(),
      maxAge: Math.max(0, seconds),
    });
  }
  return cookies;
}

export const expiredSessionCookies = () =>
  [accessCookieName(), refreshCookieName()].map((name) => ({
    name,
    value: "",
    ...baseOptions(),
    maxAge: 0,
  }));
