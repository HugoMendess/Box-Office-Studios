import { AWARD_CATEGORIES, PRESTIGE } from "./constants";
import { clamp, grossRevenueFormula, rand } from "./helpers";
import { marketAsHistory } from "./studios";
import type { AwardNominee, AwardSeason, GameState, HistoryFilm } from "./types";

function eligibleYearFilms(st: GameState, year: number): HistoryFilm[] {
  const out: HistoryFilm[] = [];
  st.history.forEach((f) => {
    if ((f.releaseYear || f.ano) === year && f.critics >= 40) {
      out.push({ ...f, studioNome: f.studioNome || st.studio, isPlayer: true });
    }
  });
  st.activeReleases.forEach((r) => {
    if ((r.releaseYear || r.ano) !== year) return;
    out.push({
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
      lifetimeGross: grossRevenueFormula(r.theatricalUS || 0, r.theatricalIntl || 0, r.vodRevenue || 0, r.blurayRevenue || 0, r.streamHistory.reduce((a,d)=>a+d.bid,0)),
      studioRevenue: r.studioRevenueTotal,
      profit: grossRevenueFormula(r.theatricalUS || 0, r.theatricalIntl || 0, r.vodRevenue || 0, r.blurayRevenue || 0, r.streamHistory.reduce((a,d)=>a+d.bid,0)) - r.cost,
      critics: r.critics,
      audience: r.audience,
      cinemaScore: r.cinemaScore,
      status: "ok",
      actorNome: r.actorNome,
      dirNome: r.dirNome,
      writerNome: r.writerNome,
      castNames: r.castNames,
      phases: [],
      grossWeeks: r.weeklyCinemaGross,
      weeklyUS: r.weeklyUS,
      weeklyIntl: r.weeklyIntl,
      weeklyGlobal: r.weeklyGlobal,
      streamHistory: r.streamHistory,
      rivalNome: "",
      rivalGross: 0,
      rivalTitle: "",
      rereleases: 0,
      week: r.week,
      ano: r.ano,
      releaseWeek: r.releaseWeek,
      releaseYear: r.releaseYear,
      won: !!r.won,
      studioNome: r.studioNome || st.studio,
      vodRevenue: r.vodRevenue,
      blurayRevenue: r.blurayRevenue,
      isPlayer: true,
    });
  });
  st.marketFilms.forEach((f) => {
    if (f.releaseYear === year && f.stage !== "upcoming" && f.critics >= 40) out.push(marketAsHistory(f));
  });
  (st.releasedFilms || []).forEach((f) => {
    if ((f.releaseYear || f.ano) === year && f.critics >= 40) out.push(f);
  });
  const seen = new Set<string>();
  return out.filter((f) => {
    if (seen.has(f.id)) return false;
    seen.add(f.id);
    return true;
  });
}

function durationMinutes(f: HistoryFilm) {
  const match = String(f.duration || "").match(/\d+/);
  return match ? Number(match[0]) : 0;
}

function eligibleForCategory(f: HistoryFilm, categoryId: string) {
  const minutes = durationMinutes(f);
  const isAnimation = String(f.genreId || "") === "animacao" || String(f.genre || "").toLowerCase().includes("anima");
  const isDocumentary = String(f.genreId || "") === "documentario" || String(f.genre || "").toLowerCase().includes("document");
  const isShort = minutes > 0 && minutes <= 60;

  if (categoryId === "internacional") return false; // O estúdio do jogador é dos EUA.
  if (categoryId === "animacao") return isAnimation && minutes > 60;
  if (categoryId === "documentario") return isDocumentary && minutes > 60;
  if (categoryId === "docCurta") return isDocumentary && isShort;
  if (categoryId === "animCurta") return isAnimation && isShort;
  if (categoryId === "liveCurta") return !isAnimation && !isDocumentary && isShort;
  return true;
}

function filmScore(st: GameState, f: HistoryFilm, kind: string) {
  return filmScoreBase(st, f, kind) + (kind === "publico" ? 0 : (f.festivalPrize ? 7 : 0) + ((f.festivalBuzz ?? 1) >= 1.06 ? 3 : (f.festivalBuzz ?? 1) < 0.95 ? -3 : 0)
    // Lançamento limitado de prestígio: campanha de prêmios focada nos votantes.
    + (f.limitedRelease && f.critics >= 75 ? 4 : 0)
    + awardsCampaignBonus(st, f));
}

/** Verba de premiação ("Para sua consideração"): exibições e anúncios para os votantes. */
export const AWARDS_CAMPAIGNS = [
  { tier: 1, name: "Campanha focada", cost: 4e6, bonus: 4, desc: "Sessões para votantes e anúncios nas revistas do setor." },
  { tier: 2, name: "Campanha agressiva", cost: 15e6, bonus: 8, desc: "Turnê do elenco, eventos, outdoors e anúncios em todo lugar." },
] as const;

function awardsCampaignBonus(st: GameState, f: HistoryFilm) {
  const tier = st.awardsCampaigns?.[f.id];
  const c = AWARDS_CAMPAIGNS.find((x) => x.tier === tier);
  if (!c) return 0;
  // Campanha não salva filme fraco: abaixo de 65% da crítica o efeito cai pela metade.
  return f.critics >= 65 ? c.bonus : c.bonus * 0.4;
}

function filmScoreBase(st: GameState, f: HistoryFilm, kind: string) {
  const trend = st.genreTrends[f.genreId] || 50;
  const prestige = PRESTIGE.includes(f.genreId) ? 14 : 0;
  const grossLog = Math.log10(Math.max(f.theatrical || f.lifetimeGross || 1, 1));
  if (kind === "publico") {
    return f.audience * 1.1 + (f.theatricalUS || 0) / 40e6 + rand(0, 6);
  }
  if (["ator","atriz","atorCoad","atrizCoad","casting"].includes(kind)) {
    return f.audience * 0.55 + f.critics * 0.35 + rand(0, 8);
  }
  if (kind === "direcao") {
    return f.critics * 0.7 + prestige + (trend / 100) * 10 + rand(0, 8);
  }
  if (kind === "roteiro" || kind === "roteiroAdaptado" || kind === "roteiroOriginal") {
    return f.critics * 0.75 + prestige * 1.2 + rand(0, 7);
  }
  if (kind === "elenco") {
    return f.audience * 0.45 + f.critics * 0.35 + rand(0, 8);
  }
  return (
    f.critics * 0.48 +
    f.audience * 0.22 +
    (trend / 100) * 16 +
    prestige +
    grossLog * 3.2 +
    rand(0, 8)
  );
}

function pickWinner(nominees: (AwardNominee & { w: number })[]) {
  const sorted = nominees.slice().sort((a, b) => b.w - a.w);
  const top = sorted.slice(0, Math.min(3, sorted.length));
  const sum = top.reduce((a, n) => a + Math.max(n.w, 1), 0);
  let roll = rand(0, sum);
  for (const n of top) {
    roll -= Math.max(n.w, 1);
    if (roll <= 0) return n.filmId;
  }
  return top[0]?.filmId || nominees[0]?.filmId || "";
}

function markFilm(st: GameState, id: string, categoryName: string, won: boolean) {
  const apply = (f: { id: string; nominations?: string[]; awards?: string[]; won?: boolean }) => {
    if (f.id !== id) return;
    f.nominations = [...new Set([...(f.nominations || []), categoryName])];
    if (won) {
      f.awards = [...new Set([...(f.awards || []), categoryName])];
      if (categoryName === "Melhor Filme") f.won = true;
    }
  };
  st.history.forEach(apply);
  st.activeReleases.forEach(apply);
  st.marketFilms.forEach(apply);
  (st.releasedFilms || []).forEach(apply);
}

export function runYearAwards(st: GameState, year: number): AwardSeason {
  const pool = eligibleYearFilms(st, year);
  const categories = AWARD_CATEGORIES.map((cat) => {
    const eligiblePool = pool.filter((f) => eligibleForCategory(f, cat.id));
    const ranked = eligiblePool
      .map((f) => ({
        filmId: f.id,
        titulo: f.titulo,
        studioNome: f.studioNome || "—",
        isPlayer: !!f.isPlayer,
        critics: f.critics,
        audience: f.audience,
        personNome:
          cat.id === "direcao" ? f.dirNome : ["roteiroAdaptado", "roteiroOriginal"].includes(cat.id) ? f.writerNome : ["ator", "atriz", "atorCoad", "atrizCoad", "casting"].includes(cat.id) ? f.actorNome : undefined,
        w: filmScore(st, f, cat.id),
      }))
      .sort((a, b) => b.w - a.w);
    const nominees = ranked.slice(0, 5);
    const winnerId = nominees.length ? pickWinner(nominees) : "";
    return {
      id: cat.id,
      name: cat.name,
      nominees: nominees.map(({ w: _w, ...n }) => n),
      winnerId,
    };
  });

  categories.forEach((cat) => {
    cat.nominees.forEach((n) => markFilm(st, n.filmId, cat.name, n.filmId === cat.winnerId));
  });

  const best = categories.find((c) => c.id === "filme");
  const winner = best?.nominees.find((n) => n.filmId === best.winnerId);
  if (winner?.isPlayer) {
    st.rep = clamp(st.rep + 22, 0, 100);
    const film = st.history.find((h) => h.id === winner.filmId) || st.activeReleases.find((r) => r.id === winner.filmId);
    const bonus = ((film && "theatrical" in film ? film.theatrical : 80e6) || 80e6) * 0.06;
    st.money += bonus;
    st.awardsResult = {
      player: true,
      titulo: winner.titulo,
      dirNome: winner.personNome,
      bonus,
    };
  } else {
    const yourBest = pool.filter((f) => f.isPlayer).sort((a, b) => b.critics - a.critics)[0];
    if (yourBest) st.rep = clamp(st.rep + 5, 0, 100);
    st.awardsResult = {
      player: false,
      titulo: winner?.titulo,
      yourBest: yourBest?.titulo || null,
    };
  }
  if (!pool.length) st.awardsResult = { none: true };

  const season: AwardSeason = { year, categories };
  st.awardsHistory = [...(st.awardsHistory || []).filter((s) => s.year !== year), season].sort((a, b) => b.year - a.year);
  return season;
}

export function allAwardedFilms(st: GameState) {
  const rows: {
    year: number;
    category: string;
    titulo: string;
    studioNome: string;
    filmId: string;
    isPlayer: boolean;
  }[] = [];
  (st.awardsHistory || []).forEach((season) => {
    season.categories.forEach((cat) => {
      const w = cat.nominees.find((n) => n.filmId === cat.winnerId);
      if (!w) return;
      rows.push({
        year: season.year,
        category: cat.name,
        titulo: w.titulo,
        studioNome: w.studioNome,
        filmId: w.filmId,
        isPlayer: w.isPlayer,
      });
    });
  });
  return rows;
}
