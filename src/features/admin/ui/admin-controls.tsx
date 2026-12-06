"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileUp, Loader2, LockOpen, LogOut, ShieldCheck, Upload } from "lucide-react";
import { Button } from "@/design-system/components/button";
import { Field, Input, Textarea } from "@/design-system/components/form";
import { useToast } from "@/design-system/components/toast";

type Fail = { ok: false; error: string };

/** Import d'un socle (JSON) en brouillon. */
export function ReferentialImport({
  importAction,
}: {
  importAction: (
    content: string,
  ) => Promise<Fail | { ok: true; version: string; duplicate: boolean }>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { toast } = useToast();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const file = input.current?.files?.[0];
        if (!file) return;
        if (file.size > 2_000_000) {
          setError("Fichier trop volumineux (2 Mo au plus).");
          return;
        }
        start(async () => {
          const res = await importAction(await file.text());
          if (!res.ok) {
            setError(res.error);
            return;
          }
          setError(null);
          if (input.current) input.current.value = "";
          toast({
            kind: "success",
            title: res.duplicate ? "Version déjà connue" : `Brouillon ${res.version} importé`,
            description: res.duplicate
              ? "Ce contenu existe déjà, rien n'a été dupliqué."
              : "Relisez les différences puis publiez.",
          });
          router.refresh();
        });
      }}
    >
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          required
          aria-label="Fichier JSON du socle"
          className="file:bg-surface-2 file:text-fg text-fg-muted text-[0.875rem] file:mr-3 file:rounded-[10px] file:border-0 file:px-3 file:py-2"
        />
        <Button type="submit" variant="secondary" size="sm" disabled={pending}>
          {pending ? <Loader2 aria-hidden className="animate-spin" /> : <FileUp aria-hidden />}
          Importer en brouillon
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-crit text-[0.875rem]">
          {error}
        </p>
      ) : null}
    </form>
  );
}

export function PublishButton({
  id,
  version,
  publishAction,
}: {
  id: string;
  version: string;
  publishAction: (id: string) => Promise<Fail | { ok: true }>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      disabled={pending}
      onClick={() => {
        if (
          !window.confirm(
            `Publier la version ${version} ? Les nouveaux audits l'utiliseront ; les audits en cours restent sur leur version.`,
          )
        )
          return;
        start(async () => {
          const res = await publishAction(id);
          if (!res.ok)
            toast({ kind: "error", title: "Publication impossible", description: res.error });
          else toast({ kind: "success", title: `Version ${version} publiée` });
          router.refresh();
        });
      }}
    >
      {pending ? <Loader2 aria-hidden className="animate-spin" /> : <Upload aria-hidden />}
      Publier
    </Button>
  );
}

/** Éditeur d'un modèle d'email : objet, corps, aperçu avec des valeurs fictives. */
export function TemplateEditor({
  templateKey,
  initial,
  customized,
  saveAction,
  resetAction,
}: {
  templateKey: string;
  initial: { subject: string; body: string };
  customized: boolean;
  saveAction: (
    key: string,
    input: { subject: string; body: string },
  ) => Promise<Fail | { ok: true }>;
  resetAction: (key: string) => Promise<Fail | { ok: true }>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [subject, setSubject] = useState(initial.subject);
  const [body, setBody] = useState(initial.body);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const dirty = subject !== initial.subject || body !== initial.body;
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await saveAction(templateKey, { subject, body });
          if (!res.ok) {
            setError(res.error);
            return;
          }
          setError(null);
          toast({ kind: "success", title: "Modèle enregistré" });
          router.refresh();
        });
      }}
    >
      <Field label="Objet">
        {(p) => (
          <Input
            {...p}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            maxLength={200}
          />
        )}
      </Field>
      <Field
        label="Message"
        hint="Variables disponibles : {{prenom}} et {{entreprise}}. Le lien de désinscription est ajouté automatiquement."
      >
        {(p) => (
          <Textarea
            {...p}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={9}
            maxLength={5000}
          />
        )}
      </Field>
      {error ? (
        <p role="alert" className="text-crit text-[0.875rem]">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap justify-end gap-2">
        {customized ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() =>
              start(async () => {
                await resetAction(templateKey);
                toast({ kind: "success", title: "Texte d'origine rétabli" });
                router.refresh();
              })
            }
          >
            Rétablir l&apos;original
          </Button>
        ) : null}
        <Button type="submit" size="sm" disabled={pending || !dirty}>
          {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
          Enregistrer
        </Button>
      </div>
    </form>
  );
}

export function UserActions({
  id,
  email,
  locked,
  self,
  sessions,
  unlockAction,
  revokeAction,
}: {
  id: string;
  email: string;
  locked: boolean;
  self: boolean;
  sessions: number;
  unlockAction: (id: string) => Promise<Fail | { ok: true }>;
  revokeAction: (id: string) => Promise<Fail | { ok: true; count: number }>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap justify-end gap-1.5">
      {locked ? (
        <Button
          size="sm"
          variant="secondary"
          disabled={pending}
          aria-label={`Déverrouiller ${email}`}
          onClick={() =>
            start(async () => {
              const res = await unlockAction(id);
              toast(
                res.ok
                  ? { kind: "success", title: "Compte déverrouillé" }
                  : { kind: "error", title: "Échec", description: res.error },
              );
              router.refresh();
            })
          }
        >
          <LockOpen aria-hidden />
          Déverrouiller
        </Button>
      ) : null}
      {!self && sessions > 0 ? (
        <Button
          size="sm"
          variant="ghost"
          disabled={pending}
          aria-label={`Déconnecter ${email} de tous ses appareils`}
          onClick={() => {
            if (!window.confirm(`Déconnecter ${email} de tous ses appareils ?`)) return;
            start(async () => {
              const res = await revokeAction(id);
              toast(
                res.ok
                  ? {
                      kind: "success",
                      title: `${res.count} session${res.count > 1 ? "s" : ""} fermée${res.count > 1 ? "s" : ""}`,
                    }
                  : { kind: "error", title: "Échec", description: res.error },
              );
              router.refresh();
            });
          }}
        >
          <LogOut aria-hidden />
          Déconnecter
        </Button>
      ) : null}
    </div>
  );
}

export function ChainCheck({
  checkAction,
}: {
  checkAction: () => Promise<
    { ok: true; total: number } | { ok: false; total: number; brokenAt: string }
  >;
}) {
  const [result, setResult] = useState<Awaited<ReturnType<typeof checkAction>> | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        size="sm"
        variant="secondary"
        disabled={pending}
        onClick={() => start(async () => setResult(await checkAction()))}
      >
        {pending ? <Loader2 aria-hidden className="animate-spin" /> : <ShieldCheck aria-hidden />}
        Vérifier l&apos;intégrité
      </Button>
      <p role="status" className="text-[0.875rem]">
        {result === null ? null : result.ok ? (
          <span className="text-ok">Chaîne intacte : {result.total} entrées vérifiées.</span>
        ) : (
          <span className="text-crit">
            Chaîne rompue à l&apos;entrée n° {result.brokenAt} (sur {result.total}) : une entrée a
            été modifiée ou supprimée hors de l&apos;application.
          </span>
        )}
      </p>
    </div>
  );
}
