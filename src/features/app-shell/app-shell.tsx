"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { motion } from "motion/react";
import { DropdownMenu } from "radix-ui";
import {
  Building2,
  Check,
  ChevronsUpDown,
  ClipboardCheck,
  FileText,
  FolderLock,
  Gauge,
  ListChecks,
  LogOut,
  Menu,
  Moon,
  Sun,
  Users,
  Volume2,
  VolumeX,
  Waves,
  CreditCard,
  Handshake,
  Briefcase,
  LineChart,
  Contact,
  Library,
  Mail,
  ScrollText,
  UserCog,
  BadgeCheck,
} from "lucide-react";
import { useTheme } from "@/design-system/components/theme-toggle";
import { Logo } from "@/features/marketing/logo";
import { Sheet, SheetContent, SheetTrigger } from "@/design-system/components/overlay";
import { useMotionPreference } from "@/design-system/motion/preference";
import { spring } from "@/design-system/motion/tokens";
import { cn } from "@/lib/cn";
import type { NavItem, NavKey } from "./nav";
import { useT } from "@/i18n/client";
import { LocaleSwitcher } from "@/i18n/locale-switcher";

const ICONS: Record<NavKey, typeof Gauge> = {
  cockpit: Gauge,
  audit: ClipboardCheck,
  plan: ListChecks,
  evidence: FolderLock,
  reports: FileText,
  team: Users,
  billing: CreditCard,
  partner: Handshake,
  portfolio: Briefcase,
  metrics: LineChart,
  crm: Contact,
  referentials: Library,
  templates: Mail,
  journal: ScrollText,
  users: UserCog,
  trust: BadgeCheck,
};

export type ShellOrg = { id: string; name: string };

type Props = {
  user: { name: string; email: string };
  org: ShellOrg | null;
  roleLabel: string | null;
  orgs: ShellOrg[];
  nav: NavItem[];
  platformNav?: NavItem[];
  theme: "dark" | "light";
  switchOrg: (id: string) => Promise<{ ok: boolean }>;
  logout: () => Promise<void>;
  children: React.ReactNode;
};

function isActive(pathname: string, href: string) {
  return href === "/app" || href === "/app/admin"
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

/** Navigation complète : espaces de l'organisation puis espaces Kairn (rôle plateforme). */
function Navigation({
  nav,
  platformNav,
  onNavigate,
  suffix,
}: {
  nav: NavItem[];
  platformNav?: NavItem[];
  onNavigate?: () => void;
  suffix: string;
}) {
  return (
    <div className="flex flex-col gap-5">
      {nav.length > 0 ? (
        <NavLinks nav={nav} layoutId={`nav-pill${suffix}`} onNavigate={onNavigate} />
      ) : null}
      {platformNav && platformNav.length > 0 ? (
        <div>
          <p className="text-fg-subtle px-3 pb-1.5 text-[0.75rem] font-[600] tracking-wide uppercase">
            Kairn
          </p>
          <NavLinks nav={platformNav} layoutId={`nav-pill${suffix}`} onNavigate={onNavigate} />
        </div>
      ) : null}
    </div>
  );
}

function NavLinks({
  nav,
  onNavigate,
  layoutId,
}: {
  nav: NavItem[];
  onNavigate?: () => void;
  layoutId: string;
}) {
  const pathname = usePathname();
  const labels = useT().app.nav;
  return (
    <ul className="flex flex-col gap-0.5">
      {nav.map((item) => {
        const Icon = ICONS[item.key];
        const active = isActive(pathname, item.href);
        return (
          <li key={item.key}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex h-10 items-center gap-3 rounded-[10px] px-3 text-[0.9375rem] font-[540] transition-colors",
                active ? "text-fg" : "text-fg-muted hover:text-fg hover:bg-surface-2/60",
              )}
            >
              {active ? (
                <motion.span
                  layoutId={layoutId}
                  transition={spring.snappy}
                  className="bg-surface-2 shadow-1 absolute inset-0 rounded-[10px]"
                  aria-hidden
                />
              ) : null}
              <Icon className={cn("relative size-[18px]", active && "text-accent")} aria-hidden />
              <span className="relative">{labels[item.key] ?? item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function OrgSwitcher({
  org,
  orgs,
  roleLabel,
  switchOrg,
}: Pick<Props, "org" | "orgs" | "roleLabel" | "switchOrg">) {
  const router = useRouter();
  const [pending, start] = useTransition();
  if (!org) return null;
  const many = orgs.length > 1;
  const label = (
    <>
      <span className="bg-accent-soft text-accent grid size-8 shrink-0 place-items-center rounded-[9px]">
        <Building2 className="size-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate text-[0.875rem] font-[600]">{org.name}</span>
        {roleLabel ? (
          <span className="text-fg-subtle block text-[0.75rem]">{roleLabel}</span>
        ) : null}
      </span>
    </>
  );
  if (!many) return <div className="flex items-center gap-2.5 px-2 py-1.5">{label}</div>;
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        className="hover:bg-surface-2 flex w-full items-center gap-2.5 rounded-[12px] px-2 py-1.5 aria-busy:opacity-60"
        aria-busy={pending}
        aria-label={`Organisation active : ${org.name}. Changer d'organisation`}
      >
        {label}
        <ChevronsUpDown className="text-fg-subtle size-4" aria-hidden />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={6}
          className="bg-surface-1 shadow-3 z-50 max-h-[60vh] w-[260px] overflow-auto rounded-[14px] p-1.5 data-[state=open]:animate-[fade-in_var(--dur-fast)_var(--ease-out-expo)]"
        >
          <DropdownMenu.Label className="text-fg-subtle px-2.5 py-1.5 text-[0.75rem]">
            Organisations
          </DropdownMenu.Label>
          {orgs.map((o) => (
            <DropdownMenu.Item
              key={o.id}
              onSelect={() =>
                start(async () => {
                  if (o.id === org.id) return;
                  const res = await switchOrg(o.id);
                  if (res.ok) router.refresh();
                })
              }
              className="data-[highlighted]:bg-surface-2 flex cursor-default items-center gap-2 rounded-[9px] px-2.5 py-2 text-[0.875rem] outline-none"
            >
              <span className="flex-1 truncate">{o.name}</span>
              {o.id === org.id ? (
                <Check className="text-accent size-4" aria-label="active" />
              ) : null}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function UserMenu({ user, theme: initialTheme, logout }: Pick<Props, "user" | "theme" | "logout">) {
  const { preference, setPreference, soundEnabled, setSoundEnabled } = useMotionPreference();
  const theme = useTheme(initialTheme);
  const t = useT().app.shell;
  const initials = user.name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    document.cookie = `kairn_theme=${next}; path=/; max-age=31536000; samesite=lax`;
  };
  const item =
    "data-[highlighted]:bg-surface-2 flex cursor-default items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-[0.875rem] outline-none";
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="hover:bg-surface-2 flex w-full items-center gap-2.5 rounded-[12px] px-2 py-1.5 text-left">
        <span
          className="bg-surface-3 grid size-8 shrink-0 place-items-center rounded-full text-[0.75rem] font-[650]"
          aria-hidden
        >
          {initials}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.875rem] font-[560]">{user.name}</span>
          <span className="text-fg-subtle block truncate text-[0.75rem]">{user.email}</span>
        </span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side="top"
          align="start"
          sideOffset={8}
          className="bg-surface-1 shadow-3 z-50 w-[248px] rounded-[14px] p-1.5 data-[state=open]:animate-[fade-in_var(--dur-fast)_var(--ease-out-expo)]"
        >
          <DropdownMenu.Item
            className={item}
            onSelect={(e) => {
              e.preventDefault();
              toggleTheme();
            }}
          >
            {theme === "dark" ? (
              <Sun className="size-4" aria-hidden />
            ) : (
              <Moon className="size-4" aria-hidden />
            )}
            {theme === "dark" ? t.lightTheme : t.darkTheme}
          </DropdownMenu.Item>
          <DropdownMenu.CheckboxItem
            className={item}
            checked={preference === "reduced"}
            onSelect={(e) => e.preventDefault()}
            onCheckedChange={(v) => setPreference(v ? "reduced" : "auto")}
          >
            <Waves className="size-4" aria-hidden />
            <span className="flex-1">{t.reduceMotion}</span>
            <DropdownMenu.ItemIndicator>
              <Check className="text-accent size-4" aria-hidden />
            </DropdownMenu.ItemIndicator>
          </DropdownMenu.CheckboxItem>
          <DropdownMenu.CheckboxItem
            className={item}
            checked={soundEnabled}
            onSelect={(e) => e.preventDefault()}
            onCheckedChange={(v) => setSoundEnabled(Boolean(v))}
          >
            {soundEnabled ? (
              <Volume2 className="size-4" aria-hidden />
            ) : (
              <VolumeX className="size-4" aria-hidden />
            )}
            <span className="flex-1">{t.sounds}</span>
            <DropdownMenu.ItemIndicator>
              <Check className="text-accent size-4" aria-hidden />
            </DropdownMenu.ItemIndicator>
          </DropdownMenu.CheckboxItem>
          <DropdownMenu.Separator className="bg-border my-1.5 h-px" />
          {/* Appel direct de l'action serveur : un formulaire dans le menu serait démonté à sa fermeture. */}
          <DropdownMenu.Item className={item} onSelect={() => void logout()}>
            <LogOut className="size-4" aria-hidden />
            {t.logout}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/** Coquille de l'application : barre latérale (grand écran) ou barre supérieure et panneau (mobile). */
export function AppShell(props: Props) {
  const { nav, platformNav, children } = props;
  const [open, setOpen] = useState(false);
  const t = useT();
  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="border-border bg-bg-raised sticky top-0 hidden h-svh flex-col gap-6 border-r px-3 py-5 lg:flex">
        <Link href="/app" className="px-3" aria-label={t.app.shell.cockpitLabel}>
          <Logo />
        </Link>
        <OrgSwitcher {...props} />
        <nav aria-label={t.app.shell.mainNav} className="flex-1 overflow-y-auto">
          <Navigation nav={nav} platformNav={platformNav} suffix="" />
        </nav>
        <LocaleSwitcher className="mx-1 self-start" />
        <UserMenu {...props} />
      </aside>

      <header className="border-border bg-bg/80 sticky top-0 z-40 flex h-14 items-center gap-3 border-b px-4 backdrop-blur-xl lg:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            className="hover:bg-surface-2 -ml-1.5 grid size-10 place-items-center rounded-[10px]"
            aria-label={t.common.openMenu}
          >
            <Menu className="size-5" aria-hidden />
          </SheetTrigger>
          <SheetContent title={t.common.menu} side="left">
            <div className="flex h-full flex-col gap-6">
              <OrgSwitcher {...props} />
              <nav aria-label={t.app.shell.mainNav}>
                <Navigation
                  nav={nav}
                  platformNav={platformNav}
                  suffix="-mobile"
                  onNavigate={() => setOpen(false)}
                />
              </nav>
              <div className="mt-auto">
                <UserMenu {...props} />
              </div>
            </div>
          </SheetContent>
        </Sheet>
        <Link href="/app" aria-label={t.app.shell.cockpitLabel}>
          <Logo />
        </Link>
        <LocaleSwitcher className="ml-auto" />
        {props.org ? (
          <span className="text-fg-muted truncate text-[0.8125rem]">{props.org.name}</span>
        ) : null}
      </header>

      <main id="contenu" className="min-w-0 px-4 pt-6 pb-16 sm:px-8 lg:px-10 lg:pt-10">
        {children}
      </main>
    </div>
  );
}
