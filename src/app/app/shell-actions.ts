"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/server/db";
import { audit } from "@/server/audit-log";
import { requireUser, resolveOrgRole } from "@/server/auth/context";

/** Change l'organisation active de la session, après vérification du droit d'accès. */
export async function switchOrgAction(orgId: string): Promise<{ ok: boolean }> {
  const id = z.string().min(1).max(40).safeParse(orgId);
  if (!id.success) return { ok: false };
  const session = await requireUser();
  const role = await resolveOrgRole(session.user, id.data);
  if (!role) return { ok: false };
  await db.session.update({ where: { id: session.id }, data: { activeOrgId: id.data } });
  await audit({ action: "org.switched", actorId: session.userId, organizationId: id.data });
  revalidatePath("/app", "layout");
  return { ok: true };
}
