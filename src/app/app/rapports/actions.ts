"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireCtx } from "@/server/auth/context";
import { createReport } from "@/features/reports/data";
import { createShareLink, revokeShareLink } from "@/features/reports/share";
import { env } from "@/config/env";

const kindSchema = z.enum(["EXECUTIVE", "DETAILED"]);

export async function generateReportAction(kind: string) {
  const ctx = await requireCtx("reports:generate");
  const parsed = kindSchema.safeParse(kind);
  if (!parsed.success) return { ok: false as const, error: "Type de rapport inconnu." };
  const report = await createReport(ctx, parsed.data);
  revalidatePath("/app/rapports");
  return { ok: true as const, id: report.id };
}

export async function createShareAction(input: { reportId: string; days: number }) {
  const ctx = await requireCtx("reports:share");
  const res = await createShareLink(ctx, input);
  if (!res.ok) return res;
  revalidatePath("/app/rapports");
  // Le jeton n'est montré qu'une fois : seul son condensat est conservé.
  return {
    ok: true as const,
    url: `${env().APP_URL}/r/${res.token}`,
    expiresAt: res.expiresAt.toISOString(),
  };
}

export async function revokeShareAction(id: string) {
  const ctx = await requireCtx("reports:share");
  const ok = await revokeShareLink(ctx, id);
  revalidatePath("/app/rapports");
  return ok
    ? { ok: true as const }
    : { ok: false as const, error: "Lien déjà révoqué ou introuvable." };
}
