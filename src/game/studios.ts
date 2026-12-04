import { STUDIOS } from "./constants";
import { clamp, fmt, rand, grossRevenueFormula } from "./helpers";
import { studioCut } from "./boxoffice";
import { studioCatalogFor } from "./market";
import type { GameState, HistoryFilm, StudioBooks } from "./types";

export function initStudioBooks(playerName: string, playerIcon: string, playerCash: number): Record<string, StudioBooks> {
  const books: Record<string, StudioBooks> = {};
  STUDIOS.forEach((s) => {
    if (s.tier === "gigante") {
      books[s.nome] = {
        nome: s.nome,
        icone: s.icone,
        tier: s.tier,
        cash: rand(1.6e9, 3.4e9),
        lifetimeUS: 0,
        lifetimeGlobal: 0,
        yearUS: 0,
        yearGlobal: 0,
      };
    } else if (s.tier === "medio") {
      books[s.nome] = {
        nome: s.nome,
        icone: s.icone,
        tier: s.tier,
        cash: rand(280e6, 820e6),
        lifetimeUS: 0,
        lifetimeGlobal: 0,
        yearUS: 0,
        yearGlobal: 0,
      };
    } else {
      books[s.nome] = {
        nome: s.nome,
        icone: s.icone,
        tier: s.tier,
        cash: rand(35e6, 130e6),
        lifetimeUS: 0,
        lifetimeGlobal: 0,
        yearUS: 0,
        yearGlobal: 0,
      };
    }
  });
  books[playerName] = {
    nome: playerName,
    icone: playerIcon,
    tier: "player",
    cash: playerCash,
    lifetimeUS: 0,
    lifetimeGlobal: 0,
    yearUS: 0,
    yearGlobal: 0,
  };
  return books;
}

export function ensureStudio(st: GameState, nome: string, icone = "🎬", tier = "medio"): StudioBooks {
  if (!st.studioBooks[nome]) {
    st.studioBooks[nome] = {
      nome,
      icone,
      tier,
      cash: 80e6,
      lifetimeUS: 0,
      lifetimeGlobal: 0,
      yearUS: 0,
      yearGlobal: 0,
    };
  }
  return st.studioBooks[nome];
}

function pushMilestone(st: GameState, studioNome: string, kind: "us" | "global", billions: number) {
  const key = studioNome + "|" + kind + "|" + st.ano + "|" + billions;
  if (st.milestonesHit.includes(key)) return;
  st.milestonesHit.push(key);
  // Só o estúdio do jogador gera manchete: marcos anuais de rivais eram
  // frequentes e davam a impressão errada de que "2 bilhões" é comum.
  if (studioNome !== st.studio) return;
  const where = kind === "us" ? "nos EUA" : "no mundo";
  st.newsQueue.push({
    id: key,
    kind: "milestone",
    title: "📰 Recorde de bilheteria",
    text: `${studioNome} somou ${billions} bilhões em bilheteria ${where} no acumulado de ${st.ano}, considerando todos os seus filmes.`,
  });
}

export function checkMilestones(st: GameState, studioNome: string) {
  const b = ensureStudio(st, studioNome);
  const usB = Math.floor(b.yearUS / 1e9);
  const gB = Math.floor(b.yearGlobal / 1e9);
  for (let n = 2; n <= usB; n++) pushMilestone(st, studioNome, "us", n);
  for (let n = 2; n <= gB; n++) pushMilestone(st, studioNome, "global", n);
}

export function creditBoxOffice(st: GameState, studioNome: string, us: number, intl: number, addCash: boolean) {
  const b = ensureStudio(st, studioNome);
  const global = us + intl;
  b.yearUS += us;
  b.yearGlobal += global;
  b.lifetimeUS += us;
  b.lifetimeGlobal += global;
  if (addCash) b.cash += studioCut(us, intl);
  st.yearBoxOfficeUS += us;
  st.yearBoxOfficeGlobal += global;
  checkMilestones(st, studioNome);
}

export function resetYearBooks(st: GameState) {
  Object.values(st.studioBooks).forEach((b) => {
    b.yearUS = 0;
    b.yearGlobal = 0;
  });
}

export function syncPlayerBooks(st: GameState) {
  const b = ensureStudio(st, st.studio, st.icon, "player");
  b.nome = st.studio;
  b.icone = st.icon;
  b.cash = st.money;
}

export type ChartRow = {
  id: string;
  titulo: string;
  releaseYear: number;
  releaseWeek: number;
  studioNome: string;
  rating: string;
  theatricalUS: number;
  theatricalIntl: number;
  theatricalGlobal: number;
  previewUS: number;
  previewGlobal: number;
  isPlayer: boolean;
  /** Linha de relançamento: valores só do relançamento naquele ano. */
  rerelease?: boolean;
  /** Relançamento no mesmo ano da estreia: valores somam as duas campanhas. */
  includesRerelease?: boolean;
};

type RerunEntry = { year: number; us?: number; intl?: number; global?: number };

/** Bilheteria do lançamento ORIGINAL (sem relançamentos). */
function originalRun(f: any) {
  const reruns: RerunEntry[] = Array.isArray(f.rereleaseHistory) ? f.rereleaseHistory : [];
  const rrUS = reruns.reduce((a, r) => a + Number(r.us || 0), 0);
  const rrIntl = reruns.reduce((a, r) => a + Number(r.intl || 0), 0);
  const totalUS = Number(f.theatricalUS || 0);
  const totalGlobal = Number(f.theatricalGlobal || f.theatrical || 0);
  const totalIntl = Number(f.theatricalIntl ?? Math.max(0, totalGlobal - totalUS));
  const us = f.originalTheatricalUS != null ? Number(f.originalTheatricalUS) : Math.max(0, totalUS - rrUS);
  const intl = f.originalTheatricalIntl != null ? Number(f.originalTheatricalIntl) : Math.max(0, totalIntl - rrIntl);
  return { us, intl, global: us + intl };
}

/** Soma dos relançamentos que aconteceram no ano informado. */
function rerunInYear(f: any, year: number) {
  const reruns: RerunEntry[] = (Array.isArray(f.rereleaseHistory) ? f.rereleaseHistory : []).filter((r: RerunEntry) => Number(r.year) === year);
  const us = reruns.reduce((a, r) => a + Number(r.us || 0), 0);
  const intl = reruns.reduce((a, r) => a + Number(r.intl ?? Math.max(0, Number(r.global || 0) - Number(r.us || 0))), 0);
  return { us, intl, global: us + intl, any: reruns.some((r) => Number(r.global || 0) > 0) };
}

/**
 * Linhas do ranking anual. Cada filme entra no ano da estreia com a bilheteria
 * do lançamento original; relançamentos entram no ano em que aconteceram,
 * apenas com o que arrecadaram — nunca com o total da carreira.
 */
function rowsForFilm(f: any, year: number, base: Omit<ChartRow, "theatricalUS" | "theatricalIntl" | "theatricalGlobal" | "previewUS" | "previewGlobal">): ChartRow | null {
  const originalYear = Number(f.releaseYear || f.ano || 0);
  const rr = rerunInYear(f, year);
  if (originalYear === year) {
    const o = originalRun(f);
    return {
      ...base,
      theatricalUS: o.us + rr.us, theatricalIntl: o.intl + rr.intl, theatricalGlobal: o.global + rr.global,
      previewUS: Number(f.previewUS || 0), previewGlobal: Number(f.previewGlobal || 0),
      includesRerelease: rr.any,
    };
  }
  if (rr.any) {
    return { ...base, theatricalUS: rr.us, theatricalIntl: rr.intl, theatricalGlobal: rr.global, previewUS: 0, previewGlobal: 0, rerelease: true };
  }
  return null;
}

export function yearBoxOfficeRows(st: GameState, year = st.ano): ChartRow[] {
  const map = new Map<string, ChartRow>();
  const take = (row: ChartRow | null) => {
    if (!row) return;
    const prev = map.get(row.id);
    if (!prev || row.theatricalGlobal >= prev.theatricalGlobal) map.set(row.id, row);
  };
  const baseOf = (f: any, studioNome: string, isPlayer: boolean) => ({
    id: f.id,
    titulo: f.titulo || f.title,
    releaseYear: Number(f.releaseYear || f.ano || 0),
    releaseWeek: Number(f.releaseWeek || f.week || 0),
    studioNome,
    rating: f.rating || "PG-13",
    isPlayer,
  });
  st.activeReleases.forEach((r) => take(rowsForFilm(r, year, baseOf(r, r.studioNome || st.studio, true))));
  st.history.forEach((f) => take(rowsForFilm(f, year, baseOf(f, f.studioNome || st.studio, true))));
  st.marketFilms.forEach((f) => {
    if (f.stage === "upcoming") return;
    const film = { ...f, theatricalUS: f.theatricalUS || f.weeklyUS.reduce((a, b) => a + b, 0) };
    take(rowsForFilm(film, year, baseOf(f, f.studioNome, false)));
  });
  (st.releasedFilms || []).forEach((f) => take(rowsForFilm(f, year, baseOf(f, f.studioNome || "—", !!f.isPlayer))));
  return [...map.values()].sort((a, b) => b.theatricalGlobal - a.theatricalGlobal);
}


function productionAsHistory(p: any, studioNome: string): HistoryFilm {
  const cost = Number(p.totalCost || p.filmBudget || 0);
  return {
    id: p.id, titulo: p.titulo || p.title || "Sem título", title: p.title || p.titulo || "Sem título",
    genre: p.genre || p.tipoFilme || "—", genreId: p.genre || p.tipoFilme || "—", franchise: p.franchise || "Sem franquia",
    duration: p.duration || "120", rating: p.rating || "PG-13", filmBudget: p.filmBudget || 0, marketing: p.marketing || 0, tier: "indie", cost,
    theatrical: 0, theatricalUS: 0, theatricalIntl: 0, theatricalGlobal: 0, previewUS: 0, previewIntl: 0, previewGlobal: 0,
    lifetimeGross: 0, studioRevenue: 0, profit: -cost, critics: p.reviews?.critics || 0, audience: p.reviews?.audience || 0,
    cinemaScore: p.reviews?.cinema, status: "ok", actorNome: p.castNames?.[0] || "—", dirNome: p.dirName || "—", writerNome: p.writerName || "—",
    castNames: p.castNames || [], castIds: (p.cast || []).map((c:any)=>({id:c.id,role:c.role})), dirId: p.dir?.id, writerId: p.writer?.id,
    phases: [], grossWeeks: [], weeklyUS: [], weeklyIntl: [], weeklyGlobal: [], rivalNome: "", rivalGross: 0, rivalTitle: "", rereleases: 0,
    week: p.releaseWeek || 0, ano: p.releaseYear || 0, releaseWeek: p.releaseWeek || 0, releaseYear: p.releaseYear || 0, won: false, studioNome, isPlayer: true,
  };
}

function activeAsHistory(r: any, studioNome: string): HistoryFilm {
  const us = Number(r.theatricalUS || r.weeklyUS?.reduce((a:number,b:number)=>a+b,0) || 0);
  const intl = Number(r.theatricalIntl || r.weeklyIntl?.reduce((a:number,b:number)=>a+b,0) || 0);
  return {
    id:r.id, titulo:r.titulo, title:r.title, genre:r.genreNome, genreId:r.genreId, franchise:r.franchise, duration:r.duration, rating:r.rating,
    filmBudget:r.filmBudget, marketing:r.marketing, tier:r.tier, cost:r.cost, theatrical:r.theatrical, theatricalUS:us, theatricalIntl:intl,
    theatricalGlobal:r.theatricalGlobal || r.theatrical || us+intl, previewUS:r.previewUS||0, previewIntl:r.previewIntl||0, previewGlobal:r.previewGlobal||0,
    openingUS:r.openingUS||r.weeklyUS?.[0]||0, openingGlobal:r.openingGlobal||r.weeklyGlobal?.[0]||0, releaseDate:r.releaseDate,
    lifetimeGross:r.theatrical || us+intl, studioRevenue:r.studioRevenueTotal||0, profit:(r.theatrical||0)-r.cost, critics:r.critics, audience:r.audience, cinemaScore:r.cinemaScore,
    status:"ok", actorNome:r.actorNome||"—", dirNome:r.dirNome||"—", writerNome:r.writerNome||"—", castNames:r.castNames||[], castIds:r.castIds||[], dirId:r.dirId, writerId:r.writerId,
    phases:[], grossWeeks:r.weeklyCinemaGross||[], weeklyUS:r.weeklyUS||[], weeklyIntl:r.weeklyIntl||[], weeklyGlobal:r.weeklyGlobal||[], rivalNome:"", rivalGross:0, rivalTitle:"", rereleases:0,
    week:r.releaseWeek||r.week||0, ano:r.releaseYear||r.ano||0, releaseWeek:r.releaseWeek||r.week||0, releaseYear:r.releaseYear||r.ano||0, won:!!r.won, studioNome, isPlayer:true,
  };
}

export function studioFilms(st: GameState, nome: string) {
  const mine = nome === st.studio;
  const out: HistoryFilm[] = [];
  if (mine) {
    out.push(...st.history.map((f) => ({ ...f, studioNome: st.studio, isPlayer: true })));
    out.push(...st.activeReleases.map((f: any) => activeAsHistory(f, st.studio)));
    out.push(...st.scheduledReleases.map((f: any) => productionAsHistory(f, st.studio)));
    out.push(...st.productions.map((f: any) => productionAsHistory(f, st.studio)));
  }
  st.marketFilms.forEach((f) => {
    if (f.studioNome !== nome) return;
    out.push(marketAsHistory(f));
  });
  if (!mine) {
    studioCatalogFor(nome, st.startYear, st.ano).forEach((f) => {
      const us = f.opening;
      const intl = Math.max(0, f.lifetimeGross - f.opening);
      const gross = grossRevenueFormula(us, intl, 0, 0, 0);
      out.push({
        id: f.id, titulo: f.titulo, title: f.title, genre: f.genre, genreId: f.genreId, franchise: f.franchise,
        duration: f.duration, rating: f.rating, filmBudget: f.filmBudget, marketing: f.marketing,
        tier: "block", cost: f.filmBudget + f.marketing, theatrical: f.lifetimeGross, theatricalUS: us,
        theatricalIntl: intl, theatricalGlobal: f.lifetimeGross, previewUS: 0, previewIntl: 0, previewGlobal: 0,
        openingUS: f.opening, openingGlobal: f.opening, lifetimeGross: gross, studioRevenue: studioCut(us,intl),
        profit: gross - (f.filmBudget + f.marketing), critics: f.critics, audience: f.audience,
        cinemaScore: f.cinemaScore, status: gross > (f.filmBudget+f.marketing) ? "hit" : "flop",
        actorNome: f.castNames[0] || "—", dirNome: f.dirNome, writerNome: f.writerNome, castNames: f.castNames,
        phases: [], grossWeeks: [us], weeklyUS: [us], weeklyIntl: [intl], weeklyGlobal: [f.lifetimeGross],
        rivalNome: "", rivalGross: 0, rivalTitle: "", rereleases: 0, week: 1, ano: 1, won: f.won,
        studioNome: nome, isPlayer: false, releaseYear: f.releaseYear || st.startYear,
      });
    });
  }
  (st.releasedFilms || []).forEach((f) => {
    if (f.studioNome === nome) out.push(f);
  });
  const seen = new Set<string>();
  return out.filter((f) => {
    if (seen.has(f.id)) return false;
    seen.add(f.id);
    return true;
  });
}

export function marketAsHistory(f: GameState["marketFilms"][number]): HistoryFilm {
  const us = f.theatricalUS || f.weeklyUS.reduce((a, b) => a + b, 0);
  const intl = f.theatricalIntl || f.weeklyIntl.reduce((a, b) => a + b, 0);
  return {
    id: f.id,
    titulo: f.titulo,
    title: f.title,
    genre: f.genre,
    genreId: f.genreId,
    franchise: f.franchise,
    duration: f.duration,
    rating: f.rating,
    filmBudget: f.filmBudget,
    marketing: f.marketing,
    tier: "block",
    cost: f.filmBudget + f.marketing,
    theatrical: f.theatrical,
    theatricalUS: us,
    theatricalIntl: intl,
    theatricalGlobal: f.theatricalGlobal || f.theatrical,
    previewUS: f.previewUS || 0,
    previewIntl: f.previewIntl || 0,
    previewGlobal: f.previewGlobal || 0,
    openingUS: f.openingUS || f.weeklyUS?.[0] || 0,
    openingGlobal: f.openingGlobal || f.opening || f.weeklyGlobal?.[0] || 0,
    releaseDate: f.releaseDate,
    lifetimeGross: grossRevenueFormula(us, intl, f.vodRevenue || 0, f.blurayRevenue || 0, (f.streamHistory || []).reduce((a,d)=>a+d.bid,0)),
    studioRevenue: studioCut(us, intl) + (f.vodRevenue || 0) + (f.blurayRevenue || 0),
    profit: grossRevenueFormula(us, intl, f.vodRevenue || 0, f.blurayRevenue || 0, (f.streamHistory || []).reduce((a,d)=>a+d.bid,0)) - (f.filmBudget + f.marketing),
    critics: f.critics,
    audience: f.audience,
    cinemaScore: f.cinemaScore,
    status: f.theatrical > (f.filmBudget + f.marketing) * 1.1 ? "hit" : f.theatrical < f.filmBudget ? "flop" : "ok",
    actorNome: f.castNames[0] || "—",
    dirNome: f.dirNome,
    writerNome: f.writerNome,
    castNames: f.castNames,
    phases: [],
    grossWeeks: f.weeklyUS,
    weeklyUS: f.weeklyUS,
    weeklyIntl: f.weeklyIntl,
    weeklyGlobal: f.weeklyGlobal,
    streamHistory: f.streamHistory,
    rivalNome: "",
    rivalGross: 0,
    rivalTitle: "",
    rereleases: 0,
    week: f.releaseWeek,
    ano: f.releaseYear,
    releaseWeek: f.releaseWeek,
    releaseYear: f.releaseYear,
    won: f.won,
    nominations: f.nominations,
    awards: f.awards,
    studioNome: f.studioNome,
    vodRevenue: f.vodRevenue,
    blurayRevenue: f.blurayRevenue,
    isPlayer: false,
  };
}

export function yearEndCopy(us: number, lastUs: number) {
  const thisTxt = fmt(us);
  if (!lastUs) {
    return `Foram arrecadados ${thisTxt} em bilheteria nos EUA neste ano — primeiro ano completo registrado.`;
  }
  const delta = us - lastUs;
  const more = delta >= 0;
  return `Foram arrecadados ${thisTxt} em bilheteria nos EUA neste ano, ${fmt(Math.abs(delta))} ${more ? "a mais" : "a menos"} que o ano passado.`;
}

export function industryBaseline() {
  return { us: rand(8.4e9, 11.6e9), global: rand(21e9, 32e9) };
}

export { clamp };
