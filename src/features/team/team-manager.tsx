"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MailPlus, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/design-system/components/button";
import { Field, Input, Select } from "@/design-system/components/form";
import { Card } from "@/design-system/components/card";
import { Badge } from "@/design-system/components/status";
import { useToast } from "@/design-system/components/toast";

type Member = {
  id: string;
  role: string;
  roleLabel: string;
  name: string;
  email: string;
  isSelf: boolean;
};
type Invite = { id: string; email: string; roleLabel: string; expiresAt: string };
type Res = { ok: boolean; error?: string };

const dateFmt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "long",
});

export function TeamManager({
  members,
  invitations,
  canManage,
  invite,
  revoke,
  remove,
}: {
  members: Member[];
  invitations: Invite[];
  canManage: boolean;
  invite: (i: { email: string; role: string }) => Promise<Res>;
  revoke: (id: string) => Promise<Res>;
  remove: (id: string) => Promise<Res>;
}) {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("CLIENT_CONTRIBUTOR");
  const [error, setError] = useState<string | undefined>();
  const [pending, start] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const res = await invite({ email, role });
      if (!res.ok) return setError(res.error);
      setError(undefined);
      toast({
        kind: "success",
        title: "Invitation envoyée",
        description: `${email} a reçu un lien valable sept jours.`,
      });
      setEmail("");
    });
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <Card className="p-0 sm:p-0">
        <h2 className="text-h3 px-6 pt-6">Membres</h2>
        <ul className="mt-4">
          {members.map((m) => (
            <li key={m.id} className="border-border flex items-center gap-4 border-t px-6 py-4">
              <span
                className="bg-surface-3 grid size-9 shrink-0 place-items-center rounded-full text-[0.75rem] font-[650]"
                aria-hidden
              >
                {m.name
                  .split(/\s+/)
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-[560]">
                  {m.name}{" "}
                  {m.isSelf ? <span className="text-fg-subtle font-normal">(vous)</span> : null}
                </p>
                <p className="text-fg-subtle truncate text-[0.8125rem]">{m.email}</p>
              </div>
              <Badge>{m.roleLabel}</Badge>
              {canManage && !m.isSelf ? (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Retirer ${m.name}`}
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      if (!window.confirm(`Retirer ${m.name} de l'organisation ?`)) return;
                      const res = await remove(m.id);
                      toast(
                        res.ok
                          ? { kind: "success", title: `${m.name} a été retiré.` }
                          : { kind: "error", title: res.error ?? "Action impossible." },
                      );
                    })
                  }
                >
                  <Trash2 aria-hidden />
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      </Card>

      {canManage ? (
        <div className="grid content-start gap-5">
          <Card>
            <h2 className="text-h3">Inviter</h2>
            <form onSubmit={submit} className="mt-4 grid gap-4" noValidate>
              <Field label="Email" error={error}>
                {(p) => (
                  <Input
                    {...p}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="prenom.nom@entreprise.fr"
                    required
                    autoComplete="off"
                  />
                )}
              </Field>
              <Field
                label="Rôle"
                hint="Le contributeur répond à l'audit et fait avancer les actions ; le dirigeant gère aussi l'équipe, les rapports et l'abonnement."
              >
                {(p) => (
                  <Select {...p} value={role} onChange={(e) => setRole(e.target.value)}>
                    <option value="CLIENT_CONTRIBUTOR">Contributeur</option>
                    <option value="CLIENT_OWNER">Dirigeant</option>
                  </Select>
                )}
              </Field>
              <Button type="submit" disabled={pending || !email} className="justify-self-start">
                <MailPlus aria-hidden /> Envoyer l&apos;invitation
              </Button>
            </form>
          </Card>
          <Card>
            <h2 className="text-h3">Invitations en attente</h2>
            {invitations.length === 0 ? (
              <p className="text-fg-muted mt-3 text-[0.9375rem]">Aucune invitation en attente.</p>
            ) : (
              <ul className="mt-3 grid gap-1">
                <AnimatePresence initial={false}>
                  {invitations.map((i) => (
                    <motion.li
                      key={i.id}
                      layout
                      exit={{ opacity: 0, height: 0 }}
                      className="flex items-center gap-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[0.9375rem]">{i.email}</p>
                        <p className="text-fg-subtle text-[0.8125rem]">
                          {i.roleLabel} · expire le {dateFmt.format(new Date(i.expiresAt))}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={pending}
                        onClick={() =>
                          start(async () => {
                            const res = await revoke(i.id);
                            if (res.ok) toast({ kind: "info", title: "Invitation révoquée." });
                          })
                        }
                      >
                        <Undo2 aria-hidden /> Révoquer
                      </Button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </Card>
        </div>
      ) : null}
    </div>
  );
}
