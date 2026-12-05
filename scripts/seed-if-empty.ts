// Déploiement (Vercel) : charge la démo fictive uniquement si la base est vide.
// Une base déjà utilisée n'est jamais modifiée par un nouveau déploiement.
import "dotenv/config";
import { execFileSync } from "node:child_process";
import { db } from "@/server/db";

const users = await db.user.count();
await db.$disconnect();
if (users > 0) {
  console.log(`Base déjà initialisée (${users} utilisateurs) : pas de seed.`);
} else {
  console.log("Base vide : chargement des données de démonstration fictives.");
  execFileSync("npx", ["tsx", "--conditions=react-server", "prisma/seed.ts"], { stdio: "inherit" });
}
