import type { Metadata } from "next";
import { Search, ShieldCheck } from "lucide-react";
import { requirePlatform } from "@/server/auth/platform";
import { listUsers } from "@/features/admin/users";
import { UserActions } from "@/features/admin/ui/admin-controls";
import { Card } from "@/design-system/components/card";
import { Input } from "@/design-system/components/form";
import { Badge, StatusPill } from "@/design-system/components/status";
import { ROLE_LABELS } from "@/server/rbac";
import { revokeSessionsAction, unlockUserAction } from "../actions";
import { getT } from "@/i18n/server";

export const metadata: Metadata = { title: "Comptes" };

const dateFmt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const ctx = await requirePlatform("admin:users");
  const { q = "" } = await searchParams;
  const users = await listUsers(ctx, q);
  return (
    <div className="mx-auto grid max-w-[1240px] gap-8">
      <header>
        <h1 className="text-h1">{(await getT()).app.nav.users}.</h1>
        <p className="text-lead mt-2 max-w-[66ch]">
          Rôles, double authentification et sessions. Aucun mot de passe ni secret n&apos;est
          affichable ici, par construction.
        </p>
      </header>
      <form role="search" className="relative max-w-[420px]">
        <Search
          aria-hidden
          className="text-fg-subtle absolute top-1/2 left-3 size-4 -translate-y-1/2"
        />
        <Input
          name="q"
          defaultValue={q}
          placeholder="Nom ou email"
          aria-label="Rechercher un compte"
          className="pl-9"
        />
      </form>
      <Card className="relative overflow-x-auto p-0">
        <table className="w-full min-w-[820px] text-[0.9375rem]">
          <thead className="text-fg-muted text-left text-[0.8125rem]">
            <tr className="border-border border-b">
              <th className="px-5 py-3 font-[560]">Compte</th>
              <th className="px-3 py-3 font-[560]">Rôles</th>
              <th className="px-3 py-3 font-[560]">Sécurité</th>
              <th className="px-3 py-3 font-[560]">Dernière activité</th>
              <th className="px-5 py-3 text-right font-[560]">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-5 py-3">
                  <p className="font-[580]">
                    {u.name}
                    {u.self ? <span className="text-fg-subtle font-normal"> (vous)</span> : null}
                  </p>
                  <p className="text-fg-subtle text-[0.8125rem]">{u.email}</p>
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {u.platformRole ? <Badge>{ROLE_LABELS[u.platformRole]}</Badge> : null}
                    {u.memberships.map((m) => (
                      <Badge key={m.organization}>
                        {ROLE_LABELS[m.role]} · {m.organization}
                      </Badge>
                    ))}
                  </div>
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {u.mfa ? (
                      <span className="text-fg-muted inline-flex items-center gap-1 text-[0.8125rem]">
                        <ShieldCheck aria-hidden className="text-ok size-4" />
                        2FA active
                      </span>
                    ) : (
                      <span className="text-fg-subtle text-[0.8125rem]">Sans 2FA</span>
                    )}
                    {u.locked ? <StatusPill health="crit">Verrouillé</StatusPill> : null}
                  </div>
                </td>
                <td className="text-fg-muted px-3 py-3 text-[0.8125rem]">
                  {u.lastSeenAt ? dateFmt.format(u.lastSeenAt) : "—"}
                  {u.activeSessions
                    ? ` · ${u.activeSessions} session${u.activeSessions > 1 ? "s" : ""}`
                    : ""}
                </td>
                <td className="px-5 py-3">
                  <UserActions
                    id={u.id}
                    email={u.email}
                    locked={u.locked}
                    self={u.self}
                    sessions={u.activeSessions}
                    unlockAction={unlockUserAction}
                    revokeAction={revokeSessionsAction}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 ? (
          <p className="text-fg-muted px-5 py-6 text-[0.9375rem]">Aucun compte ne correspond.</p>
        ) : null}
      </Card>
    </div>
  );
}
