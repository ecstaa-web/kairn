import preview from "../../../.storybook/preview";
import { Badge, Kbd, StatusPill } from "./status";

const meta = preview.meta({
  title: "Données/Statuts",
  component: StatusPill,
  args: { health: "ok", children: "Sous contrôle" },
});

export const Sain = meta.story({});
export const Attention = meta.story({ args: { health: "warn", children: "À renforcer" } });
export const Critique = meta.story({ args: { health: "crit", children: "Prioritaire" } });
export const Neutre = meta.story({ args: { health: "neutral", children: "Non évalué" } });
export const Etiquettes = meta.story({
  render: () => (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <Badge>Brouillon</Badge>
      <Kbd>⌘</Kbd>
      <Kbd>K</Kbd>
    </div>
  ),
});
