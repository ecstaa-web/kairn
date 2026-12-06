/** Recherche de la palette de commandes : insensible à la casse et aux accents, tolère les initiales. */
export type PaletteEntry = {
  id: string;
  label: string;
  group: "Aller à" | "Espaces Kairn" | "Actions";
  keywords?: string;
  href?: string;
  shortcut?: string;
};

export function fold(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/** Score de pertinence (0 = aucun rapport). Début de libellé > début de mot > sous-chaîne > initiales. */
export function matchScore(entry: PaletteEntry, rawQuery: string): number {
  const q = fold(rawQuery);
  if (!q) return 1;
  const label = fold(entry.label);
  const hay = `${label} ${fold(entry.keywords ?? "")}`;
  if (label.startsWith(q)) return 100;
  const words = hay.split(/[^a-z0-9]+/).filter(Boolean);
  if (words.some((w) => w.startsWith(q))) return 60;
  if (hay.includes(q)) return 30;
  const initials = words.map((w) => w[0]).join("");
  if (q.length >= 2 && initials.includes(q.replace(/\s+/g, ""))) return 10;
  return 0;
}

export function searchPalette(entries: readonly PaletteEntry[], query: string, limit = 12) {
  return entries
    .map((e, i) => ({ e, i, s: matchScore(e, query) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.e);
}

/** Raccourcis « g puis lettre » : uniquement vers des entrées visibles pour le rôle. */
export const GO_SHORTCUTS: Record<string, string> = {
  c: "/app",
  a: "/app/audit",
  p: "/app/plan",
  r: "/app/rapports",
  e: "/app/preuves",
};

/** Ne pas intercepter les frappes pendant une saisie. */
export function isTypingTarget(el: EventTarget | null): boolean {
  if (!el || typeof (el as HTMLElement).tagName !== "string") return false;
  const t = el as HTMLElement;
  return t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName.toUpperCase());
}
