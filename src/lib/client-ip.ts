import "server-only";

const SHARED = "desconhecido";
let warned = false;

/**
 * IP do cliente segundo o X-Forwarded-For, contando TRUSTED_PROXY_HOPS da
 * direita. O que está à esquerda disso pode ter sido forjado. Sem proxies
 * confiáveis configurados, todos os clientes recebem o mesmo valor.
 */
export function getClientIp(headers: Headers): string {
  const addresses = (headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((address) => address.trim())
    .filter(Boolean);
  const hops = Number(process.env.TRUSTED_PROXY_HOPS ?? 0);
  if (!Number.isInteger(hops) || hops <= 0) {
    if (process.env.NODE_ENV === "production" && !warned) {
      warned = true;
      console.warn(
        `TRUSTED_PROXY_HOPS não definida: visitantes dividem um único limite. X-Forwarded-For recebido com ${addresses.length} endereço(s).`,
      );
    }
    return SHARED;
  }
  return addresses.at(-hops) ?? SHARED;
}
