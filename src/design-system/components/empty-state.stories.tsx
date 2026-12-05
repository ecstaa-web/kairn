import preview from "../../../.storybook/preview";
import { Button } from "./button";
import { EmptyState, Skeleton } from "./empty-state";

const meta = preview.meta({
  title: "Retours/EmptyState",
  component: EmptyState,
  args: {
    title: "Aucune preuve pour l'instant",
    description:
      "Déposez votre première preuve : une attestation, une capture, une politique signée.",
    action: <Button>Ajouter une preuve</Button>,
  },
});

export const Defaut = meta.story({});
export const Chargement = meta.story({
  render: () => (
    <div style={{ display: "grid", gap: 12, maxWidth: 360 }}>
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="h-5 w-2/3" />
      <Skeleton className="h-5 w-1/2" />
    </div>
  ),
});
