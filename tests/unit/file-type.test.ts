import { describe, expect, it } from "vitest";
import { detectFileType, sanitizeFileName } from "@/server/security/file-type";

const b = (...parts: (number[] | string)[]) =>
  Buffer.concat(
    parts.map((p) => (typeof p === "string" ? Buffer.from(p, "latin1") : Buffer.from(p))),
  );

describe("detectFileType", () => {
  it("reconnaît les formats autorisés par leurs octets magiques", () => {
    expect(detectFileType(b("%PDF-1.7\n"), "x.pdf")?.ext).toBe("pdf");
    expect(detectFileType(b([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), "x.png")?.ext).toBe(
      "png",
    );
    expect(detectFileType(b([0xff, 0xd8, 0xff, 0xe0]), "x.jpeg")?.ext).toBe("jpg");
    expect(detectFileType(b("RIFF", [0, 0, 0, 0], "WEBPVP8 "), "x.webp")?.ext).toBe("webp");
    expect(
      detectFileType(
        b([0x50, 0x4b, 0x03, 0x04], "....[Content_Types].xml....word/document.xml"),
        "rapport.docx",
      )?.ext,
    ).toBe("docx");
    expect(detectFileType(b("nom;valeur\nA;1\n"), "export.csv")?.ext).toBe("csv");
  });

  it("ignore l'extension annoncée : le contenu fait foi", () => {
    // Un PDF renommé en .png reste un PDF ; un exécutable renommé en .pdf est refusé.
    expect(detectFileType(b("%PDF-1.4"), "photo.png")?.ext).toBe("pdf");
    expect(detectFileType(b("MZ", [0x90, 0, 3, 0]), "facture.pdf")).toBeNull();
    expect(detectFileType(b("<html><script>alert(1)</script>"), "page.pdf")).toBeNull();
    expect(detectFileType(b("<svg onload=alert(1)>"), "logo.svg")).toBeNull();
  });

  it("refuse une archive ZIP quelconque et un texte binaire", () => {
    expect(detectFileType(b([0x50, 0x4b, 0x03, 0x04], "payload.exe"), "archive.zip")).toBeNull();
    expect(
      detectFileType(b([0x50, 0x4b, 0x03, 0x04], "[Content_Types].xml word/"), "faux.xlsx"),
    ).toBeNull();
    expect(detectFileType(b("abc", [0], "def"), "notes.txt")).toBeNull();
  });
});

describe("sanitizeFileName", () => {
  it("retire chemins, caractères de contrôle et réimpose l'extension détectée", () => {
    expect(sanitizeFileName("../../etc/passwd", "txt")).toBe("passwd.txt");
    expect(sanitizeFileName("C:\\Users\\a\\Contrat <signé>.exe", "pdf")).toBe("Contrat signé.pdf");
    expect(sanitizeFileName("\u0000\u0007", "pdf")).toBe("document.pdf");
    expect(sanitizeFileName("a".repeat(300) + ".pdf", "pdf").length).toBeLessThanOrEqual(124);
  });
});
