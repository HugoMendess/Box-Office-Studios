import { CINEMA_WEEKS, MAX_CINEMA_WEEKS, minIntlRatio, blurayFromTheatrical, competitionDrag, secondWeekendBand, competitiveOpeningCap, compressOpening, computeOpening, projectRun, INTL_SHARE, defaultIntlLegs, legsMultiplier, studioCut, vodFromTheatrical, weeklyDrop } from "./boxoffice";
import {
  BASE_GENRE_TRENDS,
  EVENT_GENRES,
  EVENTS,
  FACILITIES,
  FACILITY_MAX,
  FILM_TYPES,
  G,
  GENRE_TREND_PROFILES,
  PRESTIGE,
  RIVAL_FRANCHISES,
  RIVAL_STUDIOS,
  RIVAL_TITLES,
  SCRIPT_LOGLINES,
  STORY_STYLES,
  STUDIOS,
  TIERS,
  facilityBuildWeeks,
  facilityUpgradeCost,
  facilityUpkeep,
  seasonHint,
} from "./constants";
import { localeForLanguage, loadUISettings } from "./ui";
import { runYearAwards } from "./awards";
import { processAuctions } from "./auctions";
import {
  budgetTier,
  cinemaLetter,
  clamp,
  feeTotal,
  calculateFilmBudgetFromParts,
  grossRevenueFormula,
  filmBudgetTotal,
  filmTitle,
  fmt,
  franchiseName,
  genreById,
  getPerson,
  isInSeason,
  marketingImpact,
  marketingTotal,
  mediaImpact,
  mediaSpend,
  pick,
  productionBudget,
  rand,
  tomatoLabel,
  zoneOf,
  releaseDate,
  realisticTheatricalCeiling,
  weeksBetween, marketEra, saturationScale, maxIntlRatioFor,
  genreCostFactor,
  talentCostFactor,
  gameDateLabel,
  LOW_COST_GENRES,
} from "./helpers";
import { PLATFORMS, VOD_PLATFORMS, mixedScores, processMarket, seedMarket } from "./market";
import { ageUpPeople, initPeople } from "./people";
import { FACILITY_UNLOCK, RANK_PERKS, STUDIO_RANKS, computedRankIdx, perks, rankIdx } from "./progression";
import { pushNews, weeklyNews } from "./news";
import type { FestivalId, FestivalRun, MerchDeal, StreamRun, TrailerKind } from "./types";
import { criticsVisibleAt } from "./lookup";
import { careerPerks, checkMilestones, initCareer, trackWeekend, xpForCareerEnd, xpForRelease } from "./career";
import { pickGenreTitle } from "./titles";
import { initPlayerStock, initRivalStocks, markPlayerRelease, onPlayerCareerEnd, onPlayerOpening, playerStockShock, weeklyStockTick } from "./stocks";
import {
  creditBoxOffice,
  industryBaseline,
  initStudioBooks,
  resetYearBooks,
  syncPlayerBooks,
  yearBoxOfficeRows,
  yearEndCopy,
} from "./studios";
import type {
  ActiveRelease,
  CastSlot,
  GameState,
  HistoryFilm,
  Person,
  Production,
  Reviews,
} from "./types";

export function toast(st: GameState, msg: string, kind = "err") {
  st.toast = { msg, kind, key: Math.random() };
}

export function unlock(st: GameState, id: string, txt: string) {
  if (!st.achievements.find((a) => a.id === id)) st.achievements.push({ id, txt });
}

function initPlatformCatalog() {
  const cat: GameState["platformCatalog"] = {};
  PLATFORMS.forEach((pl) => {
    cat[pl.nome] = Array.from({ length: 9 }, () => ({
      titulo: pick(RIVAL_TITLES),
      viewScore: Math.round(rand(35, 95)),
      semanas: 1,
      isPlayer: false,
    }));
  });
  return cat;
}

export function fresh(name?: string, icon?: string, budget?: number, startYear?: number): GameState {
  const gt: Record<string, number> = {};
  G.forEach((g) => {
    gt[g.id] = BASE_GENRE_TRENDS[g.id] ?? 60;
  });
  // O mercado sempre começa com uma tendência líder claramente aquecida.
  const initialLeader = G.reduce((best, g) => (gt[g.id] > gt[best.id] ? g : best), G[0]);
  gt[initialLeader.id] = 100;
  const studioName = name || "Meu Estúdio";
  const studioIcon = icon || "🎬";
  const cash = budget || 500e6;
  const baseline = industryBaseline();
  const st: GameState = {
    studio: studioName,
    icon: studioIcon,
    money: cash,
    startBudget: cash,
    rep: 0,
    filme: 1,
    startYear: Math.max(1970, Math.min(2100, Number(startYear) || 1970)),
    ano: Math.max(1970, Math.min(2100, Number(startYear) || 1970)),
    week: 1,
    history: [],
    achievements: [],
    people: initPeople(),
    contracts: {},
    productions: [],
    managingProduction: null,
    newProd: {
      tipoFilme: "",
      roteiroEstilo: "rags-to-riches",
      genre: "",
      modo: "cinema",
      title: "",
      duration: "120",
      rating: "PG-13",
      franchise: "Sem franquia",
      customFranchise: "",
      filmBudget: 0,
      marketing: 0,
      marketingSelections: [],
    },
    auctions: [],
    studioTab: "gigante",
    activeReleases: [],
    scheduledReleases: [],
    viewingRelease: null,
    viewingFilm: null,
    viewingFranchise: null,
    viewingStudio: null,
    vodCharts: [],
    chartsTab: "streaming",
    viewingPlatform: null,
    viewingPerson: null,
    navHistory: [],
    platformCatalog: initPlatformCatalog(),
    genreTrends: gt,
    event: "normal",
    lastResult: null,
    ended: false,
    view: "hq",
    picker: null,
    streamCharts: [],
    showCalendar: false,
    showAwards: false,
    awardsResult: null,
    awardsHistory: [],
    boxOfficeModal: null,
    boxOfficeSelectedYear: startYear || new Date().getFullYear(),
    boxOfficeSelectedWeek: 1,
    boxOfficeRanking: "year",
    weekReports: [],
    toast: null,
    confirm: null,
    rivals: RIVAL_STUDIOS.map((n) => ({ nome: n, total: rand(40e6, 90e6) })),
    marketFilms: [],
    releasedFilms: [],
    nowPlayingTab: "cartaz",
    studioBooks: initStudioBooks(studioName, studioIcon, cash),
    newsQueue: [],
    activeFlash: null,
    yearBoxOfficeUS: 0,
    yearBoxOfficeGlobal: 0,
    lastYearBoxOfficeUS: baseline.us,
    lastYearBoxOfficeGlobal: baseline.global,
    yearEndReport: null,
    milestonesHit: [],
    facilities: {},
    scriptMarket: [],
    lastWeekend: null,
    cashHistory: [cash],
    rankIdx: 0,
    pendingPromotion: null,
    construction: null,
    version: 5,
  };
  st.marketFilms = seedMarket(st);
  refreshScriptMarket(st, 6);
  st.stock = initPlayerStock(st);
  st.stockMarket = initRivalStocks();
  st.career = initCareer();
  return st;
}

/* ------------------------------------------------------------------ */
/* Instalações do estúdio                                              */
/* ------------------------------------------------------------------ */

export function facilityLevel(st: Pick<GameState, "facilities">, id: string) {
  return clamp(Number(st.facilities?.[id] || 0), 0, FACILITY_MAX);
}

export function upgradeFacility(st: GameState, id: string) {
  const def = FACILITIES.find((f) => f.id === id);
  if (!def) return;
  const level = facilityLevel(st, id);
  if (level >= FACILITY_MAX) {
    toast(st, `${def.nome} já está no nível máximo.`);
    return;
  }
  const need = FACILITY_UNLOCK[id] ?? 0;
  if (rankIdx(st) < need) {
    toast(st, `${def.nome} é liberada quando o estúdio chegar a ${STUDIO_RANKS[need].nome}.`);
    return;
  }
  const cap = perks(st).facilityCap;
  if (level >= cap) {
    const needIdx = RANK_PERKS.findIndex((p) => p.facilityCap > level);
    toast(st, `Seu estúdio só comporta ${def.nome} até o nível ${cap} por enquanto. O nível ${level + 1} é liberado em ${STUDIO_RANKS[Math.max(0, needIdx)].nome}.`);
    return;
  }
  if (st.construction) {
    const busy = FACILITIES.find((f) => f.id === st.construction!.id);
    toast(st, `Sua equipe de obras já está construindo ${busy?.nome || "outra instalação"} (${st.construction.weeksLeft} sem. restantes). Uma obra por vez.`);
    return;
  }
  const cost = facilityUpgradeCost(def.base, level);
  if (st.money < cost) {
    toast(st, `Dinheiro insuficiente. A melhoria custa ${fmtMoney(cost)}.`);
    return;
  }
  st.money -= cost;
  const weeks = facilityBuildWeeks(level + 1);
  st.construction = { id, toLevel: level + 1, weeksLeft: weeks, total: weeks, cost };
  toast(st, `🏗️ Obra iniciada: ${def.nome} nível ${level + 1}. Fica pronta em ${weeks} semanas.`, "ok");
}

/** Manutenção semanal de todas as instalações construídas. */
export function weeklyUpkeep(st: Pick<GameState, "facilities">) {
  return FACILITIES.reduce((a, f) => a + facilityUpkeep(f.base, facilityLevel(st, f.id)), 0);
}

/** Semanas de roteiro e de filmagem (10 semanas de produção no total). */
export const WRITING_WEEKS = 4;
export const FILMING_WEEKS = 6;

const TRACK_POINTS = [6, 4, 2, 1];

/** Relatórios de tracking a 6, 4, 2 e 1 semana da estreia de cada filme agendado. */
function checkTracking(st: GameState) {
  st.scheduledReleases.forEach((p) => {
    if (p.modo === "streaming") return;
    const left = weeksBetween(st.ano, st.week, p.releaseYear, p.releaseWeek);
    if (left <= 0) return;
    const due = TRACK_POINTS.filter((t) => left <= t && !(p.trackingDone || []).includes(t));
    if (!due.length) return;
    p.trackingDone = [...(p.trackingDone || []), ...due];
    const pr = projectOpening(st, p, p.releaseYear, p.releaseWeek, 30);
    const prev = (p.trackingHistory || [])[(p.trackingHistory || []).length - 1];
    const point = { weeksLeft: left, low: pr.low.us, mid: pr.mid.us, high: pr.high.us, global: pr.mid.global, total: pr.totalGlobal, year: st.ano, week: st.week };
    p.trackingHistory = [...(p.trackingHistory || []), point];
    st.pendingTracking = [...(st.pendingTracking || []).filter((r) => r.filmId !== p.id), {
      ...point, filmId: p.id, titulo: filmTitle(p), genreId: p.genre, prevMid: prev?.mid ?? null,
      inSeason: pr.inSeason, bestMonths: pr.bestMonths, pressure: pr.pressure, releaseYear: p.releaseYear, releaseWeek: p.releaseWeek,
      critics: criticsVisibleAt(p.reviews?.critics, left) ? p.reviews?.critics : undefined,
      competitors: pr.competitors.filter((c) => !c.mine).slice(0, 4).map((c) => ({ titulo: c.titulo, studioNome: c.studioNome, openingUS: c.openingUS, genreId: c.genreId })),
    }];
  });
}

function processConstruction(st: GameState) {
  st.money -= weeklyUpkeep(st);
  const c = st.construction;
  if (!c) return;
  c.weeksLeft -= 1;
  if (c.weeksLeft > 0) return;
  const def = FACILITIES.find((f) => f.id === c.id);
  st.facilities = { ...(st.facilities || {}), [c.id]: c.toLevel };
  st.construction = null;
  st.newsQueue.push({ id: "obra-" + c.id + "-" + c.toLevel + "-" + st.ano + "-" + st.week, kind: "milestone", title: "🏗️ Obra concluída", text: `${def?.icone || ""} ${def?.nome || "Instalação"} chegou ao nível ${c.toLevel}. Os bônus já valem para os próximos filmes.` });
  toast(st, `🏗️ ${def?.nome} nível ${c.toLevel} inaugurado!`, "ok");
  pushNews(st, { cat: "estudio", studio: st.studio, tone: "up", weight: 1, headline: `${st.studio} inaugura ${def?.nome} nível ${c.toLevel}`, body: "A nova estrutura já beneficia as próximas produções do estúdio." });
  if (FACILITIES.every((f) => facilityLevel(st, f.id) >= 3)) unlock(st, "complexo", "🏗️ Complexo de Estúdios (todas as instalações nível 3)");
}

function fmtMoney(n: number) {
  return "US$ " + (n / 1e6).toLocaleString("en-US", { maximumFractionDigits: 1 }) + "M";
}

/** Desconto de cachê da Agência de Talentos. */
function talentDiscount(st: Pick<GameState, "facilities">) {
  return (1 - facilityLevel(st, "talent") * 0.05) * (1 - careerPerks(st as GameState).feeDiscount);
}

/* ------------------------------------------------------------------ */
/* Mercado de Roteiros                                                 */
/* ------------------------------------------------------------------ */

function scriptTitle(st: GameState, genreId: string) {
  const taken = new Set(
    [...st.history, ...st.productions, ...st.scheduledReleases, ...st.activeReleases, ...st.marketFilms, ...(st.releasedFilms || []), ...(st.scriptMarket || [])]
      .map((f: any) => String(f.titulo || f.title || "").toLocaleLowerCase()),
  );
  return pickGenreTitle(genreId, Math.random, (t) => taken.has(t.toLocaleLowerCase()));
}

function makeScriptOffer(st: GameState) {
  const busy = new Set(st.productions.flatMap((p) => [p.writer?.id, p.dir?.id, ...p.cast.map((c) => c.id)]).filter(Boolean) as string[]);
  const listed = new Set((st.scriptMarket || []).map((s) => s.writerId));
  const writers = st.people.roteiristas.filter((p) => p.status === "ativo" && !busy.has(p.id) && !listed.has(p.id));
  if (!writers.length) return null;
  const writer = pick(writers);
  // Gêneros em alta aparecem mais no mercado, como na vida real.
  const genres = G.slice().sort((a, b) => (st.genreTrends[b.id] || 0) - (st.genreTrends[a.id] || 0));
  const genre = Math.random() < 0.55 ? pick(genres.slice(0, 7)) : pick(genres);
  const affinity = writer.affin[genre.id] ?? 50;
  // Roteiristas de elite não vendem para estúdios pequenos: a qualidade máxima
  // disponível no mercado cresce com o rank do estúdio.
  const quality = Math.round(clamp(writer.fama * 0.5 + affinity * 0.2 + rand(14, 34), 35, perks(st).scriptCap));
  const price = Math.round(clamp(0.6e6 + Math.pow(quality / 100, 3) * 26e6 * rand(0.85, 1.15), 0.6e6, 32e6) / 1e5) * 1e5;
  const loglines = SCRIPT_LOGLINES[genre.id] || SCRIPT_LOGLINES.default;
  return {
    id: "s" + Math.random().toString(36).slice(2, 9),
    titulo: scriptTitle(st, genre.id),
    genreId: genre.id,
    roteiroEstilo: pick(STORY_STYLES).id,
    logline: pick([...loglines, ...SCRIPT_LOGLINES.default]),
    quality,
    price,
    writerId: writer.id,
    writerNome: writer.nome,
    weeksLeft: Math.floor(rand(4, 11)),
    rating: genre.id === "terror" || genre.id === "horror" || genre.id === "slasher" || genre.id === "crime" ? "R" : genre.id === "animacao" ? pick(["G", "PG"]) : pick(["PG", "PG-13", "PG-13", "R"]),
    duration: String(Math.round(rand(95, 150) / 5) * 5),
  };
}

/**
 * Sem `fillTo`: passagem semanal (ofertas envelhecem, ~1 nova a cada 2 semanas,
 * mínimo de 3 no mercado). Com `fillTo`: preenche o mercado até esse total
 * (início de jogo / saves antigos).
 */
export function refreshScriptMarket(st: GameState, fillTo?: number) {
  st.scriptMarket = (st.scriptMarket || [])
    .map((s) => (fillTo ? s : { ...s, weeksLeft: s.weeksLeft - 1 }))
    .filter((s) => s.weeksLeft > 0 && !isWriterBusy(st, s.writerId));
  const add = () => { const offer = makeScriptOffer(st); if (offer) st.scriptMarket!.push(offer); };
  let guard = 0;
  if (fillTo) {
    while (st.scriptMarket.length < fillTo && guard++ < 20) add();
    return;
  }
  while (st.scriptMarket.length < 3 && guard++ < 10) add();
  if (st.scriptMarket.length < 8 && Math.random() < 0.5) add();
}

/** Talentos muito famosos só aceitam estúdios de rank alto. */
export function talentLocked(st: GameState, fama: number) {
  return fama > perks(st).maxFame;
}

function isWriterBusy(st: GameState, id: string) {
  return st.productions.some((p) => p.writer?.id === id || p.dir?.id === id || p.cast.some((c) => c.id === id));
}

export function buyScript(st: GameState, id: string) {
  const offer = (st.scriptMarket || []).find((s) => s.id === id);
  if (!offer) return;
  if (st.money < offer.price) {
    toast(st, `Dinheiro insuficiente. O roteiro custa ${fmtMoney(offer.price)}.`);
    return;
  }
  const writer = getPerson(st, "roteiristas", offer.writerId);
  if (!writer || isWriterBusy(st, offer.writerId)) {
    toast(st, "Esse roteirista acabou de fechar outro projeto. O roteiro saiu do mercado.");
    st.scriptMarket = (st.scriptMarket || []).filter((s) => s.id !== id);
    return;
  }
  st.money -= offer.price;
  const prodId = "p" + Math.random().toString(36).slice(2, 9);
  const typeId = FILM_TYPES.some((t) => t.id === offer.genreId) ? offer.genreId : offer.genreId === "terror" || offer.genreId === "horror" || offer.genreId === "slasher" ? "terror" : ["comedia", "holiday"].includes(offer.genreId) ? "comedia" : ["romance", "musical"].includes(offer.genreId) ? "romance" : ["animacao"].includes(offer.genreId) ? "animacao" : ["drama", "biografico", "crime"].includes(offer.genreId) ? "drama" : "acao";
  st.productions.push({
    id: prodId, title: offer.titulo, titulo: offer.titulo, duration: offer.duration, rating: offer.rating,
    franchise: "Sem franquia", customFranchise: "", tipoFilme: typeId, roteiroEstilo: offer.roteiroEstilo, genre: offer.genreId,
    modo: "cinema", stage: "setup", weekInStage: 0,
    writer: { id: writer.id, cache: offer.price }, dir: null, cast: [],
    filmBudget: 0, marketing: 0, marketingSelections: [], cashSpent: offer.price, producao: 0,
    sequel: false, platform: PLATFORMS[0].nome, releaseYear: st.ano, releaseWeek: st.week + 1, releaseDateSelected: false,
    reviews: null, scriptQuality: offer.quality,
  });
  st.scriptMarket = (st.scriptMarket || []).filter((s) => s.id !== id);
  st.managingProduction = prodId;
  st.view = "form";
  toast(st, `Roteiro "${offer.titulo}" comprado! O texto está pronto — escolha a direção.`, "ok");
  pushNews(st, { cat: "producao", studio: st.studio, tone: "neutral", weight: 1, headline: `${st.studio} compra o roteiro "${offer.titulo}"`, body: `O texto de ${offer.writerNome} foi disputado no mercado e saiu por ${fmtMoney(offer.price)}.` });
}

export function affinBonus(p: Person, genreId: string) {
  return ((p.affin[genreId] ?? 50) - 50) / 50 * 15;
}

/** Gêneros "menores": um único trailer, 4 semanas antes da estreia. */
const SMALL_TRAILER_GENRES = ["comedia", "terror", "horror", "slasher", "romance", "drama", "documentario", "suspense", "musical", "thriller", "biografico", "crime", "western", "holiday"];
const HORROR_GENRES = ["terror", "horror", "slasher"];

export function isSmallTrailerFilm(genre: string, budget: number) {
  return SMALL_TRAILER_GENRES.includes(genre) || Number(budget || 0) < 40e6;
}


/** Terror, comédia, romance, biografia e musical: dois trailers (oficial e final), qualquer que seja o orçamento. */
const DUO_TRAILER_GENRES = ["terror", "horror", "slasher", "comedia", "romance", "biografico", "musical"];
export function isDuoTrailerFilm(genre: string) {
  return DUO_TRAILER_GENRES.includes(genre);
}

/** Grande orçamento (US$ 150M+, qualquer gênero): direito a teaser. */
export function isBigTrailerFilm(genre: string, budget: number) {
  return Number(budget || 0) >= 150e6; // orçamento alto: 3 trailers, qualquer gênero
}

/**
 * Calendário de trailers conforme o porte e a antecedência do agendamento:
 * - grande orçamento: teaser (10 semanas), oficial (6) e final (2);
 * - filmes médios: oficial (8) e final (2);
 * - com 5–7 semanas de antecedência: oficial a 4 e final a 2;
 * - com menos: um único trailer a 2 semanas;
 * - orçamento alto vale para qualquer gênero;
 * - terror, comédia, romance, biografia e musical: oficial (6) e final (2); com 4–5 semanas: 4 e 2;
 * - outros gêneros menores (drama, documentário...): um único trailer a 4 semanas.
 */
export function trailerPlan(small: boolean, lead: number, big = false, duo = false, streaming = false): { kind: TrailerKind; at: number }[] {
  if (lead < 1) return [];
  // Direto no streaming: trailer oficial a 5 semanas e o final na semana anterior.
  if (streaming) {
    if (lead >= 5) return [{ kind: "oficial", at: 5 }, { kind: "final", at: 1 }];
    if (lead >= 2) return [{ kind: "oficial", at: lead }, { kind: "final", at: 1 }];
    return [{ kind: "unico", at: 1 }];
  }
  if (big && lead >= 10) return [{ kind: "teaser", at: 10 }, { kind: "oficial", at: 6 }, { kind: "final", at: 2 }];
  if (big && lead >= 6) return [{ kind: "oficial", at: 6 }, { kind: "final", at: 2 }];
  if (big && lead >= 4) return [{ kind: "oficial", at: 4 }, { kind: "final", at: 2 }];
  if (duo) {
    if (lead >= 6) return [{ kind: "oficial", at: 6 }, { kind: "final", at: 2 }];
    if (lead >= 4) return [{ kind: "oficial", at: 4 }, { kind: "final", at: 2 }];
    return [{ kind: "unico", at: Math.min(lead, 2) }];
  }
  if (small) return [{ kind: "unico", at: lead >= 4 ? 4 : Math.min(lead, 2) }];
  if (big && lead >= 10) return [{ kind: "teaser", at: 10 }, { kind: "oficial", at: 6 }, { kind: "final", at: 2 }];
  if (big && lead >= 6) return [{ kind: "oficial", at: 6 }, { kind: "final", at: 2 }];
  if (lead >= 8) return [{ kind: "oficial", at: 8 }, { kind: "final", at: 2 }];
  if (lead >= 5) return [{ kind: "oficial", at: 4 }, { kind: "final", at: 2 }];
  return [{ kind: "unico", at: Math.min(lead, 2) }];
}

export const TRAILER_LABEL: Record<TrailerKind, string> = { teaser: "Teaser trailer", oficial: "Trailer oficial", final: "Trailer final", unico: "Trailer oficial", comiccon: "Cenas da Expo Galáxia" };

/** Efeito dos trailers na estreia (1 = neutro). */
/**
 * Festivais (fictícios): estreia mundial antes do lançamento. Cada um tem um perfil:
 * Riviera ama cinema de autor e gêneros de prestígio; Alpino, filmes baratos
 * e ousados (drama, terror, comédia); Lagos é termômetro do público.
 */
export const FESTIVALS: { id: FestivalId; name: string; icon: string; prize: string; blurb: string; cost: number }[] = [
  { id: "cannes", name: "Festival da Riviera", icon: "🌴", prize: "Estrela da Riviera", blurb: "Prestígio máximo. Crítica exigente: ovação vira campanha de prêmios, vaia vira manchete.", cost: 3e6 },
  { id: "sundance", name: "Festival Alpino", icon: "🏔️", prize: "Grande Prêmio do Júri", blurb: "Vitrine do cinema independente. Filmes baratos e ousados (drama, terror, comédia) brilham.", cost: 1.5e6 },
  { id: "toronto", name: "Festival dos Lagos", icon: "🍁", prize: "Prêmio do Público", blurb: "O público vota. Bom termômetro para filmes populares e de temporada de prêmios.", cost: 2e6 },
];

export function festivalScore(p: Production, id: FestivalId) {
  const r = p.reviews!;
  const prestige = PRESTIGE.includes(p.genre) ? 6 : 0;
  const cheap = Number(p.producao || 0) <= 30e6 ? 6 : Number(p.producao || 0) <= 60e6 ? 2 : -4;
  const indieGenre = ["drama", "terror", "horror", "slasher", "comedia", "suspense"].includes(p.genre) ? 3 : 0;
  if (id === "cannes") return r.critics + prestige - (["super", "animacao", "acao"].includes(p.genre) ? 6 : 0);
  if (id === "sundance") return r.critics * 0.85 + r.audience * 0.15 + cheap + indieGenre;
  return r.critics * 0.5 + r.audience * 0.5 + 2;
}

export function festivalMult(p: { festival?: FestivalRun }) {
  return p.festival?.buzz ?? 1;
}

/**
 * Licenciamento de produtos: brinquedos, roupas, games e combos de fast-food.
 * O parceiro paga um adiantamento na assinatura (garantia mínima) e royalties
 * sobre a bilheteria depois que o adiantamento é recuperado. A parceria
 * global ainda traz uma campanha conjunta que ajuda a estreia.
 */
const MERCH_GENRE: Record<string, number> = {
  animacao: 1.6, super: 1.35, fantasia: 1.05, aventura: 0.95, ficcao: 0.85, monstro: 0.8, acao: 0.55, musical: 0.5, holiday: 0.5,
  slasher: 0.4, terror: 0.32, horror: 0.3, comedia: 0.3, western: 0.2, crime: 0.15, thriller: 0.12, suspense: 0.12, romance: 0.12, biografico: 0.06, drama: 0.06, documentario: 0.04,
};
export function merchAppeal(p: Production) {
  let a = MERCH_GENRE[p.genre] ?? 0.2;
  if (p.rating === "G" || p.rating === "PG") a *= 1.15;
  else if (p.rating === "R" || p.rating === "NC-17") a *= 0.6;
  if (p.franchiseId || p.sequel) a *= 1.15;
  return Math.round(a * 100) / 100;
}
const MERCH_PARTNERS = ["Atlas Toys & Burger Planet", "Megabrinq & Rede Lanche Feliz", "Orbit Games & Pizzaria Cometa"];
export function merchOffers(p: Production): MerchDeal[] {
  const appeal = merchAppeal(p);
  const scale = Math.max(5e6, Number(p.producao || 0));
  const round = (v: number) => Math.round(v / 1e5) * 1e5;
  const out: MerchDeal[] = [
    { tier: "local", partner: "Lojas e licenciados regionais", advance: round(Math.min(8e6, Math.max(0.3e6, scale * 0.025 * appeal))), rate: 0.03, appeal, promo: 0 },
  ];
  if (appeal >= 0.5) {
    const partner = MERCH_PARTNERS[[...String(p.id || p.titulo || "")].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % MERCH_PARTNERS.length];
    out.push({ tier: "global", partner, advance: round(Math.min(45e6, Math.max(2e6, scale * 0.08 * appeal))), rate: 0.08, appeal, promo: Math.round(Math.min(0.06, 0.035 * appeal) * 1000) / 1000 });
  }
  return out;
}
/**
 * Lançamento limitado (estreia escalonada): poucas salas na estreia e expansão
 * nas semanas seguintes. Filme bem recebido cresce como fenômeno de boca a
 * boca; filme mal recebido não expande e some rápido.
 */
export const LIMITED_OPEN_US = 0.2;
export const LIMITED_OPEN_INTL = 0.25;
export function limitedExpands(reviews: { critics: number; audience: number }) {
  return reviews.audience >= 75 || reviews.critics >= 85;
}

/**
 * Versão do diretor / edição estendida: cenas inéditas e extras turbinam o
 * VOD e o Blu-ray. Rende mais em filmes amados e em gêneros de fãs; filme
 * rejeitado mal paga o custo.
 */
const FAN_GENRES = ["acao", "super", "fantasia", "ficcao", "terror", "horror", "slasher", "animacao", "aventura"];
export function extendedCutOffer(r: { theatrical: number; audience: number; critics: number; genreId?: string; stage: string; vodRevenue?: number; blurayRevenue?: number; extendedCut?: unknown; modo?: string }) {
  if (r.extendedCut || !["cinema", "vod", "bluray"].includes(r.stage) || Number(r.theatrical || 0) <= 0) return null;
  const aud = Number(r.audience || 0);
  let boost = aud >= 85 ? 0.55 : aud >= 78 ? 0.42 : aud >= 70 ? 0.3 : aud >= 60 ? 0.18 : 0.08;
  if (FAN_GENRES.includes(String(r.genreId))) boost += 0.12;
  if (Number(r.critics || 0) >= 85) boost += 0.06;
  const vod = r.stage === "cinema" ? vodFromTheatrical(r.theatrical, aud) : Number(r.vodRevenue || 0);
  const bluray = r.stage === "cinema" ? blurayFromTheatrical(r.theatrical, aud) : Number(r.blurayRevenue || 0);
  // O que ainda falta receber (aproximado) é o que a edição pode turbinar.
  const vodLeft = r.stage === "bluray" ? 0 : vod * 0.7;
  const gain = vodLeft * boost * 0.5 + bluray * 0.8 * boost;
  const cost = clamp(r.theatrical * 0.012, 1e6, 10e6);
  return { cost, boost, gain };
}

function applyExtendedCut(r: ActiveRelease) {
  if (!r.extendedCut) return;
  r.vodRevenue *= 1 + r.extendedCut.boost * 0.5;
  r.blurayRevenue *= 1 + r.extendedCut.boost;
}

export function merchPromoMult(p: { merch?: MerchDeal }) {
  return 1 + Number(p.merch?.promo || 0);
}
/** Royalties de uma semana de bilheteria: só pagam o que passar do adiantamento. */
function payMerchRoyalties(st: GameState, r: ActiveRelease, globalGross: number) {
  const m = r.merch;
  if (!m) return 0;
  m.earned = Number(m.earned || 0) + globalGross * m.rate * m.appeal;
  const due = Math.max(0, m.earned - m.advance) - Number(m.paid || 0);
  if (due <= 0) return 0;
  m.paid = Number(m.paid || 0) + due;
  st.money += due;
  r.studioRevenueTotal += due;
  return due;
}

/** Leva o filme pronto a um festival: revela a crítica e gera buzz (bom ou ruim). */
export function premiereAtFestival(st: GameState, p: Production, id: FestivalId) {
  const fest = FESTIVALS.find((f) => f.id === id)!;
  p.reviews = p.reviews || makeReviews(p, st);
  const score = Math.round(festivalScore(p, id) + rand(-4, 4));
  let buzz = score >= 88 ? 1.12 : score >= 78 ? 1.06 : score >= 65 ? 1.0 : score >= 55 ? 0.95 : 0.88;
  // Blockbusters dependem menos de festival: o efeito é a metade.
  if (Number(p.producao || 0) > 150e6) buzz = 1 + (buzz - 1) * 0.5;
  const prize = score >= 86 && Math.random() < (score >= 92 ? 0.55 : 0.3) ? fest.prize : undefined;
  if (prize) buzz += 0.04;
  const reaction = prize ? `Venceu o ${prize}!`
    : score >= 88 ? "Ovação de pé por vários minutos"
    : score >= 78 ? "Aplausos longos e ótimas primeiras críticas"
    : score >= 65 ? "Recepção morna, críticas divididas"
    : score >= 55 ? "Saída silenciosa da sessão de gala"
    : "Vaias na sessão de imprensa";
  p.festival = { id, name: fest.name, year: st.ano, week: st.week, score, buzz: Math.round(buzz * 1000) / 1000, reaction, prize };
  const titulo = filmTitle(p);
  const good = buzz >= 1.04, bad = buzz < 0.98;
  pushNews(st, {
    id: `fest-${p.id}`, cat: "estreias", studio: st.studio, filmId: p.id, tone: good ? "up" : bad ? "down" : "neutral", weight: prize ? 5 : 3,
    headline: prize ? `"${titulo}" vence o ${prize} no ${fest.name}` : good ? `"${titulo}" é ovacionado no ${fest.name}` : bad ? `"${titulo}" decepciona no ${fest.name}` : `"${titulo}" estreia no ${fest.name} com reações divididas`,
    body: `A ${st.studio} levou "${titulo}" para a estreia mundial no ${fest.name}. ${reaction}. A crítica especializada já publicou as primeiras resenhas: ${p.reviews.critics}% de aprovação.${good ? " O burburinho deve ajudar na estreia e na temporada de prêmios." : bad ? " O estúdio terá trabalho para reverter o boca a boca negativo." : ""}`,
  });
  return p.festival;
}

export function trailerMult(p: { trailer?: Production["trailer"]; trailers?: Production["trailers"] }) {
  return 1 + Number(p.trailer?.boost || 0) + (p.trailers || []).reduce((a, t) => a + Number(t.boost || 0), 0);
}

const TRAILER_RECORD_BASE = 160;

/**
 * Views acumuladas: depois das primeiras 24h o trailer continua sendo visto
 * toda semana até a estreia, com queda semanal (mais lenta se os fãs amaram).
 */
function accrueTrailerViews(st: GameState, films: any[]) {
  const log = st.trailerLog || [];
  for (const f of films) {
    for (const d of (f.trailers || []) as NonNullable<Production["trailers"]>) {
      const age = weeksBetween(d.year, d.week, st.ano, st.week);
      if (age < 1) continue;
      // Como na vida real: o grosso das views vem nas primeiras 24h e na
      // primeira semana; depois o trailer só cresce devagar. Um trailer
      // termina com ~1,5x a 2,5x as views do primeiro dia.
      const decay = (d.reception === "love" ? 0.55 : d.reception === "ok" ? 0.48 : 0.4) + (f.trailerViral ? 0.06 : 0);
      const cap = d.views * ((d.reception === "love" ? 2.3 : d.reception === "ok" ? 1.9 : 1.55) + (f.trailerViral ? 0.35 : 0));
      const weekly = d.views * (age === 1 ? rand(0.32, 0.48) : 0.3 * Math.pow(decay, age - 1)) * rand(0.9, 1.1);
      d.total = +Math.min(cap, (d.total ?? d.views) + weekly).toFixed(2);
      const e = log.find((x) => x.filmId === String(f.id) && x.kind === d.kind && x.year === d.year && x.week === d.week);
      if (e) e.total = d.total;
    }
  }
}

/** Lança os trailers do calendário (jogador e rivais). Roda no início de cada semana. */
function processTrailers(st: GameState) {
  type Item = { f: any; player: boolean; studio: string; title: string; genre: string; budget: number; mk: number; audience: number; franchise: boolean; sequel: boolean; streaming?: boolean; reunion?: boolean; crossover?: boolean };
  const items: Item[] = [];
  st.scheduledReleases.forEach((p) => {
    const reviews = p.reviews || (p.reviews = makeReviews(p, st));
    const fr = franchiseName(p);
    items.push({ f: p, player: true, studio: st.studio, title: filmTitle(p), genre: p.genre, budget: Number(p.producao || 0), mk: marketingTotal(p), audience: reviews.audience, franchise: !!fr && fr !== "Sem franquia", sequel: !!p.sequel, streaming: p.modo === "streaming", reunion: !!p.reunion, crossover: !!p.crossover?.length });
  });
  st.marketFilms.forEach((f) => {
    if (f.stage !== "upcoming") return;
    items.push({ f, player: false, studio: f.studioNome, title: f.titulo, genre: f.genreId, budget: Number(f.filmBudget || 0), mk: Number(f.marketing || f.filmBudget * 0.4 || 0), audience: Number(f.audience || 60), franchise: !!f.franchise && f.franchise !== "Sem franquia", sequel: !!f.franchise && f.franchise !== "Sem franquia" });
  });
  accrueTrailerViews(st, items.map((it) => it.f));
  let rivalNews = 2;
  for (const it of items) {
    const f = it.f;
    const left = weeksBetween(st.ano, st.week, f.releaseYear, f.releaseWeek);
    if (left < 1) continue;
    const small = isSmallTrailerFilm(it.genre, it.budget);
    if (!f.trailerPlan) {
      f.trailerPlan = trailerPlan(small, left, isBigTrailerFilm(it.genre, it.budget), isDuoTrailerFilm(it.genre), !!it.streaming);
      // Fenômenos de internet: terror é o gênero que mais "estoura" em trailer.
      const viralChance = HORROR_GENRES.includes(it.genre) ? (it.franchise ? 0.25 : 0.14) : 0.04;
      f.trailerViral = Math.random() < viralChance;
    }
    // A recepção é do filme, não do vídeo: todos os trailers partem da mesma impressão.
    if (f.trailerFeel == null) f.trailerFeel = it.audience + rand(-12, 12);
    const done: any[] = f.trailers || [];
    for (const step of f.trailerPlan as { kind: TrailerKind; at: number }[]) {
      if (left > step.at || done.some((t) => t.kind === step.kind)) continue;
      const blockbuster = !small && (it.budget >= 150e6 || it.franchise);
      const prev = done.find((t) => t.kind === "oficial");
      let views: number, likes: number;
      if (step.kind === "final" && prev) {
        views = prev.views * (blockbuster ? rand(0.75, 1.3) : rand(0.45, 0.75));
        likes = Math.round(clamp(prev.likes + (blockbuster ? rand(-2, 3) : rand(-5, -1)), 40, 99));
      } else if (step.kind === "oficial" && done.some((t) => t.kind === "teaser")) {
        const teaser = done.find((t) => t.kind === "teaser");
        views = teaser.views * rand(1.15, 1.7);
        likes = Math.round(clamp(teaser.likes + rand(-2, 3), 40, 99));
      } else {
        const franchiseF = it.reunion ? 2.6 : it.crossover ? 2.3 : it.sequel ? 1.7 : it.franchise ? 1.3 : 1;
        const genreF = EVENT_GENRES.includes(it.genre) ? 1.45 : HORROR_GENRES.includes(it.genre) ? 1.15 : 0.85;
        const trend = (st.genreTrends[it.genre] || 50) / 50;
        const fame = (it.player ? 0.6 + Math.min(1.2, st.rep / 100) : 1.1) * (it.streaming ? 0.8 : 1);
        views = Math.max(0.4, (2 + (it.mk / 1e6) * 0.3) * franchiseF * genreF * (0.7 + 0.3 * trend) * fame * rand(0.75, 1.3)) * (step.kind === "teaser" ? rand(0.55, 0.85) : 1)
          * (f.trailerViral ? (HORROR_GENRES.includes(it.genre) ? rand(4, 11) : rand(1.8, 3)) : 1);
        const feel = Number(f.trailerFeel) + rand(-3, 3);
        likes = Math.round(feel >= 75 ? rand(93, 99) : feel >= 55 ? rand(79, 91) : rand(50, 75));
      }
      const reception: "love" | "ok" | "hate" = likes >= 92 ? "love" : likes >= 78 ? "ok" : "hate";
      const strength = Math.min(0.07, 0.012 + (views / 250) * 0.05) * (step.kind === "final" ? 0.5 : step.kind === "teaser" ? 0.4 : 1);
      const boost = +(strength * (reception === "love" ? 1 : reception === "ok" ? 0.4 : -0.6)).toFixed(4);
      const drop = { kind: step.kind, views: +views.toFixed(1), likes, reception, boost, weeksLeft: left, year: st.ano, week: st.week };
      done.push(drop);
      f.trailers = done;
      const log = st.trailerLog || (st.trailerLog = []);
      log.push({ filmId: String(f.id), titulo: it.title, studio: it.studio, genre: it.genre, kind: step.kind, views: drop.views, likes, reception, year: st.ano, week: st.week, player: it.player, viral: !!f.trailerViral });
      if (log.length > 320) {
        // Mantém os 150 mais recentes e os 150 mais vistos.
        const byDate = [...log].sort((a, b) => (b.year * 60 + b.week) - (a.year * 60 + a.week));
        const keep = new Set([...byDate.slice(0, 150), ...[...log].sort((a, b) => b.views - a.views).slice(0, 150)]);
        st.trailerLog = log.filter((e) => keep.has(e));
      }
      const v = views >= 10 ? Math.round(views) + " milhões" : views.toFixed(1).replace(".", ",") + " milhões";
      const label = TRAILER_LABEL[step.kind];
      const notable = it.player || it.franchise || it.budget >= 150e6;
      // Recorde de views em 24h
      const rec = st.trailerRecord || { views: TRAILER_RECORD_BASE, titulo: "", studio: "" };
      if (views > rec.views) {
        st.trailerRecord = { views: +views.toFixed(1), titulo: it.title, studio: it.studio, year: st.ano };
        pushNews(st, { cat: "recordes", studio: it.studio, filmId: f.id, tone: "up", weight: 6 + (it.player ? 2 : 0),
          headline: `Recorde! ${label} de "${it.title}" é o mais visto da história em 24 horas`,
          body: `Foram ${v} de visualizações no primeiro dia${rec.titulo ? `, superando "${rec.titulo}" (${rec.studio}), que tinha ${Math.round(rec.views)} milhões` : `, acima da antiga marca de ${Math.round(rec.views)} milhões`}.` });
      }
      if (!notable || (!it.player && rivalNews <= 0)) continue;
      if (!it.player) rivalNews--;
      const when = `a ${left} ${left === 1 ? "semana" : "semanas"} da estreia`;
      pushNews(st, {
        cat: "estreias", studio: it.studio, filmId: f.id, tone: reception === "hate" ? "down" : "up",
        weight: (it.player ? 3 : 2) + (views >= 80 ? 2 : views >= 30 ? 1 : 0),
        headline: f.trailerViral && reception !== "hate" ? `${label} de "${it.title}" viraliza e vira fenômeno: ${v} de views em 24 horas`
          : reception === "love" ? `${label} de "${it.title}" explode: ${v} de views em 24 horas`
          : reception === "ok" ? `${label} de "${it.title}" soma ${v} de views em 24 horas`
          : `${label} de "${it.title}" é detonado nas redes: ${likes}% de aprovação`,
        body: (reception === "love" ? `A ${it.studio} soltou a prévia ${when} e os fãs foram à loucura: ${likes}% de curtidas.`
          : reception === "ok" ? `A prévia da ${it.studio} chegou ${when} com recepção morna: ${likes}% de curtidas.`
          : `A prévia da ${it.studio}, lançada ${when}, virou meme pelos motivos errados.`)
          + (step.kind === "final" && prev ? ` O trailer oficial tinha feito ${prev.views >= 10 ? Math.round(prev.views) : prev.views.toFixed(1).replace(".", ",")} milhões.` : ""),
      });
    }
  }
}

/** Semana da Expo Galáxia (convenção de fãs) de dezembro. */
export const COMIC_CON_WEEK = 50;

/**
 * Expo Galáxia (meados de dezembro): os estúdios sobem ao palco do Salão Principal para
 * mostrar cenas dos filmes do ano seguinte. Todo filme seu em produção (ou
 * agendado para o ano que vem) ganha um painel: as cenas viram vídeo, somam
 * views, rendem notícias e um pequeno impulso (ou tropeço) na expectativa.
 */
function processComicCon(st: GameState) {
  if (st.week !== COMIC_CON_WEEK || st.comicConYear === st.ano) return;
  st.comicConYear = st.ano;
  const next = st.ano + 1;
  const panels: NonNullable<GameState["comicCon"]>[number]["panels"] = [];
  const log = st.trailerLog || (st.trailerLog = []);
  const fame = 0.6 + Math.min(1.2, st.rep / 100);
  const mine: any[] = [
    ...st.productions.filter((p) => p.stage !== "setup" || (p.title || p.titulo)),
    ...st.scheduledReleases.filter((p) => p.modo !== "streaming" && Number(p.releaseYear) > st.ano),
  ];
  for (const p of mine) {
    if ((p.trailers || []).some((t: any) => t.kind === "comiccon")) continue;
    const title = filmTitle(p);
    if (!title || title === "—") continue;
    const budget = Number(p.producao || productionBudget(p) || 0);
    const fr = franchiseName(p);
    const franchiseF = p.reunion ? 2.4 : p.crossover?.length ? 2.1 : p.sequel ? 1.6 : fr && fr !== "Sem franquia" ? 1.25 : 1;
    const genreF = EVENT_GENRES.includes(p.genre) ? 1.5 : HORROR_GENRES.includes(p.genre) ? 1.1 : 0.8;
    const views = Math.max(0.3, (1.6 + budget / 1e6 * 0.05) * franchiseF * genreF * fame * rand(0.7, 1.3));
    const feel = Number(p.quality || p.scriptQuality || 66) + rand(-14, 14);
    const likes = Math.round(feel >= 76 ? rand(92, 99) : feel >= 56 ? rand(80, 91) : rand(52, 76));
    const reception: "love" | "ok" | "hate" = likes >= 92 ? "love" : likes >= 78 ? "ok" : "hate";
    const boost = +(reception === "love" ? 0.025 : reception === "ok" ? 0.008 : -0.015).toFixed(4);
    const drop = { kind: "comiccon" as TrailerKind, views: +views.toFixed(1), likes, reception, boost, weeksLeft: p.releaseYear ? weeksBetween(st.ano, st.week, p.releaseYear, p.releaseWeek) : 0, year: st.ano, week: st.week };
    p.trailers = [...(p.trailers || []), drop];
    log.push({ filmId: String(p.id), titulo: title, studio: st.studio, genre: p.genre, kind: "comiccon", views: drop.views, likes, reception, year: st.ano, week: st.week, player: true });
    const hall = views >= 12 ? "Salão Principal" : views >= 4 ? "Sala Nebulosa" : "Sala Cometa";
    panels.push({ filmId: String(p.id), titulo: title, studio: st.studio, genre: p.genre, views: drop.views, likes, player: true, hall });
    const v = views >= 10 ? Math.round(views) + " milhões" : views.toFixed(1).replace(".", ",") + " milhões";
    pushNews(st, {
      cat: "estreias", studio: st.studio, filmId: p.id, tone: reception === "hate" ? "down" : "up", weight: 4 + (reception === "love" ? 1 : 0),
      headline: reception === "love" ? `Expo Galáxia: cenas de "${title}" levam o ${hall} ao delírio` : reception === "ok" ? `Expo Galáxia: ${st.studio} mostra as primeiras cenas de "${title}"` : `Expo Galáxia: painel de "${title}" é recebido com frieza`,
      body: (reception === "love" ? `O público aplaudiu de pé e o vídeo soma ${v} de views. ${likes}% de aprovação nas redes.`
        : reception === "ok" ? `As cenas exibidas no ${hall} somam ${v} de views, com ${likes}% de aprovação.`
        : `As imagens dividiram os fãs: só ${likes}% de aprovação e ${v} de views. O estúdio terá trabalho na campanha.`)
        + (p.releaseYear ? ` A estreia está marcada para ${gameDateLabel(p.releaseYear, p.releaseWeek)}.` : " O filme ainda não tem data de estreia."),
    });
  }
  // Rivais: os grandes estúdios mostram o próximo capítulo dos seus universos
  // e os filmes já anunciados para o ano seguinte.
  const rivals: { titulo: string; studio: string; genre: string; budget: number }[] = [];
  st.marketFilms.filter((f) => f.stage === "upcoming" && Number(f.releaseYear) >= next)
    .forEach((f) => rivals.push({ titulo: f.titulo, studio: f.studioNome, genre: f.genreId, budget: Number(f.filmBudget || 0) }));
  const released = [...st.marketFilms, ...(st.releasedFilms || [])] as any[];
  [...RIVAL_FRANCHISES].sort(() => Math.random() - 0.5).slice(0, 4).forEach((fr) => {
    const n = released.filter((f) => (f.franchise || "") === fr.nome).length;
    const titulo = fr.prefixos[Math.min(fr.prefixos.length - 1, n)];
    if (!rivals.some((r) => r.titulo === titulo)) rivals.push({ titulo, studio: fr.studio, genre: fr.genre, budget: 180e6 });
  });
  rivals.sort((a, b) => b.budget - a.budget).slice(0, 5).forEach((r) => {
    const views = Math.max(0.5, (2 + r.budget / 1e6 * 0.06) * (EVENT_GENRES.includes(r.genre) ? 1.5 : 0.9) * rand(0.7, 1.3));
    const likes = Math.round(rand(72, 98));
    panels.push({ titulo: r.titulo, studio: r.studio, genre: r.genre, views: +views.toFixed(1), likes, player: false, hall: views >= 12 ? "Salão Principal" : "Sala Nebulosa" });
  });
  if (!panels.length) return;
  st.comicCon = [...(st.comicCon || []).filter((c) => c.year !== st.ano), { year: st.ano, week: st.week, panels }].slice(-8);
  const top = [...panels].sort((a, b) => b.views - a.views);
  const myCount = panels.filter((x) => x.player).length;
  const list = top.slice(0, 5).map((x) => `"${x.titulo}" (${x.studio})`).join(", ");
  pushNews(st, {
    cat: "estudio", studio: st.studio, tone: "up", weight: 9,
    headline: `Expo Galáxia ${st.ano}: os estúdios revelam os filmes de ${next}`,
    body: `A convenção reuniu fãs do mundo inteiro e os estúdios mostraram cenas inéditas dos lançamentos de ${next}. Os painéis mais comentados: ${list}.`
      + (myCount ? ` A ${st.studio} levou ${myCount} ${myCount === 1 ? "filme" : "filmes"} ao palco; o destaque foi "${top.find((x) => x.player)?.titulo}".` : ` A ${st.studio} não levou nenhum filme desta vez.`),
  });
  toast(st, `🎪 Expo Galáxia ${st.ano}: ${myCount ? `${myCount} ${myCount === 1 ? "filme seu foi" : "filmes seus foram"} ao palco` : "os rivais mostraram os filmes de " + next}. Veja nas notícias.`, "ok");
}

/** Filme grande para a pré-venda: orçamento alto ou produção de gênero-evento acima de US$ 80M. */
function isBigPresaleFilm(genre: string, budget: number) {
  return isBigTrailerFilm(genre, budget) || (!isSmallTrailerFilm(genre, budget) && Number(budget || 0) >= 80e6);
}

/**
 * Força da marca do estúdio do jogador: cresce com os anos de mercado e a
 * reputação. Um estúdio recém-fundado vende bem menos ingressos que um
 * veterano com o mesmo filme (~47% no 1º ano, pleno após ~5 anos de sucesso).
 */
export function brandStrength(st: GameState) {
  const years = Math.max(0, st.ano - st.startYear) + (st.week || 1) / 52;
  return clamp(years / 6 + (st.rep || 0) / 140, 0, 1);
}

/** Semanas de pré-venda antes da estreia, pelo orçamento de produção. */
export function presaleWindow(budget: number) {
  const b = Number(budget || 0);
  return b < 50e6 ? 1 : b < 100e6 ? 2 : b < 150e6 ? 3 : b < 200e6 ? 4 : b <= 250e6 ? 6 : 8;
}

/**
 * Pré-venda de ingressos.
 * - A venda abre de 1 a 8 semanas antes da estreia, conforme o orçamento
 *   (até US$ 49M: 1 semana · 50–99M: 2 · 100–149M: 3 · 150–199M: 4 · 200–250M: 6 · 250M+: 8).
 * - O valor acumula semana a semana: corrida forte na abertura, ritmo constante
 *   e um pico final na semana anterior à estreia (o balanço).
 * Seus filmes sempre viram notícia; dos rivais, o maior de cada fase.
 */
function processPresales(st: GameState) {
  type C = { f: any; id: string; titulo: string; studio: string; us: () => number; g: () => number; player: boolean; big: boolean; left: number; win: number };
  const list: C[] = [];
  st.scheduledReleases.forEach((p) => {
    if (p.modo === "streaming") return;
    const left = weeksBetween(st.ano, st.week, p.releaseYear, p.releaseWeek);
    let cache = 0, gm = 0;
    const calc = () => { const m = projectOpening(st, p, p.releaseYear, p.releaseWeek, 12).mid; cache = m.us; gm = m.us > 0 ? m.global / m.us : 2; };
    list.push({ f: p, id: p.id, titulo: filmTitle(p), studio: st.studio, player: true, left, big: isBigPresaleFilm(p.genre, Number(p.producao || 0)), win: presaleWindow(Number(p.producao || 0)),
      us: () => (cache || calc(), cache), g: () => (gm || calc(), gm) });
  });
  st.marketFilms.forEach((f) => {
    if (f.stage !== "upcoming") return;
    const us = Number(f.openingUS || f.opening * 0.4 || 0);
    const gm = us > 0 && Number(f.opening) > us ? Number(f.opening) / us : 1 / Math.max(0.3, 1 - (INTL_SHARE[f.genreId] ?? 0.5));
    list.push({ f, id: f.id, titulo: f.titulo, studio: f.studioNome, player: false, left: weeksBetween(st.ano, st.week, f.releaseYear, f.releaseWeek), big: isBigPresaleFilm(f.genreId, Number(f.filmBudget || 0)), win: presaleWindow(Number(f.filmBudget || 0)), us: () => us, g: () => gm });
  });
  const rivalPick = (phase: "open" | "final") => list
    .filter((c) => !c.player && (phase === "open" ? c.win >= 2 && c.left === c.win && !c.f.presale?.target : c.left === 1 && !c.f.presale?.final) && c.us() >= 25e6)
    .sort((a, b) => b.us() - a.us())[0];
  const openR = rivalPick("open"), finalR = rivalPick("final");
  for (const c of list) {
    if (c.left < 1 || c.left > c.win) continue;
    const ps = c.f.presale || (c.f.presale = {});
    if (ps.final) continue;
    const us = c.us();
    if (us < 1e6) continue;
    const first = !ps.target;
    if (first) {
      ps.target = us * (c.big ? rand(0.25, 0.35) : rand(0.15, 0.25));
      ps.window = c.left;
      // Lá fora a pré-venda é mais tímida que nos EUA (menos cultura de ingresso antecipado).
      ps.gmult = 1 + (clamp(c.g(), 1, 4) - 1) * 0.85;
      // Saves antigos: a venda já tinha aberto com o valor do 1º dia.
      ps.acc = Number(ps.open || 0);
      ps.weeks = ps.open ? 1 : 0;
    }
    // Abertura: ~30% do total na 1ª semana; depois ritmo constante; o resto no fim.
    const remaining = Math.max(0, ps.target - (ps.acc || 0));
    const inc = c.left === 1 ? remaining : (ps.weeks || 0) === 0 ? ps.target * 0.3 : remaining / (c.left + 0.6);
    if ((ps.weeks || 0) === 0) ps.open = inc * rand(0.4, 0.5);
    ps.acc = (ps.acc || 0) + inc;
    ps.weeks = (ps.weeks || 0) + 1;
    // Notícia da abertura (quando há mais de uma semana de venda)
    if (first && !ps.open_news && c.left >= 2 && (c.player || c === openR) && us >= 3e6) {
      ps.open_news = true;
      const day1 = Number(ps.open || 0);
      pushNews(st, {
        id: `presale-open-${c.id}`, cat: "estreias", studio: c.studio, filmId: c.id, tone: "up", weight: c.player ? 3 : 2,
        headline: us >= 80e6 ? `Pré-venda de "${c.titulo}" derruba sites de ingressos: ${fmt(day1)} no 1º dia` : `Abre a pré-venda de "${c.titulo}": ${fmt(day1)} no primeiro dia`,
        body: `A ${c.studio} liberou os ingressos ${c.left} semanas antes da estreia. ${us >= 80e6 ? "Filas virtuais de horas e sessões de madrugada criadas às pressas." : "As redes de cinema já reservam as melhores salas para o filme."}`,
      });
    }
    // Balanço final (todos os filmes, na semana anterior à estreia)
    if (c.left === 1) {
      const value = Number(ps.acc || 0);
      ps.final = value;
      if (!(c.player || c === finalR) || us < 3e6) continue;
      const best = st.presaleBest && st.presaleBest.year === st.ano ? st.presaleBest : null;
      const top = !best || value > best.value;
      if (top) st.presaleBest = { year: st.ano, value, titulo: c.titulo, studio: c.studio };
      // Ranking histórico: guarda só as maiores (o save não cresce sem limite).
      const allTime = (st.presaleLog || []).slice().sort((a, b) => b.value - a.value);
      const recordAll = !allTime.length || value > allTime[0].value;
      st.presaleLog = [...(st.presaleLog || []).filter((e) => e.filmId !== c.id), {
        filmId: c.id, titulo: c.titulo, studio: c.studio, genre: String(c.f.genre || c.f.genreId || ""), value, global: value * Number(ps.gmult || 1.8), open: c.f.presale?.open,
        projected: us, year: st.ano, week: st.week, player: c.player,
      }].sort((a, b) => b.value - a.value).slice(0, 60);
      if (recordAll && allTime.length >= 3) {
        pushNews(st, { id: `presale-record-${c.id}`, cat: "estreias", studio: c.studio, filmId: c.id, tone: "up", weight: 8,
          headline: `Recorde histórico: "${c.titulo}" tem a maior pré-venda de todos os tempos`,
          body: `Com ${fmt(value)} em ingressos antecipados, o filme da ${c.studio} supera "${allTime[0].titulo}" (${fmt(allTime[0].value)}).` });
      }
      const mood = us >= 80e6 ? "Sessões de quinta esgotadas e redes ampliando salas" : us >= 30e6 ? "Procura firme nas bilheterias online" : "Venda antecipada discreta, típica de estreia menor";
      pushNews(st, {
        id: `presale-${c.id}`, cat: "estreias", studio: c.studio, filmId: c.id, tone: "up",
        weight: (c.player ? 3 : 2) + (top && best ? 2 : 0),
        headline: top && best ? `"${c.titulo}" tem a maior pré-venda do ano: ${fmt(value)} em ingressos`
          : c.big ? `Pré-venda de "${c.titulo}" chega a ${fmt(value)} a uma semana da estreia` : `Abre a pré-venda de "${c.titulo}": ${fmt(value)} a uma semana da estreia`,
        body: `${mood}: os ingressos antecipados indicam uma estreia na casa de ${fmt(us * 0.9)} a ${fmt(us * 1.1)} nos EUA.`
          + (top && best ? ` A marca supera "${best.titulo}" (${best.studio}), que tinha ${fmt(best.value)}.` : ""),
      });
    }
  }
}

/** Custo do relançamento: 3, 4 ou 5 semanas em cartaz. */
export function rereleaseCost(weekends: number) {
  return weekends >= 5 ? 18e6 : weekends === 4 ? 15e6 : 12e6;
}

/** Sessão-teste: ~1% da produção, entre US$ 0,5M e US$ 4M. */
export function testScreeningCost(producao: number) {
  return Math.round(clamp(Number(producao || 0) * 0.01, 0.5e6, 4e6) / 1e5) * 1e5;
}

/**
 * Refilmagens: ajustes pontuais custam US$ 10–25M (1–2 semanas de set) e a
 * refilmagem grande US$ 50–100M (4–6 semanas). O valor sobe com a escala do filme.
 */
export function reshootCost(producao: number, kind: "pontual" | "grande") {
  const v = Number(producao || 0);
  const c = kind === "grande" ? clamp(50e6 + v * 0.2, 50e6, 100e6) : clamp(10e6 + v * 0.06, 10e6, 25e6);
  return Math.round(c / 1e6) * 1e6;
}
export function reshootWeeksRange(kind: "pontual" | "grande"): [number, number] {
  return kind === "grande" ? [4, 6] : [1, 2];
}
/** Semanas de set da etapa de filmagem atual (filmagem normal ou refilmagens). */
export function filmingWeeksOf(p: Production) {
  return p.reshoot && !p.reshoot.done ? p.reshoot.weeks : FILMING_WEEKS;
}

/** Fim das refilmagens: a nova versão muda a recepção (quanto pior estava, mais melhora). */
function finishReshoot(st: GameState, p: Production) {
  const rs = p.reshoot;
  if (!rs) return;
  p.reviews = p.reviews || makeReviews(p, st);
  const r = p.reviews;
  const room = (v: number) => Math.max(0.15, (96 - v) / 40);
  const big = rs.kind === "grande";
  // Refilmagem grande pode virar caos nos bastidores (12%): melhora pouco e vira notícia.
  const trouble = big && Math.random() < 0.12;
  const gain = (lo: number, hi: number, v: number) => Math.round((lo + Math.random() * (hi - lo)) * Math.min(1.4, room(v)));
  let dAud = big ? gain(6, 12, r.audience) : gain(2, 6, r.audience);
  let dCrit = big ? gain(4, 9, r.critics) : gain(1, 4, r.critics);
  if (trouble) { dAud = Math.round(dAud * 0.25) - 1; dCrit = Math.round(dCrit * 0.2) - 3; }
  r.audience = Math.max(5, Math.min(99, r.audience + dAud));
  r.critics = Math.max(3, Math.min(99, r.critics + dCrit));
  r.cinema = cinemaLetter(r.audience);
  r.tomato = tomatoLabel(r.critics);
  Object.assign(rs, { done: true, dAud, dCrit, trouble });
  const titulo = filmTitle(p);
  if (big || trouble) {
    pushNews(st, {
      id: `reshoot-${p.id}`, cat: "estreias", studio: st.studio, filmId: p.id, tone: trouble ? "down" : "up", weight: 2,
      headline: trouble ? `Bastidores conturbados nas refilmagens de "${titulo}"` : `"${titulo}" conclui refilmagens e ganha nova montagem`,
      body: trouble
        ? `Fontes do set falam em brigas criativas e cenas descartadas. A ${st.studio} gastou ${fmt(rs.cost)} a mais e o resultado, segundo quem viu, pouco mudou.`
        : `Depois de ${rs.weeks} semanas de refilmagens e ${fmt(rs.cost)} a mais no orçamento, a ${st.studio} diz que a nova versão está muito mais forte.`,
    });
  }
  toast(st, trouble
    ? `🎬 Refilmagens de "${titulo}" conturbadas: o filme quase não melhorou.`
    : `🎬 Refilmagens de "${titulo}" concluídas: plateia ${dAud >= 0 ? "+" : ""}${dAud}, crítica ${dCrit >= 0 ? "+" : ""}${dCrit}.`, trouble ? "warn" : "ok");
}

export function makeReviews(p: Production, st: GameState): Reviews {
  const dir = p.dir ? getPerson(st, "diretores", p.dir.id) : null;
  const writer = p.writer ? getPerson(st, "roteiristas", p.writer.id) : null;
  const castPeople = p.cast
    .map((c) => ({ c, person: getPerson(st, "elenco", c.id) }))
    .filter((x) => x.person) as { c: CastSlot; person: Person }[];
  const dirFama = dir?.fama ?? 42;
  const writerFama = writer?.fama ?? 42;
  const avgCast = castPeople.length === 0
    ? 40
    : castPeople.reduce((a, x) => a + x.person.fama * (x.c.role === "protagonista" ? 2 : x.c.role === "coadjuvante" ? 1.3 : 1), 0) /
      castPeople.reduce((a, x) => a + (x.c.role === "protagonista" ? 2 : x.c.role === "coadjuvante" ? 1.3 : 1), 0);
  const dirAff = dir ? affinBonus(dir, p.genre) : 0;
  const wrAff = writer ? affinBonus(writer, p.genre) : 0;
  const castAff = castPeople.length ? castPeople.reduce((a, x) => a + (x.person.affin[p.genre] || 50), 0) / castPeople.length : 50;
  const trend = st.genreTrends[p.genre] || 50;
  const styleTrend = STORY_STYLES.find((x) => x.id === p.roteiroEstilo)?.tendencia ?? 70;
  const prestige = PRESTIGE.includes(p.genre);

  // Crítica mede principalmente execução: roteirista, direção, elenco e afinidade com o gênero.
  // Marketing não aumenta diretamente a qualidade percebida pelos críticos.
  const criticsBase =
    12 + writerFama * 0.30 + dirFama * 0.24 + avgCast * 0.12 +
    castAff * 0.08 + (50 + wrAff * 1.8 + dirAff * 1.3) * 0.16 +
    styleTrend * 0.08 + Math.min(8, (p.producao || 0) / 100e6 * 8) + (prestige ? 3 : 0);
  // Instalações e roteiro comprado: a qualidade técnica dos sets e um roteiro
  // já lapidado aparecem principalmente na crítica.
  const stagesLevel = facilityLevel(st, "stages");
  const scriptLift = p.scriptQuality != null ? (p.scriptQuality - 60) * 0.22 : 0;
  const perkC = careerPerks(st);
  const critics = Math.round(clamp(criticsBase + stagesLevel * 2 + scriptLift + perkC.criticsBonus + rand(-3, 3), 18, 98));

  // O público não é uma cópia da crítica: ele reage muito mais à tendência do
  // gênero, às estrelas, à afinidade do elenco com o gênero e ao apelo do estilo
  // do filme. Em média há um pequeno "bônus de boca a boca", mas um filme ruim
  // ou muito desalinhado com o público ainda pode ser rejeitado.
  const quality = clamp(
    writerFama * 0.26 + dirFama * 0.24 + avgCast * 0.18 + castAff * 0.12 + trend * 0.12 + styleTrend * 0.08,
    15, 98,
  );
  const fanAppeal = clamp(
    avgCast * 0.34 + castAff * 0.26 + dirFama * 0.10 + writerFama * 0.06 + styleTrend * 0.10 + trend * 0.14,
    15, 98,
  );
  // A moda do gênero pesa, mas um filme bem feito (crítica alta) também agrada quem
  // foi ao cinema: o público não pune um bom filme só porque o gênero está em baixa.
  let audienceBase = trend * 0.26 + fanAppeal * 0.18 + quality * 0.12 + critics * 0.36 + styleTrend * 0.08;
  const horrorLike = ["terror", "horror", "slasher", "suspense"].includes(p.genre);
  // Terror bem executado conquista o público do gênero (faixa B a A- quando a crítica aprova).
  if (horrorLike && critics >= 72) audienceBase += (critics - 66) * 0.5;

  // A recepção popular tende a ficar um pouco acima da crítica em filmes
  // comerciais. Grandes franquias e gêneros de evento também têm um apelo
  // específico junto ao público: quem compra o ingresso já está buscando
  // espetáculo, personagens conhecidos e continuidade. Isso deve elevar a
  // satisfação média sem transformar automaticamente todo blockbuster em A+.
  const audienceBias = rand(2, 6);
  audienceBase += audienceBias + stagesLevel * 1.5 + scriptLift * 0.5 + perkC.audienceBonus;

  const hasFranchise = !!p.franchiseId || (!!p.franchise && !["Sem franquia", "Nova franquia"].includes(p.franchise));
  // Fãs são mais duros com um capítulo bem pior que o anterior ("traição").
  if (hasFranchise) {
    const src: any = findSequelSource(st, p.sequelOfId, franchiseName(p));
    if (src) {
      const qPrev = (Number(src.audience || 60) + Number(src.critics || 60)) / 2;
      const fall = qPrev - criticsBase - 10;
      if (fall > 0) audienceBase -= Math.min(14, fall * 0.4);
    }
  }
  const eventGenre = ["acao", "super", "fantasia", "animacao"].includes(p.genre);
  if (eventGenre) {
    if (trend >= 90) audienceBase += 3;
    else if (trend >= 80) audienceBase += 2;
    if (quality >= 90) audienceBase += 3;
    else if (quality >= 82) audienceBase += 2;
  }
  if (hasFranchise) {
    // Fãs da franquia gostam um pouco mais, mas sem inflar a carreira inteira.
    audienceBase += 2;
    if (p.sequel) audienceBase += 1;
  }
  // Filmes de ação/super-herói com escala realmente grande são vendidos como
  // experiências de evento; um pequeno bônus de espetáculo ajuda o público a
  // se diferenciar da avaliação mais técnica dos críticos.
  if ((p.genre === "acao" || p.genre === "super") && (p.producao || 0) >= 150e6) {
    audienceBase += 2;
  }

  // Rejeição do público: mesmo um gênero em alta pode receber um boca a boca
  // ruim quando execução, afinidade e apelo de estrelas estão muito baixos.
  const publicRejection = quality < 48 && fanAppeal < 48;
  if (publicRejection) audienceBase -= rand(7, 15);

  // Fantasia é um gênero de grande apelo comercial: quando a tendência está
  // boa, o público tende a responder um pouco melhor do que o modelo-base
  // sugeriria. Isso evita que filmes de fantasia fiquem presos artificialmente
  // em B/B+ mesmo com bom elenco, direção e roteiro.
  if (p.genre === "fantasia") {
    // Fantasia é um dos grandes gêneros de evento do mercado, no mesmo patamar
    // comercial de Ação/Super-Herói. Bons filmes não devem ficar presos em B/B+.
    // Tendência alta + execução forte + escala de produção empurram o público
    // para a faixa A-/A, sem transformar todo filme em sucesso automático.
    const fantasyEventBoost = (trend >= 85 ? 6 : trend >= 70 ? 3 : 0)
      + (quality >= 82 ? 5 : quality >= 72 ? 2 : 0)
      + Math.min(5, Math.max(0, (p.producao || 0) - 180e6) / 50e6);
    audienceBase += 6 + fantasyEventBoost;
  }

  let audience = Math.round(clamp(audienceBase + rand(-3, 3), 20, 98));

  // A+ deve ser um acontecimento, não o resultado padrão de um grande gênero.
  // Em fantasia, A-/A são resultados excelentes e plausíveis; A+ fica reservado
  // a eventos realmente excepcionais ou a raros capítulos finais de franquias.
  if (p.genre === "fantasia" && audience >= 97) {
    const title = String(p.title || p.titulo || "").toLocaleLowerCase();
    const finaleLike = p.sequel && /final|finale|últim|ultima|última|conclus|endgame|the end|reckoning|legacy|last/i.test(title);
    const allowAPlus = finaleLike ? Math.random() < 0.06 : Math.random() < 0.007;
    if (!allowAPlus) audience = 96;
  }

  // Em terror/horror, A+ é uma recepção excepcional e muito rara. A- e A
  // continuam plenamente possíveis, enquanto B/B+ representam uma boa recepção
  // para o gênero.
  if ((p.genre === "terror" || p.genre === "horror") && audience >= 97 && Math.random() >= (critics >= 88 ? 0.08 : 0.015)) {
    audience = 96;
  }

  // Filme "de crítica" que não casa com o público: terror experimental aclamado pode
  // levar F na saída da sessão (quanto mais autoral e menos popular, maior o risco).
  if (critics >= 85) {
    const chance = horrorLike
      ? 0.07 + (critics >= 93 ? 0.05 : 0) + (styleTrend < 70 ? 0.06 : 0) + (fanAppeal < 55 ? 0.06 : 0) + (trend < 45 ? 0.04 : 0)
      : (prestige ? 0.025 : 0.01) + (styleTrend < 70 ? 0.015 : 0);
    if (Math.random() < chance) audience = Math.round(rand(24, 52));
  }

  // Evita que crítica e público coincidam repetidamente por arredondamento.
  // Igualdade ainda pode acontecer em casos raros e naturais.
  if (audience === critics && Math.random() < 0.88) {
    audience = clamp(audience + (audienceBias >= 4 ? 1 : -1), 20, 98);
  }

  return { critics, audience, cinema: cinemaLetter(audience), tomato: tomatoLabel(critics) };
}

function calcQuality(
  genreId: string,
  castFama: number,
  castAffin: number,
  dir: Person,
  writer: Person,
  producao: number,
  inSeason: boolean,
  trendPct: number,
  sequel: boolean,
) {
  return clamp(
    28 +
      dir.fama * 0.2 +
      castFama * 0.16 +
      writer.fama * 0.12 +
      affinBonus(dir, genreId) * 0.7 +
      castAffin * 0.7 +
      affinBonus(writer, genreId) * 0.55 +
      Math.min(14, (producao / 12e6) * 1.4) +
      (inSeason ? 8 : -5) +
      (trendPct / 100) * 18 +
      (sequel ? 6 : 0) +
      rand(-7, 7),
    8,
    96,
  );
}

function castQualityFama(st: GameState, cast: CastSlot[]) {
  if (!cast.length) return 0;
  let sum = 0;
  let weight = 0;
  cast.forEach((c) => {
    const p = getPerson(st, "elenco", c.id);
    if (!p) return;
    const w = c.role === "protagonista" ? 2 : c.role === "coadjuvante" ? 1.3 : 1;
    sum += p.fama * w;
    weight += w;
  });
  return weight ? sum / weight : 0;
}

function castAffinBonus(st: GameState, cast: CastSlot[], genreId: string) {
  if (!cast.length) return 0;
  let sum = 0;
  let weight = 0;
  cast.forEach((c) => {
    const p = getPerson(st, "elenco", c.id);
    if (!p) return;
    const w = c.role === "protagonista" ? 2 : c.role === "coadjuvante" ? 1.3 : 1;
    sum += affinBonus(p, genreId) * w;
    weight += w;
  });
  return weight ? sum / weight : 0;
}

function updateFamaCast(
  cast: { role: string; _p?: Person }[],
  dir: Person | undefined,
  writer: Person | undefined,
  delta: number,
) {
  cast.forEach((c) => {
    if (c._p) c._p.fama = Math.round(clamp(c._p.fama + delta * (c.role === "protagonista" ? 1 : 0.6), 3, 99));
  });
  if (dir) dir.fama = Math.round(clamp(dir.fama + delta * 0.8, 3, 99));
  if (writer) writer.fama = Math.round(clamp(writer.fama + delta * 0.6, 3, 99));
}

function shiftTrends(st: GameState) {
  // Ciclos de mercado longos: as tendências respiram ao longo de vários anos.
  // O alvo é determinístico e suave; a aproximação semanal é pequena para evitar
  // saltos artificiais, mas suficiente para que o mercado nunca fique congelado.
  if (st.week % 4 !== 0) return;

  const elapsedYears = Math.max(0, (st.ano - st.startYear) + (st.week - 1) / 52);
  const targets: Record<string, number> = {};

  G.forEach((g) => {
    const profile = GENRE_TREND_PROFILES[g.id] || { min: 38, max: 88, period: 6, phase: 0 };
    const wave = (Math.sin((elapsedYears / profile.period) * Math.PI * 2 + profile.phase) + 1) / 2;
    // Um pouco de ruído, mas sem permitir que ele desloque o gênero de forma brusca.
    const softNoise = Math.sin(elapsedYears * 2.17 + profile.phase * 3.1) * 1.4;
    targets[g.id] = clamp(profile.min + wave * (profile.max - profile.min) + softNoise, profile.min, profile.max);
  });

  // Sempre existe uma tendência líder. Ela pode variar ao longo dos ciclos, mas
  // o mercado nunca passa por um momento sem um gênero em 100%.
  const leader = G.reduce((best, g) => (targets[g.id] > targets[best.id] ? g : best), G[0]);
  targets[leader.id] = 100;

  G.forEach((g) => {
    const current = st.genreTrends[g.id] ?? BASE_GENRE_TRENDS[g.id] ?? 60;
    const target = targets[g.id];
    // 0.35–1.05 ponto por atualização de 4 semanas: perceptível no longo prazo,
    // sem transformar tendência em uma roleta semanal.
    const step = Math.min(1.05, Math.max(0.35, Math.abs(target - current) * 0.075));
    const next = current + (target > current ? step : target < current ? -step : 0);
    st.genreTrends[g.id] = Math.round(clamp(next, 35, 100) * 10) / 10;
  });

  // Reforça o pico de forma gradual: pelo menos um gênero sempre aparece em 100%.
  const currentLeader = G.reduce((best, g) => (st.genreTrends[g.id] > st.genreTrends[best.id] ? g : best), G[0]);
  st.genreTrends[currentLeader.id] = 100;
}

function decayCharts(arr: GameState["vodCharts"], maxWeeks: number) {
  arr.forEach((e) => {
    e.viewScore *= rand(0.74, 0.95);
    e.semanas++;
  });
  return arr.filter((e) => e.viewScore > 8 && e.semanas <= maxWeeks);
}

function refreshStreamCharts(st: GameState) {
  st.streamCharts = decayCharts(st.streamCharts, 10);
  while (st.streamCharts.length < 10) {
    const live = st.marketFilms.filter((f) => f.stage === "streaming");
    if (live.length) {
      const f = pick(live);
      st.streamCharts.push({
        titulo: f.titulo,
        plataforma: f.currentDeal?.platform || pick(PLATFORMS).nome,
        viewScore: rand(35, 95),
        semanas: 1,
        isPlayer: false,
        filmId: f.id,
        studioNome: f.studioNome,
      });
    } else {
      st.streamCharts.push({
        titulo: pick(RIVAL_TITLES),
        plataforma: pick(PLATFORMS).nome,
        viewScore: rand(35, 95),
        semanas: 1,
        isPlayer: false,
      });
    }
  }
  st.streamCharts.sort((a, b) => b.viewScore - a.viewScore);
  st.streamCharts = st.streamCharts.slice(0, 10);
}

function refreshPlatformCatalog(st: GameState) {
  PLATFORMS.forEach((pl) => {
    let arr = st.platformCatalog[pl.nome] || [];
    arr.forEach((e) => {
      e.viewScore *= rand(0.74, 0.95);
      e.semanas++;
    });
    arr = arr.filter((e) => e.viewScore > 8 && e.semanas <= 8);
    while (arr.length < 10)
      arr.push({ titulo: pick(RIVAL_TITLES), viewScore: Math.round(rand(35, 95)), semanas: 1, isPlayer: false });
    arr.sort((a, b) => b.viewScore - a.viewScore);
    st.platformCatalog[pl.nome] = arr.slice(0, 10);
  });
}

function refreshVodCharts(st: GameState) {
  st.vodCharts = decayCharts(st.vodCharts, 6);
  while (st.vodCharts.length < 10) {
    const live = st.marketFilms.filter((f) => f.stage === "vod" || f.stage === "bluray");
    if (live.length) {
      const f = pick(live);
      st.vodCharts.push({
        titulo: f.titulo,
        plataforma: pick(VOD_PLATFORMS).nome,
        viewScore: rand(35, 95),
        semanas: 1,
        isPlayer: false,
        filmId: f.id,
        studioNome: f.studioNome,
      });
    } else {
      st.vodCharts.push({
        titulo: pick(RIVAL_TITLES),
        plataforma: pick(VOD_PLATFORMS).nome,
        viewScore: rand(35, 95),
        semanas: 1,
        isPlayer: false,
      });
    }
  }
  st.vodCharts.sort((a, b) => b.viewScore - a.viewScore);
  st.vodCharts = st.vodCharts.slice(0, 10);
}

export function generateOffers(r: ActiveRelease) {
  const shuffled = PLATFORMS.slice().sort(() => Math.random() - 0.5).slice(0, 3);
  const qualityMult = 0.82 + r.quality / 180;
  const gross = Math.max(0, r.theatrical);
  let minBase = 5e6;
  let maxBase = 10e6;
  if (gross > 700e6) { minBase = 20e6; maxBase = 40e6; }
  else if (gross > 500e6) { minBase = 14e6; maxBase = 24e6; }
  else if (gross >= 300e6) { minBase = 10e6; maxBase = 20e6; }
  const round = (r.streamHistory || []).length;
  const decay = Math.pow(0.78, round);
  let minBid = minBase * decay;
  let maxBid = maxBase * decay;
  const previous = (r.streamHistory || [])[r.streamHistory!.length - 1]?.bid || 0;
  if (previous > 0) {
    maxBid = Math.min(maxBid, previous * 0.90);
    minBid = Math.min(minBid, maxBid * 0.82);
  }
  return shuffled.map((pl) => ({
    platform: pl.nome,
    bid: Math.round(clamp(rand(minBid, maxBid) * qualityMult * (0.92 + pl.mult * 0.12), minBid, maxBid)),
  }));
}

/**
 * Distribuição de streaming automática: o departamento comercial do estúdio
 * recebe as propostas das plataformas e fecha com a maior oferta, sem exigir
 * decisão do jogador. O resultado é comunicado por notificação.
 */
export function autoStreamDeal(st: GameState, r: ActiveRelease) {
  const offers = generateOffers(r);
  if (!offers.length) return;
  let best = 0;
  offers.forEach((o, i) => { if (o.bid > offers[best].bid) best = i; });
  r.offers = offers;
  r.stage = "negotiate";
  acceptDeal(st, r.id, best);
  const deal = r.currentDeal as ActiveRelease["currentDeal"];
  if (deal) {
    const round = r.streamHistory.length;
    toast(st, `📺 "${r.titulo}" fechou ${round > 1 ? "renovação" : "contrato"} com ${deal.platform} por ${fmt(deal.bid)} (${deal.weeks} semanas).`, "ok");
  }
}

/** Filmes que disputam o público na data: mesma semana + 2º fim de semana da semana anterior. */
/** Estreias (US$ EUA) da mesma data e da semana seguinte — pressão sobre o 2º fim de semana. */
export function secondWeekendRivals(st: GameState, year: number, week: number, excludeId?: string) {
  const ny = week >= 52 ? year + 1 : year, nw = week >= 52 ? 1 : week + 1;
  const same = releaseCompetition(st, year, week, excludeId).sameWeek.filter((c) => !c.mine).map((c) => c.openingUS);
  const next = releaseCompetition(st, ny, nw, excludeId).sameWeek.filter((c) => !c.mine).map((c) => c.openingUS);
  return { rivalsSameWeek: same, rivalsNextWeek: next };
}

export function releaseCompetition(st: GameState, year: number, week: number, excludeId?: string) {
  const sameWeek: { id: string; titulo: string; studioNome: string; genreId: string; openingUS: number; mine: boolean }[] = [];
  const holdovers: typeof sameWeek = [];
  st.marketFilms.forEach((f) => {
    if (f.id === excludeId) return;
    const d = weeksBetween(f.releaseYear, f.releaseWeek, year, week);
    const item = { id: f.id, titulo: f.titulo, studioNome: f.studioNome, genreId: f.genreId, openingUS: Number(f.openingUS || f.weeklyUS?.[0] || 0), mine: false };
    if (d === 0 && (f.stage === "upcoming" || f.weeklyUS.length <= 1)) sameWeek.push(item);
    else if (d === 1) holdovers.push({ ...item, openingUS: item.openingUS * 0.55 });
  });
  st.scheduledReleases.forEach((p) => {
    if (p.id === excludeId || p.modo === "streaming") return;
    const d = weeksBetween(p.releaseYear, p.releaseWeek, year, week);
    const item = { id: p.id, titulo: filmTitle(p), studioNome: st.studio, genreId: p.genre, openingUS: 0, mine: true };
    if (d === 0) sameWeek.push(item);
    else if (d === 1) holdovers.push(item);
  });
  sameWeek.sort((a, b) => b.openingUS - a.openingUS);
  holdovers.sort((a, b) => b.openingUS - a.openingUS);
  return { sameWeek, holdovers };
}

/**
 * Projeção de estreia ("tracking"). Simula a abertura várias vezes com os
 * mesmos parâmetros do lançamento real — inclusive a concorrência daquela data
 * — e devolve a faixa provável, o total de carreira estimado e os fatores.
 */
export function projectOpening(st: GameState, p: Production, year: number, week: number, samplesN = 40) {
  const reviews = p.reviews || makeReviews(p, st);
  const productionValue = p.acquiredReady ? acquiredProductionValue(p) : Math.max(8e6, effectiveProduction(st, p));
  const tier = budgetTier(productionValue);
  const quality = clamp(p.quality || (reviews.critics + reviews.audience) / 2, 0, 100);
  const zone = zoneOf(week);
  const inSeason = isInSeason(p.genre, week, year);
  const vfxLift = EVENT_GENRES.includes(p.genre) ? 1 + facilityLevel(st, "vfx") * 0.03 : 1;
  const sequelLift = sequelDemandMultiplier(findSequelSource(st, p.sequelOfId, franchiseName(p)), !!p.sequel, marketingTotal(p), productionChapter(st, p));
  const maturity = Math.min(1, 0.86 + Math.min(8, Math.max(0, st.ano - st.startYear)) * 0.02 + st.rep * 0.001);
  const { sameWeek, holdovers } = releaseCompetition(st, year, week, p.id);
  const reach = perks(st).reach;
  const perkBonus = (1 + careerPerks(st).openingBonus) * trailerMult(p) * formatMult(p) * festivalMult(p) * merchPromoMult(p);
  const samples: { us: number; global: number; intl: number; drop: number; legs: number; hold: number; drag: number }[] = [];
  let globalCap = Infinity;
  let satBoost = 1;
  const swRivals = secondWeekendRivals(st, year, week, p.id);
  for (let i = 0; i < samplesN; i++) {
    const o = computeOpening({
      production: productionValue, quality, critics: reviews.critics, audience: reviews.audience,
      marketing: mediaSpend(p), mktImpact: mediaImpact(p) * (1 + facilityLevel(st, "marketing") * 0.10),
      trendPct: st.genreTrends[p.genre] || 50, inSeason, sequel: p.sequel,
      eventMult: vfxLift, distributionLevel: facilityLevel(st, "distribution"),
      intlCampaign: (p.marketingSelections || []).includes("international"), tier, genreId: p.genre, rating: p.rating,
      decemberSeason: zone.nome === "Natal", studioMaturity: maturity, brandStrength: brandStrength(st), cinemaScore: reviews.cinema, ...swRivals,
    });
    const dis = franchiseDisappointment(st, p, reviews);
    if (dis.d > 0) { o.openingUS *= dis.openMult; o.openingIntl *= dis.openMult; o.dropFactor = secondWeekendBand(o.dropFactor + dis.dropAdd, reviews.cinema, p.rating, p.genre); o.sleeper = false; }
    const rawUS = o.openingUS * sequelLift * reach * perkBonus;
    let us = compressOpening(rawUS, false, marketEra(st));
    const anchor = franchiseAnchor(st, p, us, reviews);
    globalCap = Number((anchor as any).globalCap ?? Infinity);
    satBoost = Number((anchor as any).satBoost ?? 1);
    us *= anchor.k;
    const kc = rawUS > 0 ? us / rawUS : 1;
    const drag = competitionDrag(us, sameWeek.map((c) => c.openingUS), holdovers.map((c) => c.openingUS));
    us *= drag;
    const rank = sameWeek.filter((c) => c.openingUS > us).length;
    const cap = competitiveOpeningCap(rank, sameWeek.length + 1, maturity);
    const ratio = us > cap ? cap / us : 1;
    us *= ratio;
    const intlCap = Math.min(Math.max(anchor.intlRatioCap, minIntlRatio(p.genre, tier, productionValue) * 1.05), maxIntlRatioFor(st));
    const intl = Math.max(us * minIntlRatio(p.genre, tier, productionValue), Math.min(o.openingIntl * sequelLift * reach * perkBonus * kc * drag * ratio, us * intlCap));
    if (p.limitedRelease) samples.push({ us: us * LIMITED_OPEN_US, intl: intl * LIMITED_OPEN_INTL, global: us * LIMITED_OPEN_US + intl * LIMITED_OPEN_INTL, drop: o.dropFactor, legs: o.intlLegs, hold: o.hold || 0, drag });
    else samples.push({ us, intl, global: us + intl, drop: o.dropFactor, legs: o.intlLegs, hold: o.hold || 0, drag });
  }
  samples.sort((a, b) => a.us - b.us);
  const at = (q: number) => samples[Math.min(samples.length - 1, Math.floor(q * samples.length))];
  const mid = at(0.5);
  // A projeção nunca conta com o fenômeno de boca a boca (é sempre surpresa).
  const run = projectRun(mid.us, mid.intl, mid.drop, mid.legs, saturationScale(st) * satBoost, maxIntlRatioFor(st), mid.hold, !!p.limitedRelease && limitedExpands(reviews), !!p.limitedRelease);
  // Sequência: a carreira não passa do teto da franquia.
  const capK = run.us + run.intl > globalCap ? globalCap / (run.us + run.intl) : 1;
  const totalUS = run.us * capK;
  const totalGlobal = (run.us + run.intl) * capK;
  const strongest = sameWeek.find((c) => !c.mine);
  const pressure = !sameWeek.length && !holdovers.some((h) => h.openingUS >= mid.us * 0.5) ? "livre" : (strongest?.openingUS || 0) >= 90e6 ? "alta" : (strongest?.openingUS || 0) >= 40e6 ? "média" : "baixa";
  return {
    low: at(0.15), mid, high: at(0.85),
    totalUS, totalGlobal,
    dragPct: Math.round((mid.drag - 1) * 100),
    reachPct: Math.round(reach * 100),
    inSeason, bestMonths: seasonHint(p.genre), zone, pressure,
    competitors: sameWeek.slice(0, 6), holdovers: holdovers.slice(0, 3),
  };
}

/** Projeção rápida das semanas vizinhas, para o jogador comparar datas. */
export function projectionCalendar(st: GameState, p: Production, year: number, week: number) {
  const out: { year: number; week: number; mid: number; inSeason: boolean; rivals: number; selected: boolean }[] = [];
  for (let d = -2; d <= 3; d++) {
    let y = year, w = week + d;
    while (w > 52) { w -= 52; y++; }
    while (w < 1) { w += 52; y--; }
    if (weeksBetween(st.ano, st.week, y, w) <= 0) continue;
    const pr = projectOpening(st, p, y, w, 14);
    out.push({ year: y, week: w, mid: pr.mid.us, inSeason: pr.inSeason, rivals: pr.competitors.filter((c) => !c.mine).length, selected: d === 0 });
  }
  return out;
}

/**
 * Nome de franquia derivado do título do primeiro filme: tira subtítulo
 * ("Noite Sangrenta: O Começo" → "Noite Sangrenta") e numeração final
 * ("Ponto em Berlim 2" → "Ponto em Berlim").
 */
export function franchiseNameFromTitle(title: string) {
  const full = String(title || "").trim();
  let t = full.split(/\s*[:–—]\s*|\s+-\s+/)[0].trim();
  t = t.replace(/\s+(Parte|Capítulo|Cap\.|Vol\.?|Volume)\s+\S+$/i, "").trim();
  t = t.replace(/\s+(\d+|II|III|IV|V|VI|VII|VIII|IX|X)$/i, "").trim();
  return t.length >= 2 ? t : full;
}

/** Nome da franquia que um filme original ganha ao receber a primeira sequência. */
export function franchiseNameForSource(st: GameState, source: { id?: string; titulo?: string; title?: string }) {
  const full = String(source.titulo || source.title || "").trim();
  const base = franchiseNameFromTitle(full);
  // Não reaproveita o nome de uma franquia que já existe com outros filmes.
  const used = new Set([...st.history, ...st.activeReleases, ...st.scheduledReleases, ...st.productions, ...(st.marketFilms || [])]
    .filter((x: any) => x.id !== source.id && x.franchise && x.franchise !== "Sem franquia")
    .map((x: any) => String(x.franchise).toLocaleLowerCase()));
  if (!used.has(base.toLocaleLowerCase())) return base;
  if (!used.has(full.toLocaleLowerCase())) return full;
  return `Saga ${full}`;
}

export function findSequelSource(st: GameState, sequelOfId?: string, franchise?: string, excludeId?: string) {
  if (sequelOfId) {
    const exact = [
      ...(st.history || []),
      ...(st.releasedFilms || []),
      ...(st.activeReleases || []),
      ...(st.marketFilms || []),
    ].find((f: any) => f.id === sequelOfId);
    if (exact) return exact as any;
  }
  if (!franchise || franchise === "Sem franquia") return null;
  return [
    ...(st.history || []),
    ...(st.releasedFilms || []),
    ...(st.activeReleases || []),
  ].filter((f: any) => (f.franchise || "") === franchise && f.id !== excludeId).sort((a: any, b: any) => {
    const ay = Number(a.releaseYear || a.ano || 0);
    const by = Number(b.releaseYear || b.ano || 0);
    const aw = Number(a.releaseWeek || a.week || 0);
    const bw = Number(b.releaseWeek || b.week || 0);
    return by * 100 + bw - (ay * 100 + aw);
  })[0] || null;
}

/**
 * Demanda reprimida de uma sequência. O público conhece a marca, mas isso só
 * vira ingresso se o estúdio AVISAR que o filme está chegando: o bônus
 * cresce com a campanha (`marketing`) e some quase todo sem marketing.
 * Penalidades (original fraco) valem sempre. Franquias longas cansam.
 */
function sequelDemandMultiplier(source: any, sequel: boolean, marketing?: number, chapter = 2) {
  if (!sequel || !source) return 1;
  const audience = Number(source.audience || 0);
  const critics = Number(source.critics || 0);
  const originalGross = Number(source.theatricalGlobal || source.theatrical || source.lifetimeGross || 0);
  const originalCost = Number(source.cost || source.filmBudget || source.productionBudget || 0);
  const hit = source.status === "hit" || (originalCost > 0 && originalGross >= originalCost * 1.35);
  // Desgaste: a partir do 4º filme cada capítulo perde um pouco de interesse.
  const fatigue = Math.pow(0.95, Math.max(0, chapter - 3));
  if (audience < 60 || (critics > 0 && critics < 55)) return 0.82 * fatigue;
  if (audience < 72) return 0.94 * fatigue;
  const lift = hit && audience >= 88 && critics >= 82 ? 0.18 : hit && audience >= 80 ? 0.12 : audience >= 82 ? 0.06 : 0;
  // Sem campanha a marca quase não é lembrada; com ~US$ 40M+ o bônus vale inteiro.
  const mktFactor = marketing == null ? 1 : Math.max(0.15, Math.min(1, Math.max(0, marketing) / 40e6));
  return (1 + lift * mktFactor) * fatigue;
}

/**
 * Decepção dos fãs: um capítulo bem pior que o anterior (ou mal avaliado)
 * ainda estreia razoável — os fãs vão no primeiro fim de semana —, mas o boca
 * a boca afunda o filme nas semanas seguintes. `d` vai de 0 (ok) a 1 (desastre).
 */
export function franchiseDisappointment(st: GameState, p: Production, reviews?: { critics: number; audience: number } | null) {
  const none = { d: 0, openMult: 1, dropAdd: 0, gap: 0 };
  if (!reviews) return none;
  const name = franchiseName(p);
  if (!name || name === "Sem franquia") return none;
  const source: any = findSequelSource(st, p.sequelOfId, name);
  if (!source) return none;
  const qPrev = (Number(source.audience || 60) + Number(source.critics || 60)) / 2;
  const qNew = (reviews.critics + reviews.audience) / 2;
  const gap = qPrev - qNew;
  const badCrit = clamp((60 - reviews.critics) / 30, 0, 1);
  const badAud = clamp((72 - reviews.audience) / 25, 0, 1);
  const d = clamp(clamp((gap - 5) / 25, 0, 1) * 0.5 + Math.max(badCrit, badAud) * 0.5, 0, 1);
  return { d, openMult: 1 - 0.22 * d, dropAdd: 0.18 * d, gap };
}

/** Manchete comparando a estreia de um novo capítulo com a franquia. */
function franchiseOpeningNews(st: GameState, p: Production, releaseId: string, titulo: string, openingUS: number) {
  const name = franchiseName(p);
  if (!name || name === "Sem franquia") return;
  const source: any = findSequelSource(st, p.sequelOfId, name, releaseId);
  const prev = Number(source?.openingUS || source?.weeklyUS?.[0] || 0);
  if (!source || source.id === releaseId || prev <= 0 || openingUS <= 0) return;
  const films = [...(st.history || []), ...(st.activeReleases || [])].filter((f: any) => (f.franchise || "") === name && f.id !== releaseId);
  const best = Math.max(prev, ...films.map((f: any) => Number(f.openingUS || f.weeklyUS?.[0] || 0)));
  const ratio = openingUS / prev;
  const chapter = productionChapter(st, p);
  const pctTxt = `${ratio >= 1 ? "+" : ""}${Math.round((ratio - 1) * 100)}%`;
  const prevTitle = String(source.titulo || source.title || "o anterior");
  let headline: string, tone: "up" | "down" | "neutral", body: string;
  const dis = franchiseDisappointment(st, p, p.reviews);
  if (dis.d >= 0.45 && p.reviews) {
    pushNews(st, { id: `fr-open-${releaseId}`, cat: "estreias", studio: st.studio, filmId: releaseId, tone: "down", weight: 7,
      headline: `Fãs rejeitam "${titulo}": boca a boca ruim ameaça a franquia ${name}`,
      body: `O filme abriu com ${fmtMoney(openingUS)} nos EUA puxado pelos fãs, mas a recepção (crítica ${p.reviews.critics}%, público ${p.reviews.audience}) ficou bem abaixo de "${prevTitle}". A queda no segundo fim de semana deve ser forte.` });
    return;
  }
  if (openingUS > best * 1.02) {
    headline = `"${titulo}" faz a maior estreia da franquia ${name}`;
    tone = "up";
    body = `${fmtMoney(openingUS)} no fim de semana de abertura nos EUA, ${pctTxt} sobre "${prevTitle}" (${fmtMoney(prev)}).`;
  } else if (ratio >= 1.25) {
    headline = `"${titulo}" reacende a franquia ${name}`;
    tone = "up";
    body = `Depois de "${prevTitle}" (${fmtMoney(prev)}), o novo capítulo estreia com ${fmtMoney(openingUS)} nos EUA (${pctTxt}). O público voltou a acreditar na série.`;
  } else if (ratio < 0.8) {
    headline = `Sinal de desgaste: "${titulo}" estreia ${pctTxt} abaixo de "${prevTitle}"`;
    tone = "down";
    body = `A franquia ${name} abre com ${fmtMoney(openingUS)} nos EUA, contra ${fmtMoney(prev)} do capítulo anterior.${chapter >= 4 ? " Analistas falam em cansaço do público com a série." : " O estúdio vai precisar de um filme mais forte para reacender o interesse."}`;
  } else {
    headline = `"${titulo}" mantém o fôlego da franquia ${name}`;
    tone = "neutral";
    body = `Estreia de ${fmtMoney(openingUS)} nos EUA (${pctTxt} vs. "${prevTitle}").`;
  }
  pushNews(st, { id: `fr-open-${releaseId}`, cat: "estreias", studio: st.studio, filmId: releaseId, tone, weight: tone === "neutral" ? 4 : 6, headline, body });
}

/**
 * Âncora de franquia: na vida real uma sequência é medida pelo filme anterior.
 * O potencial do novo capítulo é limitado a um múltiplo da estreia anterior,
 * que depende de quanto o público amou o anterior, da qualidade do novo filme
 * em relação a ele, do marketing comparado e do desgaste da franquia.
 * Acima do teto, só 20% do excesso passa (crescimento suave, nunca explosivo).
 * Retorna o fator a aplicar na estreia (≤ 1) e o teto usado.
 */
/**
 * Filme-reunião (estilo "Vingadores"/"Liga"): junta franquias do jogador.
 * A estreia de referência soma o público das séries reunidas, e a expectativa
 * cresce com o carinho dos fãs e com uma campanha à altura do evento.
 */
/**
 * Reunião da franquia: o público de todos os capítulos converge num evento.
 * Com qualidade à altura e campanha grande, a estreia supera o maior filme
 * da série (como os grandes filmes de equipe de super-heróis).
 */
function reunionAnchor(st: GameState, p: Production, openingUS: number, reviews?: { critics: number; audience: number } | null) {
  const films = playerFranchiseFilms(st, p.reunion || "").filter((f) => f.id !== p.id);
  const series = films.map((f) => {
    const aud = Number(f.audience || 60), crit = Number(f.critics || 60);
    const us = Number(f.theatricalUS || 0), glob = Number(f.theatricalGlobal || f.theatrical || 0);
    return { best: Number(f.openingUS || f.weeklyUS?.[0] || 0), love: clamp((aud - 70) / 25, 0, 1) * 0.6 + clamp((crit - 60) / 35, 0, 1) * 0.4, q: (aud + crit) / 2, mkt: Number(f.marketing || 0), budget: Number(f.productionBudget || f.filmBudget || 0), intlRatio: us > 0 ? Math.max(0, glob - us) / us : 0 };
  }).filter((x) => x.best > 0).sort((a, b) => b.best - a.best);
  if (!series.length) return null;
  const top = series[0].best;
  // Público somado: a maior bilheteria da série + uma parte de cada capítulo (há sobreposição).
  const ref = Math.min(top * 1.4, top + (series[1]?.best || 0) * 0.22 + series.slice(2).reduce((s, x) => s + x.best * 0.08, 0));
  // Peso dos capítulos recentes no carinho do público.
  const recent = series.slice(0, 4);
  const love = recent.reduce((s, x) => s + x.love, 0) / recent.length;
  const qPrev = recent.reduce((s, x) => s + x.q, 0) / recent.length;
  const qNew = reviews ? (reviews.critics + reviews.audience) / 2 : qPrev;
  const leads = p.cast.filter((c) => c.role === "protagonista").length;
  let hi = 1.06 + 0.3 * love + 0.025 * Math.min(6, Math.max(0, leads - 1));
  { const dq = clamp((qNew - qPrev) / 100, -0.3, 0.2); hi *= 1 + dq * (dq < 0 ? 1.3 : 0.7); }
  const mPrev = Math.max(...series.map((x) => x.mkt));
  const mNew = marketingTotal(p);
  const mRef = Math.max(mPrev * 1.15, ref * 0.45);
  const mRatio = mRef > 0 ? mNew / mRef : 1;
  hi *= Math.pow(clamp(mRatio, 0.08, 1.6), mRatio < 1 ? 0.5 : 0.3);
  const bPrev = Math.max(...series.map((x) => x.budget));
  const bNew = effectiveProduction(st, p);
  if (bPrev > 0 && bNew > 0) hi *= Math.pow(clamp(bNew / bPrev, 0.4, 1.8), bNew < bPrev ? 0.35 : 0.12);
  hi = clamp(hi, 0.45, 1.5);
  const cap = ref * hi;
  const floor = top * (0.55 + 0.35 * love) * Math.sqrt(clamp(mRatio, 0.1, 1));
  let soft = openingUS > cap ? Math.min(cap * 1.06, cap + (openingUS - cap) * 0.05) : openingUS;
  if (soft < floor) soft = floor;
  // Evento anunciado com campanha à altura e filme bom: os fãs de todos os capítulos comparecem.
  if (mRatio >= 0.7 && qNew >= qPrev - 6) {
    const target = cap * 0.96;
    if (soft < target) soft += (target - soft) * clamp(0.55 + love * 0.35, 0, 0.9);
  }
  const maxIntl = Math.max(...series.map((x) => x.intlRatio));
  return {
    k: openingUS > 0 ? soft / openingUS : 1, cap, floor, prevOpening: top, prevTitle: `Reunião: ${p.reunion}`,
    prevGlobal: 0, love, chapter: productionChapter(st, p), fatigue: 1, mPrev, mNew,
    intlRatioCap: maxIntl > 0 ? maxIntl * 1.15 : Infinity,
  };
}

function crossoverAnchor(st: GameState, p: Production, openingUS: number, reviews?: { critics: number; audience: number } | null) {
  if (p.reunion) return reunionAnchor(st, p, openingUS, reviews);
  const names = (p.crossover || []).filter((n, i, a) => n && a.indexOf(n) === i);
  if (names.length < 2) return null;
  const films = [...(st.history || []), ...(st.activeReleases || [])] as any[];
  const series = names.map((n) => {
    const fs = films.filter((f) => (f.franchise || "") === n);
    if (!fs.length) return null;
    const last = fs.reduce((x, y) => (Number(y.releaseYear || y.ano || 0) * 60 + Number(y.releaseWeek || 0) >= Number(x.releaseYear || x.ano || 0) * 60 + Number(x.releaseWeek || 0) ? y : x));
    const best = Math.max(...fs.map((f) => Number(f.openingUS || f.weeklyUS?.[0] || 0)));
    const aud = Number(last.audience || 60), crit = Number(last.critics || 60);
    const love = clamp((aud - 70) / 25, 0, 1) * 0.6 + clamp((crit - 60) / 35, 0, 1) * 0.4;
    const us = Number(last.theatricalUS || 0), glob = Number(last.theatricalGlobal || last.theatrical || 0);
    return { name: n, best, love, q: (aud + crit) / 2, mkt: Number(last.marketing || 0), budget: Number(last.productionBudget || last.filmBudget || 0), intlRatio: us > 0 ? Math.max(0, glob - us) / us : 0, title: String(last.titulo || last.title || n) };
  }).filter(Boolean) as { name: string; best: number; love: number; q: number; mkt: number; budget: number; intlRatio: number; title: string }[];
  if (series.length < 2) return null;
  series.sort((x, y) => y.best - x.best);
  const top = series[0].best;
  if (top <= 0) return null;
  // Público somado: a maior série inteira + parte das outras (há sobreposição).
  const ref = top + series[1].best * 0.26 + series.slice(2).reduce((s, x) => s + x.best * 0.1, 0);
  const love = series.reduce((s, x) => s + x.love, 0) / series.length;
  const qPrev = series.reduce((s, x) => s + x.q, 0) / series.length;
  const qNew = reviews ? (reviews.critics + reviews.audience) / 2 : qPrev;
  let hi = 1 + 0.32 * love + 0.04 * Math.min(4, series.length - 2);
  { const dq = clamp((qNew - qPrev) / 100, -0.3, 0.2); hi *= 1 + dq * (dq < 0 ? 1.2 : 0.7); }
  const mPrev = Math.max(...series.map((x) => x.mkt));
  const mNew = marketingTotal(p);
  const mRef = Math.max(mPrev, ref * 0.4);
  const mRatio = mRef > 0 ? mNew / mRef : 1;
  hi *= Math.pow(clamp(mRatio, 0.08, 1.7), mRatio < 1 ? 0.5 : 0.35);
  const bPrev = Math.max(...series.map((x) => x.budget));
  const bNew = effectiveProduction(st, p);
  if (bPrev > 0 && bNew > 0) hi *= Math.pow(clamp(bNew / bPrev, 0.4, 1.8), bNew < bPrev ? 0.35 : 0.15);
  hi = clamp(hi, 0.4, 1.9);
  const cap = ref * hi;
  const floor = top * (0.5 + 0.3 * love) * Math.sqrt(clamp(mRatio, 0.1, 1));
  let soft = openingUS > cap ? Math.min(cap * 1.08, cap + (openingUS - cap) * 0.06) : openingUS;
  if (soft < floor) soft = floor;
  // Evento anunciado com campanha à altura: os fãs de todas as séries comparecem.
  if (mRatio >= 0.75 && qNew >= qPrev - 6) {
    const target = cap * 0.95;
    if (soft < target) soft += (target - soft) * clamp(0.5 + love * 0.35, 0, 0.85);
  }
  const maxIntl = Math.max(...series.map((x) => x.intlRatio));
  return {
    k: openingUS > 0 ? soft / openingUS : 1, cap, floor, prevOpening: top, prevTitle: `Reunião: ${series.map((x) => x.name).join(" + ")}`,
    prevGlobal: 0, love, chapter: 1, fatigue: 1, mPrev, mNew,
    intlRatioCap: maxIntl > 0 ? maxIntl * 1.2 : Infinity,
  };
}

/** Gêneros em que salas 3D e IMAX lotam (e o ingresso premium compensa). */
const PREMIUM_FORMAT_GENRES = ["super", "acao", "ficcao", "fantasia", "animacao", "aventura", "monstro"];

/** Formatos de exibição escolhidos no marketing (aparecem no pôster). */
export function filmFormats(p: { marketingSelections?: string[] }) {
  const sel = p.marketingSelections || [];
  return ["imax", "plf", "4dx", "3d"].filter((x) => sel.includes(x));
}

/**
 * Ingresso premium: 3D e IMAX custam mais, então a mesma plateia rende mais
 * bilheteria. Funciona em filmes-evento; num drama, o 3D quase não acrescenta.
 */
export function formatMult(p: { marketingSelections?: string[]; genre?: string }) {
  const sel = p.marketingSelections || [];
  const ev = PREMIUM_FORMAT_GENRES.includes(String(p.genre || ""));
  const horror = ["terror", "horror", "slasher"].includes(String(p.genre || ""));
  let m = 1;
  // Ingresso premium: rende mais por espectador, sem criar público novo.
  if (sel.includes("3d")) m *= ev ? 1.10 : horror ? 1.04 : 1.01;
  if (sel.includes("imax")) m *= ev ? 1.12 : 1.04;
  if (sel.includes("plf")) m *= ev ? 1.06 : 1.02;
  if (sel.includes("4dx")) m *= ev || horror ? 1.04 : 1.01;
  return m;
}

export function franchiseAnchor(st: GameState, p: Production, openingUS: number, reviews?: { critics: number; audience: number } | null) {
  const cross = crossoverAnchor(st, p, openingUS, reviews);
  if (cross) return cross;
  const source: any = findSequelSource(st, p.sequelOfId, franchiseName(p));
  const prevOpening = Number(source?.openingUS || source?.weeklyUS?.[0] || 0);
  if (!source || prevOpening <= 0) return { k: 1, cap: Infinity, floor: 0, prevOpening: 0, prevTitle: "", prevGlobal: 0, love: 0, chapter: 1, fatigue: 1, mPrev: 0, mNew: 0, intlRatioCap: Infinity };
  // Depois de um fracasso, um bom capítulo pode recuperar parte do auge da série.
  const franchiseFilms = [...(st.history || []), ...(st.activeReleases || [])].filter((f: any) => (f.franchise || "") === franchiseName(p) && f.id !== p.id);
  const peakOpening = Math.max(prevOpening, ...franchiseFilms.map((f: any) => Number(f.openingUS || f.weeklyUS?.[0] || 0)));
  const refOpening = Math.max(prevOpening, peakOpening * 0.55);
  const chapter = productionChapter(st, p);
  const pAud = Number(source.audience || 60), pCrit = Number(source.critics || 60);
  const love = clamp((pAud - 70) / 25, 0, 1) * 0.6 + clamp((pCrit - 60) / 35, 0, 1) * 0.4;
  // Uma sequência de sucesso NÃO repete automaticamente o original: na vida
  // real a maioria fica entre 70% e 110% do anterior, e só os amados passam.
  let hi = !p.sequel ? 0.78 + 0.18 * love // spin-off / derivado
    : chapter <= 2 ? 0.9 + 0.35 * love
    : chapter === 3 ? 0.95 + 0.3 * love
    : (0.92 + 0.22 * love) * Math.pow(0.96, Math.max(0, chapter - 4));
  const qPrev = (pAud + pCrit) / 2;
  const qNew = reviews ? (reviews.critics + reviews.audience) / 2 : qPrev;
  // Filme pior derruba bastante; filme melhor ajuda, mas com moderação.
  { const dq = clamp((qNew - qPrev) / 100, -0.3, 0.2); hi *= 1 + dq * (dq < 0 ? 1.2 : 0.7); }
  const mPrev = Number(source.marketing || 0);
  const mNew = marketingTotal(p);
  // Campanha de referência: a do original OU a que um filme desse porte exige
  // (~40% da estreia anterior). Um original de US$ 1B lançado com pouco
  // marketing não autoriza a sequência a repetir o feito só com TV Spots.
  // Recuperar o auge da série exige campanha do tamanho do auge, não do último filme.
  const mRef = Math.max(mPrev, refOpening * 0.45);
  const mRatioRef = mRef > 0 ? mNew / mRef : 1;
  // Campanha menor derruba o teto; campanha maior ajuda só um pouco.
  // Gêneros de evento: uma campanha maior que a do anterior eleva a expectativa.
  const eventG = EVENT_GENRES.includes(String(p.genre));
  if (mRef > 0) hi *= Math.pow(clamp(mRatioRef, 0.08, 1.7), mRatioRef < 1 ? 0.5 : 0.12);
  // Escala do filme: sequência mais barata que o anterior não sustenta a
  // mesma demanda; mais cara ganha um teto um pouco maior.
  const bPrev = Number(source.productionBudget || source.filmBudget || 0);
  const bNew = effectiveProduction(st, p);
  if (bPrev > 0 && bNew > 0) hi *= Math.pow(clamp(bNew / bPrev, 0.4, 1.8), bNew < bPrev ? 0.3 : 0.08);
  // Crescimento realista: mesmo sequências amadas raramente passam de ~1,4x
  // a estreia anterior (um original de US$ 650M não vira US$ 1B só por ser sequência).
  hi = clamp(hi, 0.3, Math.min(eventG ? 1.45 : 1.35, 1.02 + 0.4 * love));
  const cap = refOpening * hi;
  // Piso de fãs: mesmo um capítulo ruim é visto pelos fãs no 1º fim de semana
  // (desde que haja campanha). O estrago vem depois, no boca a boca.
  const mRatio = clamp(mRatioRef, 0.1, 1);
  const floor = p.sequel ? prevOpening * (0.4 + 0.25 * love) * Math.sqrt(mRatio) : 0;
  // Acima do teto passa só um resto pequeno, e nunca mais que 8% além dele.
  let soft = openingUS > cap ? Math.min(cap * 1.08, cap + (openingUS - cap) * 0.06) : openingUS;
  if (soft < floor) soft = floor;
  // Fãs que amaram o anterior puxam a estreia: com campanha à altura e um
  // filme pelo menos tão bom, a sequência se aproxima do teto da franquia
  // (como as franquias dos rivais, que crescem filme a filme).
  if (p.sequel && love >= 0.35 && mRatioRef >= 0.95 && qNew >= qPrev - 3) {
    const target = cap * 0.92;
    if (soft < target) soft += (target - soft) * clamp(0.35 + love * 0.4, 0, 0.75);
  }
  const fatigue = !p.sequel ? 1 : chapter <= 2 ? 1 : chapter === 3 ? 0.93 : 0.9 * Math.pow(0.96, Math.max(0, chapter - 4));
  return {
    k: openingUS > 0 ? soft / openingUS : 1, cap, floor, prevOpening, prevTitle: String(source.titulo || source.title || ""),
    prevGlobal: Number(source.theatricalGlobal || source.theatrical || 0), love, chapter, fatigue, mPrev, mNew,
    intlRatioCap: sequelIntlRatioCap(source),
    globalCap: sequelGlobalCap(source, love, mRatioRef),
    // Franquia amada com campanha à altura: o público não "esgota" tão cedo
    // (a base de fãs soma ao público novo), então a sequência pode superar o original.
    satBoost: p.sequel && mRatioRef >= 0.95 && qNew >= qPrev - 3 ? 1 + 0.35 * love : 1,
  };
}

/**
 * Teto de carreira mundial de uma sequência em relação ao filme anterior:
 * franquias amadas com campanha à altura podem crescer até ~1,8x; com
 * campanha fraca (só TV Spot) a sequência não passa muito do anterior.
 * Evita o salto irreal de US$ 500M → US$ 1,5B sem esforço de marketing.
 */
function sequelGlobalCap(source: any, love: number, mRatio: number) {
  const prev = Number(source?.theatricalGlobal || source?.theatrical || 0);
  if (prev <= 0) return Infinity;
  const growth = 1.2 + 0.6 * love;
  return prev * growth * Math.pow(clamp(mRatio, 0.3, 1), 0.4);
}

/**
 * Teto da proporção internacional/EUA de uma sequência: o público de fora
 * acompanha a franquia na mesma medida do filme anterior (+15% de folga).
 * Sem isso o mercado externo inflava sozinho o total da sequência.
 */
function sequelIntlRatioCap(source: any) {
  const us = Number(source?.theatricalUS || 0);
  const global = Number(source?.theatricalGlobal || source?.theatrical || 0);
  const intl = Number(source?.theatricalIntl || Math.max(0, global - us));
  if (us <= 0 || intl <= 0) return Infinity;
  return (intl / us) * 1.15;
}

function sequelCompetitionMultiplier(sameWeekend: any[], sequel: boolean) {
  if (!sequel || sameWeekend.length === 0) return 1;
  const openings = sameWeekend.map((f: any) => Number(f.openingUS || f.weeklyUS?.[0] || 0)).filter((v: number) => v > 0);
  const giant = Math.max(0, ...openings);
  if (giant >= 140e6) return 0.78;
  if (giant >= 115e6) return 0.84;
  if (giant >= 90e6) return 0.91;
  return 1;
}

/** O registro de trailers passa a apontar para o filme lançado (id novo). */
function relinkTrailerLog(st: GameState, fromId: string, toId: string) {
  (st.trailerLog || []).forEach((e) => { if (e.filmId === fromId) e.filmId = toId; });
}

/** Calendário de visualizações de um original de streaming (royalties semanais). */
export function streamRunFor(st: GameState, p: Production, platform: string, q: number, upfront: number): StreamRun {
  const pl = PLATFORMS.find((x) => x.nome === platform);
  const genreF = EVENT_GENRES.includes(p.genre) ? 1.25 : HORROR_GENRES.includes(p.genre) ? 1.1 : 1;
  const frF = p.reunion ? 1.8 : p.crossover?.length ? 1.7 : p.sequel ? 1.3 : franchiseName(p) !== "Sem franquia" ? 1.1 : 1;
  const qf = 0.4 + clamp(q, 0, 100) / 100;
  const mk = marketingTotal(p);
  const baseViews = (6 + (mk / 1e6) * 0.3 + (Number(p.producao || 0) / 1e6) * 0.07) * qf * genreF * frF
    * trailerMult(p) * clamp(pl?.mult || 1, 0.85, 1.25) * (0.85 + Math.min(0.4, st.rep / 250)) * rand(0.85, 1.15);
  return { platform, upfront, baseViews: +baseViews.toFixed(2), decay: +clamp(0.7 + (q / 100) * 0.2, 0.72, 0.9).toFixed(3), week: 0, weeks: 12, views: [], royalties: [], rate: 0.28 };
}

/** Paga os royalties semanais dos originais de streaming do jogador. */
function processStreamRoyalties(st: GameState) {
  for (const f of st.history) {
    const run = f.streamRun;
    if (!run || run.done) continue;
    const views = run.baseViews * Math.pow(run.decay, run.week) * rand(0.9, 1.1);
    const pay = Math.round(views * 1e6 * run.rate);
    run.week++;
    run.views.push(+views.toFixed(2));
    run.royalties.push(pay);
    st.money += pay;
    f.studioRevenue = Number(f.studioRevenue || 0) + pay;
    f.lifetimeGross = Number(f.lifetimeGross || 0) + pay;
    f.profit = Number(f.profit || 0) + pay;
    f.grossWeeks = [...(f.grossWeeks || []), pay];
    // Destaque no ranking semanal do streaming.
    st.streamCharts = (st.streamCharts || []).filter((e) => e.filmId !== f.id);
    st.streamCharts.push({ titulo: f.titulo, plataforma: run.platform, viewScore: Math.round(clamp(views * 2.4, 10, 99)), semanas: run.week, isPlayer: true, filmId: f.id, studioNome: st.studio });
    if (run.week >= run.weeks) {
      run.done = true;
      const total = run.royalties.reduce((a, b) => a + b, 0);
      const totalViews = run.views.reduce((a, b) => a + b, 0);
      f.phases = [...(f.phases || []), { n: `Royalties (${run.weeks} semanas)`, v: total }];
      f.status = f.studioRevenue > f.cost * 1.15 ? "hit" : f.studioRevenue < f.cost ? "flop" : "ok";
      pushNews(st, { cat: "estudio", studio: st.studio, filmId: f.id, tone: f.status === "flop" ? "down" : "up", weight: 3,
        headline: `"${f.titulo}" fecha a janela de estreia na ${run.platform} com ${Math.round(totalViews)} milhões de visualizações`,
        body: `Além do adiantamento de ${fmt(run.upfront)}, a ${st.studio} recebeu ${fmt(total)} em royalties.` });
    }
  }
}

function activateScheduledReleases(st: GameState) {
  const due = st.scheduledReleases.filter(
    (r) => r.releaseYear < st.ano || (r.releaseYear === st.ano && r.releaseWeek <= st.week),
  );
  due.forEach((p) => {
    const genre = genreById(p.genre);
    const reviews = p.reviews || makeReviews(p, st);
    if (p.modo === "streaming") {
      markPlayerRelease(st);
      const platform = PLATFORMS.find((pl) => pl.nome === p.platform) || PLATFORMS[0];
      // Original de streaming: adiantamento a partir de US$ 50M + royalties semanais
      // por visualização. O estúdio fica com 100% de tudo.
      const q = clamp(p.quality || (reviews.critics + reviews.audience) / 2, 0, 100);
      const licensing = Math.round(clamp(50e6 + (Number(p.producao || 0) * 0.4 + Math.max(0, q - 55) * 0.6e6) * clamp(platform.mult, 0.85, 1.25) * rand(0.95, 1.05), 50e6, 220e6));
      const run = streamRunFor(st, p, platform.nome, q, licensing);
      const result: HistoryFilm = {
        id: "f" + Math.random().toString(36).slice(2, 9),
        titulo: filmTitle(p),
        title: filmTitle(p),
        genre: genre.nome,
        genreId: genre.id,
        tier: "streaming",
        franchise: franchiseName(p),
        duration: p.duration,
        rating: p.rating,
        filmBudget: filmBudgetTotal(p),
        marketing: p.marketing,
        theatricalUS: 0,
        theatricalIntl: 0,
        theatricalGlobal: 0,
        theatrical: 0,
        lifetimeGross: grossRevenueFormula(0, 0, 0, 0, licensing),
        studioRevenue: licensing,
        cost: p.totalCost || filmBudgetTotal(p),
        profit: grossRevenueFormula(0, 0, 0, 0, licensing) - (p.totalCost || filmBudgetTotal(p)),
        critics: reviews.critics,
        audience: reviews.audience,
        cinemaScore: reviews.cinema,
        status: licensing > (p.totalCost || 0) * 1.15 ? "hit" : licensing < (p.totalCost || 0) ? "flop" : "ok",
        actorNome: p.castNames?.[0] || "—",
        dirNome: p.dirName || "—",
        writerNome: p.writerName || "—",
        castNames: p.castNames || [],
        castIds: p.cast.map((c) => ({ id: c.id, role: c.role })),
        dirId: p.dir?.id,
        writerId: p.writer?.id,
        reunion: p.reunion,
        crossover: p.crossover,
        trailers: p.trailers,
        phases: [{ n: "Adiantamento (" + platform.nome + ")", v: licensing }],
        grossWeeks: [licensing],
        streamHistory: [{ platform: platform.nome, weeks: run.weeks, bid: licensing }],
        streamRun: run,
        rereleases: 0,
        week: p.releaseWeek,
        ano: p.releaseYear,
        releaseWeek: p.releaseWeek,
        releaseYear: p.releaseYear,
        won: false,
        rivalNome: pick(RIVAL_STUDIOS),
        rivalGross: rand(8e6, 40e6),
        rivalTitle: pick(RIVAL_TITLES),
        studioNome: st.studio,
        isPlayer: true,
      };
      st.history.push(result);
      relinkTrailerLog(st, p.id, result.id);
      st.lastResult = result;
      st.productions = st.productions.filter((x) => x.id !== p.id);
      st.filme++;
      st.money += licensing;
      toast(st, `📺 "${result.titulo}" estreou na ${platform.nome}: adiantamento de ${fmt(licensing)}. Os royalties por visualização entram toda semana.`, "ok");
      onPlayerCareerEnd(st, result.titulo, result.profit, result.cost, result.status);
      xpForRelease(st);
      xpForCareerEnd(st, licensing * 3, result.status);
      return;
    }
    const productionValue = p.acquiredReady ? acquiredProductionValue(p) : Math.max(8e6, effectiveProduction(st, p));
    const tier = budgetTier(productionValue);
    const info = TIERS[tier];
    const quality = clamp(p.quality || (reviews.critics + reviews.audience) / 2, 0, 100);
    const zone = zoneOf(p.releaseWeek);
    const ev = EVENTS.find((x) => x.id === st.event);
    const eventMult = 1 + (ev?.fx.grossBonus || 0) - (ev?.fx.grossPenalty || 0);
    const sequelSource = findSequelSource(st, p.sequelOfId, franchiseName(p));
    const sequelLift = sequelDemandMultiplier(sequelSource, !!p.sequel, marketingTotal(p), productionChapter(st, p));
    const vfxLift = EVENT_GENRES.includes(p.genre) ? 1 + facilityLevel(st, "vfx") * 0.03 : 1;
    let sequelCap = Infinity;
    let sequelSat = 1;
    let opening = computeOpening({
      production: productionValue,
      quality,
      critics: reviews.critics,
      audience: reviews.audience,
      marketing: mediaSpend(p),
      mktImpact: mediaImpact(p) * (1 + facilityLevel(st, "marketing") * 0.10),
      trendPct: st.genreTrends[p.genre] || 50,
      inSeason: isInSeason(p.genre, p.releaseWeek, p.releaseYear),
      sequel: p.sequel,
      eventMult: eventMult * vfxLift,
      distributionLevel: facilityLevel(st, "distribution"),
      intlCampaign: (p.marketingSelections || []).includes("international"),
      tier,
      genreId: p.genre,
      rating: p.rating,
      // Christmas is the final month of the game's 52-week calendar (weeks 49–52).
      // Pass the actual December window to the opening and word-of-mouth model.
      decemberSeason: zone.nome === "Natal",
      cinemaScore: reviews.cinema,
      ...secondWeekendRivals(st, p.releaseYear, p.releaseWeek, p.id),
      studioMaturity: Math.min(1, 0.86 + Math.min(8, Math.max(0, st.ano - st.startYear)) * 0.02 + st.rep * 0.001),
      brandStrength: brandStrength(st),
    });
    {
      const dis = franchiseDisappointment(st, p, reviews);
      if (dis.d > 0) opening = { ...opening, openingUS: opening.openingUS * dis.openMult, openingIntl: opening.openingIntl * dis.openMult, dropFactor: secondWeekendBand(opening.dropFactor + dis.dropAdd, reviews.cinema, p.rating, p.genre), sleeper: false };
    }
    // Alcance de distribuição: estúdios pequenos conseguem menos salas.
    const reach = perks(st).reach;
    {
      const boost = (1 + careerPerks(st).openingBonus) * trailerMult(p) * formatMult(p) * festivalMult(p) * merchPromoMult(p);
      const raw = opening.openingUS * sequelLift * reach * boost;
      const us = compressOpening(raw, false, marketEra(st));
      const k = raw > 0 ? us / raw : 1;
      opening = { ...opening, openingUS: us, openingIntl: opening.openingIntl * sequelLift * reach * boost * k };
    }
    {
      const anchor = franchiseAnchor(st, p, opening.openingUS, reviews);
      sequelCap = Number((anchor as any).globalCap ?? Infinity);
      sequelSat = Number((anchor as any).satBoost ?? 1);
      if (anchor.k !== 1) opening = { ...opening, openingUS: opening.openingUS * anchor.k, openingIntl: opening.openingIntl * anchor.k };
      // Gêneros-evento e filmes grandes: o exterior sempre supera os EUA.
      const minR = minIntlRatio(p.genre, tier, productionValue);
      const intlCap = Math.min(Math.max(anchor.intlRatioCap, minR * 1.05), maxIntlRatioFor(st));
      if (opening.openingIntl > opening.openingUS * intlCap) opening = { ...opening, openingIntl: opening.openingUS * intlCap };
      if (opening.openingIntl < opening.openingUS * minR) opening = { ...opening, openingIntl: opening.openingUS * minR };
    }
    // Competição de calendário: vários filmes fortes na mesma data dividem o
    // público. O ajuste é aplicado antes do crédito financeiro, evitando que
    // quatro lançamentos do mesmo fim de semana abram artificialmente acima
    // de US$100M nos primeiros anos.
    const sameWeekend = [
      ...st.activeReleases.filter((r) => r.releaseYear === p.releaseYear && r.releaseWeek === p.releaseWeek),
      ...st.marketFilms.filter((f) => f.releaseYear === p.releaseYear && f.releaseWeek === p.releaseWeek),
    ];
    // Concorrência real da data (mesma regra da projeção): mesma semana + 2º FDS da semana anterior.
    {
      const comp = releaseCompetition(st, p.releaseYear, p.releaseWeek, p.id);
      const drag = competitionDrag(opening.openingUS, comp.sameWeek.filter((c) => !c.mine).map((c) => c.openingUS), comp.holdovers.filter((c) => !c.mine).map((c) => c.openingUS));
      opening = { ...opening, openingUS: opening.openingUS * drag, openingIntl: opening.openingIntl * drag };
    }
    const sequelCompetition = sequelCompetitionMultiplier(sameWeekend, !!p.sequel);
    if (sequelCompetition !== 1) {
      opening = { ...opening, openingUS: opening.openingUS * sequelCompetition, openingIntl: opening.openingIntl * sequelCompetition };
    }
    const projectedOpenings = sameWeekend.map((f: any) => Number(f.openingUS || f.weeklyUS?.[0] || 0));
    const rank = 1 + projectedOpenings.filter((v) => v > opening.openingUS).length;
    const marketSize = sameWeekend.length + 1;
    const maturity = Math.min(1, 0.86 + Math.min(8, Math.max(0, st.ano - st.startYear)) * 0.02 + st.rep * 0.001);
    const competitionCap = competitiveOpeningCap(rank - 1, marketSize, maturity);
    if (opening.openingUS > competitionCap) {
      const ratio = competitionCap / opening.openingUS;
      opening = { ...opening, openingUS: competitionCap, openingIntl: opening.openingIntl * ratio };
    }

    // Lançamento limitado: poucas salas agora, expansão se o boca a boca for bom.
    if (p.limitedRelease) {
      const grows = limitedExpands(reviews);
      opening = { ...opening, openingUS: opening.openingUS * LIMITED_OPEN_US, openingIntl: opening.openingIntl * LIMITED_OPEN_INTL, sleeper: grows, dropFactor: grows ? opening.dropFactor : clamp(opening.dropFactor + 0.08, 0.05, 0.95) };
    }
    const cut = studioCut(opening.openingUS, opening.openingIntl);
    const release: ActiveRelease = {
      id: "r" + Math.random().toString(36).slice(2, 9),
      titulo: filmTitle(p),
      title: filmTitle(p),
      genreId: p.genre,
      genreNome: genre.nome,
      franchise: franchiseName(p),
      duration: p.duration,
      rating: p.rating,
      filmBudget: filmBudgetTotal(p),
      marketing: p.marketing,
      tier,
      cost: p.totalCost || filmBudgetTotal(p),
      productionBudget: productionValue,
      actorNome: p.castNames?.[0] || "—",
      dirNome: p.dirName || "—",
      writerNome: p.writerName || "—",
      castNames: p.castNames || [],
      castIds: p.cast.map((c) => ({ id: c.id, role: c.role })),
      dirId: p.dir?.id || "",
      writerId: p.writer?.id || "",
      stage: "cinema",
      weekInStage: 0,
      extWeeks: 0,
      cinemaWeeksTotal: CINEMA_WEEKS,
      vodWeeksTotal: 4,
      blurayWeeksTotal: 4,
      streamingWeeksNeeded: 0,
      streamingWeeksDone: 0,
      streamHistory: [],
      offers: null,
      currentDeal: null,
      weeklyUS: [opening.openingUS],
      weeklyIntl: [opening.openingIntl],
      weeklyGlobal: [opening.openingUS + opening.openingIntl],
      weeklyCinemaGross: [opening.openingUS],
      weekdayUS: [],
      weekdayIntl: [],
      weekdayGlobal: [],
      dropFactor: opening.dropFactor,
      sleeper: opening.sleeper || undefined,
      hold: opening.hold || undefined,
      festivalPrize: p.festival?.prize,
      festivalBuzz: p.festival?.buzz,
      merch: p.merch ? { ...p.merch, earned: 0, paid: 0 } : undefined,
      limitedRelease: p.limitedRelease || undefined,
      globalCap: Number.isFinite(sequelCap) ? sequelCap : undefined,
      satBoost: sequelSat > 1 ? sequelSat : undefined,
      intlMult: opening.intlRatio,
      intlLegs: opening.intlLegs,
      quality,
      critics: reviews.critics,
      audience: reviews.audience,
      cinemaScore: reviews.cinema,
      // O adiantamento do licenciamento já entrou no caixa na assinatura.
      studioRevenueTotal: cut + Number(p.merch?.advance || 0),
      vodRevenue: 0,
      blurayRevenue: 0,
      theatrical: opening.openingUS + opening.openingIntl,
      theatricalUS: opening.openingUS,
      theatricalIntl: opening.openingIntl,
      theatricalGlobal: opening.openingUS + opening.openingIntl,
      previewUS: opening.openingUS * 0.18,
      previewIntl: opening.openingIntl * 0.18,
      previewGlobal: (opening.openingUS + opening.openingIntl) * 0.18,
      openingUS: opening.openingUS,
      openingGlobal: opening.openingUS + opening.openingIntl,
      releaseDate: releaseDate(p.releaseYear, p.releaseWeek).toISOString(),
      week: p.releaseWeek,
      ano: p.releaseYear,
      releaseWeek: p.releaseWeek,
      releaseYear: p.releaseYear,
      justReleased: true,
      isPlayer: true,
      sequelOfId: p.sequelOfId,
      studioNome: st.studio,
      trailers: p.trailers,
      reunion: p.reunion,
      crossover: p.crossover,
      formats: filmFormats(p),
    };
    relinkTrailerLog(st, p.id, release.id);
    st.money += cut;
    creditBoxOffice(st, st.studio, opening.openingUS, opening.openingIntl, false);
    st.activeReleases.push(release);
    payMerchRoyalties(st, release, release.weeklyGlobal[0] || 0);
    franchiseOpeningNews(st, p, release.id, release.titulo, opening.openingUS);
    onPlayerOpening(st, release.titulo, opening.openingUS + opening.openingIntl, release.cost);
    pushNews(st, { cat: "estudio", studio: st.studio, filmId: release.id, tone: opening.openingUS + opening.openingIntl >= release.cost * 0.55 ? "up" : "down", weight: 4,
      headline: `${st.studio} estreia "${release.titulo}" com ${fmt(opening.openingUS + opening.openingIntl)} no mundo`,
      body: `A abertura nos EUA foi de ${fmt(opening.openingUS)}. O filme custou ${fmt(release.cost)} entre produção e marketing.` });
    xpForRelease(st);
    st.productions = st.productions.filter((x) => x.id !== p.id);
    st.filme++;
    st.weekReports.push({
      week: st.week,
      ano: st.ano,
      us: opening.openingUS,
      intl: opening.openingIntl,
      global: opening.openingUS + opening.openingIntl,
    });
  });
  st.scheduledReleases = st.scheduledReleases.filter((p) => !due.includes(p));
}

function hasRequiredCrew(p: Production) {
  return Boolean(
    p.writer?.id &&
    p.dir?.id &&
    p.cast.some((c) => c.role === "protagonista") &&
    p.cast.some((c) => c.role === "coadjuvante"),
  );
}

function repairProductionStage(p: Production) {
  // Filme comprado pronto não tem equipe: continua pronto para lançar.
  if (p.acquiredReady) { if (p.stage !== "scheduled") p.stage = "ready"; return; }
  if (!p.writer?.id && ["writing", "director", "cast", "filming", "ready"].includes(p.stage)) {
    p.stage = "writer";
    p.weekInStage = 0;
    return;
  }
  if (!p.dir?.id && ["cast", "filming", "ready"].includes(p.stage)) {
    p.stage = "director";
    return;
  }
  if ((!p.cast.some((c) => c.role === "protagonista") || !p.cast.some((c) => c.role === "coadjuvante")) && ["filming", "ready"].includes(p.stage)) {
    p.stage = "cast";
  }
}

function processProductions(st: GameState) {
  st.productions.forEach((p) => {
    repairProductionStage(p);

    if (p.stage === "writing") {
      if (!p.writer?.id) {
        p.stage = "writer";
        return;
      }
      p.weekInStage = (p.weekInStage || 0) + 1;
      // Com direção já contratada (sequências), o filme vai para a etapa de
      // elenco: o jogador revisa a equipe e o marketing antes de filmar.
      if (p.weekInStage >= 4) p.stage = p.dir ? "cast" : "director";
    } else if (p.stage === "director" && p.dir) {
      p.stage = "cast";
    } else if (p.stage === "cast" && p.dir && p.cast.some((c) => c.role === "protagonista") && p.cast.some((c) => c.role === "coadjuvante")) {
      p.stage = "filming";
      p.weekInStage = 0;
    } else if (p.stage === "filming") {
      if (!hasRequiredCrew(p)) {
        repairProductionStage(p);
        return;
      }
      p.weekInStage = (p.weekInStage || 0) + 1;
      if (p.weekInStage >= filmingWeeksOf(p)) {
        p.stage = "ready";
        if (p.reshoot && !p.reshoot.done) finishReshoot(st, p);
        else p.reviews = makeReviews(p, st);
      }
    } else if (p.stage === "ready" && !hasRequiredCrew(p)) {
      repairProductionStage(p);
    }
  });
  activateScheduledReleases(st);
}

function processReleases(st: GameState) {
  st.activeReleases.forEach((r) => {
    if (r.justReleased) {
      r.justReleased = false;
      return;
    }
    if (r.stage === "cinema") {
      if (r.weeklyUS.length < r.cinemaWeeksTotal) {
        const prevU = r.weeklyUS[r.weeklyUS.length - 1];
        const prevI = r.weeklyIntl[r.weeklyIntl.length - 1] ?? prevU * r.intlMult;
        // Curva de pernas: a queda varia semana a semana (maior no 2º FDS,
        // estabiliza depois). EUA e internacional têm curvas próprias.
        const weekend = r.weeklyUS.length + 1;
        const legs = r.intlLegs ?? defaultIntlLegs(r.genreId);
        const cumGlobal = Number(r.theatricalGlobal || r.theatrical || 0) / (saturationScale(st) * (r.satBoost || 1));
        let us = prevU * (1 - weeklyDrop({ secondWeekendDrop: r.dropFactor, weekend, region: "us", cumGlobal, sleeper: r.sleeper, hold: r.hold, limited: r.limitedRelease })) * rand(0.95, 1.04);
        let intl = prevI * (1 - weeklyDrop({ secondWeekendDrop: r.dropFactor, weekend, region: "intl", intlLegs: legs, cumGlobal, sleeper: r.sleeper, hold: r.hold, limited: r.limitedRelease })) * rand(0.95, 1.04);
        // Sequência perto do teto da franquia: o público já esgotou, as quedas aceleram.
        if (r.globalCap && r.globalCap > 0) {
          const room = r.globalCap - Number(r.theatricalGlobal || r.theatrical || 0);
          const wk = us + intl;
          const lim = Math.max(0, room) * 0.6;
          if (wk > lim && wk > 0) { const k = Math.max(0.3, lim / wk); us *= k; intl *= k; }
        }
        if (r.sleeper && weekend === 3 && us > prevU) {
          const growth = Math.round((us / prevU - 1) * 100);
          pushNews(st, { id: `sleeper-${r.id}`, cat: "estreias", studio: st.studio, filmId: r.id, tone: "up", weight: 9,
            headline: `Fenômeno: "${r.titulo}" sobe ${growth}% no terceiro fim de semana`,
            body: `Com nota ${r.cinemaScore} no CinemaTrend e crítica de ${r.critics}%, o filme da ${st.studio} ganha público a cada semana em vez de perder. Analistas já falam em um dos maiores sucessos do ano e em meses de cartaz.` });
        }
        // Exterior com teto: mesmo sagas globais raramente passam de ~2,5x os EUA.
        {
          const maxR = maxIntlRatioFor(st);
          const usCum = Number(r.theatricalUS || 0) + us;
          const room = usCum * maxR - Number(r.theatricalIntl || 0);
          if (intl > room) intl = Math.max(room, 0) + (intl - Math.max(room, 0)) * 0.25;
        }
        let global = us + intl;
        // Não aplicar teto rígido por semana: isso zerava artificialmente a
        // bilheteria quando o acumulado encostava no limite estimado, causando
        // quedas de 95–99% mesmo em blockbusters com boa recepção. A sustentação
        // agora é determinada pelo dropFactor (boca a boca) ao longo da janela.
        // A exibição normal dura 15 fins de semana e cada um deles precisa ter
        // uma arrecadação real. Evita que a queda exponencial faça a tabela mostrar
        // US$ 0,0M nas últimas semanas. O piso é deliberadamente pequeno.
        const openingFloor = Math.max(100_000, Number(r.openingUS || r.weeklyUS[0] || 0) * 0.001);
        const floorUS = openingFloor;
        if (us < floorUS && floorUS > 0) {
          us = floorUS;
          intl = Math.max(intl, Math.max(50_000, us * Math.max(0.15, r.intlMult || 0.8)));
          global = us + intl;
        }
        r.weeklyUS.push(us);
        r.weeklyIntl.push(intl);
        r.weeklyGlobal.push(global);
        r.weeklyCinemaGross.push(us);
        r.theatrical += global;
        r.theatricalUS = (r.theatricalUS || 0) + us;
        r.theatricalIntl = (r.theatricalIntl || 0) + intl;
        r.theatricalGlobal = r.theatricalUS + r.theatricalIntl;
        const cut = studioCut(us, intl);
        st.money += cut;
        r.studioRevenueTotal += cut;
        payMerchRoyalties(st, r, global);
        creditBoxOffice(st, st.studio, us, intl, false);
        st.weekReports.push({ week: st.week, ano: st.ano, us, intl, global });
      } else {
        r.vodRevenue = vodFromTheatrical(r.theatrical, r.audience);
        r.blurayRevenue = blurayFromTheatrical(r.theatrical, r.audience);
        applyExtendedCut(r);
        r.stage = "vod";
        r.weekInStage = 0;
        st.vodCharts.push({
          titulo: r.titulo,
          plataforma: pick(VOD_PLATFORMS).nome,
          viewScore: clamp(r.quality + rand(-6, 10), 10, 100),
          semanas: 1,
          isPlayer: true,
          filmId: r.id,
          studioNome: st.studio,
        });
      }
    } else if (r.stage === "vod") {
      r.weekInStage++;
      const pay = (r.vodRevenue * 0.7) / r.vodWeeksTotal;
      st.money += pay;
      r.studioRevenueTotal += pay;
      if (r.weekInStage >= r.vodWeeksTotal) {
        r.stage = "bluray";
        r.weekInStage = 0;
      }
    } else if (r.stage === "bluray") {
      r.weekInStage++;
      const pay = (r.blurayRevenue * 0.8) / r.blurayWeeksTotal;
      st.money += pay;
      r.studioRevenueTotal += pay;
      if (r.weekInStage >= r.blurayWeeksTotal) {
        r.streamingWeeksNeeded = 16;
        r.weekInStage = 0;
        autoStreamDeal(st, r);
      }
    } else if (r.stage === "negotiate") {
      // Saves antigos que pararam esperando decisão: o estúdio fecha sozinho.
      autoStreamDeal(st, r);
    } else if (r.stage === "streaming" && r.currentDeal) {
      r.weekInStage++;
      r.currentDeal.weekInDeal = (r.currentDeal.weekInDeal || 0) + 1;
      r.streamingWeeksDone++;
      if (r.streamingWeeksDone >= r.streamingWeeksNeeded) {
        finalizeRelease(st, r);
        r.finished = true;
      } else if ((r.currentDeal.weekInDeal || 0) >= r.currentDeal.weeks) {
        r.currentDeal = null;
        autoStreamDeal(st, r);
      }
    }
  });
  st.activeReleases = st.activeReleases.filter((r) => !r.finished);
}

function snapshotBoxOfficeRecords(st: GameState, r: ActiveRelease) {
  const known = [
    ...(st.history || []),
    ...(st.releasedFilms || []),
    ...(st.marketFilms || []).filter((f: any) => f.stage !== "upcoming"),
    r,
  ].filter((f: any) => { const y = Number(f.releaseYear || f.ano || 0); const w = Number(f.releaseWeek || f.week || 0); return y < r.releaseYear || (y === r.releaseYear && w <= r.releaseWeek); });
  const unique = Array.from(new Map(known.map((f: any) => [f.id, f])).values());
  const metric = (f:any, key:string) => key === "openingUS" ? Number(f.openingUS || f.weeklyUS?.[0] || 0) : key === "openingGlobal" ? Number(f.openingGlobal || f.opening || f.weeklyGlobal?.[0] || 0) : key === "us" ? Number(f.theatricalUS || 0) : key === "intl" ? Number(f.theatricalIntl || 0) : Number(f.theatricalGlobal || f.theatrical || 0);
  const defs: [string,string][] = [["openingUS","Maior estreia nos EUA"],["openingGlobal","Maior estreia global"],["us","Maior bilheteria nos EUA"],["intl","Maior bilheteria internacional"],["global","Maior bilheteria global"]];
  return defs.map(([key, category]) => {
    const sorted = unique.slice().sort((a:any,b:any) => metric(b,key)-metric(a,key));
    const rank = sorted.findIndex((f:any) => f.id === r.id) + 1;
    return rank > 0 && rank <= 10 ? { category, rank, year: r.releaseYear } : null;
  }).filter(Boolean) as { category:string; rank:number; year:number }[];
}

export function finalizeRelease(st: GameState, r: ActiveRelease) {
  const streamingTotalRevenue = r.streamHistory.reduce((a, d) => a + d.bid, 0);
  const lifetimeGross = grossRevenueFormula(r.theatricalUS || 0, r.theatricalIntl || 0, r.vodRevenue || 0, r.blurayRevenue || 0, streamingTotalRevenue);
  const profit = lifetimeGross - r.cost;
  st.rep = clamp(st.rep + (r.quality - 50) / 5, 0, 100);
  const famaDelta = r.quality > 65 ? rand(2, 6) : r.quality < 35 ? -rand(1, 4) : rand(-1, 1);
  const dir = getPerson(st, "diretores", r.dirId);
  const writer = getPerson(st, "roteiristas", r.writerId);
  const cast = r.castIds.map((c) => ({ ...c, _p: getPerson(st, "elenco", c.id) })).filter((c) => c._p);
  if (dir && writer) updateFamaCast(cast, dir, writer, famaDelta);
  const status: HistoryFilm["status"] = profit > r.cost * 0.2 ? "hit" : profit < 0 ? "flop" : "ok";
  onPlayerCareerEnd(st, r.titulo, profit, r.cost, status);
  pushNews(st, { cat: "estudio", studio: st.studio, filmId: r.id, tone: status === "flop" ? "down" : status === "hit" ? "up" : "neutral", weight: status === "ok" ? 2 : 3,
    headline: status === "hit" ? `"${r.titulo}" fecha a carreira como sucesso: ${fmt(profit)} de lucro` : status === "flop" ? `"${r.titulo}" termina no vermelho: prejuízo de ${fmt(Math.abs(profit))}` : `"${r.titulo}" encerra a carreira com resultado mediano`,
    body: `Bilheteria global de ${fmt(Number(r.theatricalGlobal || r.theatrical || 0))}, somando VOD, Blu-ray e streaming.` });
  xpForCareerEnd(st, Number(r.theatricalGlobal || r.theatrical || 0), status);
  const streamPhases = r.streamHistory.map((d) => ({ n: `Streaming: ${d.platform} (${d.weeks} sem.)`, v: d.bid }));
  const result: HistoryFilm = {
    id: r.id,
    titulo: r.titulo,
    title: r.title,
    genre: r.genreNome,
    genreId: r.genreId,
    franchise: r.franchise,
    duration: r.duration,
    rating: r.rating,
    filmBudget: r.filmBudget,
    marketing: r.marketing,
    tier: r.tier,
    cost: r.cost,
    theatrical: r.theatrical,
    theatricalUS: r.theatricalUS,
    theatricalIntl: r.theatricalIntl,
    theatricalGlobal: r.theatricalGlobal,
    previewUS: r.previewUS,
    previewIntl: r.previewIntl,
    previewGlobal: r.previewGlobal,
    openingUS: r.openingUS,
    openingGlobal: r.openingGlobal,
    releaseDate: r.releaseDate,
    lifetimeGross,
    studioRevenue: r.studioRevenueTotal,
    profit,
    critics: r.critics,
    audience: r.audience,
    cinemaScore: r.cinemaScore,
    status,
    actorNome: r.actorNome,
    dirNome: r.dirNome,
    writerNome: r.writerNome,
    castNames: r.castNames,
    castIds: r.castIds,
    dirId: r.dirId,
    writerId: r.writerId,
    grossWeeks: r.weeklyCinemaGross,
    weeklyUS: r.weeklyUS,
    weeklyIntl: r.weeklyIntl,
    weeklyGlobal: r.weeklyGlobal,
    streamHistory: r.streamHistory,
    boxOfficeRecords: snapshotBoxOfficeRecords(st, r),
    streamingRecord: r.streamingRecord,
    vodRevenue: r.vodRevenue,
    blurayRevenue: r.blurayRevenue,
    festivalPrize: r.festivalPrize,
    festivalBuzz: r.festivalBuzz,
    merchRevenue: r.merch ? r.merch.advance + Number(r.merch.paid || 0) : undefined,
    limitedRelease: r.limitedRelease,
    phases: [
      ...(r.merch ? [{ n: "Produtos licenciados", v: r.merch.advance + Number(r.merch.paid || 0) }] : []),
      { n: `Cinema (${r.cinemaWeeksTotal} sem.)`, v: r.theatrical },
      { n: "VOD (4 sem.)", v: r.vodRevenue },
      { n: "Blu-ray/DVD (4 sem.)", v: r.blurayRevenue },
      ...streamPhases,
    ],
    rivalNome: pick(RIVAL_STUDIOS),
    rivalGross: rand(18e6, 70e6),
    rivalTitle: pick(RIVAL_TITLES),
    rereleases: 0,
    originalTheatricalUS: r.theatricalUS,
    originalTheatricalIntl: r.theatricalIntl,
    originalTheatricalGlobal: r.theatricalGlobal,
    rereleaseHistory: [],
    week: r.week,
    ano: r.ano,
    releaseWeek: r.releaseWeek,
    releaseYear: r.releaseYear,
    won: !!r.won,
    nominations: r.nominations,
    awards: r.awards,
    studioNome: st.studio,
    isPlayer: true,
    sequelOfId: r.sequelOfId,
    trailers: r.trailers,
    reunion: r.reunion,
    crossover: r.crossover,
    formats: r.formats,
  };
  st.history.push(result);
  st.releasedFilms = st.releasedFilms || [];
  st.releasedFilms.push(result);
  st.lastResult = result;
  if (status === "hit") unlock(st, "primeiro_hit", "🏆 Primeiro Sucesso de Bilheteria");
  if (lifetimeGross > 500e6) unlock(st, "blockbuster", "💰 Fenômeno de Bilheteria (500M+)");
  if (st.rep >= 100) unlock(st, "rep_max", "⭐ Reputação Máxima");
  if (st.history.filter((h) => h.status === "hit").length >= 5) unlock(st, "cinco_hits", "🎯 5 Sucessos de Bilheteria");
  if (r.critics >= 90) unlock(st, "certificado_fresco", "🍅 Tomate Dourado (90+)");
}

export function stageLabel(r: ActiveRelease) {
  return r.stage === "cinema"
    ? `🎬 Em cartaz (${r.weeklyUS.length}º fim de semana de ${r.cinemaWeeksTotal})`
    : r.stage === "vod"
      ? `💳 Em VOD (semana ${r.weekInStage}/${r.vodWeeksTotal})`
      : r.stage === "bluray"
        ? `📀 Em Blu-ray/DVD (semana ${r.weekInStage}/${r.blurayWeeksTotal})`
        : r.stage === "negotiate"
          ? `🤝 Negociando próxima janela de streaming`
          : `📺 Em Streaming — ${r.currentDeal?.platform} (semana ${r.currentDeal?.weekInDeal || 0}/${r.currentDeal?.weeks || 0} deste contrato · ${r.streamingWeeksDone}/${r.streamingWeeksNeeded} semanas totais)`;
}

/**
 * Janela de cinema dinâmica. Fracassos fora do top 10 saem de cartaz antes
 * (a próxima janela começa já), e sucessos que seguem fortes ganham semanas
 * extras, até 20 fins de semana, pagando cópias e mídia adicionais.
 */
function adjustTheatricalRuns(st: GameState) {
  const lastOf = (a: number[]) => a[a.length - 1] || 0;
  const mine = st.activeReleases.filter((r) => r.stage === "cinema" && r.weeklyUS.length > 0 && !r.justReleased);
  const rivals = st.marketFilms.filter((f) => f.stage === "cinema" && f.weeklyUS.length > 0 && !(f.releaseYear > st.ano || (f.releaseYear === st.ano && f.releaseWeek > st.week)));
  const board = [...mine.map((r) => ({ id: r.id, v: lastOf(r.weeklyUS) })), ...rivals.map((f) => ({ id: f.id, v: lastOf(f.weeklyUS) }))].sort((a, b) => b.v - a.v);
  const rank = new Map(board.map((x, i) => [x.id, i + 1]));
  const verdict = (f: { id: string; weeklyUS: number[]; weeklyGlobal: number[]; cinemaWeeksTotal: number }, cost: number, cum: number) => {
    const w = f.weeklyUS.length;
    const pos = rank.get(f.id) || 99;
    const opening = f.weeklyUS[0] || 0;
    const last = lastOf(f.weeklyUS);
    if (w >= 4 && w < f.cinemaWeeksTotal - 1 && pos > 10 && cum < cost * 0.6 && (last < opening * 0.2 || w >= 8)) return "short" as const;
    // Sucesso: na 10ª semana ainda no top 10, segurando bem e já lucrando.
    if (w === 10 && f.cinemaWeeksTotal < MAX_CINEMA_WEEKS && pos <= 10 && last >= Math.max(1e6, opening * 0.02) && cum >= cost * 1.5) return "long" as const;
    return null;
  };
  mine.forEach((r) => {
    const cost = Number(r.cost || 0) || Number(r.filmBudget || 0) + Number(r.marketing || 0);
    const v = verdict(r, cost, Number(r.theatricalGlobal || r.theatrical || 0));
    if (v === "short" && r.runAdjust !== "long") {
      const weeks = r.weeklyUS.length;
      r.cinemaWeeksTotal = weeks;
      r.runAdjust = "short";
      st.newsQueue.push({ id: "run-short-" + r.id, kind: "milestone", title: "📉 Exibição encurtada",
        text: `Devido ao fracasso de "${r.titulo}" nas bilheterias, a ${st.studio} encurtou sua exibição nos cinemas para ${weeks} fins de semana. O filme segue direto para a próxima janela (VOD e Blu-ray).` });
      pushNews(st, { id: "run-short-n-" + r.id, cat: "estreias", studio: st.studio, filmId: r.id, tone: "down", weight: 5,
        headline: `"${r.titulo}" sai de cartaz antes do previsto`, body: `Fora do top 10 e longe de cobrir o orçamento, o filme da ${st.studio} deixa os cinemas depois de ${weeks} fins de semana.` });
    } else if (v === "long") {
      const before = r.cinemaWeeksTotal;
      const pos = rank.get(r.id) || 99;
      const add = Math.min(MAX_CINEMA_WEEKS - before, pos <= 3 ? 5 : pos <= 6 ? 3 : 2);
      // Cópias, salas e mídia extras: ~15% do que o filme fatura por semana agora.
      const price = Math.round(add * Math.max(0.3e6, lastOf(r.weeklyGlobal) * 0.15) / 1e5) * 1e5;
      r.cinemaWeeksTotal = before + add;
      r.runAdjust = "long";
      r.runCost = Number(r.runCost || 0) + price;
      r.cost = Number(r.cost || 0) + price;
      st.money -= price;
      st.newsQueue.push({ id: "run-long-" + r.id + "-" + before, kind: "milestone", title: "🎟️ Mais semanas em cartaz",
        text: `"${r.titulo}" continua lotando salas: o filme ganhou mais ${add} semanas em exibição (agora ${r.cinemaWeeksTotal} fins de semana). Cópias e mídia extras custaram ${fmt(price)}.` });
    }
  });
  rivals.forEach((f) => {
    const v = verdict(f, Number(f.filmBudget || 0) + Number(f.marketing || 0), Number(f.theatrical || 0));
    if (v === "short") { f.cinemaWeeksTotal = f.weeklyUS.length; (f as { runAdjust?: string }).runAdjust = "short"; }
    else if (v === "long") { const pos = rank.get(f.id) || 99; f.cinemaWeeksTotal = Math.min(MAX_CINEMA_WEEKS, f.cinemaWeeksTotal + (pos <= 3 ? 5 : pos <= 6 ? 3 : 2)); (f as { runAdjust?: string }).runAdjust = "long"; }
  });
}

export function extendRelease(st: GameState, id: string) {
  const r = st.activeReleases.find((x) => x.id === id);
  if (!r || r.stage !== "cinema" || r.extWeeks >= 3 || r.cinemaWeeksTotal >= CINEMA_WEEKS) return;
  const cost = 5e6 + r.extWeeks * 1e6;
  if (cost > st.money) {
    toast(st, "Dinheiro insuficiente para estender a exibição.");
    return;
  }
  st.money -= cost;
  r.extWeeks++;
  r.cinemaWeeksTotal = Math.min(CINEMA_WEEKS, r.cinemaWeeksTotal + 1);
}

export function acceptDeal(st: GameState, id: string, idx: number) {
  const r = st.activeReleases.find((x) => x.id === id);
  if (!r || r.stage !== "negotiate" || !r.offers) return;
  const offer = r.offers[idx];
  if (!offer) return;
  st.money += offer.bid;
  r.studioRevenueTotal += offer.bid;
  const weeks = Math.min(8, r.streamingWeeksNeeded - r.streamingWeeksDone);
  r.currentDeal = { platform: offer.platform, weeks, bid: offer.bid, weekInDeal: 0 };
  r.streamHistory.push({ platform: offer.platform, weeks, bid: offer.bid });
  st.streamCharts.push({
    titulo: r.titulo,
    plataforma: offer.platform,
    viewScore: clamp(r.quality + rand(-8, 12), 10, 100),
    semanas: 1,
    isPlayer: true,
    filmId: r.id,
    studioNome: st.studio,
  });
  const streamRank = st.streamCharts.slice().sort((a,b) => b.viewScore - a.viewScore).findIndex((e) => e.filmId === r.id) + 1;
  if (streamRank > 0 && streamRank <= 5) r.streamingRecord = { rank: streamRank, year: st.ano, platform: offer.platform };
  st.platformCatalog[offer.platform] = st.platformCatalog[offer.platform] || [];
  st.platformCatalog[offer.platform].push({
    titulo: r.titulo,
    viewScore: clamp(r.quality + rand(-6, 10), 10, 100),
    semanas: 1,
    isPlayer: true,
    filmId: r.id,
    studioNome: st.studio,
  });
  r.offers = null;
  r.stage = "streaming";
}

/** Capítulo da franquia de uma produção (1 = filme original). */
export function productionChapter(st: GameState, p: Production) {
  const fr = p.franchise === "Nova franquia" ? (p.customFranchise || "") : (p.franchise || "");
  if (!fr || fr === "Sem franquia") return p.sequel ? 2 : 1;
  const titles = new Set([...st.history, ...st.activeReleases, ...st.scheduledReleases, ...st.productions]
    .filter((x: any) => x.id !== p.id && ((x.franchise === "Nova franquia" ? x.customFranchise : x.franchise) || "") === fr)
    .map((x: any) => String(x.titulo || x.title || x.id).trim().toLocaleLowerCase()));
  return titles.size + 1;
}

/**
 * Valor de produção "equivalente" para o potencial de bilheteria. Gêneros
 * baratos (terror etc.) pagam menos pelo mesmo talento, mas o desconto não
 * pode transformar um terror de US$ 60M num blockbuster de US$ 150M: usamos
 * a raiz do fator (0,4 → ~1,6x em vez de 2,5x).
 */
/**
 * Valor de produção de um filme comprado pronto: o custo pago é comparado
 * ao de uma produção sua do mesmo gênero (terror e comédia rendem mais por
 * dólar), e o filme chega com o burburinho do festival onde foi exibido.
 */
function acquiredProductionValue(p: Production) {
  const cost = Number(p.acquisitionProdCost || p.acquisitionCost || 8e6);
  const q = Number(p.quality || 65);
  const festival = 1 + clamp((q - 55) / 50, 0, 0.7);
  return Math.max(5e6, (cost / Math.sqrt(genreCostFactor(p.genre, 1))) * festival);
}

export function effectiveProduction(st: GameState, p: Production) {
  // Cachê baixo não significa filme pequeno: o mesmo talento custa menos, mas
  // o "valor de produção" equivalente é limitado (até 2,5x no terror, 2x nos
  // gêneros de elenco barato) para não virar blockbuster de graça.
  const f = productionCostFactor(st, p);
  const cap = LOW_COST_GENRES.includes(String(p.genre || "")) ? 2.5 : 2;
  const lift = f >= 1 ? 1 / Math.sqrt(f) : Math.min(cap, 1 / Math.sqrt(f));
  return Number(p.producao || productionBudget(p) || 0) * lift;
}

/** Fator de custo (cachês e produção) da produção — terror sai mais barato. */
export function productionCostFactor(st: GameState, p?: Production | null) {
  if (!p) return 1;
  return talentCostFactor(p.genre || p.tipoFilme, productionChapter(st, p));
}

function managedProduction(st: GameState) {
  return st.productions.find((x) => x.id === st.managingProduction) || null;
}

export function contractCost(st: GameState, p: Person, factor?: number) {
  const c = st.contracts[p.id];
  const f = factor ?? productionCostFactor(st, managedProduction(st));
  // Mesmo cálculo de chooseContract: o valor exibido é o valor cobrado.
  return (c && c.remaining > 0 ? c.cache : personCostSafe(p) * talentDiscount(st)) * recentSuccessBonus(st, p) * f;
}

function personCostSafe(p: Person) {
  return p.roleKey === "elenco" ? p.fama * 300000 : p.roleKey === "diretores" ? p.fama * 350000 : p.fama * 200000;
}

function recentSuccessBonus(st: GameState, p: Person) {
  if (p.roleKey === "roteiristas") return 1;
  const films = Array.from(new Map([...(st.history || []), ...(st.releasedFilms || [])].map((f: any) => [f.id, f])).values())
    .filter((f: any) => {
      if (p.roleKey === "elenco") return (f.castIds || []).some((c: any) => c.id === p.id);
      if (p.roleKey === "diretores") return f.dirId === p.id;
      return f.writerId === p.id;
    })
    .sort((a: any, b: any) => ((b.releaseYear || b.ano || 0) * 52 + (b.releaseWeek || b.week || 0)) - ((a.releaseYear || a.ano || 0) * 52 + (a.releaseWeek || a.week || 0)));
  const last = films[0];
  if (!last || last.status !== "hit") return 1;
  const profit = Number(last.profit || 0), cost = Math.max(1, Number(last.cost || 1));
  return profit >= cost * 0.75 ? 1.10 : 1.05;
}

/**
 * Equipe original de um filme para a sequência: roteirista, direção e elenco,
 * com disponibilidade (aposentado / filmando outro projeto) e cachê estimado.
 * Quem já trabalhou com o estúdio aceita voltar mesmo que hoje seja uma
 * estrela acima do rank do estúdio (lealdade à franquia).
 */
export function sequelTeam(st: GameState, sourceId: string) {
  const source: any = [...st.history, ...st.activeReleases].find((x) => x.id === sourceId);
  if (!source) return null;
  const busy = (id: string) => st.productions.some((p) => p.writer?.id === id || p.dir?.id === id || p.cast.some((c) => c.id === id));
  type Member = { key: string; kind: "writer" | "dir" | "cast"; role: CastSlot["role"] | "roteiro" | "direcao"; person: Person; fee: number; available: boolean; reason?: string };
  const members: Member[] = [];
  const add = (kind: Member["kind"], role: Member["role"], person: Person | undefined) => {
    if (!person) return;
    const reason = person.status !== "ativo" ? "Aposentado(a)" : busy(person.id) ? "Filmando outro projeto" : undefined;
    members.push({ key: kind + ":" + person.id, kind, role, person, fee: Math.round(contractCost(st, person, 1) * recentSuccessBonus(st, person)), available: !reason, reason });
  };
  add("writer", "roteiro", source.writerId ? getPerson(st, "roteiristas", source.writerId) : undefined);
  add("dir", "direcao", source.dirId ? getPerson(st, "diretores", source.dirId) : undefined);
  (source.castIds || []).forEach((c: any) => add("cast", c.role || "apoio", getPerson(st, "elenco", c.id)));
  // Filme único que ganha sequência: a franquia passa a ter o nome do primeiro filme.
  const franchise = source.franchise && source.franchise !== "Sem franquia" ? source.franchise : franchiseNameForSource(st, source);
  // Capítulo = filmes distintos da franquia (por título) + 1. Um filme único que
  // ganha sequência ainda não está na franquia, então conta como capítulo 1.
  const inFranchise = new Set([...st.history, ...st.activeReleases, ...st.scheduledReleases, ...st.productions]
    .filter((x: any) => (x.franchise || "") === franchise)
    .map((x: any) => String(x.titulo || x.title || x.id).trim().toLocaleLowerCase()));
  if (!source.franchise || source.franchise === "Sem franquia") inFranchise.add(String(source.titulo || source.title).trim().toLocaleLowerCase());
  const chapter = inFranchise.size + 1;
  const demand = sequelDemandMultiplier(source, true);
  // Cachês estimados com o custo do gênero no capítulo da sequência.
  const costFactor = talentCostFactor(source.genre || source.genreId || source.tipoFilme, chapter);
  members.forEach((m) => { m.fee = Math.round(m.fee * costFactor); });
  return { source, members, franchise, chapter, demand, costFactor };
}

/** Filmes lançados do jogador numa franquia, do mais antigo ao mais novo. */
export function playerFranchiseFilms(st: GameState, franchise: string): any[] {
  const seen = new Set<string>();
  return ([...st.history, ...st.activeReleases] as any[])
    .filter((f) => (f.isPlayer !== false) && (f.franchise || "") === franchise && !seen.has(f.id) && seen.add(f.id))
    .sort((a, b) => (Number(a.releaseYear || a.ano || 0) * 60 + Number(a.releaseWeek || a.week || 0)) - (Number(b.releaseYear || b.ano || 0) * 60 + Number(b.releaseWeek || b.week || 0)));
}

/**
 * Filme-reunião de uma franquia: todos os protagonistas dos filmes anteriores
 * voltam como protagonistas, até 2 coadjuvantes de cada filme voltam como
 * coadjuvantes, e o melhor roteirista e o melhor diretor da série comandam.
 */
export function reunionTeam(st: GameState, franchise: string) {
  const films = playerFranchiseFilms(st, franchise);
  if (films.length < 2) return null;
  const inProgress = [...st.productions, ...st.scheduledReleases].some((p) => p.reunion === franchise);
  return assembleTeam(st, franchise, films, inProgress);
}

/** Famílias de gêneros que conversam entre si num crossover. */
const CROSSOVER_FAMILIES: string[][] = [
  ["super", "acao", "ficcao", "aventura", "fantasia", "monstro"],
  ["fantasia", "aventura", "animacao", "comedia", "musical", "holiday"],
  ["terror", "horror", "slasher", "monstro", "suspense", "thriller"],
  ["acao", "crime", "thriller", "suspense", "western"],
  ["comedia", "romance", "musical", "holiday", "animacao"],
  ["drama", "biografico", "romance", "crime"],
];

export function crossoverCompatible(a?: string, b?: string) {
  if (!a || !b) return false;
  return a === b || CROSSOVER_FAMILIES.some((f) => f.includes(a) && f.includes(b));
}

/** Gênero dominante de uma lista de filmes (empate: o do mais recente). */
function dominantGenre(films: any[]) {
  const count = new Map<string, number>();
  films.forEach((f) => { const g = f.genreId || f.genre; if (g) count.set(g, (count.get(g) || 0) + 1); });
  const last = films[films.length - 1];
  let genre = last?.genreId || last?.genre || "acao";
  count.forEach((n, g) => { if (n > (count.get(genre) || 0)) genre = g; });
  return genre;
}

/** Diagnóstico de um crossover entre franquias do jogador: dá para fazer? há público? */
export function crossoverCheck(st: GameState, names: string[]) {
  const list = names.filter((n, i, a) => n && a.indexOf(n) === i);
  const series = list.map((n) => {
    const films = playerFranchiseFilms(st, n);
    const best = Math.max(0, ...films.map((f) => Number(f.theatricalGlobal || f.theatrical || 0)));
    const aud = films.length ? films.reduce((a, f) => a + Number(f.audience || 60), 0) / films.length : 0;
    return { name: n, films, genre: films.length ? dominantGenre(films) : "", best, aud };
  });
  const problems: string[] = [];
  if (series.length < 2) problems.push("Escolha pelo menos 2 franquias.");
  for (let i = 0; i < series.length; i++) for (let j = i + 1; j < series.length; j++) {
    if (!crossoverCompatible(series[i].genre, series[j].genre)) problems.push(`${series[i].name} e ${series[j].name} têm públicos muito diferentes para dividir a tela.`);
  }
  series.forEach((x) => {
    if (x.best < 120e6) problems.push(`${x.name} ainda é pequena demais: precisa de um filme com pelo menos US$ 120 mi no mundo.`);
    else if (x.aud < 60) problems.push(`O público não gosta o bastante de ${x.name} (nota média ${Math.round(x.aud)}).`);
  });
  const busy = [...st.productions, ...st.scheduledReleases].some((p: any) => (p.crossover || []).length && list.every((n) => (p.crossover || []).includes(n)));
  if (busy) problems.push("Esse crossover já está em produção.");
  // Interesse do público (0 a 1): quanto os fãs gostam das séries envolvidas.
  const hype = series.length ? clamp(series.reduce((a, x) => a + x.aud, 0) / series.length - 50, 0, 45) / 45 : 0;
  return { series, problems, ok: !problems.length, hype };
}

export function crossoverTeam(st: GameState, names: string[]) {
  const check = crossoverCheck(st, names);
  if (check.series.length < 2) return null;
  const when = (f: any) => Number(f.releaseYear || f.ano || 0) * 60 + Number(f.releaseWeek || f.week || 0);
  const films = check.series.flatMap((x) => x.films).sort((a, b) => when(a) - when(b));
  const team = assembleTeam(st, check.series.map((x) => x.name).join(" × "), films, false);
  // Gênero: o da franquia mais forte.
  const lead = check.series.slice().sort((a, b) => b.best - a.best)[0];
  return { ...team, genre: lead.genre, chapter: 1, check };
}

function assembleTeam(st: GameState, franchise: string, films: any[], inProgress: boolean) {
  const busy = (id: string) => st.productions.some((p) => p.writer?.id === id || p.dir?.id === id || p.cast.some((c) => c.id === id));
  type Member = { key: string; kind: "writer" | "dir" | "cast"; role: CastSlot["role"] | "roteiro" | "direcao"; person: Person; fee: number; available: boolean; reason?: string; from: string };
  const members: Member[] = [];
  const used = new Set<string>();
  const add = (kind: Member["kind"], role: Member["role"], person: Person | undefined, from: string) => {
    if (!person || used.has(person.id)) return;
    used.add(person.id);
    const reason = person.status !== "ativo" ? "Aposentado(a)" : busy(person.id) ? "Filmando outro projeto" : undefined;
    members.push({ key: kind + ":" + person.id, kind, role, person, fee: Math.round(contractCost(st, person, 1) * recentSuccessBonus(st, person)), available: !reason, reason, from });
  };
  // Melhor roteirista/diretor: quem assinou o filme mais bem avaliado (com fama de desempate).
  const score = (f: any, p?: Person) => Number(f.critics || 0) * 0.55 + Number(f.audience || 0) * 0.35 + Number(p?.fama || 0) * 0.1;
  const bestOf = (key: "writerId" | "dirId", group: "roteiristas" | "diretores") => {
    const opts = films.map((f) => ({ f, p: f[key] ? getPerson(st, group, f[key]) : undefined }))
      .filter((o) => o.p) as { f: any; p: Person }[];
    opts.sort((a, b) => Number(b.p.status === "ativo" && !busy(b.p.id)) - Number(a.p.status === "ativo" && !busy(a.p.id)) || score(b.f, b.p) - score(a.f, a.p));
    return opts[0];
  };
  const w = bestOf("writerId", "roteiristas");
  const d = bestOf("dirId", "diretores");
  if (w) add("writer", "roteiro", w.p, filmTitle(w.f));
  if (d) add("dir", "direcao", d.p, filmTitle(d.f));
  films.forEach((f) => (f.castIds || []).filter((c: any) => c.role === "protagonista").forEach((c: any) => add("cast", "protagonista", getPerson(st, "elenco", c.id), filmTitle(f))));
  films.forEach((f) => (f.castIds || []).filter((c: any) => c.role === "coadjuvante").slice(0, 2).forEach((c: any) => add("cast", "coadjuvante", getPerson(st, "elenco", c.id), filmTitle(f))));
  const titles = new Set([...st.history, ...st.activeReleases, ...st.scheduledReleases, ...st.productions]
    .filter((x: any) => (x.franchise || "") === franchise)
    .map((x: any) => String(x.titulo || x.title || x.id).trim().toLocaleLowerCase()));
  const chapter = titles.size + 1;
  // Gênero: o mais frequente da franquia (empate: o do filme mais recente).
  const last = films[films.length - 1];
  const genre = dominantGenre(films);
  const costFactor = talentCostFactor(genre, chapter);
  members.forEach((m) => { m.fee = Math.round(m.fee * costFactor); });
  const best = Math.max(...films.map((f) => Number(f.theatricalGlobal || f.theatrical || 0)));
  return { franchise, films, members, chapter, genre, last, best, costFactor, inProgress };
}

export function chooseContract(st: GameState, p: Person, type: number, factor?: number) {
  const f = factor ?? productionCostFactor(st, managedProduction(st));
  const existing = st.contracts[p.id];
  if (existing && existing.remaining > 0) {
    existing.remaining--;
    const cache = existing.cache * recentSuccessBonus(st, p);
    if (existing.remaining <= 0) delete st.contracts[p.id];
    return cache * f;
  }
  const base = personCostSafe(p) * recentSuccessBonus(st, p) * talentDiscount(st);
  if (type === 3) { st.contracts[p.id] = { cache: base + 2e6, remaining: 2, type: 3 }; return (base + 2e6) * f; }
  if (type === 6) { st.contracts[p.id] = { cache: base + 5e6, remaining: 5, type: 6 }; return (base + 5e6) * f; }
  return base * f;
}

/** Orçamento de um filme comprado em leilão (produção + lance). */
export function acquiredBudget(p: Production) {
  return Number(p.acquisitionProdCost || 0) + Number(p.acquisitionCost || 0);
}

export function recostProduction(prod: Production) {
  prod.marketing = marketingTotal(prod);
  if (prod.acquiredReady) {
    // Filme comprado pronto: orçamento = custo de produção + lance pago.
    prod.filmBudget = acquiredBudget(prod);
    prod.producao = prod.acquisitionProdCost || 0;
    return;
  }
  // Refilmagens entram no orçamento do filme (já pagas quando começaram).
  const extra = Number(prod.reshoot?.cost || 0);
  prod.filmBudget = calculateFilmBudgetFromParts(prod) + extra;
  prod.producao = productionBudget(prod) + extra;
}

export function scheduleRelease(st: GameState, prod: Production) {
  if (prod.stage !== "ready") return;
  if (!prod.acquiredReady && !hasRequiredCrew(prod)) {
    repairProductionStage(prod);
    toast(st, "Antes do lançamento, escolha roteirista, diretor(a), protagonista e coadjuvante.");
    return;
  }
  if (!prod.releaseDateSelected) {
    toast(st, "Escolha uma data de lançamento antes de agendar o filme.");
    return;
  }
  if (prod.releaseYear < st.ano || (prod.releaseYear === st.ano && prod.releaseWeek <= st.week)) {
    toast(st, "Escolha uma data futura para o lançamento.");
    return;
  }
  // O mesmo estúdio deve espaçar seus lançamentos. Uma semana de intervalo
  // evita que o calendário do estúdio concentre vários filmes no mesmo mercado.
  const sameStudioFilms = [
    ...(st.scheduledReleases || []),
    ...(st.activeReleases || []),
    ...(st.marketFilms || []),
    ...(st.history || []),
    ...(st.releasedFilms || []),
  ] as any[];
  const studioConflict = sameStudioFilms.some((f) => {
    if ((f.studioNome || st.studio) !== st.studio) return false;
    if ((f.modo || "cinema") !== "cinema") return false;
    const fy = Number(f.releaseYear || f.ano || 0);
    const fw = Number(f.releaseWeek || f.week || 0);
    if (!fy || !fw) return false;
    const distance = Math.abs((fy - prod.releaseYear) * 52 + (fw - prod.releaseWeek));
    return distance < 2;
  });
  if (studioConflict) {
    toast(st, "Seu estúdio já tem um lançamento muito próximo dessa data. Escolha outra semana para espaçar os filmes.");
    return;
  }
  recostProduction(prod);
  const baseProduction = prod.acquiredReady ? (prod.acquisitionProdCost || prod.acquisitionCost || 0) : prod.producao;
  const tier = budgetTier(Math.max(8e6, baseProduction));
  const info = TIERS[tier];
  const total = (prod.acquiredReady ? acquiredBudget(prod) : filmBudgetTotal(prod)) + marketingTotal(prod);
  // O caixa já foi consumido progressivamente durante a montagem do filme.
  // Em saves antigos, cobre apenas eventual saldo ainda não reservado.
  const alreadySpent = prod.cashSpent || 0;
  const remainingToReserve = total - alreadySpent;
  if (remainingToReserve > st.money) {
    toast(st, "Dinheiro insuficiente para reservar o custo restante do filme.");
    return;
  }
  if (remainingToReserve > 0) {
    if (st.money < remainingToReserve) {
      toast(st, `Dinheiro insuficiente para reservar o custo restante do filme: ${fmt(remainingToReserve)}.`);
      return;
    }
    st.money -= remainingToReserve;
  } else if (remainingToReserve < 0) {
    st.money += Math.abs(remainingToReserve);
  }
  prod.cashSpent = total;
  prod.totalCost = total;
  prod.reviews = prod.reviews || makeReviews(prod, st);
  prod.quality = ((prod.reviews.critics + prod.reviews.audience) / 2);
  const dir = prod.dir ? getPerson(st, "diretores", prod.dir.id) : null;
  const writer = prod.writer ? getPerson(st, "roteiristas", prod.writer.id) : null;
  prod.dirName = dir?.nome || "—";
  prod.writerName = writer?.nome || "—";
  prod.castNames = prod.cast.map((c) => {
    const person = getPerson(st, "elenco", c.id);
    const role = c.role === "protagonista" ? " (Protagonista)" : c.role === "coadjuvante" ? " (Coadjuvante)" : " (Apoio)";
    return (person?.nome || "—") + role;
  });
  // Não cobrar novamente aqui: o custo já saiu do caixa durante a produção.
  prod.stage = "scheduled";
  st.scheduledReleases.push(prod);
  st.productions = st.productions.filter((x) => x.id !== prod.id);
  st.managingProduction = null;
  pushNews(st, { cat: "producao", studio: st.studio, filmId: prod.id, tone: "neutral", weight: 2, headline: `${st.studio} marca a estreia de "${filmTitle(prod)}"`, body: `O filme chega aos cinemas em ${releaseDate(prod.releaseYear, prod.releaseWeek).toLocaleDateString("pt-BR", { timeZone: "UTC", day: "2-digit", month: "long", year: "numeric" })}.` });
  toast(st, "Lançamento agendado para " + releaseDate(prod.releaseYear, prod.releaseWeek).toLocaleDateString(localeForLanguage(loadUISettings().language), { timeZone: "UTC", day: "2-digit", month: "long", year: "numeric" }) + " (quinta-feira)", "ok");
}

export function runAwards(st: GameState) {
  runYearAwards(st, st.ano);
}

function closeYear(st: GameState) {
  const finishedYear = st.ano;
  const us = st.yearBoxOfficeUS;
  const global = st.yearBoxOfficeGlobal;
  const lastUs = st.lastYearBoxOfficeUS;
  const lastGlobal = st.lastYearBoxOfficeGlobal;
  runYearAwards(st, finishedYear);
  // Rei do ano: estúdio nº 1 em bilheteria global no ano que terminou.
  {
    const byStudio = new Map<string, number>();
    yearBoxOfficeRows(st, finishedYear).forEach((r) => byStudio.set(r.studioNome, (byStudio.get(r.studioNome) || 0) + Number(r.theatricalGlobal || 0)));
    const leader = [...byStudio.entries()].sort((a, b) => b[1] - a[1])[0];
    if (leader) pushNews(st, { id: "year-leader-" + finishedYear, cat: "bilheteria", studio: leader[0], tone: "up", weight: 6, headline: `${leader[0]} é o estúdio nº 1 de ${finishedYear}`, body: `Somando todos os seus lançamentos do ano, o estúdio faturou ${fmt(leader[1])} nas bilheterias do mundo.` });
    if (leader && leader[0] === st.studio) {
      if (!st.career) st.career = initCareer();
      st.career.stats.yearsNo1 += 1;
      st.newsQueue.push({ id: "year-no1-" + finishedYear, kind: "awards", title: `👑 ${st.studio} é o estúdio nº 1 de ${finishedYear}`, text: `Ninguém faturou mais nas bilheterias do mundo neste ano: ${fmt(leader[1])}.` });
    }
  }
  st.yearEndReport = { year: finishedYear, us, global, lastUs, lastGlobal };
  st.newsQueue.push({
    id: "yearend-" + finishedYear,
    kind: "yearend",
    title: "🎬 Encerramento do Ano " + finishedYear,
    text: yearEndCopy(us, lastUs),
  });
  const best = (st.awardsHistory || []).find((s) => s.year === finishedYear);
  const filme = best?.categories.find((c) => c.id === "filme");
  const winner = filme?.nominees.find((n) => n.filmId === filme.winnerId);
  if (winner) pushNews(st, { id: "picture-" + finishedYear, cat: "premios", studio: winner.studioNome, filmId: winner.filmId, tone: "up", weight: 6, headline: `"${winner.titulo}" vence Melhor Filme de ${finishedYear}`, body: `A ${winner.studioNome} leva o principal prêmio da temporada. Crítica: ${Math.round(winner.critics)}% · Público: ${Math.round(winner.audience)}%.` });
  if (winner?.isPlayer) playerStockShock(st, 0.05, `"${winner.titulo}" vence Melhor Filme: prestígio valoriza a marca do estúdio.`);
  if (winner) {
    st.newsQueue.push({
      id: "awards-" + finishedYear,
      kind: "awards",
      title: "🏆 Premiações do Ano " + finishedYear,
      text: `Melhor Filme: ${winner.titulo} (${winner.studioNome}). Veja todos os vencedores na aba Premiações.`,
    });
  }
  st.lastYearBoxOfficeUS = us;
  st.lastYearBoxOfficeGlobal = global;
  st.yearBoxOfficeUS = 0;
  st.yearBoxOfficeGlobal = 0;
  resetYearBooks(st);
}

function recordRereleaseWeekend(st: GameState, f: HistoryFilm, rr: NonNullable<HistoryFilm["rereleaseActive"]>) {
  const weekend = rr.currentWeekend || 1;
  const previousUS = Number(rr.weeklyUS?.[weekend - 2] || 0);
  const previousIntl = Number(rr.weeklyIntl?.[weekend - 2] || 0);
  const originalUS = Number(f.originalTheatricalUS || f.theatricalUS || 0);
  const originalIntl = Number(f.originalTheatricalIntl || f.theatricalIntl || 0);
  const decay = 1 / (2 + Math.max(0, (f.rereleases || 1) - 1));

  let us = weekend === 1
    ? originalUS * rand(0.022, 0.04) * decay
    : previousUS * (1 - (rr.dropFactor ?? rand(0.28, 0.42))) * rand(0.94, 1.06);
  let intl = weekend === 1
    ? originalIntl * rand(0.022, 0.04) * decay
    : previousIntl * (1 - (rr.dropFactor ?? 0.35)) * rand(0.94, 1.06);

  const currentGlobal = us + intl;
  const already = Number(rr.global || 0);
  const remainingCap = Number.isFinite(rr.targetGlobal as number) ? Math.max(0, Number(rr.targetGlobal) - already) : Infinity;
  if (currentGlobal > remainingCap && currentGlobal > 0) {
    const scale = remainingCap / currentGlobal;
    us *= scale;
    intl *= scale;
  }
  const global = us + intl;

  rr.us = Number(rr.us || 0) + us;
  rr.intl = Number(rr.intl || 0) + intl;
  rr.global = Number(rr.global || 0) + global;
  rr.weeklyUS = [...(rr.weeklyUS || []), us];
  rr.weeklyIntl = [...(rr.weeklyIntl || []), intl];
  rr.weeklyGlobal = [...(rr.weeklyGlobal || []), global];

  const history = f.rereleaseHistory || [];
  const last = history[history.length - 1];
  if (last && last.year === rr.year && last.week === rr.startWeek) {
    last.us = rr.us;
    last.intl = rr.intl;
    last.global = rr.global;
    last.weeklyUS = [...(rr.weeklyUS || [])];
    last.weeklyIntl = [...(rr.weeklyIntl || [])];
    last.weeklyGlobal = [...(rr.weeklyGlobal || [])];
  }

  f.theatricalUS = (f.theatricalUS || 0) + us;
  f.theatricalIntl = (f.theatricalIntl || 0) + intl;
  f.theatricalGlobal = (f.theatricalUS || 0) + (f.theatricalIntl || 0);
  f.theatrical = f.theatricalGlobal;
  const stream = (f.streamHistory || []).reduce((a, d) => a + d.bid, 0);
  f.lifetimeGross = grossRevenueFormula(f.theatricalUS || 0, f.theatricalIntl || 0, f.vodRevenue || 0, f.blurayRevenue || 0, stream);
  f.grossRevenue = f.lifetimeGross;

  const cut = studioCut(us, intl);
  st.money += cut;
  f.studioRevenue = Number(f.studioRevenue || 0) + cut;
  f.profit = f.lifetimeGross - f.cost;
  creditBoxOffice(st, f.studioNome || st.studio, us, intl, false);
  st.weekReports.push({ week: st.week, ano: st.ano, us, intl, global, filmId: f.id, titulo: f.titulo, rerelease: true });
}

function processPendingRereleases(st: GameState) {
  st.history.forEach((f) => {
    const pending = f.pendingRerelease;
    if (!pending) return;
    const due = pending.year < st.ano || (pending.year === st.ano && pending.week <= st.week);
    if (!due) return;

    const prior = (f.rereleaseHistory || []).at(-1)?.global || 0;
    const targetGlobal = prior > 0 ? prior * 0.82 : Infinity;
    pending.weekends = Math.max(3, Math.min(5, Number(pending.weekends) || 3));
    f.rereleases = (f.rereleases || 0) + 1;
    f.lastRereleaseYear = pending.year;
    f.lastRereleaseWeek = pending.week;
    f.rereleaseEligibilityNotified = false;
    f.rereleaseHistory = [
      ...(f.rereleaseHistory || []),
      { year: pending.year, week: pending.week, weekends: pending.weekends, cost: pending.cost, us: 0, intl: 0, global: 0, weeklyUS: [], weeklyIntl: [], weeklyGlobal: [] },
    ];
    f.rereleaseActive = {
      year: pending.year,
      startWeek: pending.week,
      weekends: pending.weekends,
      currentWeekend: 1,
      us: 0,
      intl: 0,
      global: 0,
      weeklyUS: [],
      weeklyIntl: [],
      weeklyGlobal: [],
      dropFactor: rand(0.28, 0.42),
      targetGlobal,
    };

    // O primeiro fim de semana acontece imediatamente na semana do relançamento.
    recordRereleaseWeekend(st, f, f.rereleaseActive);
    f.pendingRerelease = undefined;
  });
}

function notifyRereleaseEligibility(st: GameState) {
  const newlyEligible: string[] = [];
  st.history.forEach((f) => {
    const lastYear = Number(f.lastRereleaseYear || 0);
    const lastWeek = Number(f.lastRereleaseWeek || 1);
    const cooldownComplete = !lastYear || weeksBetween(lastYear, lastWeek, st.ano, st.week) >= 156;
    if (f.tier === "streaming" || f.pendingRerelease || f.rereleaseActive || !cooldownComplete) return;
    if (lastYear && f.rereleaseEligibilityNotified) return;
    if (lastYear) {
      f.rereleaseEligibilityNotified = true;
      newlyEligible.push(filmTitle(f));
    }
  });
  if (newlyEligible.length) {
    const shown = newlyEligible.slice(0, 3).join(", ");
    const suffix = newlyEligible.length > 3 ? ` e mais ${newlyEligible.length - 3}` : "";
    toast(st, `🔁 Relançamento disponível: ${shown}${suffix}. O filme já pode voltar aos cinemas.`, "ok");
  }
}

function processActiveRereleases(st: GameState) {
  st.history.forEach((f) => {
    const rr = f.rereleaseActive;
    if (!rr) return;
    const started = rr.year < st.ano || (rr.year === st.ano && st.week >= rr.startWeek);
    if (!started) return;
    if (st.ano > rr.year || (st.ano === rr.year && st.week > rr.startWeek)) {
      rr.currentWeekend += 1;
      if (rr.currentWeekend <= rr.weekends) recordRereleaseWeekend(st, f, rr);
    }
    if (rr.currentWeekend >= rr.weekends && (st.ano > rr.year || (st.ano === rr.year && st.week > rr.startWeek + rr.weekends - 1))) {
      f.rereleaseActive = undefined;
    }
  });
}

/** Atualiza posição e sequências (nº 1 / top 10) dos filmes do jogador a cada semana. */
function trackPlayerRanks(st: GameState) {
  const all = [
    ...st.activeReleases.filter((r) => r.stage === "cinema" && r.weeklyUS.length).map((r) => ({ id: r.id, us: Number(r.weeklyUS[r.weeklyUS.length - 1] || 0) })),
    ...st.marketFilms.filter((f) => f.stage === "cinema" && f.weeklyUS.length).map((f) => ({ id: f.id, us: Number(f.weeklyUS[f.weeklyUS.length - 1] || 0) })),
  ].sort((a, b) => b.us - a.us);
  const pos = new Map(all.map((r, i) => [r.id, i + 1]));
  st.activeReleases.forEach((r) => {
    const cur = r.stage === "cinema" ? pos.get(r.id) ?? null : null;
    if (cur == null && r.chartRank == null && r.prevChartRank == null) return;
    r.prevChartRank = r.chartRank ?? null;
    r.chartRank = cur;
    if (cur != null) {
      r.weeksAtTop = cur === 1 ? (r.weeksAtTop || 0) + 1 : r.weeksAtTop || 0;
      r.weeksInTop10 = cur <= 10 ? (r.weeksInTop10 || 0) + 1 : r.weeksInTop10 || 0;
    }
  });
}

function buildWeekendChart(st: GameState, cashBefore: number): NonNullable<GameState["lastWeekend"]> {
  const rows: NonNullable<GameState["lastWeekend"]>["rows"] = [];
  const push = (f: { id: string; titulo: string; studioNome?: string; weeklyUS: number[]; weeklyGlobal: number[]; theatricalGlobal?: number; theatrical?: number }, isPlayer: boolean) => {
    const n = f.weeklyUS.length;
    if (!n) return;
    const us = Number(f.weeklyUS[n - 1] || 0);
    const global = Number(f.weeklyGlobal[n - 1] || 0);
    const prev = n > 1 ? Number(f.weeklyUS[n - 2] || 0) : 0;
    rows.push({
      id: f.id, titulo: f.titulo, studioNome: f.studioNome || st.studio, isPlayer, weekend: n, us, global,
      totalGlobal: Number(f.theatricalGlobal || f.theatrical || 0),
      change: prev > 0 ? us / prev - 1 : null, isNew: n === 1,
    });
  };
  st.activeReleases.filter((r) => r.stage === "cinema").forEach((r) => push(r, true));
  st.marketFilms.filter((f) => f.stage === "cinema").forEach((f) => push(f, false));
  rows.sort((a, b) => b.us - a.us);
  const top = rows.slice(0, 10);
  const mine: NonNullable<NonNullable<GameState["lastWeekend"]>["mine"]> = [];
  st.activeReleases.forEach((r) => {
    const inCinema = r.stage === "cinema" && r.weeklyUS.length > 0;
    const justLeft = !inCinema && r.prevChartRank != null && !r.chartGone;
    if (!inCinema && !justLeft) return;
    if (justLeft) r.chartGone = true;
    const n = r.weeklyUS.length;
    mine.push({
      id: r.id, titulo: r.titulo,
      us: inCinema ? Number(r.weeklyUS[n - 1] || 0) : 0,
      global: inCinema ? Number(r.weeklyGlobal[n - 1] || 0) : 0,
      totalGlobal: Number(r.theatricalGlobal || r.theatrical || 0),
      rank: inCinema ? r.chartRank ?? null : null,
      prevRank: r.prevChartRank ?? null,
      weekend: n, weeksAtTop: r.weeksAtTop || 0, weeksInTop10: r.weeksInTop10 || 0,
      isNew: n === 1,
    });
  });
  mine.sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));
  return {
    year: st.ano, week: st.week, rows: top, mine,
    totalUS: rows.reduce((a, r) => a + r.us, 0),
    totalGlobal: rows.reduce((a, r) => a + r.global, 0),
    playerGross: rows.filter((r) => r.isPlayer).reduce((a, r) => a + r.global, 0),
    cashDelta: st.money - cashBefore,
  };
}

export function advanceWeek(st: GameState, n = 1) {
  st.weekReports = [];
  const cashBefore = st.money;
  for (let i = 0; i < n; i++) {
    processTrailers(st);
    processPresales(st);
    processComicCon(st);
    st.week++;
    if (st.week > 52) {
      closeYear(st);
      st.week = 1;
      st.ano++;
      ageUpPeople(st.people);
    }
    shiftTrends(st);
    processAuctions(st);
    processProductions(st);
    processActiveRereleases(st);
    processPendingRereleases(st);
    notifyRereleaseEligibility(st);
    processReleases(st);
    processStreamRoyalties(st);
    processMarket(st);
    adjustTheatricalRuns(st);
    if (!st.stock) st.stock = initPlayerStock(st);
    if (!st.stockMarket) st.stockMarket = initRivalStocks();
    weeklyStockTick(st);
    if (st.bankrupt) break;
    if (Math.random() < 0.3) st.event = pick(EVENTS).id;
    PLATFORMS.forEach((p) => {
      p.mult = clamp(p.mult + rand(-0.04, 0.04), 0.7, 1.4);
    });
    st.rivals.forEach((r) => {
      r.total += rand(1e6, 4e6) * (1 + st.rep / 180);
    });
    refreshScriptMarket(st);
    processConstruction(st);
    st.cashHistory = [...(st.cashHistory || []), st.money].slice(-52);
    trackPlayerRanks(st);
  }
  st.lastWeekend = buildWeekendChart(st, cashBefore);
  trackWeekend(st);
  weeklyNews(st);
  checkTracking(st);
  const reached = computedRankIdx(st);
  if (reached > rankIdx(st)) {
    st.rankIdx = reached;
    st.pendingPromotion = reached;
    unlock(st, "rank-" + reached, `${STUDIO_RANKS[reached].icone} ${STUDIO_RANKS[reached].nome}`);
    playerStockShock(st, 0.06 + reached * 0.01, `Promoção para ${STUDIO_RANKS[reached].nome}: analistas elevam a recomendação para "compra".`);
    pushNews(st, { cat: "estudio", studio: st.studio, tone: "up", weight: 5, headline: `${st.studio} chega ao patamar de ${STUDIO_RANKS[reached].nome}`, body: "O crescimento em bilheteria e lucro coloca o estúdio entre os nomes que mais crescem em Hollywood." });
  }
  checkMilestones(st);
  refreshStreamCharts(st);
  refreshVodCharts(st);
  refreshPlatformCatalog(st);
  syncPlayerBooks(st);
  if (!st.activeFlash && st.newsQueue.length) {
    st.activeFlash = st.newsQueue.shift() || null;
  }
  if (st.weekReports.length) {
    const merged = new Map<string, { week: number; ano: number; us: number; intl: number; global: number }>();
    st.weekReports.forEach((rep) => {
      const key = rep.ano + "-" + rep.week;
      const cur = merged.get(key) || { week: rep.week, ano: rep.ano, us: 0, intl: 0, global: 0 };
      cur.us += rep.us;
      cur.intl += rep.intl;
      cur.global += rep.global;
      merged.set(key, cur);
    });
    st.boxOfficeModal = [...merged.values()];
  }
}

export { feeTotal, calculateFilmBudgetFromParts, marketingTotal, calcQuality, castQualityFama, castAffinBonus, realisticTheatricalCeiling };
