"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Download,
  FileUp,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Button } from "@/design-system/components/button";
import { Card } from "@/design-system/components/card";
import { Field, Input, Select } from "@/design-system/components/form";
import { Progress } from "@/design-system/components/progress";
import { StatusPill, type Health } from "@/design-system/components/status";
import { useToast } from "@/design-system/components/toast";
import { useMotionPreference } from "@/design-system/motion/preference";
import { cn } from "@/lib/cn";

export type EvidenceItem = {
  id: string;
  title: string;
  fileName: string;
  sizeBytes: number;
  mimeLabel: string;
  scanStatus: "PENDING" | "CLEAN" | "INFECTED" | "ERROR";
  validUntil: string | null;
  createdAt: string;
  links: string[];
};

type Phase =
  | { kind: "idle" }
  | { kind: "uploading"; progress: number; name: string }
  | { kind: "scanning"; name: string }
  | { kind: "done"; status: string; name: string };

const dateFmt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const SCAN: Record<
  EvidenceItem["scanStatus"],
  { health: Health; label: string; Icon: typeof ShieldCheck }
> = {
  CLEAN: { health: "ok", label: "Saine", Icon: ShieldCheck },
  INFECTED: { health: "crit", label: "Bloquée : menace détectée", Icon: ShieldAlert },
  ERROR: { health: "warn", label: "Analyse impossible", Icon: ShieldQuestion },
  PENDING: { health: "neutral", label: "Analyse en cours", Icon: ShieldQuestion },
};
const ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,.docx,.xlsx,.pptx,.odt,.ods,.csv,.txt";

function size(n: number) {
  return n < 1024 * 1024
    ? `${Math.max(1, Math.round(n / 1024))} Ko`
    : `${(n / 1024 / 1024).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`;
}

function validity(
  validUntil: string | null,
  now: number,
): { label: string; tone: "ok" | "warn" | "crit" | "muted" } | null {
  if (!validUntil) return null;
  const days = Math.ceil((new Date(validUntil).getTime() - now) / 86_400_000);
  if (days < 0)
    return { label: `Expirée depuis le ${dateFmt.format(new Date(validUntil))}`, tone: "crit" };
  if (days <= 30) return { label: `Expire dans ${days} jour${days > 1 ? "s" : ""}`, tone: "warn" };
  return { label: `Valable jusqu'au ${dateFmt.format(new Date(validUntil))}`, tone: "muted" };
}

/** Animation d'analyse : un balayage radar discret (statique en mouvement réduit). */
function ScanRadar() {
  const { reduced } = useMotionPreference();
  return (
    <span className="relative grid size-12 place-items-center" aria-hidden>
      <span className="ring-accent/40 absolute inset-0 rounded-full ring-1" />
      <span className="ring-accent/25 absolute inset-2.5 rounded-full ring-1" />
      {!reduced ? (
        <motion.span
          className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,transparent_0deg,var(--accent)_60deg,transparent_62deg)] opacity-70"
          animate={{ rotate: 360 }}
          transition={{ duration: 1.4, ease: "linear", repeat: Infinity }}
        />
      ) : null}
      <span className="bg-accent relative size-1.5 rounded-full" />
    </span>
  );
}

export function EvidenceVault({
  items,
  questions,
  canUpload,
  canDelete,
  remove,
}: {
  items: EvidenceItem[];
  questions: { id: string; label: string }[];
  canUpload: boolean;
  canDelete: boolean;
  remove: (id: string) => Promise<{ ok: boolean }>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [questionId, setQuestionId] = useState("");
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [over, setOver] = useState(false);
  const [filter, setFilter] = useState<"all" | "soon" | "expired">("all");
  const [, start] = useTransition();
  const [now] = useState(() => Date.now());

  const pick = (f: File | undefined) => {
    if (!f) return;
    if (f.size > 15 * 1024 * 1024)
      return toast({
        kind: "error",
        title: "Fichier trop lourd",
        description: "La limite est de 15 Mo.",
      });
    setFile(f);
    setTitle((t) => t || f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "));
    setPhase({ kind: "idle" });
  };

  const upload = () => {
    if (!file) return;
    const form = new FormData();
    form.set("file", file);
    form.set("title", title);
    form.set("validUntil", validUntil);
    form.set("questionId", questionId);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/evidence");
    xhr.upload.onprogress = (e) => {
      if (!e.lengthComputable) return;
      const progress = Math.round((e.loaded / e.total) * 100);
      setPhase(
        progress >= 100
          ? { kind: "scanning", name: file.name }
          : { kind: "uploading", progress, name: file.name },
      );
    };
    xhr.onload = () => {
      let res: { ok: boolean; error?: string; status?: string } = {
        ok: false,
        error: "Réponse inattendue.",
      };
      try {
        res = JSON.parse(xhr.responseText);
      } catch {}
      if (!res.ok) {
        setPhase({ kind: "idle" });
        toast({ kind: "error", title: "Dépôt refusé", description: res.error });
        return;
      }
      setPhase({ kind: "done", status: res.status ?? "CLEAN", name: file.name });
      if (res.status === "INFECTED")
        toast({
          kind: "error",
          title: "Menace détectée",
          description: "Le fichier a été bloqué et supprimé du stockage.",
        });
      else toast({ kind: "success", title: "Preuve déposée", description: title });
      setFile(null);
      setTitle("");
      setValidUntil("");
      setQuestionId("");
      router.refresh();
    };
    xhr.onerror = () => {
      setPhase({ kind: "idle" });
      toast({
        kind: "error",
        title: "Connexion interrompue",
        description: "Le dépôt n'a pas abouti.",
      });
    };
    setPhase({ kind: "uploading", progress: 0, name: file.name });
    xhr.send(form);
  };

  const shown = items.filter((i) => {
    const v = i.validUntil ? new Date(i.validUntil).getTime() - now : null;
    return filter === "all"
      ? true
      : filter === "expired"
        ? v !== null && v < 0
        : v !== null && v >= 0 && v <= 30 * 86_400_000;
  });
  const busy = phase.kind === "uploading" || phase.kind === "scanning";

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[380px_minmax(0,1fr)]">
      {canUpload ? (
        <Card className="content-start self-start lg:sticky lg:top-10">
          <h2 className="text-h3">Déposer une preuve</h2>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(false);
              pick(e.dataTransfer.files[0]);
            }}
            className={cn(
              "mt-4 grid place-items-center gap-3 rounded-[16px] border border-dashed px-4 py-8 text-center transition-colors",
              over ? "border-accent bg-accent-soft" : "border-border-strong bg-surface-2/40",
            )}
          >
            <AnimatePresence mode="wait" initial={false}>
              {phase.kind === "scanning" ? (
                <motion.div
                  key="scan"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="grid place-items-center gap-3"
                >
                  <ScanRadar />
                  <p className="text-[0.9375rem] font-[560]" role="status">
                    Analyse antivirus en cours…
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key="drop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="grid place-items-center gap-3"
                >
                  <UploadCloud className="text-accent size-8" aria-hidden />
                  <p className="text-[0.9375rem]">
                    {file ? (
                      <strong className="font-[600]">{file.name}</strong>
                    ) : (
                      "Glissez un fichier ici"
                    )}
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => input.current?.click()}
                    disabled={busy}
                  >
                    <FileUp aria-hidden />{" "}
                    {file ? "Choisir un autre fichier" : "Choisir un fichier"}
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
            <input
              ref={input}
              type="file"
              accept={ACCEPT}
              className="sr-only"
              aria-label="Fichier de preuve"
              onChange={(e) => pick(e.target.files?.[0])}
              tabIndex={-1}
            />
          </div>
          <p className="text-fg-subtle mt-2 text-[0.8125rem]">
            PDF, images, documents bureautiques, CSV. 15 Mo maximum. Chaque fichier est analysé
            avant d&apos;être accessible.
          </p>
          {phase.kind === "uploading" ? (
            <Progress value={phase.progress} label="Envoi du fichier" className="mt-4" />
          ) : null}
          {file ? (
            <div className="mt-5 grid gap-4">
              <Field label="Titre">
                {(p) => (
                  <Input
                    {...p}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={160}
                  />
                )}
              </Field>
              <Field
                label="Valable jusqu'au"
                hint="Facultatif : une alerte vous préviendra avant l'expiration."
              >
                {(p) => (
                  <Input
                    {...p}
                    type="date"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                  />
                )}
              </Field>
              <Field label="Question de l'audit concernée">
                {(p) => (
                  <Select {...p} value={questionId} onChange={(e) => setQuestionId(e.target.value)}>
                    <option value="">Aucune</option>
                    {questions.map((q) => (
                      <option key={q.id} value={q.id}>
                        {q.label}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Button type="button" onClick={upload} disabled={busy || title.trim().length < 2}>
                {busy ? "Envoi…" : "Déposer"}
              </Button>
            </div>
          ) : null}
        </Card>
      ) : null}

      <div className="min-w-0">
        <div
          role="radiogroup"
          aria-label="Filtrer les preuves"
          className="mb-4 flex flex-wrap gap-2"
        >
          {(
            [
              ["all", "Toutes"],
              ["soon", "Expirent bientôt"],
              ["expired", "Expirées"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              role="radio"
              aria-checked={filter === k}
              onClick={() => setFilter(k)}
              className={cn(
                "h-9 rounded-full px-3.5 text-[0.875rem] font-[560]",
                filter === k
                  ? "bg-accent-soft text-fg shadow-[inset_0_0_0_1px_var(--accent)]"
                  : "bg-surface-2 text-fg-muted hover:text-fg",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        {shown.length === 0 ? (
          <Card className="text-fg-muted py-12 text-center">
            {items.length === 0
              ? "Aucune preuve pour l'instant. Une capture d'écran ou une attestation suffit souvent."
              : "Aucune preuve dans ce filtre."}
          </Card>
        ) : (
          <ul className="grid grid-cols-1 gap-3">
            <AnimatePresence initial={false}>
              {shown.map((i) => {
                const scan = SCAN[i.scanStatus];
                const v = validity(i.validUntil, now);
                return (
                  <motion.li
                    key={i.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <Card className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
                      <scan.Icon
                        className={cn(
                          "size-6 shrink-0",
                          scan.health === "ok"
                            ? "text-ok"
                            : scan.health === "crit"
                              ? "text-crit"
                              : "text-warn",
                        )}
                        aria-hidden
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-[580]">{i.title}</p>
                        <p className="text-fg-subtle mt-0.5 truncate text-[0.8125rem]">
                          {i.fileName} · {i.mimeLabel} · {size(i.sizeBytes)} · déposée le{" "}
                          {dateFmt.format(new Date(i.createdAt))}
                        </p>
                        {i.links.length ? (
                          <p className="text-fg-muted mt-1 truncate text-[0.8125rem]">
                            Justifie : {i.links.join(" · ")}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {v ? (
                          <span
                            className={cn(
                              "text-[0.8125rem]",
                              v.tone === "crit"
                                ? "text-crit"
                                : v.tone === "warn"
                                  ? "text-warn"
                                  : "text-fg-subtle",
                            )}
                          >
                            {v.label}
                          </span>
                        ) : null}
                        <StatusPill health={scan.health}>{scan.label}</StatusPill>
                        {i.scanStatus === "CLEAN" ? (
                          <Button
                            asChild
                            variant="ghost"
                            size="icon"
                            aria-label={`Télécharger ${i.title}`}
                          >
                            <a href={`/api/evidence/${i.id}`} download>
                              <Download aria-hidden />
                            </a>
                          </Button>
                        ) : null}
                        {canDelete ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Supprimer ${i.title}`}
                            onClick={() =>
                              start(async () => {
                                if (
                                  !window.confirm(
                                    `Supprimer « ${i.title} » ? Le fichier sera effacé ; la trace du dépôt reste dans le journal.`,
                                  )
                                )
                                  return;
                                const res = await remove(i.id);
                                toast(
                                  res.ok
                                    ? { kind: "info", title: "Preuve supprimée." }
                                    : { kind: "error", title: "Suppression impossible." },
                                );
                              })
                            }
                          >
                            <Trash2 aria-hidden />
                          </Button>
                        ) : null}
                      </div>
                    </Card>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </div>
  );
}
