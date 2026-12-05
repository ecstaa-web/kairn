import preview from "../../../.storybook/preview";
import { Button } from "./button";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  Sheet,
  SheetContent,
  SheetTrigger,
  Term,
} from "./overlay";

const meta = preview.meta({ title: "Superpositions/Dialogues", component: DialogContent });

export const Dialogue = meta.story({
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger asChild>
        <Button>Publier</Button>
      </DialogTrigger>
      <DialogContent
        title="Publier la page de confiance"
        description="Vos clients verront votre score et les preuves choisies."
      >
        <Button>Publier</Button>
      </DialogContent>
    </Dialog>
  ),
});
export const Panneau = meta.story({
  render: () => (
    <Sheet defaultOpen>
      <SheetTrigger asChild>
        <Button variant="outline">Aide</Button>
      </SheetTrigger>
      <SheetContent title="Pourquoi cette question ?" description="Facturation électronique">
        <p>Toute entreprise doit pouvoir recevoir des factures électroniques.</p>
      </SheetContent>
    </Sheet>
  ),
});
export const Jargon = meta.story({
  render: () => (
    <p>
      Activez la{" "}
      <Term definition="Authentification multifacteur : un code temporaire en plus du mot de passe.">
        MFA
      </Term>{" "}
      sur la messagerie.
    </p>
  ),
});
