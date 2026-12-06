import type { Metadata } from "next";
import Link from "next/link";
import { ScrollText } from "lucide-react";
import { requirePlatform } from "@/server/auth/platform";
import { getPipeline } from "@/features/crm/service";
import { PipelineBoard } from "@/features/crm/ui/pipeline-board";
import { buttonVariants } from "@/design-system/components/button-variants";
import { importLeadsAction, moveLeadAction } from "./actions";
import { getT } from "@/i18n/server";

export const metadata: Metadata = { title: "Prospects" };

export default async function CrmPage() {
  const ctx = await requirePlatform("crm:manage");
  const columns = await getPipeline(ctx);
  const leads = columns.flatMap((c) => c.leads);
  const won = columns.find((c) => c.stage === "WON")!.leads.length;
  const closed = won + columns.find((c) => c.stage === "LOST")!.leads.length;
  return (
    <div className="mx-auto grid max-w-[1640px] gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-h1">{(await getT()).app.nav.crm}.</h1>
          <p className="text-lead mt-2 max-w-[62ch]">
            {leads.length} prospect{leads.length > 1 ? "s" : ""} · taux de transformation{" "}
            {closed ? Math.round((won / closed) * 100) : 0} % sur les dossiers clos. Glissez une
            carte pour changer d&apos;étape.
          </p>
        </div>
        <Link href="/app/crm/consentements" className={buttonVariants({ variant: "ghost" })}>
          <ScrollText aria-hidden />
          Registre des consentements
        </Link>
      </header>
      <PipelineBoard
        leads={leads.map((l) => ({
          id: l.id,
          email: l.email,
          name: l.name,
          company: l.company,
          headcount: l.headcount,
          stage: l.stage,
          source: l.source,
          marketingOptIn: l.marketingOptIn,
          unsubscribed: l.unsubscribedAt !== null,
          score: l.diagnostics[0]?.score ?? null,
          prescriberCode: l.prescriberCode,
          nextFollowUpAt: l.nextFollowUpAt?.toISOString() ?? null,
        }))}
        move={moveLeadAction}
        importLeads={importLeadsAction}
      />
    </div>
  );
}
