import { NextResponse, type NextRequest } from "next/server";
import { unsubscribe, verifyUnsubscribeToken } from "@/server/email/unsubscribe";
import { LIMITS, rateLimit } from "@/server/security/rate-limit";
import { hashIp } from "@/server/security/crypto";

/** Désinscription en un clic (RFC 8058, en-tête List-Unsubscribe-Post). */
export async function POST(request: NextRequest) {
  const ip = hashIp(request.headers.get("x-forwarded-for")?.split(",")[0]?.trim());
  const rl = await rateLimit(
    `unsubscribe:${ip ?? "unknown"}`,
    LIMITS.api.limit,
    LIMITS.api.windowMs,
  );
  if (!rl.allowed) return new NextResponse(null, { status: 429 });
  const email = verifyUnsubscribeToken(request.nextUrl.searchParams.get("t") ?? "");
  if (!email) return NextResponse.json({ ok: false }, { status: 400 });
  await unsubscribe(email, "one-click");
  return NextResponse.json({ ok: true });
}
