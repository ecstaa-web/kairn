"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MailX, StickyNote } from "lucide-react";
import { Button } from "@/design-system/components/button";
import { Card } from "@/design-system/components/card";
import { Field, Input, Select, Textarea } from "@/design-system/components/form";
import { Dialog, DialogContent } from "@/design-system/components/overlay";
import { useToast } from "@/design-system/components/toast";
import type { LeadStage } from "@/generated/prisma/enums";
import { STAGE_LABELS, STAGES } from "../sequence";

type Fail = { ok: false; error: string };

/** Commandes de la fiche prospect : étape, note avec date de relance, désinscription. */
export function LeadPanel({
  id,
  stage: initialStage,
  unsubscribed,
  move,
  addNote,
  unsubscribe,
}: {
  id: string;
  stage: LeadStage;
  unsubscribed: boolean;
  move: (id: string, stage: string) => Promise<{ ok: true } | Fail>;
  addNote: (id: string, i: { note: string; followUp: string }) => Promise<{ ok: true } | Fail>;
  unsubscribe: (id: string) => Promise<{ ok: true } | Fail>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [stage, setStage] = useState(initialStage);
  const [note, setNote] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [error, setError] = useState<string>();
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  return (
    <Card className="grid gap-5 p-6">
      <Field label="Étape">
        {(a) => (
          <Select
            {...a}
            value={stage}
            onChange={(e) => {
              const next = e.target.value as LeadStage;
              setStage(next);
              start(async () => {
                const res = await move(id, next);
                if (!res.ok) {
                  setStage(stage);
                  return toast({ kind: "error", title: "Impossible", description: res.error });
                }
                router.refresh();
              });
            }}
          >
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {STAGE_LABELS[s]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const res = await addNote(id, { note, followUp });
            if (!res.ok) return setError(res.error);
            setError(undefined);
            setNote("");
            setFollowUp("");
            router.refresh();
          });
        }}
      >
        <Field label="Ajouter une note" error={error}>
          {(a) => (
            <Textarea
              {...a}
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Appel, besoin exprimé, objection…"
            />
          )}
        </Field>
        <Field label="Prochaine relance (facultatif)">
          {(a) => (
            <Input
              {...a}
              type="date"
              value={followUp}
              onChange={(e) => setFollowUp(e.target.value)}
            />
          )}
        </Field>
        <Button type="submit" variant="secondary" className="justify-self-start" disabled={pending}>
          {pending ? <Loader2 aria-hidden className="animate-spin" /> : <StickyNote aria-hidden />}
          Enregistrer
        </Button>
      </form>
      {!unsubscribed ? (
        <>
          <Button variant="ghost" className="justify-self-start" onClick={() => setConfirm(true)}>
            <MailX aria-hidden />
            Désinscrire de tout email marketing
          </Button>
          <Dialog open={confirm} onOpenChange={setConfirm}>
            <DialogContent
              title="Désinscrire ce prospect ?"
              description="Il ne recevra plus aucun email marketing de Kairn, et un import futur ne pourra pas le réabonner. Ce choix est inscrit au registre des consentements."
            >
              <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setConfirm(false)}>
                  Annuler
                </Button>
                <Button
                  variant="danger"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      const res = await unsubscribe(id);
                      setConfirm(false);
                      if (!res.ok)
                        return toast({
                          kind: "error",
                          title: "Impossible",
                          description: res.error,
                        });
                      toast({ kind: "success", title: "Prospect désinscrit" });
                      router.refresh();
                    })
                  }
                >
                  Désinscrire
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </>
      ) : null}
    </Card>
  );
}
