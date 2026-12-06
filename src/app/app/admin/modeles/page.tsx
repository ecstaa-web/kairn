import type { Metadata } from "next";
import { requirePlatform } from "@/server/auth/platform";
import { listTemplates } from "@/features/admin/templates";
import { TemplateEditor } from "@/features/admin/ui/admin-controls";
import { Card } from "@/design-system/components/card";
import { Badge } from "@/design-system/components/status";
import { resetTemplateAction, saveTemplateAction } from "../actions";
import { getT } from "@/i18n/server";

export const metadata: Metadata = { title: "Modèles d'emails" };

export default async function TemplatesPage() {
  const ctx = await requirePlatform("admin:templates");
  const templates = await listTemplates(ctx);
  return (
    <div className="mx-auto grid max-w-[1240px] gap-8">
      <header>
        <h1 className="text-h1">{(await getT()).app.nav.templates}.</h1>
        <p className="text-lead mt-2 max-w-[66ch]">
          Les relances envoyées aux prospects qui ont accepté de recevoir nos emails. Ton sobre, une
          seule idée par message, jamais de fausse urgence.
        </p>
      </header>
      {templates.map((t) => (
        <Card key={t.key} as="article" className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
          <div className="grid content-start gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[1.0625rem] font-[620] tracking-[-0.015em]">{t.label}</h2>
              {t.customized ? <Badge>Personnalisé</Badge> : <Badge>Texte d&apos;origine</Badge>}
            </div>
            <TemplateEditor
              templateKey={t.key}
              initial={{ subject: t.subject, body: t.body }}
              customized={t.customized}
              saveAction={saveTemplateAction}
              resetAction={resetTemplateAction}
            />
          </div>
          <aside
            aria-label={`Aperçu : ${t.label}`}
            className="bg-surface-2/60 grid content-start gap-3 rounded-[14px] p-5"
          >
            <p className="text-fg-subtle text-[0.75rem] font-[560] tracking-wide uppercase">
              Aperçu (valeurs fictives)
            </p>
            <p className="font-[620]">{t.preview.subject}</p>
            <p className="text-fg-muted text-[0.9375rem] leading-relaxed whitespace-pre-line">
              {t.preview.body}
            </p>
            <p className="text-fg-subtle border-border border-t pt-3 text-[0.75rem]">
              Vous recevez ce message car vous avez accepté les emails de Kairn. Se désinscrire.
            </p>
          </aside>
        </Card>
      ))}
    </div>
  );
}
