import preview from "../../../.storybook/preview";
import { Progress } from "./progress";

const meta = preview.meta({
  title: "Données/Progress",
  component: Progress,
  args: { value: 64, label: "Progression de l'audit" },
});

export const Accent = meta.story({});
export const Sain = meta.story({ args: { tone: "ok", value: 90 } });
export const Attention = meta.story({ args: { tone: "warn", value: 40 } });
