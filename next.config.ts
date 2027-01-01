import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents fica desligado: o CSS-in-JS do antd usa Math.random() no
  // render, o que quebra a pré-renderização nesse modo.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
