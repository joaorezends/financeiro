import "server-only";

type Window = { count: number; resetAt: number };

/**
 * Contador em janela fixa, na memória do processo: zera ao reiniciar e não é
 * compartilhado entre instâncias.
 */
export function createRateLimiter({
  limit,
  windowMs,
  maxKeys = 10_000,
}: {
  limit: number;
  windowMs: number;
  maxKeys?: number;
}) {
  const windows = new Map<string, Window>();

  // A janela é fixa, então a ordem de inserção é também a de vencimento.
  function evict(now: number) {
    for (const [key, window] of windows) {
      if (window.resetAt > now && windows.size < maxKeys) break;
      windows.delete(key);
    }
  }

  return {
    /** Conta uma ocorrência. Devolve os segundos de espera, ou 0 se permitida. */
    hit(key: string): number {
      const now = Date.now();
      let window = windows.get(key);
      if (!window || window.resetAt <= now) {
        windows.delete(key);
        evict(now);
        window = { count: 0, resetAt: now + windowMs };
        windows.set(key, window);
      }
      if (window.count >= limit) return Math.ceil((window.resetAt - now) / 1000);
      window.count++;
      return 0;
    },
    reset(key: string) {
      windows.delete(key);
    },
  };
}
