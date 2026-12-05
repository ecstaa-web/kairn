import { db } from "@/server/db";

/** Vide toutes les tables (sauf le journal d'audit, immuable par conception). */
export async function resetDb(): Promise<void> {
  const tables = await db.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public'
      AND tablename NOT IN ('_prisma_migrations', 'AuditLog')`;
  if (tables.length === 0) return;
  const list = tables.map((t) => `"${t.tablename}"`).join(", ");
  await db.$executeRawUnsafe(`TRUNCATE ${list} RESTART IDENTITY CASCADE`);
}

let seq = 0;
export async function makeOrg(name = "Org") {
  seq += 1;
  return db.organization.create({
    data: { name: `${name} ${seq}`, sector: "btp", headcount: 42, status: "ACTIVE" },
  });
}

export async function makeUser(email?: string) {
  seq += 1;
  return db.user.create({
    data: {
      email: email ?? `user${seq}-${Date.now()}@exemple.test`,
      name: `Utilisateur ${seq}`,
      passwordHash: "x",
    },
  });
}
