"use server";

import { revalidatePath } from "next/cache";
import { platformCtxOrThrow } from "@/server/auth/platform";
import { importReferentialDraft, publishReferentialVersion } from "@/features/admin/referentials";
import { resetTemplate, saveTemplate } from "@/features/admin/templates";
import { revokeSessions, unlockUser } from "@/features/admin/users";
import { checkAuditChain } from "@/features/admin/journal";

export async function importReferentialAction(content: string) {
  const ctx = await platformCtxOrThrow("admin:referentials");
  const res = await importReferentialDraft(ctx, content);
  revalidatePath("/app/admin/referentiels");
  return res;
}

export async function publishReferentialAction(id: string) {
  const ctx = await platformCtxOrThrow("admin:referentials");
  const res = await publishReferentialVersion(ctx, id);
  revalidatePath("/app/admin/referentiels");
  return res;
}

export async function saveTemplateAction(key: string, input: { subject: string; body: string }) {
  const ctx = await platformCtxOrThrow("admin:templates");
  const res = await saveTemplate(ctx, key, input);
  revalidatePath("/app/admin/modeles");
  return res;
}

export async function resetTemplateAction(key: string) {
  const ctx = await platformCtxOrThrow("admin:templates");
  const res = await resetTemplate(ctx, key);
  revalidatePath("/app/admin/modeles");
  return res;
}

export async function unlockUserAction(id: string) {
  const ctx = await platformCtxOrThrow("admin:users");
  const res = await unlockUser(ctx, id);
  revalidatePath("/app/admin/utilisateurs");
  return res;
}

export async function revokeSessionsAction(id: string) {
  const ctx = await platformCtxOrThrow("admin:users");
  const res = await revokeSessions(ctx, id);
  revalidatePath("/app/admin/utilisateurs");
  return res;
}

export async function checkAuditChainAction() {
  const ctx = await platformCtxOrThrow("admin:audit");
  return checkAuditChain(ctx);
}
