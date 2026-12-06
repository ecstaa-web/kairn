import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileSpreadsheet, Search } from "lucide-react";
import { requirePlatform } from "@/server/auth/platform";
import { consentRegister } from "@/features/crm/service";
import { Card } from "@/design-system/components/card";
import { Input } from "@/design-system/components/form";
import { Button } from "@/design-system/components/button";
import { buttonVariants } from "@/design-system/components/button-variants";

export const metadata: Metadata = { title: "Registre des consentements" };

const dt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  dateStyle: "short",
  timeStyle: "short",
});

export default async function ConsentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const ctx = await requirePlatform("crm:manage");
  const { q } = await searchParams;
  const rows = await consentRegister(ctx, q?.slice(0, 254));
  return (
    <div className="mx-auto grid max-w-[1240px] gap-6">
      <Link
        href="/app/crm"
        className="text-fg-muted inline-flex items-center gap-1.5 text-[0.875rem] hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" /> Prospects
      </Link>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-h1">Registre des consentements.</h1>
          <p className="text-lead mt-2 max-w-[62ch]">
            Chaque accord et chaque retrait, horodaté, avec sa finalité, sa version et sa source.
            Rien n&apos;y est jamais modifié : un retrait ajoute une ligne.
          </p>
        </div>
        <a
          href="/api/crm/consentements"
          className={buttonVariants({ variant: "secondary" })}
          download
        >
          <FileSpreadsheet aria-hidden />
          Export CSV
        </a>
      </header>
      <form className="flex max-w-[460px] gap-2" role="search">
        <Input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Filtrer par email"
          aria-label="Filtrer par email"
        />
        <Button type="submit" variant="secondary">
          <Search aria-hidden />
          Filtrer
        </Button>
      </form>
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[760px] text-[0.9375rem]">
          <thead className="text-fg-muted text-left text-[0.8125rem]">
            <tr className="border-border border-b">
              <th className="px-5 py-3 font-[560]">Date</th>
              <th className="px-5 py-3 font-[560]">Personne</th>
              <th className="px-5 py-3 font-[560]">Finalité</th>
              <th className="px-5 py-3 font-[560]">Décision</th>
              <th className="px-5 py-3 font-[560]">Source</th>
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {rows.map((c) => (
              <tr key={c.id}>
                <td className="px-5 py-3 whitespace-nowrap tabular-nums">
                  {dt.format(c.createdAt)}
                </td>
                <td className="px-5 py-3">
                  {c.email ?? "—"}
                  {c.organization ? (
                    <span className="text-fg-subtle block text-[0.8125rem]">
                      {c.organization.name}
                    </span>
                  ) : null}
                </td>
                <td className="px-5 py-3">
                  {c.purpose} <span className="text-fg-subtle">v. {c.version}</span>
                </td>
                <td className={`px-5 py-3 ${c.granted ? "text-ok" : "text-crit"}`}>
                  {c.granted ? "Accordé" : "Retiré"}
                </td>
                <td className="text-fg-muted px-5 py-3">{c.source}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? <p className="text-fg-muted px-5 py-6">Aucune entrée.</p> : null}
      </Card>
    </div>
  );
}
