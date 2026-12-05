"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/server/auth/context";
import { deleteEvidence } from "@/features/evidence/service";

export async function deleteEvidenceAction(id: string) {
  const ctx = await requireCtx("evidence:delete");
  const ok = await deleteEvidence(ctx, id);
  revalidatePath("/app/preuves");
  return { ok };
}
