"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { FileUp, Loader2, MailX, Search } from "lucide-react";
import { Button } from "@/design-system/components/button";
import { Input } from "@/design-system/components/form";
import { Dialog, DialogContent } from "@/design-system/components/overlay";
import { useToast } from "@/design-system/components/toast";
import { cn } from "@/lib/cn";
import type { LeadStage } from "@/generated/prisma/enums";
import { STAGE_LABELS, STAGES } from "../sequence";

export type PipelineLead = {
  id: string;
  email: string;
  name: string | null;
  company: string | null;
  headcount: number | null;
  stage: LeadStage;
  source: string;
  marketingOptIn: boolean;
  unsubscribed: boolean;
  score: number | null;
  prescriberCode: string | null;
  nextFollowUpAt: string | null;
};

type Fail = { ok: false; error: string };
type ImportResult =
  { ok: true; created: number; updated: number; errors: { line: number; reason: string }[] } | Fail;

const dateFmt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "short",
});

function LeadCard({ lead, dragging }: { lead: PipelineLead; dragging?: boolean }) {
  const overdue = lead.nextFollowUpAt && new Date(lead.nextFollowUpAt) < new Date();
  return (
    <div
      className={cn(
        "bg-surface-1 shadow-1 rounded-[14px] p-3.5",
        dragging && "shadow-3 ring-accent rotate-[1.5deg] ring-1",
      )}
    >
      <p className="truncate text-[0.9375rem] font-[600]">
        {lead.company ?? lead.name ?? lead.email}
      </p>
      <p className="text-fg-subtle truncate text-[0.8125rem]">{lead.name ?? lead.email}</p>
      <div className="text-fg-subtle mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.75rem]">
        {lead.score !== null ? (
          <span className="text-fg font-[600]">Diagnostic {lead.score}/100</span>
        ) : null}
        {lead.headcount ? <span>{lead.headcount} sal.</span> : null}
        {lead.prescriberCode ? <span>via {lead.prescriberCode}</span> : null}
        {lead.unsubscribed ? (
          <span className="text-crit inline-flex items-center gap-1">
            <MailX aria-hidden className="size-3" /> désinscrit
          </span>
        ) : lead.marketingOptIn ? (
          <span className="text-ok">emails acceptés</span>
        ) : null}
        {lead.nextFollowUpAt ? (
          <span className={cn(overdue && "text-warn font-[600]")}>
            relance {dateFmt.format(new Date(lead.nextFollowUpAt))}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function DraggableLead({
  lead,
  onMove,
}: {
  lead: PipelineLead;
  onMove: (l: PipelineLead, s: LeadStage) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: lead.id });
  return (
    <li ref={setNodeRef} className={cn("group relative", isDragging && "opacity-30")}>
      <div
        {...attributes}
        {...listeners}
        aria-roledescription="carte déplaçable"
        aria-label={`${lead.company ?? lead.email}, ${STAGE_LABELS[lead.stage]}`}
        className="rounded-[14px] outline-offset-2 focus-visible:outline-2"
      >
        <LeadCard lead={lead} />
      </div>
      <div className="mt-1.5 flex items-center gap-2 px-1">
        <Link
          href={`/app/crm/${lead.id}`}
          className="text-accent text-[0.8125rem] font-[560] hover:underline"
        >
          Ouvrir
        </Link>
        <label className="sr-only" htmlFor={`stage-${lead.id}`}>
          Étape de {lead.company ?? lead.email}
        </label>
        <select
          id={`stage-${lead.id}`}
          value={lead.stage}
          onChange={(e) => onMove(lead, e.target.value as LeadStage)}
          className="text-fg-muted ml-auto rounded-[8px] bg-transparent text-[0.75rem] opacity-70 group-hover:opacity-100 focus:opacity-100"
        >
          {STAGES.map((s) => (
            <option key={s} value={s}>
              {STAGE_LABELS[s]}
            </option>
          ))}
        </select>
      </div>
    </li>
  );
}

function StageColumn({
  stage,
  count,
  children,
}: {
  stage: LeadStage;
  count: number;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `col-${stage}` });
  return (
    <section
      aria-label={`${STAGE_LABELS[stage]}, ${count} prospect${count > 1 ? "s" : ""}`}
      className={cn(
        "bg-surface-2/50 flex min-h-[360px] w-[260px] shrink-0 flex-col rounded-[18px] p-3 transition-colors",
        isOver && "bg-accent-soft",
      )}
    >
      <h2 className="flex items-center justify-between px-1.5 pb-3 text-[0.9375rem] font-[620]">
        {STAGE_LABELS[stage]}
        <span className="text-fg-subtle text-[0.8125rem] font-normal tabular-nums">{count}</span>
      </h2>
      <ul ref={setNodeRef} className="flex flex-1 flex-col gap-3">
        {children}
      </ul>
    </section>
  );
}

function ImportDialog({
  importLeads,
}: {
  importLeads: (i: { fileName: string; content: string }) => Promise<ImportResult>;
}) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <FileUp aria-hidden />
        Importer un CSV
      </Button>
      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setResult(null);
        }}
      >
        <DialogContent
          title="Importer des prospects"
          description="Colonnes reconnues : email (obligatoire), nom, entreprise, secteur, effectif, consentement. Le consentement marketing n'est retenu que sur « oui » : gardez la preuve de son recueil."
        >
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const file = input.current?.files?.[0];
              if (!file) return;
              start(async () => {
                const content = await file.text();
                const res = await importLeads({ fileName: file.name, content });
                setResult(res);
                if (res.ok) router.refresh();
              });
            }}
          >
            <input
              ref={input}
              type="file"
              accept=".csv,text/csv"
              required
              aria-label="Fichier CSV"
              className="file:bg-surface-2 file:text-fg text-fg-muted text-[0.875rem] file:mr-3 file:rounded-[10px] file:border-0 file:px-3 file:py-2"
            />
            {result ? (
              result.ok ? (
                <div role="status" className="bg-ok-soft rounded-[12px] p-3 text-[0.875rem]">
                  {result.created} créé{result.created > 1 ? "s" : ""}, {result.updated} mis à jour
                  {result.errors.length ? `, ${result.errors.length} ligne(s) ignorée(s)` : ""}.
                  {result.errors.length ? (
                    <ul className="text-fg-muted mt-2 list-disc pl-5">
                      {result.errors.slice(0, 8).map((e) => (
                        <li key={e.line}>
                          Ligne {e.line} : {e.reason}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : (
                <p role="alert" className="text-crit text-[0.875rem]">
                  {result.error}
                </p>
              )
            ) : null}
            <Button type="submit" className="justify-self-end" disabled={pending}>
              {pending ? <Loader2 aria-hidden className="animate-spin" /> : <FileUp aria-hidden />}
              Importer
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function PipelineBoard({
  leads: initial,
  move,
  importLeads,
}: {
  leads: PipelineLead[];
  move: (id: string, stage: string) => Promise<{ ok: true } | Fail>;
  importLeads: (i: { fileName: string; content: string }) => Promise<ImportResult>;
}) {
  const { toast } = useToast();
  const [leads, setLeads] = useState(initial);
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [, start] = useTransition();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );
  const q = query.trim().toLowerCase();
  const visible = q
    ? leads.filter((l) => [l.email, l.name, l.company].some((v) => v?.toLowerCase().includes(q)))
    : leads;

  const onMove = (lead: PipelineLead, stage: LeadStage) => {
    if (lead.stage === stage) return;
    const previous = lead.stage;
    setLeads((ls) => ls.map((l) => (l.id === lead.id ? { ...l, stage } : l)));
    start(async () => {
      const res = await move(lead.id, stage);
      if (!res.ok) {
        setLeads((ls) => ls.map((l) => (l.id === lead.id ? { ...l, stage: previous } : l)));
        toast({ kind: "error", title: "Déplacement impossible", description: res.error });
      }
    });
  };
  const onEnd = (e: DragEndEvent) => {
    setActiveId(null);
    const lead = leads.find((l) => l.id === e.active.id);
    const over = e.over ? String(e.over.id) : null;
    if (!lead || !over?.startsWith("col-")) return;
    onMove(lead, over.slice(4) as LeadStage);
  };
  const label = (id: string | number) => {
    const l = leads.find((x) => x.id === id);
    return l?.company ?? l?.email ?? "carte";
  };

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1 sm:max-w-[360px]">
          <Search
            aria-hidden
            className="text-fg-subtle absolute top-1/2 left-3 size-4 -translate-y-1/2"
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un prospect"
            aria-label="Rechercher un prospect"
            className="pl-9"
          />
        </div>
        <div className="ml-auto flex gap-2">
          <ImportDialog importLeads={importLeads} />
        </div>
      </div>
      <DndContext
        id="crm-pipeline"
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={(e) => setActiveId(String(e.active.id))}
        onDragCancel={() => setActiveId(null)}
        onDragEnd={onEnd}
        accessibility={{
          screenReaderInstructions: {
            draggable:
              "Pour déplacer un prospect, appuyez sur Espace, utilisez les flèches puis Espace pour le déposer. Le menu « Étape » sous chaque carte fait la même chose.",
          },
          announcements: {
            onDragStart: ({ active }) => `Prospect saisi : ${label(active.id)}.`,
            onDragOver: ({ active, over }) =>
              over && String(over.id).startsWith("col-")
                ? `${label(active.id)} au-dessus de ${STAGE_LABELS[String(over.id).slice(4) as LeadStage]}.`
                : `${label(active.id)} hors des colonnes.`,
            onDragEnd: ({ active }) => `${label(active.id)} déposé.`,
            onDragCancel: ({ active }) => `Déplacement annulé : ${label(active.id)}.`,
          },
        }}
      >
        <div className="-mx-4 overflow-x-auto px-4 pb-3 sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10">
          <div className="flex gap-4">
            {STAGES.map((stage) => {
              const items = visible.filter((l) => l.stage === stage);
              return (
                <StageColumn key={stage} stage={stage} count={items.length}>
                  {items.map((l) => (
                    <DraggableLead key={l.id} lead={l} onMove={onMove} />
                  ))}
                </StageColumn>
              );
            })}
          </div>
        </div>
        <DragOverlay dropAnimation={{ duration: 220, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }}>
          {activeId && leads.find((l) => l.id === activeId) ? (
            <LeadCard lead={leads.find((l) => l.id === activeId)!} dragging />
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
