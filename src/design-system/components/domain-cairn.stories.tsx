import preview from "../../../.storybook/preview";
import { DomainCairn } from "./domain-cairn";

const meta = preview.meta({
  title: "Données/DomainCairn",
  component: DomainCairn,
  args: {
    domains: [
      { key: "einvoicing", label: "Facturation électronique", score: 82 },
      { key: "cyber", label: "Socle cyber", score: 58 },
      { key: "gdpr", label: "RGPD", score: 71 },
      { key: "nis2", label: "Veille NIS2", score: null },
    ],
  },
});

export const Defaut = meta.story({});
