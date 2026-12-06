"use client";

import { useState, useTransition } from "react";
import { Handshake } from "lucide-react";
import { Card } from "@/design-system/components/card";
import { Switch } from "@/design-system/components/form";
import { useToast } from "@/design-system/components/toast";

const dateFmt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** Consentement du dirigeant au partage de son score avec le cabinet qui l'a recommandé. */
export function SharingCard({
  firmName,
  grantedAt,
  canManage,
  update,
}: {
  firmName: string;
  grantedAt: string | null;
  canManage: boolean;
  update: (granted: boolean) => Promise<{ ok: true } | { ok: false; error: string }>;
}) {
  const { toast } = useToast();
  const [granted, setGranted] = useState(grantedAt !== null);
  const [pending, start] = useTransition();
  return (
    <Card className="flex flex-col gap-4 p-6 sm:flex-row sm:items-start">
      <span className="bg-accent-soft text-accent grid size-11 shrink-0 place-items-center rounded-[12px]">
        <Handshake aria-hidden className="size-5" />
      </span>
      <div className="flex-1">
        <h2 id="partage-titre" className="text-[1.0625rem] font-[640]">
          Partage avec {firmName}
        </h2>
        <p className="text-fg-muted mt-1 max-w-[62ch] text-[0.9375rem]">
          Votre cabinet vous a recommandé Kairn. Il ne voit rien de votre conformité, sauf si vous
          l&apos;autorisez : il verra alors votre score global et par domaine, jamais vos réponses,
          preuves ni rapports. Vous pouvez retirer cet accord à tout moment.
        </p>
        {grantedAt && granted ? (
          <p className="text-fg-subtle mt-2 text-[0.8125rem]">
            Autorisé depuis le {dateFmt.format(new Date(grantedAt))}.
          </p>
        ) : null}
      </div>
      <Switch
        checked={granted}
        aria-label={`Partager mon score avec ${firmName}`}
        onCheckedChange={(v) => {
          if (!canManage || pending) return;
          setGranted(v);
          start(async () => {
            const res = await update(v);
            if (!res.ok) {
              setGranted(!v);
              return toast({
                kind: "error",
                title: "Modification impossible",
                description: res.error,
              });
            }
            toast({
              kind: "success",
              title: v ? "Score partagé" : "Partage retiré",
              description: v
                ? `${firmName} voit désormais votre score.`
                : `${firmName} ne voit plus votre score.`,
            });
          });
        }}
      />
    </Card>
  );
}
