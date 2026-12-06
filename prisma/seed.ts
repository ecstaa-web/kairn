/**
 * Jeu de démonstration Kairn. Toutes les données sont FICTIVES (aucune personne réelle).
 * Idempotent : peut être relancé sans dupliquer les données.
 */
import "dotenv/config";
import { db } from "@/server/db";
import { hashPassword } from "@/server/auth/password";
import { encrypt } from "@/server/security/crypto";
import { seedBusinessData } from "./seed-business";
import { seedGrowthData } from "./seed-growth";

import { DEMO_PASSWORD, DEMO_TOTP_SECRET } from "@/config/demo";

export { DEMO_PASSWORD, DEMO_TOTP_SECRET };

type SeedUser = {
  email: string;
  name: string;
  platformRole?: "SUPER_ADMIN" | "CONSULTANT" | "PRESCRIBER";
  totp?: boolean;
};

const USERS: SeedUser[] = [
  { email: "admin@kairn.example", name: "Alix Martin", platformRole: "SUPER_ADMIN", totp: true },
  {
    email: "consultant@kairn.example",
    name: "Camille Durand",
    platformRole: "CONSULTANT",
    totp: true,
  },
  {
    email: "prescripteur@cabinet-exemple.example",
    name: "Sacha Bernard",
    platformRole: "PRESCRIBER",
  },
  { email: "dirigeant@batisud.example", name: "Claude Lefèvre" },
  { email: "contributeur@batisud.example", name: "Dominique Petit" },
  { email: "dirigeant@comptapro.example", name: "Morgane Roux" },
  { email: "dirigeant@mecanova.example", name: "Yanis Garnier" },
];

async function upsertUser(u: SeedUser, passwordHash: string) {
  const totpSecretEnc = u.totp ? encrypt(DEMO_TOTP_SECRET) : null;
  return db.user.upsert({
    where: { email: u.email },
    update: { name: u.name, platformRole: u.platformRole ?? null },
    create: {
      email: u.email,
      name: u.name,
      passwordHash,
      platformRole: u.platformRole ?? null,
      totpSecretEnc,
      totpEnabledAt: u.totp ? new Date() : null,
      emailVerifiedAt: new Date(),
    },
  });
}

async function main() {
  // Ancienne adresse de démo (domaine .fr potentiellement réel) : renommée en .example.
  await db.user.updateMany({
    where: { email: "prescripteur@cabinet-exemple.fr" },
    data: { email: "prescripteur@cabinet-exemple.example" },
  });
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const users = Object.fromEntries(
    await Promise.all(
      USERS.map(async (u) => [u.email, await upsertUser(u, passwordHash)] as const),
    ),
  );
  await seedBusinessData(users);
  await seedGrowthData();
  console.log(
    `Seed terminé : ${USERS.length} utilisateurs. Mot de passe de démo : ${DEMO_PASSWORD}`,
  );
}

main()
  .then(() => db.$disconnect())
  .catch(async (err: unknown) => {
    console.error(err);
    await db.$disconnect();
    process.exit(1);
  });
