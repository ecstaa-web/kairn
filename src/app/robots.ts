export const dynamic = "force-dynamic";

import type { MetadataRoute } from "next";
import { env } from "@/config/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/app", "/api", "/r/", "/connexion", "/desinscription", "/systeme"],
    },
    sitemap: `${env().APP_URL}/sitemap.xml`,
  };
}
