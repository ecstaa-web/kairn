"use server";

import { requireCtx } from "@/server/auth/context";
import { completeOnboarding } from "@/features/onboarding/service";

export async function completeOnboardingAction(input: unknown) {
  const ctx = await requireCtx("org:update");
  return completeOnboarding(ctx, input);
}
