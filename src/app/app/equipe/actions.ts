"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/server/auth/context";
import { createInvitation, removeMember, revokeInvitation } from "@/features/team/service";
import { setSharing } from "@/features/referral/service";
import { ForbiddenError } from "@/server/auth/guard";
import { clientIpHash } from "@/server/http";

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

export async function setSharingAction(granted: boolean) {
  const ctx = await requireCtx("sharing:manage");
  try {
    const res = await setSharing(ctx, granted, await clientIpHash());
    revalidatePath("/app/equipe");
    return res;
  } catch (err) {
    if (err instanceof ForbiddenError) return { ok: false as const, error: err.message };
    throw err;
  }
}
