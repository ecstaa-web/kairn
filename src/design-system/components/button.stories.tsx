import preview from "../../../.storybook/preview";
import { Plus } from "lucide-react";
import { Button } from "./button";

const meta = preview.meta({
  title: "Actions/Button",
  component: Button,
  args: { children: "Ajouter une preuve" },
});

export const Primaire = meta.story({});
export const Secondaire = meta.story({
  args: {
    variant: "secondary",
    children: (
      <>
        <Plus /> Nouvelle action
      </>
    ),
  },
});
export const Contour = meta.story({ args: { variant: "outline", children: "Exporter en CSV" } });
export const Fantome = meta.story({ args: { variant: "ghost", children: "Annuler" } });
export const Danger = meta.story({ args: { variant: "danger", children: "Supprimer" } });
export const Desactive = meta.story({ args: { disabled: true } });
export const Magnetique = meta.story({
  args: { magnetic: true, size: "lg", children: "Faire mon diagnostic gratuit" },
});
