import type { Metadata } from "next";
import { getPlans } from "@/content/load";
import { Pricing } from "@/features/marketing/pricing";
import { getPageTexts } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { p } = await getPageTexts();
  return { title: p.offers.metaTitle, description: p.offers.metaDescription };
}

export default async function OffersPage() {
  const { locale, p } = await getPageTexts();
  const o = p.offers;
  return (
    <>
      <section className="container-k pt-36 pb-24" aria-labelledby="offres-title">
        <h1 id="offres-title" className="text-h1 max-w-[16ch]">
          {o.title}
        </h1>
        <p className="text-lead mt-6 max-w-[38rem]">{o.lead}</p>
        <div className="mt-14">
          <Pricing data={getPlans(locale)} planHeading="h2" />
        </div>
      </section>
      <section className="container-k pb-[var(--space-section)]" aria-labelledby="faq-title">
        <h2 id="faq-title" className="text-h2">
          {o.faqTitle}
        </h2>
        <div className="mt-8 grid max-w-[48rem] gap-2">
          {o.faq.map((f) => (
            <details key={f.q} className="group bg-surface-1 shadow-1 rounded-[16px] px-6 py-5">
              <summary className="cursor-pointer list-none text-[1.0625rem] font-[600] [&::-webkit-details-marker]:hidden">
                <span className="flex items-center justify-between gap-4">
                  {f.q}
                  <span
                    aria-hidden
                    className="text-fg-subtle text-[1.25rem] transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </span>
              </summary>
              <p className="text-fg-muted mt-3 leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
