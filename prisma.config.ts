import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx --conditions=react-server prisma/seed.ts" },
  // La génération du client n'a pas besoin de base : l'URL n'est requise que pour migrer.
  // Les migrations passent par la connexion directe quand l'hébergeur en fournit une (Neon sur
  // Vercel : DATABASE_URL_UNPOOLED) ; le pooler en mode transaction gère mal leurs verrous.
  datasource: {
    url:
      process.env.DATABASE_URL_UNPOOLED ??
      process.env.DATABASE_URL ??
      "postgresql://unset@localhost:5432/unset",
  },
});
