import type { Metadata } from "next";
import { requireCtx } from "@/server/auth/context";
import { allowed } from "@/server/auth/guard";
import { listTeam } from "@/features/team/service";
import { TeamManager } from "@/features/team/team-manager";
import { ROLE_LABELS } from "@/server/rbac";
import { getSharing } from "@/features/referral/service";
import { SharingCard } from "@/features/referral/ui/sharing-card";
import {
  inviteAction,
  removeMemberAction,
  revokeInvitationAction,
  setSharingAction,
} from "./actions";
import { getT } from "@/i18n/server";

export const metadata: Metadata = { title: "Équipe" };

export default async function TeamPage() {
  const ctx = await requireCtx("members:read");
  const [{ members, invitations }, sharing] = await Promise.all([listTeam(ctx), getSharing(ctx)]);
  return (
    <div className="mx-auto max-w-[1240px]">
      <header className="mb-8">
        <h1 className="text-h1">{(await getT()).app.nav.team}.</h1>
        <p className="text-lead mt-2">
          Les personnes qui font avancer la conformité de {ctx.org.name}.
        </p>
      </header>
      <TeamManager
        members={members.map((m) => ({
          id: m.id,
          role: m.role,
          roleLabel: ROLE_LABELS[m.role],
          name: m.user.name,
          email: m.user.email,
          isSelf: m.userId === ctx.user.id,
        }))}
        invitations={invitations.map((i) => ({
          id: i.id,
          email: i.email,
          roleLabel: ROLE_LABELS[i.role],
          expiresAt: i.expiresAt.toISOString(),
        }))}
        canManage={allowed(ctx, "members:manage")}
        invite={inviteAction}
        revoke={revokeInvitationAction}
        remove={removeMemberAction}
      />
      {sharing ? (
        <section aria-labelledby="partage-titre" className="mt-8">
          <SharingCard
            firmName={sharing.firmName}
            grantedAt={sharing.grantedAt?.toISOString() ?? null}
            canManage={allowed(ctx, "sharing:manage")}
            update={setSharingAction}
          />
        </section>
      ) : null}
    </div>
  );
}
