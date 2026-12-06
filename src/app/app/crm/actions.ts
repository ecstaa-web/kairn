"use server";

import { revalidatePath } from "next/cache";
import { platformCtxOrThrow } from "@/server/auth/platform";
import { addNote, importLeads, moveLead, unsubscribeLead } from "@/features/crm/service";

export async function moveLeadAction(id: string, stage: string) {
  const ctx = await platformCtxOrThrow("crm:manage");
  const res = await moveLead(ctx, id, stage);
  revalidatePath("/app/crm");
  return res;
}

export async function addNoteAction(id: string, input: { note: string; followUp: string }) {
  const ctx = await platformCtxOrThrow("crm:manage");
  const res = await addNote(ctx, id, input);
  revalidatePath(`/app/crm/${id}`);
  return res;
}

export async function unsubscribeLeadAction(id: string) {
  const ctx = await platformCtxOrThrow("crm:manage");
  const res = await unsubscribeLead(ctx, id);
  revalidatePath(`/app/crm/${id}`);
  return res;
}

/** Import : le fichier est lu côté navigateur (texte) puis validé ligne à ligne côté serveur. */
export async function importLeadsAction(input: { fileName: string; content: string }) {
  const ctx = await platformCtxOrThrow("crm:manage");
  if (input.content.length > 2_000_000)
    return { ok: false as const, error: "Fichier trop volumineux (2 Mo au plus)." };
  const res = await importLeads(ctx, input.content, input.fileName);
  revalidatePath("/app/crm");
  return res;
}
