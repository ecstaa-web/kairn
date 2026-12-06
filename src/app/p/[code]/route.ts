import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { clientIpHash } from "@/server/http";
import { REFERRAL_COOKIE, REFERRAL_COOKIE_MAX_AGE, recordClick } from "@/features/referral/service";

export const runtime = "nodejs";

/** Lien prescripteur : trace le clic, pose le cookie d'attribution signé, renvoie vers l'accueil. */
export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const store = await cookies();
  const res = await recordClick(code, await clientIpHash(), store.get(REFERRAL_COOKIE)?.value);
  const target = new URL("/", request.url);
  const response = NextResponse.redirect(target, 303);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  if (res?.cookie)
    response.cookies.set(REFERRAL_COOKIE, res.cookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: REFERRAL_COOKIE_MAX_AGE,
    });
  return response;
}
