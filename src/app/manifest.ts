import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kairn · Votre conformité, sous contrôle",
    short_name: "Kairn",
    description: "Pilotage de la conformité et de la cybersécurité des PME.",
    start_url: "/app",
    display: "standalone",
    background_color: "#07080C",
    theme_color: "#07080C",
    lang: "fr",
    icons: [
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
