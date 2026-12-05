/**
 * Détection du type réel d'un fichier par ses octets magiques : l'extension et le type MIME
 * annoncés par le navigateur ne sont jamais crus sur parole.
 */
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

export type AllowedType = { mime: string; ext: string; label: string };

export const ALLOWED_TYPES = {
  pdf: { mime: "application/pdf", ext: "pdf", label: "PDF" },
  png: { mime: "image/png", ext: "png", label: "Image PNG" },
  jpg: { mime: "image/jpeg", ext: "jpg", label: "Image JPEG" },
  webp: { mime: "image/webp", ext: "webp", label: "Image WebP" },
  docx: {
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ext: "docx",
    label: "Document Word",
  },
  xlsx: {
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ext: "xlsx",
    label: "Classeur Excel",
  },
  pptx: {
    mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ext: "pptx",
    label: "Présentation PowerPoint",
  },
  odt: {
    mime: "application/vnd.oasis.opendocument.text",
    ext: "odt",
    label: "Document OpenDocument",
  },
  ods: {
    mime: "application/vnd.oasis.opendocument.spreadsheet",
    ext: "ods",
    label: "Classeur OpenDocument",
  },
  csv: { mime: "text/csv", ext: "csv", label: "CSV" },
  txt: { mime: "text/plain", ext: "txt", label: "Texte" },
} as const satisfies Record<string, AllowedType>;

const startsWith = (buf: Buffer, bytes: number[], offset = 0) =>
  bytes.every((b, i) => buf[offset + i] === b);

function isUtf8Text(buf: Buffer): boolean {
  if (buf.includes(0)) return false;
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(
      buf.subarray(0, Math.min(buf.length, 1 << 20)),
    );
    return true;
  } catch {
    return false;
  }
}

/** Renvoie le type autorisé correspondant au contenu, ou null s'il est refusé. */
export function detectFileType(buf: Buffer, fileName: string): AllowedType | null {
  const ext = fileName.toLowerCase().split(".").pop() ?? "";
  if (startsWith(buf, [0x25, 0x50, 0x44, 0x46, 0x2d])) return ALLOWED_TYPES.pdf; // %PDF-
  if (startsWith(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return ALLOWED_TYPES.png;
  if (startsWith(buf, [0xff, 0xd8, 0xff])) return ALLOWED_TYPES.jpg;
  if (startsWith(buf, [0x52, 0x49, 0x46, 0x46]) && startsWith(buf, [0x57, 0x45, 0x42, 0x50], 8))
    return ALLOWED_TYPES.webp;
  if (startsWith(buf, [0x50, 0x4b, 0x03, 0x04])) {
    // Archive ZIP : acceptée seulement si c'est un document bureautique reconnu.
    const head = buf.subarray(0, Math.min(buf.length, 64 * 1024)).toString("latin1");
    if (head.includes("[Content_Types].xml")) {
      if (ext === "docx" && head.includes("word/")) return ALLOWED_TYPES.docx;
      if (ext === "xlsx" && head.includes("xl/")) return ALLOWED_TYPES.xlsx;
      if (ext === "pptx" && head.includes("ppt/")) return ALLOWED_TYPES.pptx;
    }
    if (head.includes("mimetypeapplication/vnd.oasis.opendocument.text") && ext === "odt")
      return ALLOWED_TYPES.odt;
    if (head.includes("mimetypeapplication/vnd.oasis.opendocument.spreadsheet") && ext === "ods")
      return ALLOWED_TYPES.ods;
    return null;
  }
  if ((ext === "csv" || ext === "txt") && isUtf8Text(buf))
    return ext === "csv" ? ALLOWED_TYPES.csv : ALLOWED_TYPES.txt;
  return null;
}

/** Nom de fichier affichable sûr : sans chemin, caractères de contrôle ni séparateurs, longueur bornée. */
export function sanitizeFileName(name: string, ext: string): string {
  const base = name
    .split(/[\\/]/)
    .pop()!
    .normalize("NFC")
    .replace(/\.[^.]*$/, "")
    .replace(/[\u0000-\u001f\u007f<>:"|?*]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  return `${base || "document"}.${ext}`;
}
