"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, Plus, X } from "lucide-react";
import { Button } from "@/design-system/components/button";
import { Field, Input, Select } from "@/design-system/components/form";
import { useMotionPreference } from "@/design-system/motion/preference";
import { duration, ease } from "@/design-system/motion/tokens";
import { CairnStatic } from "@/features/marketing/three/cairn-static";
import { cn } from "@/lib/cn";

type Props = {
  initial: { name: string; sector: string; headcount: number; tools: string[] };
  sectors: { slug: string; name: string }[];
  toolOptions: readonly string[];
  firstName: string;
  questionCount: number;
  complete: (
    input: unknown,
  ) => Promise<
    { ok: true; failed: string[] } | { ok: false; error: string; fields?: Record<string, string> }
  >;
};

const STEPS = ["Entreprise", "Outils", "Équipe", "Départ"] as const;

/** Onboarding en quatre écrans courts (moins de trois minutes), chaque étape se pose comme une pierre. */
export function OnboardingFlow({
  initial,
  sectors,
  toolOptions,
  firstName,
  questionCount,
  complete,
}: Props) {
  const router = useRouter();
  const { reduced } = useMotionPreference();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [company, setCompany] = useState({
    name: initial.name,
    sector: initial.sector,
    headcount: String(initial.headcount),
  });
  const [tools, setTools] = useState<string[]>(initial.tools);
  const [invites, setInvites] = useState<string[]>([""]);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const headingRef = useRef<HTMLHeadingElement>(null);

  const go = (to: number) => {
    setDir(to > step ? 1 : -1);
    setStep(to);
    setError(null);
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const validCompany =
    company.name.trim().length >= 2 && company.sector && Number(company.headcount) > 0;

  const finish = () =>
    start(async () => {
      const res = await complete({
        name: company.name,
        sector: company.sector,
        headcount: company.headcount,
        tools,
        invites: invites.map((e) => e.trim()).filter(Boolean),
      });
      if (!res.ok) {
        setError(res.error);
        setFields(res.fields ?? {});
        if (res.fields?.name || res.fields?.sector || res.fields?.headcount) go(0);
        else if (res.fields?.invites) go(2);
        return;
      }
      router.push("/app/audit");
      router.refresh();
    });

  const variants = {
    enter: (d: number) =>
      reduced ? { opacity: 0 } : { opacity: 0, x: d * 40, filter: "blur(6px)" },
    center: { opacity: 1, x: 0, filter: "blur(0px)" },
    exit: (d: number) =>
      reduced ? { opacity: 0 } : { opacity: 0, x: d * -40, filter: "blur(6px)" },
  };

  return (
    <div className="mx-auto grid max-w-[1080px] items-center gap-12 lg:min-h-[calc(100svh-10rem)] lg:grid-cols-[minmax(0,1fr)_340px]">
      <section aria-labelledby="onboarding-title">
        <ol className="mb-10 flex items-center gap-2" aria-label="Étapes">
          {STEPS.map((label, i) => (
            <li
              key={label}
              className="flex items-center gap-2"
              aria-current={i === step ? "step" : undefined}
            >
              <span
                className={cn(
                  "grid size-7 place-items-center rounded-full text-[0.75rem] font-[650] transition-colors duration-300",
                  i < step
                    ? "bg-accent text-accent-fg"
                    : i === step
                      ? "bg-accent-soft text-accent ring-accent ring-1"
                      : "bg-surface-2 text-fg-subtle",
                )}
              >
                {i < step ? <Check className="size-3.5" aria-hidden /> : i + 1}
              </span>
              <span
                className={cn(
                  "hidden text-[0.875rem] sm:inline",
                  i === step ? "text-fg font-[560]" : "text-fg-subtle",
                )}
              >
                {label}
              </span>
              {i < STEPS.length - 1 ? (
                <span className="bg-border mx-1 h-px w-6 sm:w-10" aria-hidden />
              ) : null}
            </li>
          ))}
        </ol>

        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.div
            key={step}
            custom={dir}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: reduced ? duration.fast : duration.normal, ease: ease.outExpo }}
          >
            {step === 0 ? (
              <div>
                <h1
                  id="onboarding-title"
                  ref={headingRef}
                  tabIndex={-1}
                  className="text-h1 outline-none"
                >
                  Bienvenue, {firstName}.
                </h1>
                <p className="text-lead mt-3 max-w-[52ch]">
                  Vérifions d&apos;abord votre entreprise : le référentiel s&apos;adapte à votre
                  secteur et à votre taille.
                </p>
                <div className="mt-8 grid max-w-[520px] gap-5">
                  <Field label="Nom de l'entreprise" error={fields.name}>
                    {(p) => (
                      <Input
                        {...p}
                        value={company.name}
                        onChange={(e) => setCompany({ ...company, name: e.target.value })}
                        autoComplete="organization"
                      />
                    )}
                  </Field>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Secteur" error={fields.sector}>
                      {(p) => (
                        <Select
                          {...p}
                          value={company.sector}
                          onChange={(e) => setCompany({ ...company, sector: e.target.value })}
                        >
                          {sectors.map((s) => (
                            <option key={s.slug} value={s.slug}>
                              {s.name}
                            </option>
                          ))}
                        </Select>
                      )}
                    </Field>
                    <Field label="Effectif" error={fields.headcount}>
                      {(p) => (
                        <Input
                          {...p}
                          type="number"
                          inputMode="numeric"
                          min={1}
                          value={company.headcount}
                          onChange={(e) => setCompany({ ...company, headcount: e.target.value })}
                        />
                      )}
                    </Field>
                  </div>
                </div>
              </div>
            ) : step === 1 ? (
              <div>
                <h1
                  id="onboarding-title"
                  ref={headingRef}
                  tabIndex={-1}
                  className="text-h1 outline-none"
                >
                  Vos outils.
                </h1>
                <p className="text-lead mt-3 max-w-[52ch]">
                  Cochez ce que vous utilisez : nous en tiendrons compte dans les recommandations.
                  Rien n&apos;est connecté à vos comptes.
                </p>
                <div
                  className="mt-8 flex max-w-[640px] flex-wrap gap-2.5"
                  role="group"
                  aria-label="Outils utilisés"
                >
                  {toolOptions.map((t) => {
                    const on = tools.includes(t);
                    return (
                      <button
                        key={t}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setTools(on ? tools.filter((x) => x !== t) : [...tools, t])}
                        className={cn(
                          "flex h-10 items-center gap-2 rounded-full px-4 text-[0.9375rem] transition-[background-color,box-shadow,color] duration-200",
                          on
                            ? "bg-accent-soft text-fg shadow-[inset_0_0_0_1.5px_var(--accent)]"
                            : "bg-surface-2 text-fg-muted hover:text-fg shadow-[inset_0_0_0_1px_var(--border)]",
                        )}
                      >
                        {on ? <Check className="text-accent size-4" aria-hidden /> : null}
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : step === 2 ? (
              <div>
                <h1
                  id="onboarding-title"
                  ref={headingRef}
                  tabIndex={-1}
                  className="text-h1 outline-none"
                >
                  Votre équipe.
                </h1>
                <p className="text-lead mt-3 max-w-[52ch]">
                  Invitez les personnes qui connaissent la facturation, l&apos;informatique ou les
                  données personnelles. Facultatif : vous pourrez le faire plus tard.
                </p>
                <div className="mt-8 grid max-w-[520px] gap-3">
                  {invites.map((email, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Input
                        type="email"
                        aria-label={`Email du contributeur ${i + 1}`}
                        placeholder="prenom.nom@entreprise.fr"
                        value={email}
                        onChange={(e) =>
                          setInvites(invites.map((x, j) => (j === i ? e.target.value : x)))
                        }
                        autoComplete="off"
                      />
                      {invites.length > 1 ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          type="button"
                          aria-label={`Retirer le contributeur ${i + 1}`}
                          onClick={() => setInvites(invites.filter((_, j) => j !== i))}
                        >
                          <X aria-hidden />
                        </Button>
                      ) : null}
                    </div>
                  ))}
                  {invites.length < 5 ? (
                    <Button
                      variant="ghost"
                      type="button"
                      className="justify-self-start"
                      onClick={() => setInvites([...invites, ""])}
                    >
                      <Plus aria-hidden /> Ajouter une personne
                    </Button>
                  ) : null}
                  {fields.invites ? (
                    <p role="alert" className="text-crit text-[0.8125rem]">
                      {fields.invites}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : (
              <div>
                <h1
                  id="onboarding-title"
                  ref={headingRef}
                  tabIndex={-1}
                  className="text-h1 outline-none"
                >
                  Tout est prêt.
                </h1>
                <p className="text-lead mt-3 max-w-[52ch]">
                  {questionCount} questions vous attendent, par petites scènes. Comptez une heure en
                  tout, à votre rythme : chaque réponse est enregistrée aussitôt.
                </p>
                <ul className="text-fg-muted mt-8 grid gap-3 text-[0.9375rem]">
                  <li className="flex gap-3">
                    <Check className="text-ok mt-1 size-4 shrink-0" aria-hidden /> {company.name},{" "}
                    {company.headcount} personnes
                  </li>
                  <li className="flex gap-3">
                    <Check className="text-ok mt-1 size-4 shrink-0" aria-hidden />
                    {tools.length
                      ? `${tools.length} outil${tools.length > 1 ? "s" : ""} déclaré${tools.length > 1 ? "s" : ""}`
                      : "Aucun outil déclaré"}
                  </li>
                  <li className="flex gap-3">
                    <Check className="text-ok mt-1 size-4 shrink-0" aria-hidden />
                    {invites.filter((e) => e.trim()).length
                      ? `${invites.filter((e) => e.trim()).length} invitation${invites.filter((e) => e.trim()).length > 1 ? "s" : ""} à envoyer`
                      : "Pas d'invitation pour l'instant"}
                  </li>
                </ul>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {error ? (
          <p role="alert" className="text-crit mt-6 text-[0.9375rem] font-[540]">
            {error}
          </p>
        ) : null}

        <div className="mt-10 flex items-center gap-3">
          {step > 0 ? (
            <Button variant="ghost" type="button" onClick={() => go(step - 1)}>
              <ArrowLeft aria-hidden /> Retour
            </Button>
          ) : null}
          {step < STEPS.length - 1 ? (
            <Button
              type="button"
              onClick={() => go(step + 1)}
              disabled={step === 0 && !validCompany}
            >
              Continuer <ArrowRight aria-hidden />
            </Button>
          ) : (
            <Button type="button" size="lg" magnetic onClick={finish} disabled={pending}>
              {pending ? "Préparation…" : "Lancer l'audit"} <ArrowRight aria-hidden />
            </Button>
          )}
        </div>
      </section>

      <div aria-hidden className="relative hidden lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(50%_50%_at_50%_55%,var(--glow),transparent_70%)]" />
        <motion.div
          className="relative"
          animate={reduced ? undefined : { y: -step * 6, scale: 0.92 + step * 0.03 }}
          transition={{ duration: duration.slow, ease: ease.outExpo }}
        >
          <CairnStatic
            decorative
            idPrefix="cairn-onboarding"
            className="cairn-float mx-auto w-[300px]"
          />
        </motion.div>
      </div>
    </div>
  );
}
