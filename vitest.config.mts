import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
      // Fora do Next, o pacote lança erro ao ser importado.
      "server-only": path("./node_modules/server-only/empty.js"),
    },
  },
  test: {
    include: ["src/**/*.test.ts"],
    // Abrir o PGlite com as migrations passa de 10 s com a máquina ocupada.
    hookTimeout: 30_000,
    env: { JWT_SECRET: "segredo-usado-somente-nos-testes-0123456789" },
  },
});
