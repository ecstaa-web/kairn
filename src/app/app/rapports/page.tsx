import type { Metadata } from "next";
import { requireCtx } from "@/server/auth/context";
import { allowed } from "@/server/auth/guard";
import { listReports } from "@/features/reports/data";
import { listShareLinks } from "@/features/reports/share";
import { ReportsCenter } from "@/features/reports/ui/reports-center";
import { Disclaimer } from "@/design-system/components/disclaimer";
import { createShareAction, generateReportAction, revokeShareAction } from "./actions";
import { getT } from "@/i18n/server";

export const metadata: Metadata = { title: "Rapports" };

export default async function ReportsPage() {
  const ctx = await requireCtx("reports:read");
  const [reports, links, members] = await Promise.all([
    listReports(ctx),
    listShareLinks(ctx),
    ctx.tdb.membership.findMany({ include: { user: { select: { id: true, name: true } } } }),
  ]);
  const names = new Map(members.map((m) => [m.user.id, m.user.name]));
  const byId = new Map(reports.map((r) => [r.id, r]));
  return (
    <div className="mx-auto max-w-[1240px]">
      <header className="mb-8">
        <h1 className="text-h1">{(await getT()).app.nav.reports}.</h1>
        <p className="text-lead mt-2">
          Une photographie datée de votre conformité, à transmettre à la direction, à un client ou à
          un assureur.
        </p>
      </header>
      <ReportsCenter
        reports={reports.map((r) => ({
          id: r.id,
          kind: r.kind,
          createdAt: r.createdAt.toISOString(),
          author: names.get(r.createdById) ?? "Ancien membre",
        }))}
        links={links
          .filter((l) => byId.has(l.targetId))
          .map((l) => ({
            id: l.id,
            reportId: l.targetId,
            kind: byId.get(l.targetId)!.kind,
            reportDate: byId.get(l.targetId)!.createdAt.toISOString(),
            expiresAt: l.expiresAt.toISOString(),
            views: l.viewCount,
          }))}
        canGenerate={allowed(ctx, "reports:generate")}
        canShare={allowed(ctx, "reports:share")}
        generate={generateReportAction}
        share={createShareAction}
        revoke={revokeShareAction}
      />
      <div className="mt-10 space-y-1.5">
        <Disclaimer kind="decisionSupport" />
        <Disclaimer kind="regulatoryDraft" />
      </div>
    </div>
  );
}
