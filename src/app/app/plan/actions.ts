"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/server/auth/context";
import {
  completeAction,
  moveAction,
  updateAction,
  type ActionResult,
} from "@/features/actions/service";

export type PlanActionResult =
  { ok: true; global: number | null; previousGlobal: number | null } | { ok: false; error: string };

function toClient(res: ActionResult): PlanActionResult {
  if (!res.ok) return res;
  return {
    ok: true,
    global: res.score?.global ?? null,
    previousGlobal: res.score ? res.previousGlobal : null,
  };
}

export async function completeActionAction(id: string): Promise<PlanActionResult> {
  const ctx = await requireCtx("actions:update");
  const res = toClient(await completeAction(ctx, id));
  revalidatePath("/app", "layout");
  return res;
}

export async function moveActionAction(input: {
  id: string;
  status: string;
  position?: number;
}): Promise<PlanActionResult> {
  const ctx = await requireCtx("actions:update");
  try {
    const res = toClient(await moveAction(ctx, input));
    revalidatePath("/app", "layout");
    return res;
  } catch {
    return { ok: false, error: "Déplacement impossible." };
  }
}

export async function updateActionAction(input: {
  id: string;
  ownerId?: string | null;
  dueAt?: string | null;
}) {
  const ctx = await requireCtx("actions:update");
  try {
    return await updateAction(ctx, input);
  } catch {
    return { ok: false as const, error: "Modification impossible." };
  }
}
