import type { NextConfig } from "next";
import { STATIC_SECURITY_HEADERS } from "./src/server/security/headers";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  typedRoutes: false,
  // Fichiers lus à l'exécution (YAML/Markdown du dossier content, polices du PDF) : à embarquer
  // explicitement dans les fonctions serverless, le traçage automatique ne suit pas les chemins dynamiques.
  outputFileTracingIncludes: {
    "/**": [
      "./content/**/*",
      "./node_modules/@fontsource/mona-sans/files/mona-sans-latin-*-normal.woff",
    ],
  },
  serverExternalPackages: ["@node-rs/argon2", "pino", "pg-boss", "@react-pdf/renderer"],
  experimental: {
    serverActions: { bodySizeLimit: "16mb" },
  },
  async headers() {
    return [
      { source: "/:path*", headers: STATIC_SECURITY_HEADERS },
      // Rapport partagé : le jeton est dans l'URL, il ne doit fuir ni par le Referer, ni dans un index, ni dans un cache.
      {
        source: "/r/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      // Page de confiance : un retrait ou un changement d'adresse doit prendre effet immédiatement.
      {
        source: "/trust/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
      // Lien prescripteur : le code n'a pas à fuir vers la page suivante ni à être mis en cache.
      {
        source: "/p/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
    ];
  },
};

export default nextConfig;
