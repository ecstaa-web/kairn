"use client";

import { useT } from "@/i18n/client";
import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Columns3,
  GripVertical,
  Table2,
} from "lucide-react";
import { Button } from "@/design-system/components/button";
import { Card } from "@/design-system/components/card";
import { Checkbox, Input, Select } from "@/design-system/components/form";
import { ScoreRing } from "@/design-system/components/score-ring";
import { useToast } from "@/design-system/components/toast";
import { useMotionPreference } from "@/design-system/motion/preference";
import { playSound } from "@/design-system/motion/sounds";
import { cn } from "@/lib/cn";
import { Celebration, type Burst } from "./celebration";

export type Status = "TODO" | "IN_PROGRESS" | "BLOCKED" | "DONE";
export type PlanAction = {
  id: string;
  title: string;
  description: string;
  domain: string;
  criticality: number;
  effort: number;
  gain: number;
  priority: number;
  status: Status;
  position: number;
  ownerId: string | null;
  dueAt: string | null;
};
type Result =
  { ok: true; global: number | null; previousGlobal: number | null } | { ok: false; error: string };

const STATUSES: { key: Status; label: string }[] = [
  { key: "TODO", label: "À faire" },
  { key: "IN_PROGRESS", label: "En cours" },
  { key: "BLOCKED", label: "Bloquée" },
  { key: "DONE", label: "Terminée" },
];
const STATUS_LABEL = Object.fromEntries(STATUSES.map((s) => [s.key, s.label])) as Record<
  Status,
  string
>;
const EFFORT = ["", "rapide", "moyen", "important"];
const dateFmt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "short",
});
const monthFmt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  month: "long",
  year: "numeric",
});

type Props = {
  initialActions: PlanAction[];
  members: { id: string; name: string }[];
  domains: Record<string, string>;
  initialScore: number | null;
  canEdit: boolean;
  complete: (id: string) => Promise<Result>;
  move: (input: { id: string; status: string; position?: number }) => Promise<Result>;
  update: (input: {
    id: string;
    ownerId?: string | null;
    dueAt?: string | null;
  }) => Promise<{ ok: boolean; error?: string }>;
};

export function PlanBoard(props: Props) {
  const { members, domains, canEdit } = props;
  const router = useRouter();
  const { toast } = useToast();
  const { soundEnabled } = useMotionPreference();
  const [actions, setActions] = useState(props.initialActions);
  const [view, setView] = useState<"table" | "kanban" | "calendar">("table");
  const [domain, setDomain] = useState("all");
  const [score, setScore] = useState(props.initialScore);
  const [delta, setDelta] = useState<number | null>(null);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [live, setLive] = useState("");
  const [, start] = useTransition();
  const seq = useRef(0);
  const deltaTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const visible = useMemo(
    () => actions.filter((a) => domain === "all" || a.domain === domain),
    [actions, domain],
  );
  const owners = useMemo(() => Object.fromEntries(members.map((m) => [m.id, m.name])), [members]);

  const celebrate = (el: Element | null, res: Result, title: string) => {
    if (!res.ok) return;
    const gain =
      res.global !== null && res.previousGlobal !== null ? res.global - res.previousGlobal : null;
    if (res.global !== null) setScore(res.global);
    if (gain) {
      setDelta(gain);
      clearTimeout(deltaTimer.current);
      deltaTimer.current = setTimeout(() => setDelta(null), 2800);
    }
    const r = el?.getBoundingClientRect();
    if (r) {
      const id = ++seq.current;
      setBursts((b) => [...b, { id, x: r.left + r.width / 2, y: r.top + r.height / 2, gain }]);
      setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 1600);
    }
    playSound("milestone", soundEnabled);
    const msg =
      gain && gain > 0
        ? `Action terminée : ${title}. Score +${gain} points.`
        : `Action terminée : ${title}.`;
    setLive(msg);
    toast({
      kind: "success",
      title: gain && gain > 0 ? `+${gain} points` : "Action terminée",
      description: title,
    });
  };

  const applyResult = (res: Result) => {
    if (!res.ok) return;
    if (res.global !== null) setScore(res.global);
  };

  const setStatus = (
    a: PlanAction,
    status: Status,
    position = a.position,
    el: Element | null = null,
  ) => {
    const previous = actions;
    setActions((xs) => xs.map((x) => (x.id === a.id ? { ...x, status, position } : x)));
    start(async () => {
      const res =
        status === "DONE" && a.status !== "DONE" && position === a.position
          ? await props.complete(a.id)
          : await props.move({ id: a.id, status, position });
      if (!res.ok) {
        setActions(previous);
        toast({ kind: "error", title: "Modification non enregistrée", description: res.error });
        return;
      }
      if (status === "DONE" && a.status !== "DONE") celebrate(el, res, a.title);
      else applyResult(res);
      router.refresh();
    });
  };

  const patch = (a: PlanAction, data: { ownerId?: string | null; dueAt?: string | null }) => {
    const previous = actions;
    setActions((xs) => xs.map((x) => (x.id === a.id ? { ...x, ...data } : x)));
    start(async () => {
      const res = await props.update({ id: a.id, ...data });
      if (!res.ok) {
        setActions(previous);
        toast({ kind: "error", title: "Modification non enregistrée", description: res.error });
      }
    });
  };

  const done = actions.filter((a) => a.status === "DONE").length;

  return (
    <div className="mx-auto max-w-[1320px]">
      <header className="mb-8 flex flex-wrap items-center gap-6">
        <ScoreRing score={score} size={104} stroke={8} delta={delta} label="Score global" />
        <div className="min-w-0 flex-1">
          <h1 className="text-h1">{useT().app.nav.plan}.</h1>
          <p className="text-fg-muted mt-2">
            {done} terminée{done > 1 ? "s" : ""} sur {actions.length}. Les actions sont classées par
            priorité : criticité × gain ÷ effort.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Select
            aria-label="Filtrer par domaine"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            className="h-10 w-auto"
          >
            <option value="all">Tous les domaines</option>
            {Object.entries(domains).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </Select>
          <div role="radiogroup" aria-label="Vue" className="bg-surface-2 flex rounded-[12px] p-1">
            {(
              [
                ["table", "Tableau", Table2],
                ["kanban", "Kanban", Columns3],
                ["calendar", "Calendrier", CalendarDays],
              ] as const
            ).map(([k, label, Icon]) => (
              <button
                key={k}
                role="radio"
                aria-checked={view === k}
                onClick={() => setView(k)}
                className={cn(
                  "relative flex h-9 items-center gap-2 rounded-[9px] px-3 text-[0.875rem] font-[560]",
                  view === k ? "text-fg" : "text-fg-muted hover:text-fg",
                )}
              >
                {view === k ? (
                  <motion.span
                    layoutId="plan-view"
                    className="bg-surface-1 shadow-1 absolute inset-0 rounded-[9px]"
                    aria-hidden
                  />
                ) : null}
                <Icon className="relative size-4" aria-hidden />
                <span className="relative">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      <p className="sr-only" aria-live="polite">
        {live}
      </p>

      {visible.length === 0 ? (
        <Card className="text-fg-muted py-12 text-center">
          Aucune action pour l&apos;instant. Elles apparaissent dès qu&apos;une réponse de
          l&apos;audit appelle une correction.
        </Card>
      ) : view === "table" ? (
        <TableView
          actions={visible}
          members={members}
          domains={domains}
          canEdit={canEdit}
          setStatus={setStatus}
          patch={patch}
        />
      ) : view === "kanban" ? (
        <KanbanView
          actions={visible}
          domains={domains}
          owners={owners}
          canEdit={canEdit}
          setStatus={setStatus}
        />
      ) : (
        <CalendarView actions={visible} domains={domains} />
      )}
      <Celebration bursts={bursts} />
    </div>
  );
}

function PriorityBars({ priority }: { priority: number }) {
  const level = priority >= 12 ? 3 : priority >= 5 ? 2 : 1;
  return (
    <span
      className="flex items-end gap-0.5"
      role="img"
      aria-label={`Priorité ${["", "normale", "haute", "très haute"][level]}`}
    >
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className={cn("w-1 rounded-full", i <= level ? "bg-accent" : "bg-surface-3")}
          style={{ height: 5 + i * 4 }}
        />
      ))}
    </span>
  );
}

function TableView({
  actions,
  members,
  domains,
  canEdit,
  setStatus,
  patch,
}: {
  actions: PlanAction[];
  members: { id: string; name: string }[];
  domains: Record<string, string>;
  canEdit: boolean;
  setStatus: (a: PlanAction, s: Status, p?: number, el?: Element | null) => void;
  patch: (a: PlanAction, d: { ownerId?: string | null; dueAt?: string | null }) => void;
}) {
  const sorted = [...actions].sort(
    (a, b) => Number(a.status === "DONE") - Number(b.status === "DONE") || b.priority - a.priority,
  );
  return (
    <Card className="overflow-x-auto p-0 sm:p-0">
      <table className="w-full min-w-[920px] text-left text-[0.9375rem]">
        <caption className="sr-only">Actions du plan, par priorité décroissante</caption>
        <thead className="text-fg-subtle text-[0.8125rem]">
          <tr className="border-border border-b">
            <th scope="col" className="w-12 py-3 pl-5 font-[560]">
              <span className="sr-only">Terminée</span>
            </th>
            <th scope="col" className="py-3 pr-4 font-[560]">
              Action
            </th>
            <th scope="col" className="py-3 pr-4 font-[560]">
              Priorité
            </th>
            <th scope="col" className="py-3 pr-4 font-[560]">
              Gain
            </th>
            <th scope="col" className="py-3 pr-4 font-[560]">
              Responsable
            </th>
            <th scope="col" className="py-3 pr-4 font-[560]">
              Échéance
            </th>
            <th scope="col" className="py-3 pr-5 font-[560]">
              Statut
            </th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((a) => {
            const isDone = a.status === "DONE";
            const late = !isDone && a.dueAt && new Date(a.dueAt) < new Date();
            return (
              <motion.tr
                layout="position"
                key={a.id}
                className={cn("border-border border-b last:border-0", isDone && "opacity-60")}
              >
                <td className="py-4 pl-5 align-top">
                  <Checkbox
                    checked={isDone}
                    aria-label={
                      isDone ? `Rouvrir : ${a.title}` : `Marquer comme terminée : ${a.title}`
                    }
                    onCheckedChange={(v) =>
                      canEdit &&
                      setStatus(a, v ? "DONE" : "TODO", a.position, document.activeElement)
                    }
                    className={cn("mt-0.5", !canEdit && "pointer-events-none")}
                  />
                </td>
                <td className="max-w-[420px] py-4 pr-4 align-top">
                  <p className={cn("font-[560]", isDone && "line-through decoration-1")}>
                    {a.title}
                  </p>
                  <p className="text-fg-subtle mt-0.5 text-[0.8125rem]">
                    {domains[a.domain]} · effort {EFFORT[a.effort]}
                    {a.criticality === 3 ? <span className="text-crit"> · critique</span> : null}
                  </p>
                </td>
                <td className="py-4 align-top">
                  <PriorityBars priority={a.priority} />
                </td>
                <td className="text-ok tabular py-4 align-top font-[620]">
                  {a.gain > 0 && !isDone ? `+${a.gain}` : "—"}
                </td>
                <td className="py-4 pr-3 align-top">
                  <Select
                    aria-label={`Responsable : ${a.title}`}
                    value={a.ownerId ?? ""}
                    disabled={!canEdit}
                    onChange={(e) => patch(a, { ownerId: e.target.value || null })}
                    className="h-9 min-w-[150px] text-[0.875rem]"
                  >
                    <option value="">Non attribuée</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </Select>
                </td>
                <td className="py-4 pr-3 align-top">
                  <Input
                    type="date"
                    aria-label={`Échéance : ${a.title}`}
                    value={a.dueAt?.slice(0, 10) ?? ""}
                    disabled={!canEdit}
                    onChange={(e) => patch(a, { dueAt: e.target.value || null })}
                    className={cn("h-9 w-[150px] text-[0.875rem]", late && "text-crit")}
                  />
                </td>
                <td className="py-4 pr-5 align-top">
                  <Select
                    aria-label={`Statut : ${a.title}`}
                    value={a.status}
                    disabled={!canEdit}
                    onChange={(e) =>
                      setStatus(a, e.target.value as Status, a.position, e.currentTarget)
                    }
                    className="h-9 min-w-[130px] text-[0.875rem]"
                  >
                    {STATUSES.map((s) => (
                      <option key={s.key} value={s.key}>
                        {s.label}
                      </option>
                    ))}
                  </Select>
                </td>
              </motion.tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}

function KanbanCard({
  a,
  domains,
  owners,
  dragging,
}: {
  a: PlanAction;
  domains: Record<string, string>;
  owners: Record<string, string>;
  dragging?: boolean;
}) {
  return (
    <div
      className={cn(
        "bg-surface-1 shadow-1 rounded-[14px] p-4",
        dragging && "shadow-3 ring-accent rotate-[1.5deg] ring-1",
      )}
    >
      <p className="text-[0.9375rem] leading-snug font-[560]">{a.title}</p>
      <div className="text-fg-subtle mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.75rem]">
        <span>{domains[a.domain]}</span>
        {a.gain > 0 && a.status !== "DONE" ? (
          <span className="text-ok font-[620]">+{a.gain} pts</span>
        ) : null}
        {a.dueAt ? <span>{dateFmt.format(new Date(a.dueAt))}</span> : null}
        {a.ownerId && owners[a.ownerId] ? <span>{owners[a.ownerId]}</span> : null}
      </div>
    </div>
  );
}

function SortableCard({
  a,
  domains,
  owners,
  disabled,
}: {
  a: PlanAction;
  domains: Record<string, string>;
  owners: Record<string, string>;
  disabled: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: a.id,
    disabled,
  });
  return (
    <li
      ref={setNodeRef}
      data-action-id={a.id}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("group relative", isDragging && "opacity-30")}
    >
      <div
        {...attributes}
        {...listeners}
        aria-roledescription="carte déplaçable"
        aria-label={`${a.title}, ${STATUS_LABEL[a.status]}`}
        className="rounded-[14px] outline-offset-2 focus-visible:outline-2"
      >
        <KanbanCard a={a} domains={domains} owners={owners} />
        {!disabled ? (
          <GripVertical
            className="text-fg-subtle absolute top-4 right-2 size-4 opacity-0 group-hover:opacity-100"
            aria-hidden
          />
        ) : null}
      </div>
    </li>
  );
}

function Column({
  status,
  label,
  items,
  children,
}: {
  status: Status;
  label: string;
  items: PlanAction[];
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `col-${status}` });
  return (
    <section
      aria-label={`${label}, ${items.length} action${items.length > 1 ? "s" : ""}`}
      className={cn(
        "bg-surface-2/50 flex min-h-[320px] flex-col rounded-[18px] p-3 transition-colors",
        isOver && "bg-accent-soft",
      )}
    >
      <h2 className="flex items-center justify-between px-1.5 pb-3 text-[0.9375rem] font-[620]">
        {label}
        <span className="text-fg-subtle tabular text-[0.8125rem] font-normal">{items.length}</span>
      </h2>
      <ul ref={setNodeRef} className="flex flex-1 flex-col gap-2.5">
        {children}
      </ul>
    </section>
  );
}

function KanbanView({
  actions,
  domains,
  owners,
  canEdit,
  setStatus,
}: {
  actions: PlanAction[];
  domains: Record<string, string>;
  owners: Record<string, string>;
  canEdit: boolean;
  setStatus: (a: PlanAction, s: Status, p?: number, el?: Element | null) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const columns = STATUSES.map((s) => ({
    ...s,
    items: actions
      .filter((a) => a.status === s.key)
      .sort((a, b) => a.position - b.position || b.priority - a.priority),
  }));
  const find = (id: string) => actions.find((a) => a.id === id);
  const title = (id: string | number) => find(String(id))?.title ?? "carte";
  const columnOf = (overId: string): Status | null => {
    if (overId.startsWith("col-")) return overId.slice(4) as Status;
    return find(overId)?.status ?? null;
  };

  const onEnd = (e: DragEndEvent) => {
    setActiveId(null);
    const a = find(String(e.active.id));
    if (!a || !e.over) return;
    const target = columnOf(String(e.over.id));
    if (!target) return;
    const col = columns.find((c) => c.key === target)!.items.filter((x) => x.id !== a.id);
    const overIndex = col.findIndex((x) => x.id === e.over!.id);
    const index = overIndex === -1 ? col.length : overIndex;
    const before = col[index - 1]?.position;
    const after = col[index]?.position;
    const position =
      before === undefined && after === undefined
        ? 0
        : before === undefined
          ? after! - 1
          : after === undefined
            ? before + 1
            : (before + after) / 2;
    if (target === a.status && position === a.position) return;
    const el = document.querySelector(`[data-action-id="${a.id}"]`);
    setStatus(a, target, position, el);
  };

  return (
    <DndContext
      id="plan-kanban"
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={(e: DragStartEvent) => setActiveId(String(e.active.id))}
      onDragCancel={() => setActiveId(null)}
      onDragEnd={onEnd}
      accessibility={{
        screenReaderInstructions: {
          draggable:
            "Pour déplacer une carte, appuyez sur Espace ou Entrée, utilisez les flèches, puis Espace ou Entrée pour la déposer. Échap annule.",
        },
        announcements: {
          onDragStart: ({ active }) => `Carte saisie : ${title(active.id)}.`,
          onDragOver: ({ active, over }) =>
            over
              ? `${title(active.id)} au-dessus de ${String(over.id).startsWith("col-") ? STATUS_LABEL[String(over.id).slice(4) as Status] : title(over.id)}.`
              : `${title(active.id)} hors des colonnes.`,
          onDragEnd: ({ active, over }) =>
            over
              ? `${title(active.id)} déposée.`
              : `${title(active.id)} relâchée hors des colonnes.`,
          onDragCancel: ({ active }) => `Déplacement annulé : ${title(active.id)}.`,
        },
      }}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {columns.map((c) => (
          <Column key={c.key} status={c.key} label={c.label} items={c.items}>
            <SortableContext
              items={c.items.map((a) => a.id)}
              strategy={verticalListSortingStrategy}
            >
              {c.items.map((a) => (
                <SortableCard
                  key={a.id}
                  a={a}
                  domains={domains}
                  owners={owners}
                  disabled={!canEdit}
                />
              ))}
            </SortableContext>
          </Column>
        ))}
      </div>
      <DragOverlay dropAnimation={{ duration: 220, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }}>
        {activeId && find(activeId) ? (
          <KanbanCard a={find(activeId)!} domains={domains} owners={owners} dragging />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function CalendarView({
  actions,
  domains,
}: {
  actions: PlanAction[];
  domains: Record<string, string>;
}) {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const days = useMemo(() => {
    const first = new Date(month);
    const offset = (first.getDay() + 6) % 7; // semaine du lundi
    const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset);
    return Array.from(
      { length: 42 },
      (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i),
    );
  }, [month]);
  const key = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const byDay = new Map<string, PlanAction[]>();
  for (const a of actions)
    if (a.dueAt) byDay.set(a.dueAt.slice(0, 10), [...(byDay.get(a.dueAt.slice(0, 10)) ?? []), a]);
  const undated = actions.filter((a) => !a.dueAt && a.status !== "DONE").length;
  const today = key(new Date());

  return (
    <Card className="p-4 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-h3 first-letter:uppercase" aria-live="polite">
          {monthFmt.format(month)}
        </h2>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Mois précédent"
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Mois suivant"
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
      </div>
      <div
        className="text-fg-subtle grid grid-cols-7 gap-1 pb-2 text-center text-[0.75rem]"
        aria-hidden
      >
        {["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <ol className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const items = byDay.get(key(d)) ?? [];
          const inMonth = d.getMonth() === month.getMonth();
          return (
            <li
              key={key(d)}
              className={cn(
                "bg-surface-2/40 min-h-[96px] rounded-[10px] p-1.5",
                !inMonth && "opacity-40",
                key(d) === today && "ring-accent ring-1",
              )}
              aria-label={`${d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}${items.length ? `, ${items.length} action${items.length > 1 ? "s" : ""}` : ""}`}
            >
              <span className="text-fg-muted tabular block px-1 text-[0.75rem]" aria-hidden>
                {d.getDate()}
              </span>
              <ul className="mt-1 grid gap-1">
                {items.slice(0, 3).map((a) => (
                  <li
                    key={a.id}
                    title={a.title}
                    className={cn(
                      "truncate rounded-[6px] px-1.5 py-0.5 text-[0.6875rem] font-[540]",
                      a.status === "DONE"
                        ? "bg-ok-soft text-ok line-through"
                        : new Date(a.dueAt!) < new Date()
                          ? "bg-crit-soft text-crit"
                          : "bg-accent-soft text-fg",
                    )}
                  >
                    {a.title}
                    <span className="sr-only">
                      {" "}
                      ({domains[a.domain]}, {STATUS_LABEL[a.status]})
                    </span>
                  </li>
                ))}
                {items.length > 3 ? (
                  <li className="text-fg-subtle px-1.5 text-[0.6875rem]">+{items.length - 3}</li>
                ) : null}
              </ul>
            </li>
          );
        })}
      </ol>
      {undated > 0 ? (
        <p className="text-fg-subtle mt-4 text-[0.875rem]">
          {undated} action{undated > 1 ? "s" : ""} ouverte{undated > 1 ? "s" : ""} sans échéance :
          fixez-en une depuis le tableau.
        </p>
      ) : null}
    </Card>
  );
}
