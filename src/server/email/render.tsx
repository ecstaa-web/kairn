import "server-only";
import type { ReactElement } from "react";
import { render, toPlainText } from "@react-email/render";

/** Rend un gabarit React Email en HTML + texte brut (les clients sans HTML reçoivent le texte). */
export async function renderEmail(element: ReactElement): Promise<{ html: string; text: string }> {
  const html = await render(element);
  return { html, text: toPlainText(html) };
}
