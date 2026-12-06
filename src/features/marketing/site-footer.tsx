import Link from "next/link";
import { company } from "@/config/company";
import { getT } from "@/i18n/server";
import { Logo } from "@/features/marketing/logo";

export async function SiteFooter() {
  const t = await getT();
  const f = t.footer;
  const COLUMNS = [
    {
      title: f.product,
      links: [
        { href: "/#methode", label: f.method },
        { href: "/offres", label: f.offers },
        { href: "/diagnostic", label: f.diagnostic },
        { href: "/connexion", label: f.clientArea },
      ],
    },
    {
      title: f.sectors,
      links: [
        { href: "/secteurs/btp", label: f.btp },
        { href: "/secteurs/comptabilite", label: f.accounting },
        { href: "/secteurs/industrie", label: f.industry },
        { href: "/secteurs", label: f.allSectors },
      ],
    },
    {
      title: f.resources,
      links: [
        { href: "/blog", label: f.articles },
        { href: "/prescripteurs", label: f.becomePartner },
        { href: "/securite", label: f.security },
        { href: "/accessibilite", label: f.accessibility },
      ],
    },
    {
      title: f.legal,
      links: [
        { href: "/mentions-legales", label: f.legalNotice },
        { href: "/confidentialite", label: f.privacy },
        { href: "/conditions", label: f.terms },
        { href: "/cookies", label: f.cookies },
      ],
    },
  ];
  return (
    <footer className="border-border border-t">
      <div className="container-wide grid gap-12 py-16 md:grid-cols-[1.3fr_repeat(4,1fr)]">
        <div className="max-w-xs">
          <Logo />
          <p className="text-fg-muted mt-4 text-[0.9375rem]">{t.company.baseline}</p>
        </div>
        {COLUMNS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="text-[0.875rem] font-[600]">{c.title}</h2>
            <ul className="mt-3 grid gap-2">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-fg-muted hover:text-fg text-[0.9375rem] transition-colors"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="container-wide text-fg-subtle border-border flex flex-wrap justify-between gap-4 border-t py-6 text-[0.8125rem]">
        <p>
          © {new Date().getFullYear()} {company.legalName} ({f.fictionalCompany}).{" "}
          {t.notices.decisionSupport}
        </p>
        <p>
          {f.regulatory} {t.notices.regulatoryDraft.toLowerCase()}
        </p>
      </div>
    </footer>
  );
}
