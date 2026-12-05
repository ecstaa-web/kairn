import { useState } from "react";
import preview from "../../../.storybook/preview";
import { Checkbox, Field, Input, Switch } from "./form";

const meta = preview.meta({ title: "Formulaires/Champs", component: Field });

export const Valide = meta.story({
  render: () => (
    <Field label="Raison sociale">
      {(p) => <Input {...p} defaultValue="Batisud Construction" />}
    </Field>
  ),
});
export const EnErreur = meta.story({
  render: () => (
    <Field
      label="SIREN"
      hint="9 chiffres, sur votre extrait Kbis."
      error="Ce SIREN n'est pas valide : vérifiez le dernier chiffre."
    >
      {(p) => <Input {...p} defaultValue="732829321" />}
    </Field>
  ),
});
function CheckboxDemo() {
  const [v, setV] = useState(false);
  return (
    <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
      <Checkbox checked={v} onCheckedChange={setV} aria-label="Sauvegardes testées" /> Nos
      sauvegardes sont testées
    </label>
  );
}
export const CaseACocher = meta.story({ render: () => <CheckboxDemo /> });
function SwitchDemo() {
  const [v, setV] = useState(true);
  return <Switch checked={v} onCheckedChange={setV} aria-label="Réduire les animations" />;
}
export const Interrupteur = meta.story({ render: () => <SwitchDemo /> });
