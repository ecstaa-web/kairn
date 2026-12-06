"use client";

import { useT } from "@/i18n/client";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Check, Info, Mail } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "@/design-system/components/button";
import { ScoreRing } from "@/design-system/components/score-ring";
import { DomainCairn } from "@/design-system/components/domain-cairn";
import { Checkbox, Field, Input } from "@/design-system/components/form";
import { Progress } from "@/design-system/components/progress";
import { Disclaimer } from "@/design-system/components/disclaimer";
import { useMotionPreference } from "@/design-system/motion/preference";
import { playSound } from "@/design-system/motion/sounds";
import type { DiagnosticAnswer, DiagnosticResult } from "@/features/diagnostic/evaluate";
import { requestReportAction, submitDiagnosticAction } from "@/app/(marketing)/diagnostic/actions";

export type FlowQuestion = { id: string; domain: string; text: string; help: string };

const CHOICE_VALUES: DiagnosticAnswer[] = ["yes", "partial", "no", "unknown"];

function useDiag() {
  return useT().diagnostic;
}

export function DiagnosticFlow({
  questions,
  domainLabels,
  levels,
  consentTexts,
  sector,
  prescriberCode,
}: {
  questions: FlowQuestion[];
  domainLabels: Record<string, string>;
  levels: { key: string; label: string; min: number }[];
  consentTexts: { report: string; marketing: string };
  sector?: string;
  prescriberCode?: string;
}) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [answers, setAnswers] = useState<Record<string, DiagnosticAnswer>>({});
  const [result, setResult] = useState<{ token: string; data: DiagnosticResult } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { reduced, soundEnabled } = useMotionPreference();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const L = useDiag();
  const ERRORS = L.errors as Record<string, string>;
  const CHOICES = CHOICE_VALUES.map((value, i) => ({ value, label: L.choices[i] ?? value }));
  const q = questions[index];
  const total = questions.length;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    headingRef.current?.focus({ preventScroll: true });
  }, [index, result]);

  const submit = useCallback(
    (all: Record<string, DiagnosticAnswer>) => {
      setError(null);
      startTransition(async () => {
        const res = await submitDiagnosticAction({ answers: all, sector });
        if (res.ok) {
          setResult({ token: res.token, data: res.result });
          playSound("score", soundEnabled);
        } else setError(ERRORS[res.error] ?? ERRORS.invalid!);
      });
    },
    [sector, soundEnabled, ERRORS],
  );

  const choose = useCallback(
    (value: DiagnosticAnswer) => {
      if (!q || pending) return;
      const next = { ...answers, [q.id]: value };
      setAnswers(next);
      setDirection(1);
      window.setTimeout(
        () => {
          if (index < total - 1) setIndex(index + 1);
          else submit(next);
        },
        reduced ? 0 : 220,
      );
    },
    [answers, index, pending, q, reduced, submit, total],
  );

  const back = () => {
    setDirection(-1);
    setIndex((i) => Math.max(0, i - 1));
  };

  // Raccourcis clavier 1 à 4 (affichés à côté des réponses).
  useEffect(() => {
    if (result) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select")) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 4) choose(CHOICE_VALUES[n - 1]!);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choose, result]);

  if (result) {
    const level = [...levels]
      .sort((a, b) => b.min - a.min)
      .find((l) => result.data.global >= l.min);
    return (
      <ResultView
        result={result}
        domainLabels={domainLabels}
        levelLabel={level ? (L.levels[level.key] ?? level.label) : undefined}
        consentTexts={consentTexts}
        headingRef={headingRef}
        prescriberCode={prescriberCode}
      />
    );
  }

  return (
    <section
      aria-labelledby="diag-question"
      className="container-k flex min-h-[calc(100svh-5rem)] flex-col pt-28 pb-12"
    >
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={back}
          disabled={index === 0 || pending}
          className={cn(index === 0 && "invisible")}
        >
          <ArrowLeft className="size-4" aria-hidden /> {L.previous}
        </Button>
        <Progress
          value={((index + (answers[q!.id] ? 1 : 0)) / total) * 100}
          label={L.progress}
          className="flex-1"
        />
        <span className="tabular text-fg-muted text-[0.875rem]">
          {index + 1} / {total}
        </span>
      </div>

      <div className="relative flex flex-1 items-center py-10">
        <AnimatePresence mode="wait" custom={direction} initial={false}>
          <motion.div
            key={q!.id}
            custom={direction}
            initial={
              reduced ? { opacity: 0 } : { opacity: 0, x: 60 * direction, filter: "blur(8px)" }
            }
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            exit={
              reduced
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    x: -40 * direction,
                    filter: "blur(6px)",
                    transition: { duration: 0.18 },
                  }
            }
            transition={{ duration: reduced ? 0.01 : 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="w-full"
          >
            <p className="text-accent text-[0.9375rem] font-[600]">
              {domainLabels[q!.domain] ?? q!.domain}
            </p>
            <h1
              id="diag-question"
              ref={headingRef}
              tabIndex={-1}
              className="mt-4 max-w-[24ch] text-[clamp(1.875rem,2.6vw+1rem,3.5rem)] leading-[1.06] font-[650] tracking-[-0.035em] outline-none"
            >
              {q!.text}
            </h1>
            <details className="group mt-6 max-w-[40rem]">
              <summary className="text-fg-muted hover:text-fg inline-flex cursor-pointer list-none items-center gap-2 text-[0.9375rem] [&::-webkit-details-marker]:hidden">
                <Info className="size-4" aria-hidden /> {L.why}
              </summary>
              <p className="text-fg-muted mt-3 text-[1rem] leading-relaxed">{q!.help}</p>
            </details>

            <div
              role="radiogroup"
              aria-labelledby="diag-question"
              className="mt-10 grid max-w-[44rem] gap-3 sm:grid-cols-2"
            >
              {CHOICES.map((c, i) => {
                const selected = answers[q!.id] === c.value;
                return (
                  <button
                    key={c.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={pending}
                    onClick={() => choose(c.value)}
                    className={cn(
                      "group bg-surface-1 hover:bg-surface-2 flex items-center gap-4 rounded-[16px] px-5 py-4 text-left text-[1.0625rem] font-[560] shadow-[inset_0_0_0_1px_var(--border-strong)] transition-[box-shadow,background-color,transform] duration-[var(--dur-fast)] active:scale-[0.99]",
                      selected && "bg-accent-soft shadow-[inset_0_0_0_1.5px_var(--accent)]",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-6 shrink-0 place-items-center rounded-full shadow-[inset_0_0_0_1.5px_var(--border-strong)]",
                        selected && "bg-accent shadow-none",
                      )}
                    >
                      {selected ? (
                        <Check className="size-3.5 text-[var(--accent-fg)]" aria-hidden />
                      ) : null}
                    </span>
                    <span className="flex-1">{c.label}</span>
                    <kbd
                      className="text-fg-subtle hidden font-mono text-[0.75rem] sm:inline"
                      aria-hidden
                    >
                      {i + 1}
                    </kbd>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div aria-live="polite" className="min-h-6">
        {pending ? <p className="text-fg-muted">Calcul de votre score…</p> : null}
        {error ? (
          <p role="alert" className="text-crit font-[540]">
            {error}
          </p>
        ) : null}
      </div>
      <p className="text-fg-subtle mt-4 text-[0.8125rem]">{L.privacy}</p>
    </section>
  );
}

function ResultView({
  result,
  domainLabels,
  levelLabel,
  consentTexts,
  headingRef,
  prescriberCode,
}: {
  prescriberCode?: string;
  result: { token: string; data: DiagnosticResult };
  domainLabels: Record<string, string>;
  levelLabel?: string;
  consentTexts: { report: string; marketing: string };
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const { reduced } = useMotionPreference();
  const L = useDiag();
  const { data } = result;
  const appear = (delay: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          animate: { opacity: 1, y: 0 },
          transition: { delay, duration: 0.7, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <section aria-labelledby="diag-result" className="container-k pt-28 pb-[var(--space-section)]">
      <div className="grid items-center gap-12 lg:grid-cols-[auto_1fr]">
        <motion.div
          {...(reduced
            ? {}
            : {
                initial: { opacity: 0, scale: 0.85 },
                animate: { opacity: 1, scale: 1 },
                transition: { duration: 1, ease: [0.16, 1, 0.3, 1] },
              })}
          className="relative mx-auto"
        >
          <div
            aria-hidden
            className="absolute inset-[-20%] -z-10 rounded-full bg-[radial-gradient(closest-side,var(--glow),transparent)]"
          />
          <ScoreRing score={data.global} size={280} stroke={16} label={L.ringLabel} breathing />
        </motion.div>
        <div>
          <motion.h1
            id="diag-result"
            ref={headingRef}
            tabIndex={-1}
            className="text-h1 outline-none"
            {...appear(0.3)}
          >
            {L.result(data.global)}
          </motion.h1>
          {levelLabel ? (
            <motion.p className="text-lead mt-4" {...appear(0.4)}>
              {L.levelPrefix} <strong className="text-fg">{levelLabel}</strong>. {L.levelSuffix}
            </motion.p>
          ) : null}
          <motion.div {...appear(0.5)}>
            <DomainCairn
              domains={data.domains.map((d) => ({
                key: d.key,
                label: domainLabels[d.key] ?? d.key,
                score: d.score,
              }))}
              className="mt-8 max-w-[520px] items-start"
            />
          </motion.div>
        </div>
      </div>

      <div className="mt-20 grid gap-10 lg:grid-cols-2">
        <div>
          <h2 className="text-h2">{L.actionsTitle}</h2>
          <ol className="mt-8 grid gap-3">
            {data.actions.map((a, i) => (
              <motion.li
                key={a.questionId}
                {...appear(0.6 + i * 0.12)}
                className="bg-surface-1 shadow-1 flex gap-4 rounded-[16px] p-5"
              >
                <span className="text-accent text-[1.25rem] font-[680]">{i + 1}</span>
                <div className="flex-1">
                  <p className="text-[1.0625rem] leading-snug font-[580]">{a.text}</p>
                  <p className="text-fg-muted mt-1 text-[0.875rem]">
                    {domainLabels[a.domain] ?? a.domain}
                  </p>
                </div>
                {a.gain > 0 ? (
                  <span className="tabular text-ok self-start text-[0.9375rem] font-[620]">
                    +{a.gain} pts
                  </span>
                ) : null}
              </motion.li>
            ))}
            {data.actions.length === 0 ? <li className="text-fg-muted">{L.noAction}</li> : null}
          </ol>
          <Disclaimer kind="regulatoryDraft" className="mt-6" />
        </div>
        <EmailCapture
          token={result.token}
          consentTexts={consentTexts}
          prescriberCode={prescriberCode}
        />
      </div>
    </section>
  );
}

function EmailCapture({
  token,
  consentTexts,
  prescriberCode,
}: {
  token: string;
  consentTexts: { report: string; marketing: string };
  prescriberCode?: string;
}) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [consent, setConsent] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();
  const L = useDiag();
  const ERRORS: Record<string, string> = L.errors;

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) local.email = L.invalidEmail;
    if (!consent) local.consent = L.consentNeeded;
    setErrors(local);
    if (Object.keys(local).length) return;
    startTransition(async () => {
      const res = await requestReportAction({
        token,
        email,
        company: company || undefined,
        consent,
        marketing,
        prescriberCode,
      });
      if (res.ok) setDone(true);
      else if (res.error === "validation") setErrors(res.fields);
      else setErrors({ form: ERRORS[res.error] ?? ERRORS.invalid! });
    });
  };

  if (done)
    return (
      <div className="bg-surface-1 shadow-2 rounded-[28px] p-8" role="status">
        <Mail className="text-accent size-8" aria-hidden />
        <h2 className="text-h3 mt-4">{L.sentTitle}</h2>
        <p className="text-fg-muted mt-3">{L.sentText}</p>
        <Button asChild className="mt-6">
          <Link href="/inscription?source=diagnostic">{L.createSpace}</Link>
        </Button>
      </div>
    );

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="bg-surface-1 shadow-2 rounded-[28px] p-6 sm:p-8"
      aria-labelledby="capture-title"
    >
      <h2 id="capture-title" className="text-h3">
        {L.captureTitle}
      </h2>
      <p className="text-fg-muted mt-2 text-[0.9375rem]">{L.captureLead}</p>
      <div className="mt-6 grid gap-4">
        <Field label={L.email} error={errors.email}>
          {(p) => (
            <Input
              {...p}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11"
            />
          )}
        </Field>
        <Field label={L.company}>
          {(p) => (
            <Input
              {...p}
              autoComplete="organization"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="h-11"
              maxLength={120}
            />
          )}
        </Field>
        <div className="grid gap-1.5">
          <label className="flex items-start gap-3 text-[0.9375rem]">
            <Checkbox
              checked={consent}
              onCheckedChange={setConsent}
              required
              aria-label={consentTexts.report}
              className="mt-0.5"
            />
            <span>
              {consentTexts.report} <span className="text-fg-subtle">{L.required}</span>
            </span>
          </label>
          {errors.consent ? (
            <p role="alert" className="text-crit pl-8 text-[0.8125rem] font-[540]">
              {errors.consent}
            </p>
          ) : null}
        </div>
        <label className="flex items-start gap-3 text-[0.9375rem]">
          <Checkbox
            checked={marketing}
            onCheckedChange={setMarketing}
            aria-label={consentTexts.marketing}
            className="mt-0.5"
          />
          <span>
            {consentTexts.marketing} <span className="text-fg-subtle">{L.optional}</span>
          </span>
        </label>
      </div>
      {errors.form ? (
        <p role="alert" className="text-crit mt-4 font-[540]">
          {errors.form}
        </p>
      ) : null}
      <Button type="submit" className="mt-6 w-full" disabled={pending}>
        {pending ? L.sending : L.submit}
      </Button>
      <p className="text-fg-subtle mt-4 text-[0.8125rem]">
        {L.hosting} {L.consentNote ? `${L.consentNote} ` : null}
        <Link href="/confidentialite" className="underline underline-offset-2">
          {L.privacyLink}
        </Link>
        .
      </p>
    </form>
  );
}
