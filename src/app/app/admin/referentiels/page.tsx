import type { Metadata } from "next";
import { Download } from "lucide-react";
import { requirePlatform } from "@/server/auth/platform";
import { listReferentialVersions } from "@/features/admin/referentials";
import { PublishButton, ReferentialImport } from "@/features/admin/ui/admin-controls";
import { Card } from "@/design-system/components/card";
import { Badge, StatusPill } from "@/design-system/components/status";
import { buttonVariants } from "@/design-system/components/button-variants";
import { importReferentialAction, publishReferentialAction } from "../actions";
import { getT } from "@/i18n/server";

export const metadata: Metadata = { title: "Référentiels" };

const dateFmt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const DOMAIN: Record<string, string> = {
  einvoicing: "Facturation électronique",
  cyber: "Cyber",
  gdpr: "RGPD",
  nis2: "NIS2",
};

export default async function ReferentialsPage() {
  const ctx = await requirePlatform("admin:referentials");
  const versions = await listReferentialVersions(ctx);
  return (
    <div className="mx-auto grid max-w-[1240px] gap-8">
      <header>
        <h1 className="text-h1">{(await getT()).app.nav.referentials}.</h1>
        <p className="text-lead mt-2 max-w-[66ch]">
          Le socle de questions est versionné. Un audit reste attaché à la version avec laquelle il
          a commencé ; publier une version ne change que les audits qui démarrent ensuite.
        </p>
      </header>

      <Card className="grid gap-3">
        <h2 className="text-[1.0625rem] font-[620] tracking-[-0.015em]">Importer une version</h2>
        <p className="text-fg-muted text-[0.9375rem]">
          Partez d&apos;un export (JSON), modifiez-le, puis importez-le : il est validé question par
          question et enregistré en brouillon. Contenu réglementaire : brouillon, à valider par un
          professionnel avant publication.
        </p>
        <ReferentialImport importAction={importReferentialAction} />
      </Card>

      <section aria-labelledby="versions" className="grid gap-3">
        <h2 id="versions" className="text-h3">
          Versions
        </h2>
        {versions.map((v) => (
          <Card key={v.id} as="article" className="grid gap-4">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <div className="min-w-[220px] flex-1">
                <h3 className="text-[1.0625rem] font-[620]">
                  Version {v.version}
                  <span className="text-fg-subtle ml-2 font-mono text-[0.75rem] font-normal">
                    {v.checksum}
                  </span>
                </h3>
                <p className="text-fg-subtle text-[0.8125rem]">
                  {v.questions} questions · créée le {dateFmt.format(v.createdAt)}
                  {v.publishedAt ? ` · publiée le ${dateFmt.format(v.publishedAt)}` : ""} ·{" "}
                  {v.assessments} audit{v.assessments > 1 ? "s" : ""}
                </p>
              </div>
              {v.current ? (
                <StatusPill health="ok">En vigueur</StatusPill>
              ) : v.publishedAt ? (
                <Badge>Archivée</Badge>
              ) : (
                <StatusPill health="warn">Brouillon</StatusPill>
              )}
              <a
                href={`/api/admin/referentiels/${v.id}`}
                download
                className={buttonVariants({ variant: "ghost", size: "sm" })}
                aria-label={`Exporter la version ${v.version} en JSON`}
              >
                <Download aria-hidden />
                JSON
              </a>
              {!v.publishedAt ? (
                <PublishButton
                  id={v.id}
                  version={v.version}
                  publishAction={publishReferentialAction}
                />
              ) : null}
            </div>
            {v.diff ? (
              <div className="bg-surface-2/60 grid gap-2 rounded-[12px] p-4 text-[0.875rem]">
                <p className="font-[600]">
                  Par rapport à la version en vigueur : {v.diff.added.length} ajoutée
                  {v.diff.added.length > 1 ? "s" : ""}, {v.diff.removed.length} retirée
                  {v.diff.removed.length > 1 ? "s" : ""}, {v.diff.changed.length} modifiée
                  {v.diff.changed.length > 1 ? "s" : ""}.
                </p>
                <ul className="text-fg-muted flex flex-wrap gap-x-5 gap-y-1">
                  {v.diff.domains.map((d) => (
                    <li key={d.domain}>
                      {DOMAIN[d.domain] ?? d.domain} : {d.before} → {d.after}
                    </li>
                  ))}
                </ul>
                {[...v.diff.removed.map((id) => `− ${id}`), ...v.diff.added.map((id) => `+ ${id}`)]
                  .length ? (
                  <p className="text-fg-subtle font-mono text-[0.75rem] break-all">
                    {[
                      ...v.diff.removed.map((id) => `− ${id}`),
                      ...v.diff.added.map((id) => `+ ${id}`),
                      ...v.diff.changed.map((id) => `~ ${id}`),
                    ]
                      .slice(0, 30)
                      .join("  ")}
                  </p>
                ) : null}
              </div>
            ) : null}
          </Card>
        ))}
      </section>
    </div>
  );
}
