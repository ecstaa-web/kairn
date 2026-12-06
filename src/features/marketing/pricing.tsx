"use client";

import { useId, useState } from "react";
import { planPricing } from "@/features/billing/pricing";
import Link from "next/link";
import { motion } from "motion/react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "@/design-system/components/button";
import type { PlansFile } from "@/content/load";
import { useIntlLocale, useT } from "@/i18n/client";

/** Prix mensuel affiché : en annuel, les mois offerts sont répartis sur l'année. */
/** Équivalent mensuel affiché, en euros entiers (le montant facturé vient de `planPricing`). */
export function displayedMonthly(monthly: number, annual: boolean, freeMonths: number): number {
  return Math.round(
    planPricing({ monthly, setup: 0 }, annual ? "year" : "month", freeMonths)
      .monthlyEquivalentCents / 100,
  );
}

export function recommendPlan(plans: PlansFile["plans"], headcount: number) {
  return (
    plans.find((p) => headcount >= p.headcount.min && headcount <= p.headcount.max) ??
    plans[plans.length - 1]!
  );
}

export function Pricing({
  data,
  planHeading: PlanHeading = "h3",
}: {
  data: PlansFile;
  planHeading?: "h2" | "h3";
}) {
  const t = useT();
  const pt = t.pricing;
  const intl = useIntlLocale();
  const eur = new Intl.NumberFormat(intl, {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  });
  const [annual, setAnnual] = useState(false);
  const [headcount, setHeadcount] = useState(60);
  const sliderId = useId();
  const recommended = recommendPlan(data.plans, headcount);

  return (
    <div>
      <div className="bg-surface-1 shadow-1 flex flex-col gap-8 rounded-[16px] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex-1">
          <label htmlFor={sliderId} className="text-[0.9375rem] font-[600]">
            {pt.headcount}
            {intl.startsWith("fr") ? "\u00a0:" : ":"}{" "}
            <span className="tabular text-accent">{t.common.employees(headcount)}</span>
          </label>
          <input
            id={sliderId}
            type="range"
            min={10}
            max={250}
            step={5}
            value={headcount}
            onChange={(e) => setHeadcount(Number(e.target.value))}
            aria-valuetext={pt.headcountValue(headcount, recommended.name)}
            className="mt-3 w-full max-w-[420px] accent-[var(--accent)]"
          />
        </div>
        <div
          role="radiogroup"
          aria-label={pt.billing}
          className="bg-surface-2 inline-flex self-start rounded-full p-1 sm:self-auto"
        >
          {[
            { v: false, l: pt.monthly },
            { v: true, l: pt.annual(data.annualDiscountMonths) },
          ].map((o) => (
            <button
              key={o.l}
              type="button"
              role="radio"
              aria-checked={annual === o.v}
              onClick={() => setAnnual(o.v)}
              className={cn(
                "relative rounded-full px-4 py-2 text-[0.875rem] font-[560] transition-colors",
                annual === o.v ? "text-accent-fg" : "text-fg-muted hover:text-fg",
              )}
            >
              {annual === o.v ? (
                <motion.span
                  layoutId="billing-pill"
                  className="bg-accent absolute inset-0 rounded-full"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              ) : null}
              <span className="relative">{o.l}</span>
            </button>
          ))}
        </div>
      </div>

      <ul className="mt-8 grid gap-5 lg:grid-cols-3">
        {data.plans.map((p) => {
          const isRec = p.key === recommended.key;
          const price = displayedMonthly(p.monthly, annual, data.annualDiscountMonths);
          return (
            <li
              key={p.key}
              className={cn(
                "relative flex flex-col rounded-[28px] p-7 transition-[box-shadow,background-color,translate] duration-[var(--dur-normal)] ease-[var(--ease-out-expo)] hover:-translate-y-1.5 motion-reduce:hover:translate-y-0",
                isRec
                  ? "bg-surface-1 shadow-[0_0_0_1.5px_var(--accent),var(--shadow-3)]"
                  : "bg-surface-1/60 shadow-1",
              )}
            >
              {isRec ? (
                <span className="bg-accent text-accent-fg absolute -top-3 left-7 rounded-full px-3 py-1 text-[0.8125rem] font-[600]">
                  {pt.recommended}
                </span>
              ) : null}
              <PlanHeading className="text-h3">{p.name}</PlanHeading>
              <p className="text-fg-muted mt-1 text-[0.875rem]">
                {pt.range(p.headcount.min, p.headcount.max)}
              </p>
              <p className="mt-6 flex items-baseline gap-1.5">
                <span className="text-[2.75rem] leading-none font-[680] tracking-[-0.04em]">
                  {eur.format(price)}
                </span>
                <span className="text-fg-muted text-[0.9375rem]">{t.common.perMonthHt}</span>
              </p>
              <p className="text-fg-subtle mt-2 text-[0.8125rem]">
                {annual
                  ? pt.billedYearly(
                      eur.format(
                        planPricing(p, "year", data.annualDiscountMonths).yearlyCents / 100,
                      ),
                    )
                  : ""}
                {pt.setup(eur.format(p.setup))}
              </p>
              <p className="mt-5 text-[0.9375rem]">{p.pitch}</p>
              <ul className="mt-5 grid gap-2.5 text-[0.9375rem]">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2.5">
                    <Check className="text-accent mt-1 size-4 shrink-0" aria-hidden />
                    {f}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-8">
                <Button asChild variant={isRec ? "primary" : "secondary"} className="w-full">
                  <Link href={`/inscription?offre=${p.key}${annual ? "&annuel=1" : ""}`}>
                    {pt.choose(p.name)}
                  </Link>
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-fg-subtle mt-6 text-[0.8125rem]">{pt.footnote}</p>
    </div>
  );
}
