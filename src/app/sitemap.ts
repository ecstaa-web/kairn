export const dynamic = "force-dynamic";

import type { MetadataRoute } from "next";
import { env } from "@/config/env";
import { getSectors } from "@/content/load";
import { getLegalSlugs, getPosts } from "@/content/markdown";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = env().APP_URL;
  const pages = ["", "/diagnostic", "/offres", "/secteurs", "/blog", "/prescripteurs"];
  return [
    ...pages.map((p) => ({ url: `${base}${p}` })),
    ...getSectors().map((s) => ({ url: `${base}/secteurs/${s.slug}` })),
    ...getPosts().map((p) => ({ url: `${base}/blog/${p.slug}`, lastModified: p.meta.date })),
    ...getLegalSlugs().map((s) => ({ url: `${base}/${s}` })),
  ];
}
