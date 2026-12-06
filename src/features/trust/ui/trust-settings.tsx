"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/design-system/components/button";
import { Card } from "@/design-system/components/card";
import { Checkbox, Field, Input, Switch } from "@/design-system/components/form";
import { useToast } from "@/design-system/components/toast";
import { CopyLink } from "@/features/referral/ui/copy-link";

type Fail = { ok: false; error: string };
type Settings = {
  headline: string;
  showScore: boolean;
  showDomains: boolean;
  indexable: boolean;
  evidenceIds: string[];
  notes: { label: string; description: string }[];
};

const dateFmt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "short",
  year: "numeric",
});

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <label htmlFor={id} className="text-[0.9375rem] font-[580]">
          {label}
        </label>
        <p className="text-fg-subtle text-[0.8125rem]">{hint}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

export function TrustSettings({
  initial,
  published,
  publicUrl,
  evidences,
  save,
  publish,
  rotate,
}: {
  initial: Settings;
  published: boolean;
  publicUrl: string | null;
  evidences: { id: string; title: string; validUntil: Date | null }[];
  save: (s: Settings) => Promise<Fail | { ok: true }>;
  publish: (published: boolean) => Promise<Fail | { ok: true }>;
  rotate: () => Promise<Fail | { ok: true; slug: string }>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [s, setS] = useState<Settings>(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(s) !== JSON.stringify(initial);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS((x) => ({ ...x, [k]: v }));
  const run = (fn: () => Promise<Fail | { ok: true }>, success: string) =>
    start(async () => {
      const res = await fn();
      if (!res.ok) {
        setError(res.error);
        toast({ kind: "error", title: "Action impossible", description: res.error });
        return;
      }
      setError(null);
      toast({ kind: "success", title: success });
      router.refresh();
    });

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <form
        className="grid min-w-0 grid-cols-1 content-start gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => save(s), "Réglages enregistrés");
        }}
      >
        <Card className="grid gap-5">
          <h2 className="text-[1.0625rem] font-[620] tracking-[-0.015em]">Contenu</h2>
          <Field
            label="Phrase d'accroche"
            hint="Une phrase sobre, vérifiable. 160 caractères au plus."
          >
            {(p) => (
              <Input
                {...p}
                value={s.headline}
                maxLength={160}
                onChange={(e) => set("headline", e.target.value)}
              />
            )}
          </Field>
          <Toggle
            label="Afficher le score global"
            hint="Le score et le palier atteint, datés."
            checked={s.showScore}
            onChange={(v) => set("showScore", v)}
          />
          <Toggle
            label="Afficher le détail par domaine"
            hint="Facturation électronique, cyber, RGPD, veille NIS2 (domaines évalués seulement)."
            checked={s.showDomains}
            onChange={(v) => set("showDomains", v)}
          />
          <Toggle
            label="Autoriser les moteurs de recherche"
            hint="Désactivé : seules les personnes qui ont le lien trouvent la page."
            checked={s.indexable}
            onChange={(v) => set("indexable", v)}
          />
        </Card>

        <Card className="grid gap-4">
          <div>
            <h2 className="text-[1.0625rem] font-[620] tracking-[-0.015em]">Preuves citées</h2>
            <p className="text-fg-subtle text-[0.8125rem]">
              Seuls le titre et la date de validité sont affichés ; les fichiers restent privés. Une
              preuve qui expire disparaît d&apos;elle-même de la page.
            </p>
          </div>
          {evidences.length === 0 ? (
            <p className="text-fg-muted text-[0.9375rem]">
              Aucune preuve saine et en cours de validité pour l&apos;instant.
            </p>
          ) : (
            <ul className="grid gap-2">
              {evidences.map((e) => {
                const checked = s.evidenceIds.includes(e.id);
                return (
                  <li key={e.id} className="flex items-center gap-3">
                    <Checkbox
                      id={`ev-${e.id}`}
                      checked={checked}
                      onCheckedChange={(v) =>
                        set(
                          "evidenceIds",
                          v ? [...s.evidenceIds, e.id] : s.evidenceIds.filter((x) => x !== e.id),
                        )
                      }
                    />
                    <label htmlFor={`ev-${e.id}`} className="text-[0.9375rem]">
                      {e.title}
                      {e.validUntil ? (
                        <span className="text-fg-subtle ml-2 text-[0.8125rem]">
                          valable jusqu&apos;au {dateFmt.format(e.validUntil)}
                        </span>
                      ) : null}
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="grid gap-4">
          <div>
            <h2 className="text-[1.0625rem] font-[620] tracking-[-0.015em]">Engagements</h2>
            <p className="text-fg-subtle text-[0.8125rem]">
              Des faits que vous pouvez démontrer sur demande (hébergement, sauvegardes, contact
              sécurité…).
            </p>
          </div>
          {s.notes.map((note, i) => (
            <fieldset key={i} className="border-border grid gap-3 rounded-[12px] border p-3">
              <legend className="sr-only">Engagement {i + 1}</legend>
              <div className="flex items-end gap-2">
                <Field label={`Engagement ${i + 1}`} className="flex-1">
                  {(p) => (
                    <Input
                      {...p}
                      value={note.label}
                      maxLength={80}
                      onChange={(e) =>
                        set(
                          "notes",
                          s.notes.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)),
                        )
                      }
                    />
                  )}
                </Field>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Retirer l'engagement ${i + 1}`}
                  onClick={() =>
                    set(
                      "notes",
                      s.notes.filter((_, j) => j !== i),
                    )
                  }
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>
              <Field label="Précision (facultatif)">
                {(p) => (
                  <Input
                    {...p}
                    value={note.description}
                    maxLength={240}
                    onChange={(e) =>
                      set(
                        "notes",
                        s.notes.map((x, j) =>
                          j === i ? { ...x, description: e.target.value } : x,
                        ),
                      )
                    }
                  />
                )}
              </Field>
            </fieldset>
          ))}
          {s.notes.length < 10 ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="justify-self-start"
              onClick={() => set("notes", [...s.notes, { label: "", description: "" }])}
            >
              <Plus aria-hidden />
              Ajouter un engagement
            </Button>
          ) : null}
        </Card>

        {error ? (
          <p role="alert" className="text-crit text-[0.875rem]">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="justify-self-start" disabled={pending || !dirty}>
          {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
          Enregistrer
        </Button>
      </form>

      <aside className="grid min-w-0 grid-cols-1 content-start gap-4">
        <Card className="grid grid-cols-1 gap-4">
          <h2 className="text-[1.0625rem] font-[620] tracking-[-0.015em]">Publication</h2>
          {publicUrl ? (
            <>
              <Toggle
                label={published ? "Page en ligne" : "Page hors ligne"}
                hint={
                  published
                    ? "Toute personne qui a le lien voit la page."
                    : "L'adresse ne répond pas tant que la page n'est pas publiée."
                }
                checked={published}
                onChange={(v) => run(() => publish(v), v ? "Page publiée" : "Page retirée")}
              />
              <CopyLink url={publicUrl} />
              <div className="flex flex-wrap gap-2">
                {published ? (
                  <Button asChild variant="secondary" size="sm">
                    <a href={publicUrl} target="_blank" rel="noopener">
                      <ExternalLink aria-hidden />
                      Voir la page
                    </a>
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={pending}
                  onClick={() => {
                    if (
                      !window.confirm(
                        "Changer d'adresse ? L'adresse actuelle cessera immédiatement de fonctionner.",
                      )
                    )
                      return;
                    run(rotate, "Nouvelle adresse créée");
                  }}
                >
                  <RefreshCw aria-hidden />
                  Changer d&apos;adresse
                </Button>
              </div>
            </>
          ) : (
            <p className="text-fg-muted text-[0.9375rem]">
              Enregistrez vos réglages : une adresse privée sera créée, que vous pourrez publier
              quand vous le souhaitez.
            </p>
          )}
        </Card>
        <p className="text-fg-subtle text-[0.8125rem]">
          Le badge « Kairn Vérifié » n&apos;apparaît que si un consultant Kairn a validé votre
          audit. Sinon, la page indique une auto-évaluation suivie avec Kairn. Ce n&apos;est jamais
          une certification.
        </p>
      </aside>
    </div>
  );
}
