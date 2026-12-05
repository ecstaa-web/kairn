/**
 * CSV compatible Excel en français : séparateur « ; », BOM UTF-8, fins de ligne CRLF.
 * Protection contre l'injection de formules : une cellule qui commence par = + - @ ou une
 * tabulation est préfixée d'une apostrophe (recommandation OWASP).
 */
export function csvCell(value: unknown): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(header: string[], rows: unknown[][]): string {
  return `﻿${[header, ...rows].map((r) => r.map(csvCell).join(";")).join("\r\n")}\r\n`;
}
