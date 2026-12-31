import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components desactivado: aún no es compatible del todo con Cloudflare (OpenNext).
  // La página general de reseñas se quitó: ahora viven solo en cada perfil.
  redirects: async () => [{ source: "/resenas", destination: "/buscar", permanent: false }],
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
