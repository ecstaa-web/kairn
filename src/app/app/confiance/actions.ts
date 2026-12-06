"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/server/auth/context";
import { rotateTrustSlug, saveTrustSettings, setTrustPublished } from "@/features/trust/service";

export async function saveTrustAction(input: unknown) {
  const ctx = await requireCtx("trust:manage");
  const res = await saveTrustSettings(ctx, input);
  revalidatePath("/app/confiance");
  return res;
}

export async function publishTrustAction(published: boolean) {
  const ctx = await requireCtx("trust:manage");
  const res = await setTrustPublished(ctx, published === true);
  revalidatePath("/app/confiance");
  return res;
}

export async function rotateTrustAction() {
  const ctx = await requireCtx("trust:manage");
  const res = await rotateTrustSlug(ctx);
  revalidatePath("/app/confiance");
  return res;
}
