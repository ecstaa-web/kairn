import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx --conditions=react-server prisma/seed.ts" },
  // La génération du client n'a pas besoin de base : l'URL n'est requise que pour migrer.
  datasource: { url: process.env.DATABASE_URL ?? "postgresql://unset@localhost:5432/unset" },
});
