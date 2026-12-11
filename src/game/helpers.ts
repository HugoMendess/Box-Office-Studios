import { localeForLanguage, loadUISettings } from "./ui";
import { CROWD_NAME, CRITICS_NAME, DURATIONS, G, GENRE_SEASONS, MARKETING_OPTIONS, MESES, MONTH_WEEK_RANGES, PRESTIGE, RATINGS, ZONES } from "./constants";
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

/**
 * Formatos de exibição dos filmes dos rivais: os grandes lançamentos de
 * evento costumam sair em IMAX e, às vezes, em 3D (determinístico por filme).
 */
export function rivalFormats(f: { id?: string; titulo?: string; genreId?: string; genre?: string; filmBudget?: number; cost?: number }): string[] {
  const g = String(f.genreId || f.genre || "");
  const budget = Number(f.filmBudget || f.cost || 0);
  const ev = ["super", "acao", "ficcao", "fantasia", "animacao", "aventura", "monstro"].includes(g);
  if (!ev || budget < 90_000_000) return [];
  const h = hashStr("fmt|" + (f.id || f.titulo || ""));
  const out: string[] = [];
  if (budget >= 140_000_000 ? h % 10 < 8 : h % 10 < 4) out.push("imax");
  if (["animacao", "super", "ficcao", "fantasia", "monstro"].includes(g) && (h >> 4) % 10 < (budget >= 160_000_000 ? 6 : 3)) out.push("3d");
  if (budget >= 120_000_000 && (h >> 8) % 10 < (budget >= 180_000_000 ? 7 : 4)) out.push("plf");
  if (["super", "acao", "aventura", "monstro", "ficcao"].includes(g) && (h >> 12) % 10 < (budget >= 150_000_000 ? 5 : 2)) out.push("4dx");
  return out;
}

/** Formatos de exibição de qualquer filme (jogador: escolhidos no marketing; rivais: sorteados). */
export function filmFormatsOf(f: any): string[] {
  if (Array.isArray(f?.formats)) return f.formats;
  if (Array.isArray(f?.marketingSelections)) return f.marketingSelections.filter((x: string) => PREMIUM_FORMATS.includes(x));
  if (f?.isPlayer) return [];
  return rivalFormats(f || {});
}

/** Formatos premium de exibição (opções de marketing que viram selos no pôster). */
export const PREMIUM_FORMATS = ["imax", "3d", "plf", "4dx"];

export type FormatGross = { us: number; intl: number; global: number; shareUS: number; shareIntl: number };

/**
 * Quanto da bilheteria veio de ingressos IMAX e 3D. Filmes-evento concentram
 * mais salas premium; no exterior o 3D pesa mais que nos EUA. Determinístico por filme.
 */
export function premiumFormatGross(f: any): { imax: FormatGross | null; d3: FormatGross | null; plf: FormatGross | null; d4x: FormatGross | null } {
  const fm = filmFormatsOf(f);
  const g = String(f?.genreId || f?.genre || "");
  const us = Number(f?.theatricalUS || 0);
  const global = Number(f?.theatricalGlobal || f?.theatrical || 0);
  const intl = Number(f?.theatricalIntl || Math.max(0, global - us));
  const ev = ["super", "acao", "ficcao", "fantasia", "animacao", "aventura", "monstro"].includes(g);
  const horror = ["terror", "horror", "slasher"].includes(g);
  const h = hashStr("pfg|" + (f?.id || f?.titulo || f?.title || ""));
  const j = (k: number) => 0.82 + (((h >> k) & 0xff) / 255) * 0.36;
  const mk = (sUS: number, sIntl: number): FormatGross => {
    const a = us * sUS, b = intl * sIntl;
    return { us: a, intl: b, global: a + b, shareUS: sUS, shareIntl: sIntl };
  };
  const imax = fm.includes("imax") && global > 0 ? mk((ev ? 0.105 : horror ? 0.055 : 0.045) * j(0), (ev ? 0.07 : horror ? 0.04 : 0.03) * j(4)) : null;
  const d3 = fm.includes("3d") && global > 0 ? mk((g === "animacao" ? 0.26 : ev ? 0.21 : horror ? 0.13 : 0.07) * j(8), (g === "animacao" ? 0.38 : ev ? 0.33 : horror ? 0.18 : 0.1) * j(12)) : null;
  const plf = fm.includes("plf") && global > 0 ? mk((ev ? 0.09 : horror ? 0.05 : 0.04) * j(16), (ev ? 0.05 : 0.03) * j(20)) : null;
  const d4x = fm.includes("4dx") && global > 0 ? mk((ev ? 0.03 : horror ? 0.025 : 0.012) * j(24), (ev ? 0.045 : horror ? 0.035 : 0.015) * j(28)) : null;
  return { imax, d3, plf, d4x };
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
  const n = Math.max(40, Math.min(300, Number.isFinite(parsed) && parsed > 0 ? parsed : 120));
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

/** Mês (0–11) de uma semana do calendário. Com o ano, usa a data real da quinta-feira de estreia. */
export function monthIndexOf(week: number, year?: number) {
  if (year) return releaseDate(year, week).getUTCMonth();
  const idx = MONTH_WEEK_RANGES.findIndex(([a, b]) => week >= a && week <= b);
  return idx >= 0 ? idx : 0;
}

/** O gênero está na temporada ideal nesta semana? (fonte: GENRE_SEASONS) */
export function isInSeason(genreId: string, week: number, year?: number) {
  return (GENRE_SEASONS[genreId] || []).includes(monthIndexOf(week, year));
}

/** Gêneros em temporada numa semana. */
export function seasonGenres(week: number, year?: number) {
  return G.filter((g) => isInSeason(g.id, week, year)).map((g) => g.id);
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

export const CUSTOM_MARKETING_MAX = 400e6;

/** Alcance da verba livre de mídia: retorno decrescente (25M → 9, 100M → 18, 400M → 36). */
/**
 * Era do cinema: o mercado cresce como na vida real (2001 → hoje). No primeiro
 * ano da simulação o teto de estreias é ~45% menor; ele sobe aos poucos e
 * chega perto do nível atual depois de ~15 anos de jogo.
 */
export function marketEra(st: { ano: number; week?: number; startYear: number }) {
  const years = Math.max(0, (st.ano - st.startYear) + (Number(st.week) || 1) / 52);
  // Meio-termo: começa em 0.62 (antes 0.5) e amadurece um pouco mais rápido.
  return Math.min(1, 0.62 + 0.38 * (1 - Math.exp(-years / 6)));
}

/**
 * Maturidade de longo prazo do mercado (0 → 1): os recordes de bilheteria
 * sobem devagar, ao longo de 15–20 anos de jogo, e não em 2 ou 3.
 */
export function recordEra(st: { ano: number; week?: number; startYear: number }) {
  const years = Math.max(0, (st.ano - st.startYear) + (Number(st.week) || 1) / 52);
  return 1 - Math.exp(-years / 9);
}

/** Escala do ponto de saturação (bilheteria acumulada) conforme a era. */
export function saturationScale(st: { ano: number; week?: number; startYear: number }) {
  // Começo do jogo: o público "esgota" por volta de US$ 400M e 1B é façanha.
  // Com 15–20 anos de mercado, o ponto de saturação passa de US$ 900M e
  // fenômenos na casa dos US$ 2–3B voltam a ser possíveis (raros).
  // O bilhão é possível desde o 1º ano (com filme grande, gênero em alta e
  // campanha completa); o que cresce com os anos é o teto dos fenômenos.
  return 0.86 + 0.45 * recordEra(st);
}

/** Teto da razão exterior/EUA no acumulado: o mundo cresce com o tempo. */
export function maxIntlRatioFor(st: { ano: number; week?: number; startYear: number }) {
  return 2.15 + 0.45 * recordEra(st);
}

export function customMarketingImpact(value: number) {
  return Math.round(Math.sqrt(Math.max(0, value) / 1e6) * 1.8);
}

export function marketingTotal(p: { marketingSelections?: string[]; customMarketing?: number }) {
  return (p.marketingSelections || []).reduce((sum, id) => {
    const m = MARKETING_OPTIONS.find((x) => x.id === id);
    return sum + (m ? m.valor : 0);
  }, 0) + Math.max(0, Number(p.customMarketing) || 0);
}

export function marketingImpact(p: { marketingSelections?: string[]; customMarketing?: number }) {
  return (p.marketingSelections || []).reduce((sum, id) => {
    const m = MARKETING_OPTIONS.find((x) => x.id === id);
    return sum + (m ? m.impacto : 0);
  }, 0) + customMarketingImpact(Number(p.customMarketing) || 0);
}

/**
 * Verba de MÍDIA (anúncios, trailers, imprensa): é o que compra alcance.
 * Formatos premium (IMAX, 3D, PLF, 4DX) entram no custo, mas rendem pelo
 * ingresso mais caro (formatMult), não como campanha de divulgação.
 */
export function mediaSpend(p: { marketingSelections?: string[]; customMarketing?: number }) {
  return marketingTotal({ ...p, marketingSelections: (p.marketingSelections || []).filter((x) => !PREMIUM_FORMATS.includes(x)) });
}
export function mediaImpact(p: { marketingSelections?: string[]; customMarketing?: number }) {
  return marketingImpact({ ...p, marketingSelections: (p.marketingSelections || []).filter((x) => !PREMIUM_FORMATS.includes(x)) });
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

/**
 * Terror é o gênero mais barato de Hollywood: elenco pouco conhecido, poucos
 * cenários e quase nada de VFX. O primeiro filme custa ~40% do normal e cada
 * capítulo da franquia encarece (+12%) até chegar ao preço cheio.
 */
export const LOW_COST_GENRES = ["terror", "horror", "slasher"];
/** Gêneros "de baixo custo" de elenco: drama, thriller, comédia, suspense e crime. */
export const LEAN_GENRES = ["drama", "thriller", "comedia", "suspense", "crime"];
/** Custo do orçamento dos estúdios rivais (modelo antigo, mantido para o mercado). */
export function genreCostFactor(genre?: string, chapter = 1) {
  if (!LOW_COST_GENRES.includes(String(genre || ""))) return 1;
  return Math.min(1, 0.4 + Math.max(0, chapter - 1) * 0.12);
}
/**
 * Fator de cachê dos talentos (diretor, roteirista e elenco) do jogador.
 * Terror/horror/slasher e drama, thriller, comédia, suspense e crime pagam
 * cachês minúsculos no primeiro filme (menos de US$ 1M até para estrelas).
 * Em qualquer gênero, cada sequência encarece o elenco: a franquia valoriza
 * quem já está nela.
 */
export function talentCostFactor(genre?: string, chapter = 1) {
  const g = String(genre || "");
  const n = Math.max(0, chapter - 1);
  // Sequências encarecem aos poucos (reajuste de cachê), sem disparar:
  // terror/gêneros enxutos +35% por capítulo; os demais +6% (teto +30%).
  if (LOW_COST_GENRES.includes(g)) return Math.min(0.5, 0.026 * Math.pow(1.35, n));
  if (LEAN_GENRES.includes(g)) return Math.min(0.5, 0.028 * Math.pow(1.35, n));
  return Math.min(1.3, 1 + n * 0.06);
}

/** Crew, sets, VFX — scales with talent spend so opening isn't based on marketing alone. */
export function belowTheLine(fees: number, genre?: string) {
  return Math.max(minBelowTheLine(genre), fees * 0.95);
}
function minBelowTheLine(genre?: string) {
  const g = String(genre || "");
  return LOW_COST_GENRES.includes(g) ? 3e6 : LEAN_GENRES.includes(g) ? 5e6 : 8e6;
}

export function calculateFilmBudgetFromParts(p: {
  cast: { cache: number }[];
  writer?: { cache: number } | null;
  dir?: { cache: number } | null;
  marketingSelections?: string[];
  genre?: string;
}) {
  const fees = feeTotal(p);
  return fees + belowTheLine(fees, p.genre);
}

export function grossRevenueFormula(us: number, intl: number, vod: number, bluray: number, streaming: number) {
  return us * 0.6 + intl * 0.5 + vod * 0.7 + bluray * 0.8 + streaming * 1;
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
  return Math.max(minBelowTheLine(p.genre), fees + belowTheLine(fees, p.genre));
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
