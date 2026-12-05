import "server-only";
import path from "node:path";
import {
  Document,
  Font,
  Page,
  Path,
  Rect,
  Svg,
  Text,
  View,
  renderToBuffer,
  StyleSheet,
  Circle,
} from "@react-pdf/renderer";
import type { ReportData } from "@/features/reports/data";
import { company } from "@/config/company";

const FONT_DIR = path.join(process.cwd(), "node_modules/@fontsource/mona-sans/files");
let registered = false;
function registerFonts() {
  if (registered) return;
  Font.register({
    family: "Mona Sans",
    fonts: [
      { src: path.join(FONT_DIR, "mona-sans-latin-400-normal.woff"), fontWeight: 400 },
      { src: path.join(FONT_DIR, "mona-sans-latin-600-normal.woff"), fontWeight: 600 },
      { src: path.join(FONT_DIR, "mona-sans-latin-700-normal.woff"), fontWeight: 700 },
    ],
  });
  // Pas de césure automatique : les mots français restent entiers.
  Font.registerHyphenationCallback((word) => [word]);
  registered = true;
}

// Palette d'impression : fond blanc, accent Iris foncé, sémantique lisible en noir et blanc.
const C = {
  ink: "#0E1018",
  muted: "#4A5063",
  subtle: "#6B7184",
  line: "#E3E5EC",
  soft: "#F4F5F9",
  accent: "#4F46E5",
  ok: "#0A6B42",
  warn: "#8A5000",
  crit: "#B42318",
};

const s = StyleSheet.create({
  page: {
    fontFamily: "Mona Sans",
    fontSize: 9.5,
    color: C.ink,
    paddingTop: 42,
    paddingBottom: 64,
    paddingHorizontal: 44,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 26,
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 6 },
  brandName: { fontSize: 12, fontWeight: 700, letterSpacing: -0.3 },
  eyebrow: {
    fontSize: 8.5,
    color: C.accent,
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  h1: { fontSize: 26, fontWeight: 700, letterSpacing: -0.8, lineHeight: 1.1, marginTop: 6 },
  h2: { fontSize: 14, fontWeight: 700, letterSpacing: -0.3, marginBottom: 10 },
  muted: { color: C.muted },
  card: { backgroundColor: C.soft, borderRadius: 10, padding: 14 },
  row: { flexDirection: "row" },
  footerRule: {
    position: "absolute",
    bottom: 46,
    left: 44,
    right: 44,
    height: 0.5,
    backgroundColor: C.line,
  },
  footerText: {
    position: "absolute",
    bottom: 24,
    left: 44,
    right: 110,
    fontSize: 7.5,
    color: C.subtle,
  },
  footerPage: {
    position: "absolute",
    bottom: 24,
    left: 451,
    width: 100,
    height: 12,
    textAlign: "right",
    fontSize: 7.5,
    color: C.subtle,
  },
  th: {
    fontSize: 7.5,
    color: C.subtle,
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  tr: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: C.line,
    paddingVertical: 6,
  },
});

const dateFmt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "long",
  year: "numeric",
});
/** Les PDF n'embarquent que le sous-ensemble latin : l'espace fine insécable devient insécable. */
const t = (v: string) => v.replace(/ /g, " ");
const tone = (score: number | null) =>
  score === null ? C.subtle : score >= 75 ? C.ok : score >= 50 ? C.warn : C.crit;
const EFFORT = ["", "rapide", "moyen", "important"];
const STATUS: Record<string, string> = {
  TODO: "À faire",
  IN_PROGRESS: "En cours",
  BLOCKED: "Bloquée",
  DONE: "Terminée",
};

function Logo() {
  return (
    <Svg width={18} height={18} viewBox="0 0 28 28">
      <Rect x={3} y={18} width={22} height={7} rx={3.5} fill="#C9CCD8" />
      <Rect x={6} y={10} width={16} height={7} rx={3.5} fill="#8D92A6" />
      <Rect x={9.5} y={2} width={10} height={7} rx={3.5} fill={C.accent} />
    </Svg>
  );
}

/** Anneau de score : arc proportionnel, couleur de l'état, chiffre au centre. */
function Ring({ score, size = 132 }: { score: number | null; size?: number }) {
  const stroke = 11;
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const pct = Math.max(0, Math.min(99.99, score ?? 0)) / 100;
  const a = pct * 2 * Math.PI - Math.PI / 2;
  const x = cx + r * Math.cos(a);
  const y = cx + r * Math.sin(a);
  const large = pct > 0.5 ? 1 : 0;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle cx={cx} cy={cx} r={r} stroke={C.line} strokeWidth={stroke} fill="none" />
        {score !== null && score > 0 ? (
          <Path
            d={`M ${cx} ${cx - r} A ${r} ${r} 0 ${large} 1 ${x} ${y}`}
            stroke={tone(score)}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
          />
        ) : null}
      </Svg>
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: size,
          height: size,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ fontSize: size / 3.2, fontWeight: 700, letterSpacing: -1.5 }}>
          {score ?? "—"}
        </Text>
        <Text style={{ fontSize: 7.5, color: C.subtle, marginTop: -2 }}>sur 100</Text>
      </View>
    </View>
  );
}

/** Point de départ de la progression : premier instantané d'au moins un jour, sinon rien (évite un écart trompeur). */
function progressBase(data: ReportData): { at: string; score: number } | null {
  const first = data.history.find((h) => h.score !== null);
  if (!first || first.score === null) return null;
  if (Date.parse(data.generatedAt) - Date.parse(first.at) < 86_400_000) return null;
  return { at: first.at, score: first.score };
}

/** Lecture rapide : domaine le plus solide, le plus fragile, points critiques. */
function Takeaways({ data }: { data: ReportData }) {
  const scored = data.domains
    .filter((d) => d.score !== null && !d.indicative)
    .sort((a, b) => b.score! - a.score!);
  const crit = data.domains.reduce((n, d) => n + d.criticalFailures, 0);
  const items = [
    scored[0] ? `Point d'appui : ${scored[0].label.toLowerCase()} (${scored[0].score}/100).` : null,
    scored.length > 1
      ? `À renforcer en priorité : ${scored.at(-1)!.label.toLowerCase()} (${scored.at(-1)!.score}/100).`
      : null,
    crit
      ? `${crit} point${crit > 1 ? "s" : ""} critique${crit > 1 ? "s" : ""} sans réponse positive : ils plafonnent le score tant qu'ils ne sont pas traités.`
      : "Aucun point critique en suspens.",
    data.priorities[0]
      ? `Premier geste recommandé : ${data.priorities[0].title.charAt(0).toLowerCase()}${data.priorities[0].title.slice(1)}`
      : null,
  ].filter(Boolean) as string[];
  return (
    <View style={{ marginTop: 22 }}>
      <Text style={s.h2}>{"Ce qu'il faut retenir"}</Text>
      {items.map((it, i) => (
        <View key={i} style={[s.row, { gap: 8, marginBottom: 6 }]}>
          <Text style={{ color: C.accent, fontWeight: 700 }}>{String(i + 1).padStart(2, "0")}</Text>
          <Text style={{ flex: 1 }}>{t(it)}</Text>
        </View>
      ))}
    </View>
  );
}

function Bar({ score }: { score: number | null }) {
  return (
    <View style={{ height: 6, backgroundColor: C.line, borderRadius: 3, flexGrow: 1 }}>
      <View
        style={{
          height: 6,
          width: `${score ?? 0}%`,
          backgroundColor: tone(score),
          borderRadius: 3,
        }}
      />
    </View>
  );
}

function Frame({ data, children }: { data: ReportData; children: React.ReactNode }) {
  return (
    <Page size="A4" style={s.page}>
      <View style={s.header} fixed>
        <View style={s.brand}>
          <Logo />
          <Text style={s.brandName}>{company.productName}</Text>
        </View>
        <Text style={{ fontSize: 8.5, color: C.subtle }}>{t(data.org.name)}</Text>
      </View>
      {/* Pas d'interligne sur la page : @react-pdf masquerait alors les numéros de page calculés. */}
      {children}
      <View style={s.footerRule} fixed />
      <Text style={s.footerText} fixed>
        {t(data.notices.join(" "))}
      </Text>
      <Text
        style={s.footerPage}
        fixed
        render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
      />
    </Page>
  );
}

function Summary({ data }: { data: ReportData }) {
  return (
    <>
      <Text style={s.eyebrow}>
        {data.kind === "EXECUTIVE" ? "Synthèse de conformité" : "Rapport détaillé de conformité"}
      </Text>
      <Text style={s.h1}>{t(data.org.name)}</Text>
      <Text style={[s.muted, { marginTop: 6 }]}>
        {t(
          `Situation au ${dateFmt.format(new Date(data.generatedAt))} · audit ${data.status.toLowerCase()} · référentiel ${data.referentialVersion} · ${data.org.headcount} salariés`,
        )}
      </Text>

      <View style={[s.row, { marginTop: 24, gap: 22, alignItems: "center" }]}>
        <Ring score={data.score.global} />
        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontSize: 16,
              fontWeight: 700,
              lineHeight: 1.25,
              color: tone(data.score.global),
            }}
          >
            {data.score.health}
          </Text>
          {data.score.level ? (
            <Text style={[s.muted, { marginTop: 2 }]}>
              Niveau de progression : {data.score.level}
            </Text>
          ) : null}
          <Text style={{ marginTop: 10 }}>
            {t(
              `${Math.round(data.score.completion * 100)} % des questions renseignées. ${data.stats.actionsDone} action${data.stats.actionsDone > 1 ? "s" : ""} terminée${data.stats.actionsDone > 1 ? "s" : ""}, ${data.stats.actionsOpen} en cours ou à faire. ${data.stats.evidences} preuve${data.stats.evidences > 1 ? "s" : ""} au coffre${data.stats.evidencesExpired ? ` (dont ${data.stats.evidencesExpired} expirée${data.stats.evidencesExpired > 1 ? "s" : ""})` : ""}.`,
            )}
          </Text>
          {progressBase(data) && data.score.global !== null ? (
            <Text style={{ marginTop: 6, color: C.ok, fontWeight: 600 }}>
              {t(
                `${data.score.global - progressBase(data)!.score >= 0 ? "+" : ""}${data.score.global - progressBase(data)!.score} points depuis le ${dateFmt.format(new Date(progressBase(data)!.at))}`,
              )}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={[s.card, { marginTop: 24 }]}>
        <Text style={s.h2}>Par domaine</Text>
        {data.domains.map((d) => (
          <View key={d.key} style={[s.row, { alignItems: "center", gap: 10, marginBottom: 8 }]}>
            <Text style={{ width: 150 }}>
              {d.label}
              {d.indicative ? <Text style={{ color: C.subtle }}> (indicatif)</Text> : null}
            </Text>
            <Bar score={d.score} />
            <Text style={{ width: 26, textAlign: "right", fontWeight: 700 }}>{d.score ?? "—"}</Text>
            <Text
              style={{ width: 120, color: d.criticalFailures ? C.crit : C.subtle, fontSize: 8 }}
            >
              {d.criticalFailures
                ? `${d.criticalFailures} point${d.criticalFailures > 1 ? "s" : ""} critique${d.criticalFailures > 1 ? "s" : ""} à traiter`
                : `${d.answered}/${d.total} questions`}
            </Text>
          </View>
        ))}
      </View>
      <Takeaways data={data} />
    </>
  );
}

function Priorities({ data, limit }: { data: ReportData; limit: number }) {
  const items = data.priorities.slice(0, limit);
  return (
    <View>
      <Text style={s.h2}>{limit <= 5 ? "Les cinq priorités" : "Plan d'action"}</Text>
      {items.length === 0 ? <Text style={s.muted}>Aucune action ouverte.</Text> : null}
      <View style={[s.tr, { borderBottomColor: C.ink }]}>
        <Text style={[s.th, { flex: 1 }]}>Action</Text>
        <Text style={[s.th, { width: 70 }]}>Domaine</Text>
        <Text style={[s.th, { width: 50 }]}>Effort</Text>
        <Text style={[s.th, { width: 40, textAlign: "right" }]}>Gain</Text>
        <Text style={[s.th, { width: 66, textAlign: "right" }]}>Échéance</Text>
      </View>
      {items.map((p, i) => (
        <View key={i} style={s.tr} wrap={false}>
          <Text style={{ flex: 1, paddingRight: 8, fontWeight: 600 }}>
            {t(p.title)}
            {p.criticality === 3 ? (
              <Text style={{ color: C.crit, fontWeight: 400 }}> · critique</Text>
            ) : null}
            {p.status !== "TODO" ? (
              <Text style={{ color: C.subtle, fontWeight: 400 }}>
                {" "}
                · {STATUS[p.status]?.toLowerCase()}
              </Text>
            ) : null}
          </Text>
          <Text style={{ width: 70, color: C.muted }}>{p.domain}</Text>
          <Text style={{ width: 50, color: C.muted }}>{EFFORT[p.effort]}</Text>
          <Text style={{ width: 40, textAlign: "right", color: C.ok, fontWeight: 700 }}>
            {p.gain > 0 ? `+${p.gain}` : "—"}
          </Text>
          <Text style={{ width: 66, textAlign: "right", color: C.muted }}>
            {p.dueAt
              ? new Date(p.dueAt).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })
              : "—"}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Deadlines({ data }: { data: ReportData }) {
  if (!data.deadlines.length) return null;
  return (
    <View style={{ marginTop: 22 }} wrap={false}>
      <Text style={s.h2}>Échéances réglementaires à venir</Text>
      {data.deadlines.map((d, i) => (
        <View key={i} style={s.tr}>
          <Text style={{ width: 90, fontWeight: 600 }}>{dateFmt.format(new Date(d.date))}</Text>
          <Text style={{ flex: 1 }}>{t(d.title)}</Text>
          <Text
            style={{
              width: 90,
              textAlign: "right",
              color: d.status === "Vérifiée" ? C.muted : C.warn,
            }}
          >
            {d.status}
          </Text>
        </View>
      ))}
      <Text style={{ marginTop: 6, fontSize: 7.5, color: C.subtle }}>
        Dates issues du calendrier réglementaire de Kairn, chacune liée à sa source officielle ; à
        confirmer avant toute décision.
      </Text>
    </View>
  );
}

function Method({ data }: { data: ReportData }) {
  return (
    <View wrap={false} style={{ marginTop: 22 }}>
      <Text style={s.h2}>Méthode et limites</Text>
      <Text style={s.muted}>
        {t(
          `Le score de chaque domaine pondère les réponses (oui = 1, en partie = 0,5, non ou je ne sais pas = 0 ; « non concerné » est exclu) par le poids et la criticité de chaque question. Une question critique restée sans réponse positive plafonne le domaine. Le score global est une moyenne pondérée des domaines. Les gains indiqués estiment les points gagnés si l'action est menée à bien. Référentiel ${data.referentialVersion}, figé pour cet audit.`,
        )}
      </Text>
      <View style={[s.card, { marginTop: 12 }]}>
        {data.notices.map((n) => (
          <Text key={n} style={{ fontWeight: 600 }}>
            {t(n)}
          </Text>
        ))}
        <Text style={[s.muted, { marginTop: 4 }]}>
          {t(
            "Ce document reflète les déclarations de l'entreprise et les preuves déposées à la date indiquée. Il ne constitue ni une certification ni un audit au sens d'une norme.",
          )}
        </Text>
      </View>
    </View>
  );
}

function Questions({ data }: { data: ReportData }) {
  const domains = [...new Set(data.questions.map((q) => q.domain))];
  return (
    <>
      {domains.map((d) => (
        <View key={d} style={{ marginBottom: 16 }}>
          <Text style={s.h2}>{d}</Text>
          {data.questions
            .filter((q) => q.domain === d)
            .map((q) => (
              <View key={q.id} style={s.tr} wrap={false}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text>
                    {t(q.text)}
                    {q.criticality === 3 ? (
                      <Text style={{ color: C.crit }}> · critique</Text>
                    ) : null}
                  </Text>
                  {q.comment ? (
                    <Text style={{ color: C.subtle, fontSize: 8, marginTop: 2 }}>
                      {t(q.comment)}
                    </Text>
                  ) : null}
                </View>
                <Text
                  style={{
                    width: 70,
                    fontWeight: 600,
                    color:
                      q.answer === "Oui"
                        ? C.ok
                        : q.answer === "Non"
                          ? C.crit
                          : q.answer === "En partie"
                            ? C.warn
                            : C.muted,
                  }}
                >
                  {q.answer ?? "Sans réponse"}
                </Text>
                <Text style={{ width: 50, textAlign: "right", color: C.subtle }}>
                  {q.evidences ? `${q.evidences} preuve${q.evidences > 1 ? "s" : ""}` : ""}
                </Text>
              </View>
            ))}
        </View>
      ))}
    </>
  );
}

export function ReportDocument({ data }: { data: ReportData }) {
  const title = `${data.kind === "EXECUTIVE" ? "Synthèse" : "Rapport détaillé"} — ${data.org.name}`;
  return (
    <Document
      title={title}
      author={company.legalName}
      creator="Kairn"
      producer="Kairn"
      language="fr-FR"
    >
      <Frame data={data}>
        <Summary data={data} />
      </Frame>
      <Frame data={data}>
        <Priorities data={data} limit={data.kind === "EXECUTIVE" ? 5 : 100} />
        <Deadlines data={data} />
        <Method data={data} />
      </Frame>
      {data.kind === "DETAILED" ? (
        <Frame data={data}>
          <Text style={[s.eyebrow, { marginBottom: 12 }]}>Réponses détaillées</Text>
          <Questions data={data} />
        </Frame>
      ) : null}
    </Document>
  );
}

export async function renderReportPdf(data: ReportData): Promise<Buffer> {
  registerFonts();
  return renderToBuffer(<ReportDocument data={data} />);
}
