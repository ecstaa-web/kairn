import preview from "../../../.storybook/preview";
import { ScoreRing } from "./score-ring";

const meta = preview.meta({
  title: "Données/ScoreRing",
  component: ScoreRing,
  args: { score: 72 },
});

export const SousControle = meta.story({ args: { score: 82, breathing: true } });
export const ARenforcer = meta.story({ args: { score: 61, breathing: true } });
export const Prioritaire = meta.story({ args: { score: 34, breathing: true } });
export const NonEvalue = meta.story({ args: { score: null } });
export const AvecGain = meta.story({ args: { score: 76, delta: 4 } });
export const Compact = meta.story({ args: { score: 68, size: 120, stroke: 9 } });
