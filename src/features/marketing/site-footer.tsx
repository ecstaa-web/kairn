import Link from "next/link";
import { company, legalNotices } from "@/config/company";
import { Logo } from "@/features/marketing/logo";

const COLUMNS = [
  {
    title: "Produit",
    links: [
      { href: "/#methode", label: "Méthode" },
      { href: "/offres", label: "Offres" },
      { href: "/diagnostic", label: "Diagnostic gratuit" },
      { href: "/connexion", label: "Espace client" },
    ],
  },
  {
    title: "Secteurs",
    links: [
      { href: "/secteurs/btp", label: "BTP" },
      { href: "/secteurs/comptabilite", label: "Cabinets comptables" },
      { href: "/secteurs/industrie", label: "Industrie" },
      { href: "/secteurs", label: "Tous les secteurs" },
    ],
  },
  {
    title: "Ressources",
    links: [
      { href: "/blog", label: "Articles" },
      { href: "/prescripteurs", label: "Devenir prescripteur" },
      { href: "/securite", label: "Sécurité" },
      { href: "/accessibilite", label: "Accessibilité" },
    ],
  },
  {
    title: "Légal",
    links: [
      { href: "/mentions-legales", label: "Mentions légales" },
      { href: "/confidentialite", label: "Confidentialité" },
      { href: "/conditions", label: "Conditions générales" },
      { href: "/cookies", label: "Cookies" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-border border-t">
      <div className="container-wide grid gap-12 py-16 md:grid-cols-[1.3fr_repeat(4,1fr)]">
        <div className="max-w-xs">
          <Logo />
          <p className="text-fg-muted mt-4 text-[0.9375rem]">{company.baseline}</p>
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
          © {new Date().getFullYear()} {company.legalName} (société fictive).{" "}
          {legalNotices.decisionSupport}
        </p>
        <p>Contenus réglementaires : {legalNotices.regulatoryDraft.toLowerCase()}</p>
      </div>
    </footer>
  );
}
