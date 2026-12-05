import { NextResponse, type NextRequest } from "next/server";
import { buildCsp } from "@/server/security/headers";

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce, process.env.NODE_ENV === "development");
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  // Redirection optimiste : sans cookie de session, inutile de rendre l'application.
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/app")) {
    const hasSession =
      request.cookies.has("__Host-kairn_session") || request.cookies.has("kairn_session");
    if (!hasSession) {
      const url = request.nextUrl.clone();
      url.pathname = "/connexion";
      url.search = `?suite=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(url);
    }
  }

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);

  return response;
}

export const config = {
  matcher: [
    {
      source:
        "/((?!api|_next/static|_next/image|favicon.ico|icons|fonts|images|sw.js|manifest.webmanifest).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
