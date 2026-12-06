// Déploiement (Vercel) : charge la démo fictive si la base est vide. Hors mode démo, une base
// déjà utilisée n'est jamais modifiée par un nouveau déploiement.
import "dotenv/config";
import { execFileSync } from "node:child_process";
import { db } from "@/server/db";

const users = await db.user.count();
await db.$disconnect();
if (users > 0 && process.env.DEMO_MODE === "true") {
  // Démo : le seed est idempotent (upserts, rien n'est écrasé) ; il complète les données
  // fictives ajoutées depuis le dernier déploiement.
  console.log(`Démo déjà initialisée (${users} utilisateurs) : complément idempotent.`);
  execFileSync("npx", ["tsx", "--conditions=react-server", "prisma/seed.ts"], { stdio: "inherit" });
} else if (users > 0) {
  console.log(`Base déjà initialisée (${users} utilisateurs) : pas de seed.`);
} else {
  console.log("Base vide : chargement des données de démonstration fictives.");
  execFileSync("npx", ["tsx", "--conditions=react-server", "prisma/seed.ts"], { stdio: "inherit" });
}
