import { Suspense } from "react";
import type { Metadata } from "next";
import { getDiagnostic, getPlans, getSectors, getStats } from "@/content/load";
import { Hero } from "@/features/marketing/scenes/hero";
import { Problem } from "@/features/marketing/scenes/problem";
import { Method } from "@/features/marketing/scenes/method";
import { ScoreScene } from "@/features/marketing/scenes/score";
import { Product } from "@/features/marketing/scenes/product";
import { Proof } from "@/features/marketing/scenes/proof";
import { Offers } from "@/features/marketing/scenes/offers";
import { DiagnosticTeaser } from "@/features/marketing/scenes/diagnostic-teaser";
import { FinalCall } from "@/features/marketing/scenes/final";
import { company } from "@/config/company";

export const metadata: Metadata = {
  title: { absolute: `${company.productName} · ${company.baseline}` },
  description: company.promise,
};

export default function HomePage() {
  const diagnostic = getDiagnostic();
  return (
    // Chaque scène est une frontière Suspense : React hydrate scène par scène et rend la main
    // au navigateur entre deux (hydratation sélective), au lieu d'une longue tâche unique.
    <>
      <Suspense>
        <Hero />
      </Suspense>
      <Suspense>
        <Problem stats={getStats()} />
      </Suspense>
      <Suspense>
        <Method />
      </Suspense>
      <Suspense>
        <ScoreScene />
      </Suspense>
      <Suspense>
        <Product />
      </Suspense>
      <Suspense>
        <Proof sectors={getSectors()} />
      </Suspense>
      <Suspense>
        <Offers plans={getPlans()} />
      </Suspense>
      <Suspense>
        <DiagnosticTeaser
          sample={diagnostic.questions[0]!.text}
          total={diagnostic.questions.length}
        />
      </Suspense>
      <Suspense>
        <FinalCall />
      </Suspense>
    </>
  );
}
