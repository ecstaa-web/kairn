import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AppShell } from "@/features/app-shell/app-shell";
import { NAV, PLATFORM_NAV } from "@/features/app-shell/nav";
import { accessibleOrganizations, getCtx, requireUser } from "@/server/auth/context";
import { can, ROLE_LABELS } from "@/server/rbac";
import { logoutAction } from "@/app/(auth)/actions";
import { switchOrgAction } from "./shell-actions";
import { BillingBanner } from "@/features/billing/ui/billing-banner";

export const metadata: Metadata = {
  title: { default: "Cockpit", template: "%s · Kairn" },
  robots: { index: false },
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireUser();
  const [ctx, orgs, store] = await Promise.all([
    getCtx(),
    accessibleOrganizations(session.user),
    cookies(),
  ]);
  const nav = ctx ? NAV.filter((n) => can(ctx.role, n.permission)) : [];
  const platformRole = session.user.platformRole;
  const platformNav = PLATFORM_NAV.filter(
    (n) =>
      can(platformRole, n.permission) &&
      (!n.roles || (platformRole !== null && n.roles.includes(platformRole))),
  );
  const subscription = ctx
    ? await ctx.tdb.subscription.findFirst({ select: { status: true } })
    : null;
  const billingState =
    ctx?.org.status === "SUSPENDED"
      ? "suspended"
      : subscription?.status === "PAST_DUE"
        ? "past_due"
        : null;
  return (
    <AppShell
      user={{ name: session.user.name, email: session.user.email }}
      org={ctx ? { id: ctx.org.id, name: ctx.org.name } : null}
      roleLabel={ctx ? ROLE_LABELS[ctx.role] : null}
      orgs={orgs.map((o) => ({ id: o.id, name: o.name }))}
      nav={nav}
      platformNav={platformNav}
      theme={store.get("kairn_theme")?.value === "light" ? "light" : "dark"}
      switchOrg={switchOrgAction}
      logout={logoutAction}
    >
      {billingState && ctx ? (
        <BillingBanner state={billingState} canManage={can(ctx.role, "billing:manage")} />
      ) : null}
      {children}
    </AppShell>
  );
}
