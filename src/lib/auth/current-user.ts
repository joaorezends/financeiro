import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { verifyAccessToken } from "./access-token";
import { accessCookieName } from "./cookies";

/** Exige sessão. Chame em toda página, leitura de dados e Server Action protegida. */
export const requireUser = cache(async () => {
  const store = await cookies();
  const claims = await verifyAccessToken(store.get(accessCookieName())?.value);
  if (!claims) redirect("/login");
  return claims;
});
