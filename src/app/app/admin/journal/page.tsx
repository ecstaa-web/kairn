import type { Metadata } from "next";
import Link from "next/link";
import { requirePlatform } from "@/server/auth/platform";
import { listAuditLog } from "@/features/admin/journal";
import { ChainCheck } from "@/features/admin/ui/admin-controls";
import { Card } from "@/design-system/components/card";
import { Input } from "@/design-system/components/form";
import { buttonVariants } from "@/design-system/components/button-variants";
import { checkAuditChainAction } from "../actions";
import { getT } from "@/i18n/server";

export const metadata: Metadata = { title: "Journal d'audit" };

const dateFmt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function meta(m: Record<string, unknown>): string {
  const entries = Object.entries(m);
  if (!entries.length) return "";
  return entries
    .slice(0, 4)
    .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`)
    .join(" · ")
    .slice(0, 140);
}

export default async function JournalPage({
  searchParams,
}: {
  searchParams: Promise<{ action?: string; avant?: string }>;
}) {
  const ctx = await requirePlatform("admin:audit");
  const { action = "", avant } = await searchParams;
  const { rows, nextBefore } = await listAuditLog(ctx, { action, before: avant });
  return (
    <div className="mx-auto grid max-w-[1240px] gap-8">
      <header>
        <h1 className="text-h1">{(await getT()).app.nav.journal}.</h1>
        <p className="text-lead mt-2 max-w-[66ch]">
          Chaque action sensible, horodatée et chaînée à la précédente par un condensat SHA-256. Les
          entrées ne peuvent être ni modifiées ni supprimées par l&apos;application.
        </p>
      </header>
      <Card className="grid gap-4">
        <ChainCheck checkAction={checkAuditChainAction} />
        <form className="flex flex-wrap items-center gap-3">
          <Input
            name="action"
            defaultValue={action}
            placeholder="Filtrer par action (ex. auth., report., user.)"
            aria-label="Filtrer par action"
            className="max-w-[380px]"
          />
          <button className={buttonVariants({ variant: "secondary", size: "sm" })}>Filtrer</button>
        </form>
      </Card>
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[900px] text-[0.875rem]">
          <thead className="text-fg-muted text-left text-[0.8125rem]">
            <tr className="border-border border-b">
              <th className="px-5 py-3 font-[560]">N°</th>
              <th className="px-3 py-3 font-[560]">Date</th>
              <th className="px-3 py-3 font-[560]">Action</th>
              <th className="px-3 py-3 font-[560]">Auteur</th>
              <th className="px-3 py-3 font-[560]">Organisation · cible</th>
              <th className="px-5 py-3 font-[560]">Condensat</th>
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {rows.map((r) => (
              <tr key={r.id} className="align-top">
                <td className="text-fg-subtle px-5 py-2.5 tabular-nums">{r.id}</td>
                <td className="px-3 py-2.5 whitespace-nowrap tabular-nums">
                  {dateFmt.format(r.createdAt)}
                </td>
                <td className="px-3 py-2.5">
                  <span className="font-mono text-[0.8125rem]">{r.action}</span>
                  {meta(r.metadata) ? (
                    <span className="text-fg-subtle block max-w-[46ch] text-[0.75rem] break-all">
                      {meta(r.metadata)}
                    </span>
                  ) : null}
                </td>
                <td className="px-3 py-2.5">{r.actor}</td>
                <td className="text-fg-muted px-3 py-2.5">
                  {[r.organization, r.target].filter(Boolean).join(" · ") || "—"}
                </td>
                <td className="text-fg-subtle px-5 py-2.5 font-mono text-[0.75rem]">{r.hash}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? (
          <p className="text-fg-muted px-5 py-6">Aucune entrée pour ce filtre.</p>
        ) : null}
      </Card>
      {nextBefore ? (
        <Link
          href={`/app/admin/journal?${new URLSearchParams({ ...(action ? { action } : {}), avant: nextBefore })}`}
          className={`${buttonVariants({ variant: "secondary", size: "sm" })} justify-self-start`}
        >
          Entrées plus anciennes
        </Link>
      ) : null}
    </div>
  );
}
