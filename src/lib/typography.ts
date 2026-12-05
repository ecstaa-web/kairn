/**
 * Typographie française : espace insécable avant « : » et espace fine insécable avant « ? ! ; »,
 * pour qu'un signe ne se retrouve jamais seul en début de ligne. Ignore les URL (« https: »).
 */
export function frenchSpacing(text: string): string {
  return text
    .replace(/ ([?!;])/g, " $1")
    .replace(/ :(?=\s|$)/g, " :")
    .replace(/« /g, "« ")
    .replace(/ »/g, " »");
}

/** Applique frenchSpacing à toutes les chaînes d'une structure (contenus YAML). */
export function deepFrenchSpacing<T>(value: T): T {
  if (typeof value === "string") return frenchSpacing(value) as T;
  if (Array.isArray(value)) return value.map(deepFrenchSpacing) as T;
  // Objets simples uniquement : une Date (ou toute instance de classe) est conservée telle quelle.
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype)
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, deepFrenchSpacing(v)]),
    ) as T;
  return value;
}
