import type { Metadata } from "next";
import { requireCtx } from "@/server/auth/context";
import { env } from "@/config/env";
import { getTrustSettings } from "@/features/trust/service";
import { TrustSettings } from "@/features/trust/ui/trust-settings";
import { publishTrustAction, rotateTrustAction, saveTrustAction } from "./actions";
import { getT } from "@/i18n/server";

export const metadata: Metadata = { title: "Page de confiance" };

export default async function TrustSettingsPage() {
  const ctx = await requireCtx("trust:manage");
  const { center, evidences } = await getTrustSettings(ctx);
  return (
    <div className="mx-auto grid max-w-[1240px] gap-8">
      <header>
        <h1 className="text-h1">{(await getT()).app.nav.trust}.</h1>
        <p className="text-lead mt-2 max-w-[66ch]">
          Une page publique à envoyer à vos clients, donneurs d&apos;ordre ou assureurs. Vous
          choisissez précisément ce qu&apos;elle montre, et vous pouvez la retirer à tout moment.
        </p>
      </header>
      <TrustSettings
        initial={{
          headline:
            center?.headline ??
            `${ctx.org.name} suit sa conformité et sa cybersécurité avec méthode.`,
          showScore: center?.showScore ?? true,
          showDomains: center?.showDomains ?? true,
          indexable: center?.indexable ?? false,
          evidenceIds: center?.evidenceIds ?? [],
          notes: center?.notes ?? [],
        }}
        published={center?.published ?? false}
        publicUrl={center ? `${env().APP_URL}/trust/${center.slug}` : null}
        evidences={evidences}
        save={saveTrustAction}
        publish={publishTrustAction}
        rotate={rotateTrustAction}
      />
    </div>
  );
}
