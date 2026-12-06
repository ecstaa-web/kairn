"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { scrollToTop } from "@/features/marketing/smooth-scroll";
import { Menu } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "@/design-system/components/button";
import { Sheet, SheetContent, SheetTrigger } from "@/design-system/components/overlay";
import { Logo } from "@/features/marketing/logo";
import { ThemeToggle } from "@/design-system/components/theme-toggle";
import { LocaleSwitcher } from "@/i18n/locale-switcher";
import { useT } from "@/i18n/client";

/** Navigation : pleine largeur en haut de page, puis compacte (barre de verre flottante) au défilement. */
export function SiteHeader() {
  const [compact, setCompact] = useState(false);
  const pathname = usePathname();
  const t = useT();
  const LINKS = [
    { href: "/#methode", label: t.header.links.method },
    { href: "/secteurs", label: t.header.links.sectors },
    { href: "/offres", label: t.header.links.offers },
    { href: "/blog", label: t.header.links.resources },
  ];
  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 48);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3">
      <nav
        aria-label={t.app.shell.mainNav}
        className={cn(
          "pointer-events-auto flex w-full items-center justify-between gap-4 transition-[max-width,padding,background-color,box-shadow,border-radius] duration-[var(--dur-normal)] ease-[var(--ease-out-expo)]",
          compact
            ? "glass max-w-[880px] rounded-[18px] py-2 pr-2 pl-4"
            : "max-w-[var(--container-wide)] rounded-[0px] px-[var(--gutter)] py-3",
        )}
      >
        <Link
          href="/"
          aria-label={t.common.homeLabel}
          className="rounded-lg"
          onClick={(e) => {
            // Déjà sur l'accueil : remonter en glissant plutôt que recharger.
            if (pathname === "/") {
              e.preventDefault();
              scrollToTop();
            }
          }}
        >
          <Logo />
        </Link>
        <ul className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="text-fg-muted hover:text-fg rounded-lg px-3 py-2 text-[0.9375rem] font-[540] transition-colors"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <LocaleSwitcher className="hidden sm:inline-flex" />
          <ThemeToggle />
          <Link
            href="/connexion"
            className="text-fg-muted hover:text-fg hidden rounded-lg px-3 py-2 text-[0.9375rem] font-[540] sm:block"
          >
            {t.common.login}
          </Link>
          <Button asChild size="sm" magnetic>
            <Link href="/diagnostic">{t.common.diagnosticShort}</Link>
          </Button>
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                aria-label={t.common.openMenu}
              >
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent title={t.common.menu}>
              <ul className="grid gap-1">
                {[...LINKS, { href: "/connexion", label: t.common.login }].map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="hover:bg-surface-2 block rounded-xl px-3 py-3 text-[1.125rem] font-[560]"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="border-border mt-6 border-t pt-4">
                <LocaleSwitcher />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  );
}
