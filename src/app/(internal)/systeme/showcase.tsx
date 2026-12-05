"use client";

import { useState } from "react";
import { Plus, ShieldCheck } from "lucide-react";
import { Button } from "@/design-system/components/button";
import { Card, CardDescription, CardTitle } from "@/design-system/components/card";
import { ScoreRing } from "@/design-system/components/score-ring";
import { DomainCairn } from "@/design-system/components/domain-cairn";
import { Progress } from "@/design-system/components/progress";
import { Badge, Kbd, StatusPill } from "@/design-system/components/status";
import { Checkbox, Field, Input, Select, Switch } from "@/design-system/components/form";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  Sheet,
  SheetContent,
  SheetTrigger,
  Tabs,
  TabsContent,
  TabsList,
  Term,
} from "@/design-system/components/overlay";
import { EmptyState, Skeleton } from "@/design-system/components/empty-state";
import { useToast } from "@/design-system/components/toast";
import { ThemeToggle } from "@/design-system/components/theme-toggle";
import { Disclaimer } from "@/design-system/components/disclaimer";
import { useMotionPreference } from "@/design-system/motion/preference";

const DOMAINS = [
  { key: "einvoicing", label: "Facturation électronique", score: 82 },
  { key: "cyber", label: "Socle cyber", score: 58 },
  { key: "gdpr", label: "RGPD", score: 71 },
  { key: "nis2", label: "Veille NIS2", score: 34 },
];

export function Showcase({ theme }: { theme: "dark" | "light" }) {
  const { toast } = useToast();
  const { preference, setPreference, soundEnabled, setSoundEnabled } = useMotionPreference();
  const [score, setScore] = useState(64);
  const [delta, setDelta] = useState<number | null>(null);
  const [done, setDone] = useState(false);

  const gain = () => {
    setScore((s) => Math.min(100, s + 4));
    setDelta(4);
    setTimeout(() => setDelta(null), 2400);
    toast({
      kind: "success",
      title: "Action terminée",
      description: "Votre score gagne 4 points.",
    });
  };

  return (
    <main id="contenu" className="container-k py-16">
      <header className="mb-14 flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-h1">Design system</h1>
          <p className="text-lead mt-3 max-w-xl">
            Les pierres du cairn : chaque composant, ses états et son mouvement.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-[0.875rem]">
            <Switch
              checked={preference === "reduced"}
              onCheckedChange={(v) => setPreference(v ? "reduced" : "auto")}
              aria-label="Réduire les animations"
            />
            Réduire les animations
          </label>
          <label className="flex items-center gap-2 text-[0.875rem]">
            <Switch
              checked={soundEnabled}
              onCheckedChange={setSoundEnabled}
              aria-label="Sons d'interface"
            />
            Sons
          </label>
          <ThemeToggle initial={theme} />
        </div>
      </header>

      <section aria-labelledby="t-score" className="grid gap-6 lg:grid-cols-[auto_1fr]">
        <Card className="grid place-items-center p-8">
          <h2 id="t-score" className="sr-only">
            Score
          </h2>
          <ScoreRing score={score} delta={delta} breathing />
          <Button className="mt-6" onClick={gain}>
            Terminer une action
          </Button>
        </Card>
        <Card className="p-8">
          <CardTitle className="mb-6">Le cairn des domaines</CardTitle>
          <DomainCairn domains={DOMAINS} className="mx-auto max-w-lg" />
        </Card>
      </section>

      <section aria-labelledby="t-buttons" className="mt-12">
        <h2 id="t-buttons" className="text-h3 mb-5">
          Actions
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button magnetic size="lg">
            Faire mon diagnostic gratuit
          </Button>
          <Button>Ajouter une preuve</Button>
          <Button variant="secondary">
            <Plus /> Nouvelle action
          </Button>
          <Button variant="outline">Exporter en CSV</Button>
          <Button variant="ghost">Annuler</Button>
          <Button variant="danger">Supprimer</Button>
          <Button disabled>Indisponible</Button>
        </div>
      </section>

      <section aria-labelledby="t-states" className="mt-12 grid gap-6 md:grid-cols-3">
        <h2 id="t-states" className="sr-only">
          États et formulaires
        </h2>
        <Card spotlight>
          <CardTitle>États</CardTitle>
          <div className="mt-4 flex flex-wrap gap-2">
            <StatusPill health="ok">Sous contrôle</StatusPill>
            <StatusPill health="warn">À renforcer</StatusPill>
            <StatusPill health="crit">Prioritaire</StatusPill>
            <StatusPill health="neutral">Non évalué</StatusPill>
            <Badge>Brouillon</Badge>
          </div>
          <div className="mt-6 grid gap-3">
            <Progress value={72} label="Progression de l'audit" />
            <Progress value={45} tone="warn" label="Actions en cours" />
          </div>
          <p className="text-fg-muted mt-5 text-[0.875rem]">
            Ouvrez la palette avec <Kbd>⌘</Kbd> <Kbd>K</Kbd>
          </p>
        </Card>
        <Card spotlight>
          <CardTitle>Formulaire</CardTitle>
          <div className="mt-4 grid gap-4">
            <Field
              label="SIREN"
              hint="9 chiffres, sur votre extrait Kbis."
              error="Ce SIREN n'est pas valide : vérifiez le dernier chiffre."
            >
              {(p) => <Input {...p} defaultValue="732829321" inputMode="numeric" />}
            </Field>
            <Field label="Secteur">
              {(p) => (
                <Select {...p} defaultValue="btp">
                  <option value="btp">BTP</option>
                  <option value="comptabilite">Cabinet comptable</option>
                  <option value="industrie">Industrie</option>
                </Select>
              )}
            </Field>
            <label className="flex items-center gap-2.5 text-[0.9375rem]">
              <Checkbox checked={done} onCheckedChange={setDone} aria-label="Sauvegardes testées" />
              Nos sauvegardes sont testées chaque mois
            </label>
          </div>
        </Card>
        <Card spotlight>
          <CardTitle>Superpositions</CardTitle>
          <CardDescription className="mt-2">
            La{" "}
            <Term definition="Authentification multifacteur : en plus du mot de passe, un code temporaire reçu sur le téléphone.">
              MFA
            </Term>{" "}
            bloque l&apos;essentiel des intrusions par vol de mot de passe.
          </CardDescription>
          <div className="mt-5 flex flex-wrap gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="secondary" size="sm">
                  Ouvrir un dialogue
                </Button>
              </DialogTrigger>
              <DialogContent
                title="Publier la page de confiance"
                description="Vos clients verront votre score et les preuves choisies."
              >
                <div className="flex justify-end gap-2">
                  <Button variant="ghost">Annuler</Button>
                  <Button>
                    <ShieldCheck /> Publier
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm">
                  Aide contextuelle
                </Button>
              </SheetTrigger>
              <SheetContent
                title="Pourquoi cette question ?"
                description="Facturation électronique"
              >
                <p className="text-fg-muted leading-relaxed">
                  Depuis septembre 2026, toute entreprise doit pouvoir recevoir des factures
                  électroniques via une plateforme agréée.
                </p>
                <Disclaimer kind="regulatoryDraft" className="mt-6" />
              </SheetContent>
            </Sheet>
          </div>
        </Card>
      </section>

      <section aria-labelledby="t-tabs" className="mt-12 grid gap-6 md:grid-cols-2">
        <h2 id="t-tabs" className="sr-only">
          Onglets et chargement
        </h2>
        <Card>
          <Tabs defaultValue="table">
            <TabsList
              items={[
                { value: "table", label: "Tableau" },
                { value: "kanban", label: "Kanban" },
                { value: "cal", label: "Calendrier" },
              ]}
            />
            <TabsContent value="table" className="mt-5 grid gap-3">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-5 w-1/2" />
            </TabsContent>
            <TabsContent value="kanban" className="text-fg-muted mt-5">
              Vue kanban
            </TabsContent>
            <TabsContent value="cal" className="text-fg-muted mt-5">
              Vue calendrier
            </TabsContent>
          </Tabs>
        </Card>
        <Card>
          <EmptyState
            title="Aucune preuve pour l'instant"
            description="Déposez votre première preuve : une attestation, une capture, une politique signée."
            action={<Button>Ajouter une preuve</Button>}
          />
        </Card>
      </section>
    </main>
  );
}
