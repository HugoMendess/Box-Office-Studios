import { STUDIOS } from "./constants";
import { cinemaLetter, filmTitle, rivalFormats, franchiseName, genreById, getPerson, grossRevenueFormula, weeksBetween } from "./helpers";
import { studioCatalogFor, type CatalogFilm } from "./market";
import type { ActiveRelease, GameState, HistoryFilm, MarketFilm, Production } from "./types";

export type AnyFilm = {
  id: string;
  title: string;
  titulo: string;
  genre: string;
  genreId: string;
  franchise: string;
  duration: string;
  rating: string;
  /** Formatos de exibição (IMAX, 3D) — aparecem no pôster. */
  formats?: string[];
  filmBudget: number;
  marketing: number;
  critics: number | null;
  audience: number | null;
  cinemaScore: string;
  tomato?: string;
  dirNome: string;
  writerNome: string;
  castNames: string[];
  castIds?: { id: string; role: "protagonista" | "coadjuvante" | "apoio" }[];
  releaseYear: number;
  releaseWeek: number;
  stage?: string;
  weeklyUS?: number[];
  weeklyIntl?: number[];
  weeklyGlobal?: number[];
  theatrical: number;
  theatricalUS: number;
  theatricalIntl: number;
  previewUS: number;
  previewIntl: number;
  previewGlobal: number;
  openingUS: number;
  openingGlobal: number;
  releaseDate?: string;
  lifetimeGross: number;
  profit: number;
  cost: number;
  vodRevenue: number;
  blurayRevenue: number;
  streamHistory?: { platform: string; weeks: number; bid: number }[];
  boxOfficeRecords?: { category: string; rank: number; year: number }[];
  streamingRecord?: { rank: number; year: number; platform: string };
  offers?: { platform: string; bid: number }[] | null;
  currentDeal?: { platform: string; weeks: number; bid: number; weekInDeal?: number } | null;
  studioNome: string;
  won: boolean;
  nominations?: string[];
  awards?: string[];
  isPlayer: boolean;
  modo?: string;
  kind: "production" | "scheduled" | "active" | "history" | "market" | "catalog";
  cinemaWeeksTotal?: number;
  extWeeks?: number;
  streamingWeeksNeeded?: number;
  streamingWeeksDone?: number;
  source: Production | ActiveRelease | HistoryFilm | MarketFilm | CatalogFilm;
};

/**
 * Availability of review scores follows the theatrical calendar:
 * critics are published two weeks before the Thursday preview; audience/CinemaTrend
 * become available on Friday, after the Thursday preview. Since the game advances
 * in weekly turns anchored on Thursday, the release week represents the post-preview
 * Friday window.
 */
function visibleReviews(
  st: GameState,
  releaseYear: number,
  releaseWeek: number,
  critics: number | null | undefined,
  audience: number | null | undefined,
  cinemaScore: string | null | undefined,
  dateSelected = true,
) {
  if (!dateSelected) return { critics: null, audience: null, cinemaScore: "—" };
  const delta = weeksUntilRelease(st, releaseYear, releaseWeek);
  const criticsVisible = criticsVisibleAt(critics, delta);
  // A release week is Thursday preview through Sunday; audience/CinemaTrend unlocks Friday,
  // represented by the first weekly turn after the release week.
  const audienceVisible = delta <= 0;
  return {
    critics: criticsVisible ? (critics ?? null) : null,
    audience: audienceVisible ? (audience ?? null) : null,
    cinemaScore: audienceVisible ? (cinemaScore || (audience != null ? cinemaLetter(audience) : "—")) : "—",
  };
}

export function findAnyFilm(st: GameState, id: string): AnyFilm | null {
  const prod = st.productions.find((x) => x.id === id);
  if (prod) return fromProduction(st, prod, prod.stage === "scheduled" ? "scheduled" : "production");
  const sch = st.scheduledReleases.find((x) => x.id === id);
  if (sch) return fromProduction(st, sch, "scheduled");
  const act = st.activeReleases.find((x) => x.id === id);
  if (act) return fromActive(st, act);
  const hist = st.history.find((x) => x.id === id);
  if (hist) return fromHistory(st, hist);
  const rel = (st.releasedFilms || []).find((x) => x.id === id);
  if (rel) return fromHistory(st, rel);
  const mkt = st.marketFilms.find((x) => x.id === id);
  if (mkt) return fromMarket(st, mkt);
  for (const s of STUDIOS) {
    const hit = studioCatalogFor(s.nome, st.startYear, st.ano).find((f) => f.id === id);
    if (hit) return fromCatalog(hit, st.startYear);
  }
  return null;
}

function fromProduction(st: GameState, p: Production, kind: AnyFilm["kind"]): AnyFilm {
  const g = genreById(p.genre);
  const reviews = p.reviews;
  const visible = visibleReviews(st, p.releaseYear || st.ano, p.releaseWeek || st.week, reviews?.critics, reviews?.audience, reviews?.cinema, p.releaseDateSelected ?? kind === "scheduled");
  return {
    id: p.id,
    title: filmTitle(p),
    titulo: filmTitle(p),
    genre: g.nome,
    genreId: p.genre,
    franchise: franchiseName(p),
    duration: p.duration || "120",
    rating: p.rating || "PG-13",
    formats: (p.marketingSelections || []).filter((x) => ["imax", "plf", "4dx", "3d"].includes(x)),
    filmBudget: p.filmBudget || 0,
    marketing: p.marketing || 0,
    critics: visible.critics,
    audience: visible.audience,
    cinemaScore: visible.cinemaScore,
    tomato: reviews?.tomato,
    dirNome: p.dirName || (p.dir ? getPerson(st, "diretores", p.dir.id)?.nome : undefined) || "—",
    writerNome: p.writerName || (p.writer ? getPerson(st, "roteiristas", p.writer.id)?.nome : undefined) || "—",
    castNames: p.castNames?.length ? p.castNames : p.cast.map((c) => getPerson(st, "elenco", c.id)?.nome || "—"),
    castIds: p.cast.map((c) => ({ id: c.id, role: c.role })),
    releaseYear: p.releaseYear || st.ano,
    releaseWeek: p.releaseWeek || st.week,
    stage: p.stage,
    theatrical: 0,
    theatricalUS: 0,
    theatricalIntl: 0,
    previewUS: 0, previewIntl: 0, previewGlobal: 0, openingUS: 0, openingGlobal: 0,
    lifetimeGross: 0,
    profit: 0,
    cost: p.totalCost || p.filmBudget || 0,
    vodRevenue: 0,
    blurayRevenue: 0,
    studioNome: st.studio,
    won: false,
    isPlayer: true,
    modo: p.modo,
    kind,
    source: p,
  };
}

function fromActive(st: GameState, r: ActiveRelease): AnyFilm {
  const visible = visibleReviews(st, r.releaseYear, r.releaseWeek, r.critics, r.audience, r.cinemaScore, true);
  return {
    id: r.id,
    title: filmTitle(r),
    titulo: filmTitle(r),
    genre: r.genreNome,
    genreId: r.genreId,
    franchise: r.franchise,
    duration: r.duration,
    rating: r.rating,
    formats: r.formats || (r.isPlayer ? [] : rivalFormats(r)),
    filmBudget: r.filmBudget,
    marketing: r.marketing,
    critics: visible.critics,
    audience: visible.audience,
    cinemaScore: visible.cinemaScore,
    dirNome: r.dirNome,
    writerNome: r.writerNome,
    castNames: r.castNames,
    castIds: r.castIds,
    releaseYear: r.releaseYear,
    releaseWeek: r.releaseWeek,
    stage: r.stage,
    weeklyUS: r.weeklyUS,
    weeklyIntl: r.weeklyIntl,
    weeklyGlobal: r.weeklyGlobal,
    theatrical: r.theatrical,
    theatricalUS: r.theatricalUS || r.weeklyUS.reduce((a, b) => a + b, 0),
    theatricalIntl: r.theatricalIntl || r.weeklyIntl.reduce((a, b) => a + b, 0),
    previewUS: r.previewUS || 0, previewIntl: r.previewIntl || 0, previewGlobal: r.previewGlobal || 0,
    openingUS: r.openingUS || r.weeklyUS[0] || 0, openingGlobal: r.openingGlobal || r.weeklyGlobal[0] || 0, releaseDate: r.releaseDate,
    lifetimeGross: grossRevenueFormula(r.theatricalUS || 0, r.theatricalIntl || 0, r.vodRevenue || 0, r.blurayRevenue || 0, r.streamHistory.reduce((a, d) => a + d.bid, 0)),
    profit: grossRevenueFormula(r.theatricalUS || 0, r.theatricalIntl || 0, r.vodRevenue || 0, r.blurayRevenue || 0, r.streamHistory.reduce((a, d) => a + d.bid, 0)) - r.cost,
    cost: r.cost,
    vodRevenue: r.vodRevenue,
    blurayRevenue: r.blurayRevenue,
    streamHistory: r.streamHistory,
    offers: r.offers,
    currentDeal: r.currentDeal,
    studioNome: st.studio,
    won: !!r.won,
    nominations: r.nominations,
    awards: r.awards,
    isPlayer: true,
    kind: "active",
    cinemaWeeksTotal: r.cinemaWeeksTotal,
    extWeeks: r.extWeeks,
    streamingWeeksNeeded: r.streamingWeeksNeeded,
    streamingWeeksDone: r.streamingWeeksDone,
    source: r,
  };
}

function fromHistory(st: GameState, f: HistoryFilm): AnyFilm {
  const visible = visibleReviews(st, f.releaseYear || f.ano, f.releaseWeek || f.week, f.critics, f.audience, f.cinemaScore, true);
  return {
    id: f.id,
    title: filmTitle(f),
    titulo: filmTitle(f),
    genre: f.genre,
    genreId: f.genreId,
    franchise: f.franchise || "Sem franquia",
    duration: f.duration || "120",
    rating: f.rating || "PG-13",
    formats: f.formats || (f.isPlayer ? [] : rivalFormats(f)),
    filmBudget: f.filmBudget || f.cost,
    marketing: f.marketing || 0,
    critics: visible.critics,
    audience: visible.audience,
    cinemaScore: visible.cinemaScore,
    dirNome: f.dirNome,
    writerNome: f.writerNome,
    castNames: f.castNames,
    castIds: f.castIds,
    releaseYear: f.releaseYear || f.ano,
    releaseWeek: f.releaseWeek || f.week,
    weeklyUS: f.weeklyUS,
    weeklyIntl: f.weeklyIntl,
    weeklyGlobal: f.weeklyGlobal,
    theatrical: f.theatrical,
    theatricalUS: f.theatricalUS || 0,
    theatricalIntl: f.theatricalIntl || 0,
    previewUS: f.previewUS || 0, previewIntl: f.previewIntl || 0, previewGlobal: f.previewGlobal || 0,
    openingUS: f.openingUS || f.weeklyUS?.[0] || 0, openingGlobal: f.openingGlobal || f.weeklyGlobal?.[0] || 0, releaseDate: f.releaseDate,
    lifetimeGross: f.lifetimeGross,
    profit: f.profit,
    cost: f.cost,
    vodRevenue: f.vodRevenue || 0,
    blurayRevenue: f.blurayRevenue || 0,
    streamHistory: f.streamHistory,
    studioNome: f.studioNome || st.studio,
    won: f.won,
    nominations: f.nominations,
    awards: f.awards,
    isPlayer: f.isPlayer !== false && (f.studioNome || st.studio) === st.studio,
    kind: "history",
    source: f,
  };
}

function fromMarket(st: GameState, f: MarketFilm): AnyFilm {
  const visible = visibleReviews(st, f.releaseYear || st.ano, f.releaseWeek || st.week, f.critics, f.audience, f.cinemaScore, true);
  return {
    id: f.id,
    title: filmTitle(f),
    titulo: filmTitle(f),
    genre: f.genre,
    genreId: f.genreId,
    franchise: f.franchise,
    duration: f.duration,
    rating: f.rating,
    formats: rivalFormats(f),
    filmBudget: f.filmBudget,
    marketing: f.marketing,
    critics: visible.critics,
    audience: visible.audience,
    cinemaScore: visible.cinemaScore,
    tomato: f.tomato,
    dirNome: f.dirNome,
    writerNome: f.writerNome,
    castNames: f.castNames,
    releaseYear: f.releaseYear,
    releaseWeek: f.releaseWeek,
    stage: f.stage,
    weeklyUS: f.weeklyUS,
    weeklyIntl: f.weeklyIntl,
    weeklyGlobal: f.weeklyGlobal,
    theatrical: f.theatrical,
    theatricalUS: f.theatricalUS || f.weeklyUS.reduce((a, b) => a + b, 0),
    theatricalIntl: f.theatricalIntl || f.weeklyIntl.reduce((a, b) => a + b, 0),
    previewUS: f.previewUS || 0, previewIntl: f.previewIntl || 0, previewGlobal: f.previewGlobal || 0,
    openingUS: f.openingUS || f.weeklyUS?.[0] || 0, openingGlobal: f.openingGlobal || f.opening || f.weeklyGlobal?.[0] || 0,
    lifetimeGross: grossRevenueFormula(f.theatricalUS || 0, f.theatricalIntl || 0, f.vodRevenue || 0, f.blurayRevenue || 0, (f.streamHistory || []).reduce((a, d) => a + d.bid, 0)),
    profit: grossRevenueFormula(f.theatricalUS || 0, f.theatricalIntl || 0, f.vodRevenue || 0, f.blurayRevenue || 0, (f.streamHistory || []).reduce((a, d) => a + d.bid, 0)) - (f.filmBudget + f.marketing),
    cost: f.filmBudget + f.marketing,
    vodRevenue: f.vodRevenue || 0,
    blurayRevenue: f.blurayRevenue || 0,
    streamHistory: f.streamHistory,
    studioNome: f.studioNome,
    won: f.won,
    nominations: f.nominations,
    awards: f.awards,
    isPlayer: false,
    kind: "market",
    source: f,
  };
}

function fromCatalog(f: CatalogFilm, startYear = new Date().getFullYear()): AnyFilm {
  return {
    id: f.id,
    title: filmTitle(f),
    titulo: filmTitle(f),
    genre: f.genre,
    genreId: f.genreId,
    franchise: f.franchise,
    duration: f.duration,
    rating: f.rating,
    formats: rivalFormats(f),
    filmBudget: f.filmBudget,
    marketing: f.marketing,
    critics: f.critics,
    audience: f.audience,
    cinemaScore: f.cinemaScore,
    tomato: f.tomato,
    dirNome: f.dirNome,
    writerNome: f.writerNome,
    castNames: f.castNames,
    releaseYear: f.releaseYear || startYear,
    releaseWeek: 1,
    theatrical: f.lifetimeGross,
    theatricalUS: f.opening,
    theatricalIntl: Math.max(0, f.lifetimeGross - f.opening),
    previewUS: 0, previewIntl: 0, previewGlobal: 0, openingUS: f.opening, openingGlobal: f.opening,
    lifetimeGross: f.lifetimeGross,
    profit: 0,
    cost: f.filmBudget,
    vodRevenue: 0,
    blurayRevenue: 0,
    studioNome: f.studioNome,
    won: f.won,
    isPlayer: false,
    kind: "catalog",
    source: f,
  };
}

export function weeksUntilRelease(st: GameState, year: number, week: number) {
  return weeksBetween(st.ano, st.week, year, week);
}

/**
 * Embargo da crítica: quanto melhor o filme, mais cedo o estúdio libera as
 * resenhas. Ótimo (80+) = 3 semanas antes · bom (70–79) = 2 · fraco (55–69) = 1 ·
 * horrível (0–54) = só na semana da estreia.
 */
export function criticsRevealWeeks(critics: number) {
  return critics >= 80 ? 3 : critics >= 70 ? 2 : critics >= 55 ? 1 : 0;
}

/** Primeiras reações (sessões para a imprensa). Filmes horríveis não têm: o estúdio esconde dos críticos. */
export function firstReactionWeeks(critics: number): number | null {
  return critics >= 80 ? 4 : critics >= 70 ? 3 : critics >= 55 ? 2 : null;
}

export function criticsVisibleAt(critics: number | null | undefined, weeksLeft: number) {
  return critics != null && weeksLeft <= criticsRevealWeeks(Number(critics));
}

export function allRatedFilms(st: GameState): AnyFilm[] {
  const mine = [
    ...st.history.map((f) => fromHistory(st, f)),
    ...st.activeReleases.map((f) => fromActive(st, f)),
    ...st.scheduledReleases.filter((p) => p.reviews).map((p) => fromProduction(st, p, "scheduled")),
    ...st.productions.filter((p) => p.reviews).map((p) => fromProduction(st, p, "production")),
  ];
  const rivals = [
    ...st.marketFilms.map((f) => fromMarket(st, f)),
    ...(st.releasedFilms || []).filter((f) => !f.isPlayer).map((f) => fromHistory(st, f)),
    ...STUDIOS.flatMap((s) => studioCatalogFor(s.nome, st.startYear, st.ano).map((f) => fromCatalog(f, st.startYear))),
  ];
  const seen = new Set<string>();
  const out: AnyFilm[] = [];
  for (const f of [...mine, ...rivals]) {
    const key = f.studioNome + "|" + f.title;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(f);
  }
  return out;
}
