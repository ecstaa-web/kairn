"use client";

import { useT } from "@/i18n/client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileCheck2,
  History,
  LayoutList,
  MessageSquare,
  Presentation,
} from "lucide-react";
import { Button } from "@/design-system/components/button";
import { Card } from "@/design-system/components/card";
import { ScoreRing } from "@/design-system/components/score-ring";
import { Progress } from "@/design-system/components/progress";
import { Badge } from "@/design-system/components/status";
import { Textarea } from "@/design-system/components/form";
import { Sheet, SheetContent } from "@/design-system/components/overlay";
import { useToast } from "@/design-system/components/toast";
import { useMotionPreference } from "@/design-system/motion/preference";
import { playSound } from "@/design-system/motion/sounds";
import { duration, ease, stagger } from "@/design-system/motion/tokens";
import { cn } from "@/lib/cn";
import type { AnswerValue } from "@/features/scoring/engine";
import type { BundleQuestion, Scene } from "../bundle";
import { AnswerControl } from "./answer-control";

type Score = { global: number | null; domains: Record<string, number | null>; completion: number };
type SaveResult =
  ({ ok: true } & Score & { previousGlobal: number | null }) | { ok: false; error: string };
type HistoryRow = { id: string; value: string; comment: string | null; at: string };

export type AuditWorkspaceProps = {
  questions: BundleQuestion[];
  scenes: Scene[];
  domains: { key: string; label: string; short: string; indicative: boolean }[];
  initialAnswers: Record<string, AnswerValue>;
  initialComments: Record<string, string>;
  initialScore: Score;
  readOnly: boolean;
  statusLabel: string;
  initialMode: "scenes" | "list";
  save: (input: { questionId: string; value: string; comment?: string }) => Promise<SaveResult>;
  history: (questionId: string) => Promise<HistoryRow[]>;
};

const timeFmt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  hour: "2-digit",
  minute: "2-digit",
});
const dateTimeFmt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  dateStyle: "medium",
  timeStyle: "short",
});

export function AuditWorkspace(props: AuditWorkspaceProps) {
  const { questions, scenes, domains, readOnly, save } = props;
  const { toast } = useToast();
  const { reduced, soundEnabled } = useMotionPreference();
  const [mode, setMode] = useState(props.initialMode);
  const [answers, setAnswers] = useState(props.initialAnswers);
  const [comments, setComments] = useState(props.initialComments);
  const [score, setScore] = useState(props.initialScore);
  const [delta, setDelta] = useState<number | null>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [inflight, setInflight] = useState(0);
  const [historyFor, setHistoryFor] = useState<BundleQuestion | null>(null);
  const byId = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

  // Première scène incomplète au chargement.
  const [sceneIndex, setSceneIndex] = useState(() => {
    const i = scenes.findIndex((s) => s.questionIds.some((id) => !props.initialAnswers[id]));
    return i === -1 ? 0 : i;
  });
  const deltaTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("mode", mode === "list" ? "liste" : "scenes");
    window.history.replaceState(null, "", url);
  }, [mode]);

  const persist = useCallback(
    async (questionId: string, value: AnswerValue, comment?: string) => {
      setInflight((n) => n + 1);
      try {
        const res = await save({ questionId, value, comment });
        if (!res.ok) {
          toast({ kind: "error", title: "Réponse non enregistrée", description: res.error });
          return false;
        }
        setScore({ global: res.global, domains: res.domains, completion: res.completion });
        setSavedAt(new Date());
        const gain =
          res.global !== null && res.previousGlobal !== null ? res.global - res.previousGlobal : 0;
        if (gain !== 0) {
          setDelta(gain);
          if (gain > 0) playSound("score", soundEnabled);
          clearTimeout(deltaTimer.current);
          deltaTimer.current = setTimeout(() => setDelta(null), 2800);
        }
        return true;
      } catch {
        toast({
          kind: "error",
          title: "Connexion interrompue",
          description: "La réponse n'a pas pu être enregistrée. Réessayez.",
        });
        return false;
      } finally {
        setInflight((n) => n - 1);
      }
    },
    [save, toast, soundEnabled],
  );

  const answer = (q: BundleQuestion, value: AnswerValue) => {
    const previous = answers[q.id];
    setAnswers((a) => ({ ...a, [q.id]: value }));
    void persist(q.id, value).then((ok) => {
      if (!ok) setAnswers((a) => ({ ...a, [q.id]: previous as AnswerValue }));
    });
  };

  const saveComment = (q: BundleQuestion, comment: string) => {
    const value = answers[q.id];
    if (!value || (props.initialComments[q.id] ?? "") === comment) return;
    void persist(q.id, value, comment);
  };

  const domainStats = domains.map((d) => {
    const qs = questions.filter((q) => q.domain === d.key);
    return {
      ...d,
      total: qs.length,
      answered: qs.filter((q) => answers[q.id]).length,
      score: score.domains[d.key] ?? null,
    };
  });
  const scene = scenes[sceneIndex]!;
  const sceneDone = scene.questionIds.every((id) => answers[id]);
  const goScene = (i: number) => {
    setSceneIndex(Math.max(0, Math.min(scenes.length - 1, i)));
    window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
    requestAnimationFrame(() =>
      document.getElementById("scene-title")?.focus({ preventScroll: true }),
    );
  };
  const domainOfScene = domains.find((d) => d.key === scene.domain)!;
  const scenesOfDomain = scenes.filter((s) => s.domain === scene.domain);
  const posInDomain = scenesOfDomain.indexOf(scene) + 1;

  const status =
    inflight > 0
      ? "Enregistrement…"
      : savedAt
        ? `Enregistré à ${timeFmt.format(savedAt)}`
        : readOnly
          ? "Lecture seule"
          : "Chaque réponse est enregistrée aussitôt";

  const questionBlock = (q: BundleQuestion, i: number, compact = false) => (
    <QuestionCard
      key={q.id}
      q={q}
      index={i}
      compact={compact}
      value={answers[q.id]}
      comment={comments[q.id] ?? ""}
      readOnly={readOnly}
      onAnswer={(v) => answer(q, v)}
      onComment={(c) => setComments((x) => ({ ...x, [q.id]: c }))}
      onCommentBlur={(c) => saveComment(q, c)}
      onHistory={() => setHistoryFor(q)}
    />
  );

  return (
    <div className="mx-auto max-w-[1240px]">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-h1">{useT().app.nav.audit}.</h1>
          <p className="text-fg-muted mt-2 flex flex-wrap items-center gap-2 text-[0.9375rem]">
            <Badge>{props.statusLabel}</Badge>
            <span aria-live="polite">{status}</span>
          </p>
        </div>
        <div
          role="radiogroup"
          aria-label="Affichage"
          className="bg-surface-2 flex rounded-[12px] p-1"
        >
          {(
            [
              ["scenes", "Scènes", Presentation],
              ["list", "Liste", LayoutList],
            ] as const
          ).map(([m, label, Icon]) => (
            <button
              key={m}
              role="radio"
              aria-checked={mode === m}
              onClick={() => setMode(m)}
              className={cn(
                "relative flex h-9 items-center gap-2 rounded-[9px] px-3.5 text-[0.875rem] font-[560]",
                mode === m ? "text-fg" : "text-fg-muted hover:text-fg",
              )}
            >
              {mode === m ? (
                <motion.span
                  layoutId="audit-mode"
                  className="bg-surface-1 shadow-1 absolute inset-0 rounded-[9px]"
                  aria-hidden
                />
              ) : null}
              <Icon className="relative size-4" aria-hidden />
              <span className="relative">{label}</span>
            </button>
          ))}
        </div>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          {mode === "scenes" ? (
            <>
              <nav aria-label="Domaines" className="mb-6 flex flex-wrap gap-2">
                {domainStats.map((d) => {
                  const first = scenes.findIndex((s) => s.domain === d.key);
                  const active = d.key === scene.domain;
                  return (
                    <button
                      key={d.key}
                      onClick={() => goScene(first)}
                      aria-current={active ? "true" : undefined}
                      className={cn(
                        "flex h-9 items-center gap-2 rounded-full px-3.5 text-[0.875rem] font-[560] transition-colors",
                        active
                          ? "bg-accent-soft text-fg shadow-[inset_0_0_0_1px_var(--accent)]"
                          : "bg-surface-2 text-fg-muted hover:text-fg",
                      )}
                    >
                      {d.answered === d.total ? (
                        <Check className="text-ok size-3.5" aria-hidden />
                      ) : null}
                      {d.short}
                      <span className="text-fg-subtle tabular text-[0.75rem]">
                        {d.answered}/{d.total}
                      </span>
                    </button>
                  );
                })}
              </nav>

              <AnimatePresence mode="wait" initial={false}>
                <motion.section
                  key={scene.key}
                  aria-labelledby="scene-title"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 24, filter: "blur(8px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, y: -16, filter: "blur(6px)" }}
                  transition={{ duration: duration.normal, ease: ease.outExpo }}
                >
                  <p className="text-accent text-[0.875rem] font-[600]">
                    {domainOfScene.label}
                    {domainOfScene.indicative ? " (indicatif)" : ""} · scène {posInDomain} sur{" "}
                    {scenesOfDomain.length}
                  </p>
                  <h2 id="scene-title" tabIndex={-1} className="text-h2 mt-2 outline-none">
                    {scene.themes.join(" · ")}
                  </h2>
                  <div className="mt-8 grid gap-4">
                    {scene.questionIds.map((id, i) => (
                      <motion.div
                        key={id}
                        initial={reduced ? false : { opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          delay: reduced ? 0 : 0.08 + i * stagger.base,
                          duration: duration.normal,
                          ease: ease.outExpo,
                        }}
                      >
                        {questionBlock(byId.get(id)!, i)}
                      </motion.div>
                    ))}
                  </div>
                </motion.section>
              </AnimatePresence>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
                <Button
                  variant="ghost"
                  onClick={() => goScene(sceneIndex - 1)}
                  disabled={sceneIndex === 0}
                >
                  <ArrowLeft aria-hidden />
                  <span className="sm:hidden">Précédente</span>
                  <span className="hidden sm:inline">Scène précédente</span>
                </Button>
                <span className="text-fg-subtle tabular text-[0.8125rem]">
                  {sceneIndex + 1} / {scenes.length}
                </span>
                {sceneIndex < scenes.length - 1 ? (
                  <Button
                    variant={sceneDone ? "primary" : "secondary"}
                    magnetic={sceneDone}
                    onClick={() => goScene(sceneIndex + 1)}
                  >
                    <span className="sm:hidden">Suivante</span>
                    <span className="hidden sm:inline">Scène suivante</span>
                    <ArrowRight aria-hidden />
                  </Button>
                ) : (
                  <Button asChild variant={sceneDone ? "primary" : "secondary"}>
                    <Link href="/app/plan">
                      <span className="sm:hidden">Plan d&apos;action</span>
                      <span className="hidden sm:inline">Voir le plan d&apos;action</span>
                      <ArrowRight aria-hidden />
                    </Link>
                  </Button>
                )}
              </div>
            </>
          ) : (
            <ListMode
              questions={questions}
              domains={domainStats}
              answers={answers}
              render={questionBlock}
            />
          )}
        </div>

        <aside className="lg:sticky lg:top-10 lg:self-start" aria-label="Score en direct">
          <Card className="grid justify-items-center gap-5 text-center">
            <ScoreRing
              score={score.global}
              size={196}
              stroke={12}
              delta={delta}
              breathing={false}
            />
            <div className="w-full">
              <Progress value={Math.round(score.completion * 100)} label="Questions répondues" />
              <p className="text-fg-subtle mt-2 text-[0.8125rem]">
                {Math.round(score.completion * 100)} % des questions répondues
              </p>
            </div>
            <ul className="grid w-full gap-2.5 text-left">
              {domainStats.map((d) => (
                <li key={d.key} className="flex items-center justify-between gap-3 text-[0.875rem]">
                  <span className="text-fg-muted">{d.short}</span>
                  <span className="tabular font-[620]">{d.score ?? "—"}</span>
                </li>
              ))}
            </ul>
          </Card>
        </aside>
      </div>

      <HistorySheet
        question={historyFor}
        onClose={() => setHistoryFor(null)}
        load={props.history}
      />
    </div>
  );
}

function QuestionCard({
  q,
  index,
  compact,
  value,
  comment,
  readOnly,
  onAnswer,
  onComment,
  onCommentBlur,
  onHistory,
}: {
  q: BundleQuestion;
  index: number;
  compact: boolean;
  value: AnswerValue | undefined;
  comment: string;
  readOnly: boolean;
  onAnswer: (v: AnswerValue) => void;
  onComment: (c: string) => void;
  onCommentBlur: (c: string) => void;
  onHistory: () => void;
}) {
  const [showComment, setShowComment] = useState(Boolean(comment));
  return (
    <Card
      as="article"
      className={cn("grid gap-4", compact && "gap-3 p-4 sm:p-5")}
      aria-labelledby={`q-${q.id}`}
    >
      <div className="flex items-start gap-3">
        {!compact ? (
          <span
            className={cn(
              "grid size-7 shrink-0 place-items-center rounded-full text-[0.75rem] font-[650] transition-colors",
              value ? "bg-accent text-accent-fg" : "bg-surface-2 text-fg-muted",
            )}
          >
            {value ? <Check className="size-3.5" aria-hidden /> : index + 1}
          </span>
        ) : null}
        <div className="min-w-0 flex-1">
          <h3
            id={`q-${q.id}`}
            className={cn(
              "font-[600] tracking-[-0.01em]",
              compact ? "text-[0.9375rem]" : "text-[1.125rem] leading-snug",
            )}
          >
            {q.text}
            {q.criticality === 3 ? (
              <span className="text-crit ml-2 align-middle text-[0.75rem] font-[600]">
                critique
              </span>
            ) : null}
          </h3>
          {!compact ? <p className="text-fg-muted mt-1.5 text-[0.9375rem]">{q.help}</p> : null}
        </div>
      </div>
      <AnswerControl
        name={q.id}
        legend={q.text}
        value={value}
        onChange={onAnswer}
        disabled={readOnly}
        compact={compact}
      />
      <div className="text-fg-subtle flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.8125rem]">
        {q.evidence ? (
          <span className="flex items-center gap-1.5">
            <FileCheck2 className="size-3.5" aria-hidden /> Preuve attendue : {q.evidence}
          </span>
        ) : null}
        {!readOnly ? (
          <button
            type="button"
            className="hover:text-fg flex items-center gap-1.5 disabled:opacity-50"
            onClick={() => setShowComment((s) => !s)}
            aria-expanded={showComment}
            disabled={!value}
          >
            <MessageSquare className="size-3.5" aria-hidden />{" "}
            {comment ? "Commentaire" : "Ajouter un commentaire"}
          </button>
        ) : null}
        {value ? (
          <button
            type="button"
            className="hover:text-fg flex items-center gap-1.5"
            onClick={onHistory}
          >
            <History className="size-3.5" aria-hidden /> Historique
          </button>
        ) : null}
      </div>
      {showComment && value ? (
        <Textarea
          aria-label={`Commentaire : ${q.text}`}
          value={comment}
          maxLength={2000}
          rows={2}
          readOnly={readOnly}
          placeholder="Contexte, nuance, référence d'un document…"
          onChange={(e) => onComment(e.target.value)}
          onBlur={(e) => onCommentBlur(e.target.value)}
        />
      ) : null}
    </Card>
  );
}

function ListMode({
  questions,
  domains,
  answers,
  render,
}: {
  questions: BundleQuestion[];
  domains: { key: string; label: string; indicative: boolean; answered: number; total: number }[];
  answers: Record<string, AnswerValue>;
  render: (q: BundleQuestion, i: number, compact?: boolean) => React.ReactNode;
}) {
  const [filter, setFilter] = useState<"all" | "open" | "fix">("all");
  const keep = (q: BundleQuestion) =>
    filter === "all"
      ? true
      : filter === "open"
        ? !answers[q.id]
        : ["no", "partial", "unknown"].includes(answers[q.id] ?? "");
  return (
    <div>
      <div
        role="radiogroup"
        aria-label="Filtrer les questions"
        className="mb-6 flex flex-wrap gap-2"
      >
        {(
          [
            ["all", "Toutes"],
            ["open", "Sans réponse"],
            ["fix", "À corriger"],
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
      <div className="grid gap-10">
        {domains.map((d) => {
          const qs = questions.filter((q) => q.domain === d.key && keep(q));
          if (qs.length === 0) return null;
          return (
            <section key={d.key} aria-labelledby={`list-${d.key}`}>
              <h2 id={`list-${d.key}`} className="text-h3 flex items-baseline gap-3">
                {d.label}
                {d.indicative ? (
                  <span className="text-fg-subtle text-[0.875rem] font-normal">indicatif</span>
                ) : null}
                <span className="text-fg-subtle tabular ml-auto text-[0.875rem] font-normal">
                  {d.answered}/{d.total}
                </span>
              </h2>
              <div className="mt-4 grid gap-3">{qs.map((q, i) => render(q, i, true))}</div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function HistorySheet({
  question,
  onClose,
  load,
}: {
  question: BundleQuestion | null;
  onClose: () => void;
  load: (id: string) => Promise<HistoryRow[]>;
}) {
  const [rows, setRows] = useState<HistoryRow[] | null>(null);
  const [, start] = useTransition();
  useEffect(() => {
    if (!question) return;
    start(async () => {
      setRows(null);
      setRows(await load(question.id));
    });
  }, [question, load]);
  return (
    <Sheet open={Boolean(question)} onOpenChange={(o) => !o && onClose()}>
      {question ? (
        <SheetContent title="Historique" description={question.text}>
          {!rows ? (
            <div className="grid gap-3">
              <div className="skeleton h-12" />
              <div className="skeleton h-12" />
            </div>
          ) : (
            <ol className="border-border grid gap-5 border-l pl-5">
              {rows.map((r) => (
                <li key={r.id} className="relative">
                  <span
                    className="bg-accent absolute top-1.5 -left-[25px] size-2 rounded-full"
                    aria-hidden
                  />
                  <p className="font-[580]">{r.value}</p>
                  {r.comment ? (
                    <p className="text-fg-muted mt-1 text-[0.9375rem]">{r.comment}</p>
                  ) : null}
                  <p className="text-fg-subtle mt-1 text-[0.8125rem]">
                    {dateTimeFmt.format(new Date(r.at))}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </SheetContent>
      ) : null}
    </Sheet>
  );
}
