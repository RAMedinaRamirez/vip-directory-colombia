import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components desactivado: aún no es compatible del todo con Cloudflare (OpenNext).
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
