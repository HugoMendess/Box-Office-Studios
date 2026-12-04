import { localeForLanguage, loadUISettings } from "./ui";
import { CROWD_NAME, CRITICS_NAME, DURATIONS, G, MARKETING_OPTIONS, MESES, PRESTIGE, RATINGS, ZONES } from "./constants";
import type { GameState, Person, Production } from "./types";

export function seededRand(seed: number) {
  let s = seed >>> 0;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashStr(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rand(a: number, b: number) {
  return a + Math.random() * (b - a);
}

export function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}

export function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)] as T;
}

export function initials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function avatarHue(name: string) {
  let hh = 0;
  for (let i = 0; i < name.length; i++) hh = name.charCodeAt(i) + ((hh << 5) - hh);
  return Math.abs(hh) % 360;
}

export function fmt(n: number) {
  const v = Number(n) || 0;
  const av = Math.abs(v);
  const sign = v < 0 ? "-" : "";
  if (av >= 1e9) {
    const b = av / 1e9;
    const txt = b.toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
    return sign + "US$ " + txt + "B";
  }
  const m = av / 1e6;
  const txt = m.toLocaleString("en-US", {
    minimumFractionDigits: m > 0 && m < 10 ? 1 : 0,
    maximumFractionDigits: 1,
  });
  return sign + "US$ " + txt + "M";
}

export function monthOfWeek(w: number) {
  return clamp(Math.ceil((w / 52) * 12), 1, 12);
}

export function firstThursday(year: number) {
  const d = new Date(Date.UTC(year, 0, 1));
  const delta = (4 - d.getUTCDay() + 7) % 7;
  d.setUTCDate(d.getUTCDate() + delta);
  return d;
}

export function releaseDate(year: number, week: number) {
  const d = firstThursday(year);
  d.setUTCDate(d.getUTCDate() + Math.max(0, week - 1) * 7);
  return d;
}

export function formatReleaseDate(year: number, week: number) {
  return releaseDate(year, week).toLocaleDateString(localeForLanguage(loadUISettings().language), { timeZone: "UTC", day: "2-digit", month: "long", year: "numeric" });
}

export function gameDateLabel(year: number, week: number) {
  return formatReleaseDate(year, week);
}

export function durationLabel(minutes: string | number) {
  const raw = String(minutes ?? "").trim();
  const legacy = raw.match(/^(\d+)h(?:([0-5]\d))?$/i);
  const parsed = legacy ? Number(legacy[1]) * 60 + Number(legacy[2] || 0) : Number(raw);
  const n = Math.max(60, Math.min(200, Number.isFinite(parsed) && parsed > 0 ? parsed : 120));
  const h = Math.floor(n / 60);
  const m = n % 60;
  return h + "H" + String(m).padStart(2, "0");
}

export function weeksBetween(fromYear: number, fromWeek: number, toYear: number, toWeek: number) {
  return (toYear - fromYear) * 52 + (toWeek - fromWeek);
}

export function futureReleaseOptions(st: Pick<GameState, "ano" | "week">) {
  const out: { year: number; week: number; label: string }[] = [];
  for (let y = st.ano; y <= st.ano + 2; y++) {
    const from = y === st.ano ? st.week + 1 : 1;
    for (let w = from; w <= 52; w++) out.push({ year: y, week: w, label: formatReleaseDate(y, w) });
  }
  return out;
}

export function zoneOf(w: number) {
  return ZONES.find((z) => w >= z.a && w <= z.b) || ZONES[0];
}

export function budgetTier(b: number): "indie" | "medio" | "block" {
  return b > 150e6 ? "block" : b >= 20e6 ? "medio" : "indie";
}

export function cinemaLetter(s: number) {
  if (s >= 97) return "A+";
  if (s >= 95) return "A";
  if (s >= 93) return "A";
  if (s >= 90) return Math.random() < 0.5 ? "A" : "A-";
  if (s >= 85) return "A-";
  if (s >= 80) return "B+";
  if (s >= 75) return "B";
  if (s >= 70) return "B-";
  if (s >= 65) return "C+";
  if (s >= 60) return "C";
  if (s >= 55) return "C-";
  if (s >= 50) return "D+";
  if (s >= 45) return "D";
  if (s >= 40) return "D-";
  return "F";
}

export function tomatoLabel(s: number) {
  return s >= 75 ? "🍅 Tomate Dourado" : s >= 60 ? "🍅 Maduro" : "🥔 Verde";
}

export function marketingTotal(p: { marketingSelections?: string[] }) {
  return (p.marketingSelections || []).reduce((sum, id) => {
    const m = MARKETING_OPTIONS.find((x) => x.id === id);
    return sum + (m ? m.valor : 0);
  }, 0);
}

export function marketingImpact(p: { marketingSelections?: string[] }) {
  return (p.marketingSelections || []).reduce((sum, id) => {
    const m = MARKETING_OPTIONS.find((x) => x.id === id);
    return sum + (m ? m.impacto : 0);
  }, 0);
}

/** Convert a rival marketing spend into the same 0–80 impact scale the player uses. */
export function impactFromSpend(marketing: number) {
  return clamp(Math.sqrt(Math.max(marketing, 0) / 1e6) * 2.35, 4, 80);
}

export function filmTitle(f: { title?: string; titulo?: string; nome?: string }) {
  return (f.title || f.titulo || f.nome || "Sem título").trim() || "Sem título";
}

export function franchiseName(p: { franchise?: string; customFranchise?: string }) {
  return p.franchise === "Nova franquia" ? p.customFranchise || "Nova franquia" : p.franchise || "Sem franquia";
}

export function filmBudgetTotal(p: { filmBudget?: number; orcamento?: number; producao?: number }) {
  return Math.max(0, p.filmBudget || p.orcamento || p.producao || 0);
}

export function feeTotal(p: { cast: { cache: number }[]; writer?: { cache: number } | null; dir?: { cache: number } | null }) {
  return p.cast.reduce((a, c) => a + c.cache, 0) + (p.writer ? p.writer.cache : 0) + (p.dir ? p.dir.cache : 0);
}

/** Crew, sets, VFX — scales with talent spend so opening isn't based on marketing alone. */
export function belowTheLine(fees: number) {
  return Math.max(8e6, fees * 0.95);
}

export function calculateFilmBudgetFromParts(p: {
  cast: { cache: number }[];
  writer?: { cache: number } | null;
  dir?: { cache: number } | null;
  marketingSelections?: string[];
}) {
  const fees = feeTotal(p);
  return fees + belowTheLine(fees);
}

export function grossRevenueFormula(us: number, intl: number, vod: number, bluray: number, streaming: number) {
  return us * 0.6 + intl * 0.5 + vod * 0.65 + bluray * 0.8 + streaming * 0.85;
}

export function realisticTheatricalCeiling(production: number, tier: "indie" | "medio" | "block") {
  const p = Math.max(8e6, production);
  if (tier === "indie") return Math.min(260e6, Math.max(110e6, 80e6 + p * 4.6));
  if (tier === "medio") return Math.min(950e6, Math.max(360e6, 170e6 + p * 3.5));
  // Blockbusters podem chegar a marcas históricas, mas 1B+ deve depender de
  // uma combinação excepcional de abertura, recepção e pernas; não é o padrão.
  return Math.min(3.5e9, Math.max(850e6, 450e6 + p * 3.15));
}

export function productionBudget(p: Production) {
  const fees = feeTotal(p);
  return Math.max(8e6, fees + belowTheLine(fees));
}

export function personCost(p: Person) {
  return p.roleKey === "elenco" ? p.fama * 300000 : p.roleKey === "diretores" ? p.fama * 350000 : p.fama * 200000;
}

export function getPerson(st: GameState, roleKey: "elenco" | "diretores" | "roteiristas", id: string) {
  return st.people[roleKey].find((p) => p.id === id);
}

export function isPersonBusy(st: GameState, id: string) {
  return st.productions.some(
    (p) => (p.writer && p.writer.id === id) || (p.dir && p.dir.id === id) || p.cast.some((c) => c.id === id),
  );
}

export function genreById(id: string) {
  return G.find((g) => g.id === id) || G[0];
}

export function randomDuration() {
  return pick(DURATIONS);
}

export function randomRating() {
  return pick(RATINGS);
}

export function isPrestige(genreId: string) {
  return PRESTIGE.includes(genreId);
}

export { CRITICS_NAME, CROWD_NAME };
