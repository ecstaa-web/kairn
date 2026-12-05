"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/server/auth/context";
import { createInvitation, removeMember, revokeInvitation } from "@/features/team/service";

export async function inviteAction(input: { email: string; role: string }) {
  const ctx = await requireCtx("members:manage");
  const res = await createInvitation(ctx, input);
  revalidatePath("/app/equipe");
  // Le jeton n'est jamais renvoyé au navigateur : il part uniquement par email.
  return res.ok ? { ok: true as const } : res;
}

export async function revokeInvitationAction(id: string) {
  const ctx = await requireCtx("members:manage");
  const ok = await revokeInvitation(ctx, id);
  revalidatePath("/app/equipe");
  return { ok };
}

export async function removeMemberAction(id: string) {
  const ctx = await requireCtx("members:manage");
  const res = await removeMember(ctx, id);
  revalidatePath("/app/equipe");
  return res;
}
