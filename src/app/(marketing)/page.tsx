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
import { Gallery } from "@/features/marketing/scenes/gallery";
import { Manifesto, TopicsMarquee } from "@/features/marketing/scenes/interludes";
import { getLocale, getT } from "@/i18n/server";
import { company } from "@/config/company";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: { absolute: `${company.productName} · ${t.company.baseline}` },
    description: t.company.promise,
  };
}

export default async function HomePage() {
  const locale = await getLocale();
  const diagnostic = getDiagnostic(locale);
  return (
    // Chaque scène est une frontière Suspense : React hydrate scène par scène et rend la main
    // au navigateur entre deux (hydratation sélective), au lieu d'une longue tâche unique.
    <>
      <Suspense>
        <Hero />
      </Suspense>
      <TopicsMarquee />
      <Suspense>
        <Problem stats={getStats(locale)} />
      </Suspense>
      <Manifesto />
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
        <Gallery />
      </Suspense>
      <Suspense>
        <Proof sectors={getSectors(locale)} />
      </Suspense>
      <Suspense>
        <Offers plans={getPlans(locale)} />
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
