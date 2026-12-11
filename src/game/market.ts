import { BASE_GENRE_TRENDS, DURATIONS, G, POPCORN, PRESTIGE, RATINGS, RIVAL_FRANCHISES, RIVAL_UNIVERSES, STUDIOS, TIERS } from "./constants";
import type { RivalStudio, RivalUniverse } from "./constants";
import { CINEMA_WEEKS, audienceDrivenDropFactor, secondWeekendBand, autoStreamBid, blurayFromTheatrical, competitiveOpeningCap, compressOpening, computeOpening, defaultIntlLegs, rescaleOpeningSeries, vodFromTheatrical, weeklyDrop } from "./boxoffice";
import {
  budgetTier,
  cinemaLetter,
  clamp,
  hashStr,
  impactFromSpend,
  isInSeason,
  pick,
  rand,
  seededRand,
  tomatoLabel,
  zoneOf,
  releaseDate, marketEra, saturationScale, maxIntlRatioFor, genreCostFactor } from "./helpers";
import { creditBoxOffice, marketAsHistory } from "./studios";
import { openingSurprise, rivalStockShock } from "./stocks";
import { pushNews } from "./news";
import { pickGenreTitle, studioSignatureTitle } from "./titles";
import type { Auction, GameState, MarketFilm, RivalUniverseState } from "./types";

export type CatalogFilm = {
  id: string;
  titulo: string;
  title: string;
  genre: string;
  genreId: string;
  lifetimeGross: number;
  opening: number;
  critics: number;
  audience: number;
  cinemaScore: string;
  tomato: string;
  won: boolean;
  franchise: string;
  studioNome: string;
  duration: string;
  rating: string;
  filmBudget: number;
  marketing: number;
  dirNome: string;
  writerNome: string;
  castNames: string[];
  releaseYear?: number;
};

const _studioCatalogCache: Record<string, CatalogFilm[]> = {};
const _catalogTitleRegistry: Record<string, Set<string>> = {};


function titleTaken(st: GameState, title: string) {
  const key = title.trim().toLocaleLowerCase();
  return [...(st.marketFilms || []), ...(st.releasedFilms || []), ...(st.history || [])]
    .some((f: any) => String(f.titulo || f.title || "").trim().toLocaleLowerCase() === key);
}

export function uniqueMarketTitle(st: GameState, rnd: () => number, genreId: string, studioName?: string) {
  // Metade dos filmes sai com a "assinatura" do estúdio (estilo da casa).
  if (rnd() < 0.55) {
    const sig = studioSignatureTitle(studioName, genreId, rnd, (t) => titleTaken(st, t));
    if (sig) return sig;
  }
  return pickGenreTitle(genreId, rnd, (t) => titleTaken(st, t));
}

function uniqueCatalogTitle(_name: string, _i: number, genreId: string, rnd: () => number, used: Set<string>) {
  const t = pickGenreTitle(genreId, rnd, (x) => used.has(x.toLocaleLowerCase()));
  used.add(t.toLocaleLowerCase());
  return t;
}

export function mixedScores(rnd: () => number, genreId: string, craft: number, starPower: number) {
  const prestige = PRESTIGE.includes(genreId);
  const popcorn = POPCORN.includes(genreId);
  let critics = clamp(craft * 0.72 + starPower * 0.18 + (rnd() * 16 - 8), 12, 97);
  // Para rivais, público e crítica usam modelos diferentes. O público tende a
  // valorizar estrelas e entretenimento mais que os críticos, mas pode rejeitar
  // um filme quando o gênero/execução não conversa com ele.
  let audience = clamp(starPower * 0.46 + craft * 0.20 + (rnd() * 12 - 2) + 8, 16, 98);
  if (prestige) {
    critics = clamp(critics + 8, 14, 98);
    // Fantasia também pode ser muito bem recebida pelo público; não aplique a
    // antiga penalidade de audiência quando o filme for desse gênero.
    audience = genreId === "fantasia" ? clamp(audience + 2, 18, 98) : clamp(audience - 3, 18, 94);
  }
  if (popcorn) {
    audience = clamp(audience + 8, 20, 98);
    critics = clamp(critics - 7, 10, 92);
  }
  // Gêneros de evento têm uma conexão mais forte com o público de franquias
  // e blockbusters. O bônus é moderado para manter espaço para filmes que
  // decepcionam mesmo com uma marca forte.
  if (["acao", "super", "fantasia", "animacao"].includes(genreId)) {
    if (craft >= 82) audience = clamp(audience + 3, 16, 98);
    else if (craft >= 72) audience = clamp(audience + 2, 16, 98);
  }
  if (rnd() < 0.34) {
    const split = 10 + rnd() * 22;
    if (prestige || craft > starPower + 8) {
      critics = clamp(critics + split, 18, 99);
      audience = clamp(audience - split * 0.40, 14, 90);
    } else {
      audience = clamp(audience + split, 22, 99);
      critics = clamp(critics - split * 0.65, 8, 88);
    }
  }
  let roundedCritics = Math.round(critics);
  let roundedAudience = Math.round(audience);

  // Em terror/horror, A+ é extraordinário e deve aparecer apenas em eventos
  // raríssimos; B/B+ continuam sendo resultados bons para o gênero.
  if ((genreId === "terror" || genreId === "horror") && roundedAudience >= 97 && rnd() >= 0.012) {
    roundedAudience = 96;
  }
  if (genreId === "fantasia") {
    // Fantasia é grande gênero de evento, não deve ficar comprimida em B/B+,
    // mas A+ continua sendo raríssimo. A-/A são resultados fortes e normais
    // para um grande blockbuster; A+ fica reservado a eventos excepcionais.
    const fantasyBoost = craft >= 82 ? 7 : craft >= 72 ? 4 : 1;
    roundedAudience = Math.round(clamp(roundedAudience + fantasyBoost + rnd() * 3, 16, 98));
    if (roundedAudience >= 97) {
      const rareAPlus = rnd() < 0.007;
      if (!rareAPlus) roundedAudience = 96;
    }
  }
  if (roundedAudience === roundedCritics && rnd() < 0.88) {
    roundedAudience = clamp(roundedAudience + (rnd() < 0.75 ? 1 : -1), 16, 98);
  }
  return { critics: roundedCritics, audience: roundedAudience };
}

export function studioCatalogFor(name: string, startYear = new Date().getFullYear(), currentYear = startYear): CatalogFilm[] {
  const effectiveCurrentYear = Math.max(startYear, Math.min(2100, Number(currentYear) || startYear));
  const cacheKey = name + "|" + startYear + "|" + effectiveCurrentYear;
  if (_studioCatalogCache[cacheKey]) return _studioCatalogCache[cacheKey];
  const rnd = seededRand(hashStr(name + ":catalog"));
  const srand = (a: number, b: number) => a + rnd() * (b - a);
  const studio = STUDIOS.find((s) => s.nome === name);
  const registryKey = `${startYear}|${effectiveCurrentYear}`;
  const usedTitles = _catalogTitleRegistry[registryKey] || (_catalogTitleRegistry[registryKey] = new Set<string>());
  const out: CatalogFilm[] = Array.from({ length: 8 }, (_, i) => {
    const profileGenres = studio?.perfil ? studio.especialidade : null;
    const genre = profileGenres
      ? (G.find((g) => g.id === profileGenres[(i + Math.floor(rnd() * 3)) % profileGenres.length]) || G[0])
      : G[(Math.abs(name.length + i * 3) + i) % G.length];
    const craft = srand(28, 92);
    const starPower = srand(30, 90);
    const scores = mixedScores(rnd, genre.id, craft, starPower);
    const quality = (scores.critics + scores.audience) / 2;
    const audience = Math.round(clamp((BASE_GENRE_TRENDS[genre.id] || 60) * 0.58 + quality * 0.42 + (rnd() * 4 - 2), 20, 98));
    const budget =
      studio?.perfil === "universo" ? srand(150e6, 260e6)
      : studio?.perfil === "terror-barato" ? srand(4e6, 18e6)
      : studio?.perfil === "arthouse" ? srand(2.5e6, 14e6)
      : studio?.tier === "gigante" ? srand(90e6, 220e6) : studio?.tier === "medio" ? srand(25e6, 90e6) : srand(4e6, 22e6);
    const opening = budget * (studio?.perfil === "terror-barato" ? srand(1.4, 3.2) : studio?.perfil === "arthouse" ? srand(0.4, 1.3) : srand(0.24, 0.62));
    const lifetime = opening * srand(2.3, 3.8);
    const title = uniqueCatalogTitle(name, i, genre.id, rnd, usedTitles);
    return {
      id: name + "_" + i,
      titulo: title,
      title,
      genre: genre.nome,
      genreId: genre.id,
      lifetimeGross: lifetime,
      opening,
      critics: scores.critics,
      audience,
      cinemaScore: cinemaLetter(audience),
      tomato: tomatoLabel(scores.critics),
      won: rnd() < 0.12,
      franchise: studio?.perfil === "universo" ? (RIVAL_UNIVERSES.find((u) => u.studio === name)?.nome || "Sem franquia")
        : studio?.perfil === "arthouse" ? "Sem franquia"
        : i % 3 === 0 ? "Saga " + name.split(" ")[0] : "Sem franquia",
      studioNome: name,
      duration: DURATIONS[Math.floor(srand(0, DURATIONS.length))],
      rating: RATINGS[Math.floor(srand(0, RATINGS.length))],
      filmBudget: budget,
      marketing: budget * srand(0.22, 0.55),
      dirNome: "Direção " + name.split(" ")[0],
      writerNome: "Roteiro " + name.split(" ")[0],
      castNames: ["Elenco " + name],
      releaseYear: Math.min(effectiveCurrentYear, startYear + (i % 6)),
    };
  });
  _studioCatalogCache[cacheKey] = out;
  return out;
}

function seasonWeekFor(stWeek: number, weeksAhead: number) {
  return ((stWeek - 1 + weeksAhead) % 52) + 1;
}

// Um estúdio não despeja vários filmes no mesmo fim de semana.
// Mantemos pelo menos uma semana inteira entre lançamentos teatrais do mesmo estúdio.
function studioReleaseDateIsFree(st: GameState, studioNome: string, year: number, week: number, minGap = 2) {
  const items = [
    ...st.marketFilms,
    ...(st.activeReleases || []),
    ...(st.scheduledReleases || []),
    ...(st.history || []),
    ...(st.releasedFilms || []),
  ] as any[];
  return !items.some((f) => {
    if ((f.studioNome || "") !== studioNome) return false;
    if ((f.modo || "cinema") !== "cinema") return false;
    const fy = Number(f.releaseYear || f.ano || 0);
    const fw = Number(f.releaseWeek || f.week || 0);
    if (!fy || !fw) return false;
    const distance = Math.abs((fy - year) * 52 + (fw - week));
    return distance < minGap;
  });
}

function spacedMarketReleaseDate(st: GameState, studioNome: string, desiredYear: number, desiredWeek: number) {
  for (let offset = 0; offset <= 20; offset++) {
    const candidates = offset === 0 ? [0] : [offset, -offset];
    for (const delta of candidates) {
      let year = desiredYear;
      let week = desiredWeek + delta;
      while (week > 52) { week -= 52; year++; }
      while (week < 1) { week += 52; year--; }
      if (year < st.ano || (year === st.ano && week < st.week)) continue;
      if (studioReleaseDateIsFree(st, studioNome, year, week)) return { year, week };
    }
  }
  return { year: desiredYear, week: desiredWeek };
}

type MarketOverride = {
  studio: string; genreId: string; titulo: string; budget: number; critics: number; audience: number; rating?: string; duration?: string;
  /** Franquia/universo ao qual o filme pertence. */
  franchise?: string;
  /** Escala "equivalente" usada para o potencial de estreia (terror barato rende como filme maior). */
  openingBudget?: number;
  marketing?: number;
  eventMult?: number;
  sequel?: boolean;
  /** Data fixa (calendário de universo). */
  at?: { year: number; week: number };
  /** Ajuste direto na nota do público exibida (arthouse divide a plateia). */
  audienceShift?: number;
  /** Evento (filme de equipe): fração da compressão de estreias gigantes que é ignorada. */
  event?: number;
};

const UNIVERSE_NAMES = new Set(RIVAL_UNIVERSES.map((u) => u.nome));

/**
 * Rampa do mercado rival: no começo da partida os estúdios ainda estão
 * construindo suas marcas, então os maiores sucessos ficam na casa dos
 * US$ 600–800M. O teto cresce ano a ano e chega ao normal no 5º ano.
 */
export function rivalRamp(st: { ano: number; week?: number; startYear: number }) {
  const years = Math.max(0, st.ano - st.startYear + ((Number(st.week) || 1) - 1) / 52);
  return Math.min(1, 0.66 + 0.34 * (years / 5));
}

function weightedPick<T>(items: [T, number][]): T {
  const total = items.reduce((a, [, w]) => a + Math.max(0, w), 0);
  let r = Math.random() * total;
  for (const [v, w] of items) { r -= Math.max(0, w); if (r <= 0) return v; }
  return items[items.length - 1][0];
}

function pickRivalStudio(): RivalStudio {
  return weightedPick(STUDIOS.map((s) => [s, s.peso ?? 1] as [RivalStudio, number]));
}

function franchiseCount(st: GameState, nome: string) {
  return [...st.marketFilms, ...(st.releasedFilms || [])].filter((f: any) => (f.franchise || "") === nome).length;
}

/** Subtítulos de continuação por gênero, para quando a lista oficial acaba. */
const SEQUEL_SUBS: Record<string, string[]> = {
  super: ["Legado de Aço", "O Céu em Chamas", "Guerra Civil dos Heróis", "Multiverso em Ruínas", "O Retorno do Sentinela", "A Liga das Sombras"],
  acao: ["Ponto de Ruptura", "Fogo Cruzado", "Contra-Ataque", "A Caçada", "Território Inimigo", "Sem Rendição"],
  ficcao: ["Colapso Estelar", "Nova Gênese", "A Fronteira Final", "Horizonte de Eventos", "Sinal Perdido", "Os Herdeiros da Órbita"],
  fantasia: ["A Lâmina do Rei", "As Terras Partidas", "O Trono de Âmbar", "A Última Profecia", "Os Portões de Névoa"],
  aventura: ["A Cidade Submersa", "O Mapa Proibido", "Tesouro dos Esquecidos", "A Expedição Perdida"],
  monstro: ["Rei das Profundezas", "A Era dos Colossos", "Fúria Primordial", "O Despertar do Abismo"],
  terror: ["O Ritual", "Possessão", "A Última Vigília", "Sangue Antigo", "O Chamado"],
  horror: ["O Ritual", "Possessão", "A Última Vigília", "Sangue Antigo", "O Chamado"],
  slasher: ["Sem Saída", "Corte Final", "A Noite Não Acaba", "Herança Maldita"],
  thriller: ["Caso Reaberto", "A Testemunha", "Duplo Jogo", "O Informante"],
  animacao: ["Uma Nova Aventura", "Volta ao Mundo", "O Grande Resgate", "A Festa de Tudo"],
  comedia: ["Agora em Família", "Missão Férias", "De Novo Não!", "O Golpe do Século"],
  romance: ["Um Novo Capítulo", "Cartas de Paris", "O Último Verão"],
};

function franchiseTitleFor(st: GameState, fr: { nome: string; genre?: string; prefixos: readonly string[] }) {
  const prior = franchiseCount(st, fr.nome);
  if (prior < fr.prefixos.length) return fr.prefixos[prior];
  // Depois da lista oficial: subtítulo do gênero (ou o número, como no cinema real).
  const subs = (SEQUEL_SUBS[fr.genre || ""] || []).filter((s) => !titleTaken(st, `${fr.nome}: ${s}`));
  return subs.length && Math.random() < 0.75 ? `${fr.nome}: ${pick(subs)}` : `${fr.nome} ${prior + 1}`;
}

/**
 * Filmes dos estúdios de nicho:
 * - Dreadhouse (modelo Blumhouse): terror de US$ 4–20M, qualidade irregular,
 *   muitas franquias. Estreia rende como um filme bem maior (gênero barato).
 * - Hollow Oak (modelo A24): terror/drama autoral de US$ 2–16M, crítica alta,
 *   público dividido, estreia pequena e um ou outro fenômeno.
 */
function profileOverride(st: GameState, studio: RivalStudio, forced?: (typeof RIVAL_FRANCHISES)[number] | null): MarketOverride {
  if (studio.perfil === "terror-barato") {
    const own = RIVAL_FRANCHISES.filter((f) => f.studio === studio.nome);
    const fr = forced || (own.length && Math.random() < 0.5 ? pick(own) : null);
    const genreId = fr?.genre || weightedPick<string>([["horror", 4], ["terror", 3], ["slasher", 2], ["suspense", 1]]);
    const chapter = fr ? franchiseCount(st, fr.nome) + 1 : 1;
    const budget = Math.min(22e6, (fr ? rand(7e6, 18e6) : 3.5e6 + Math.pow(Math.random(), 1.5) * 13e6) * (1 + Math.max(0, chapter - 2) * 0.07));
    const sc = mixedScores(Math.random, genreId, rand(22, 76), rand(18, 58));
    const titleBase = fr ? franchiseTitleFor(st, fr) : uniqueMarketTitle(st, Math.random, genreId, studio.nome);
    return {
      studio: studio.nome, genreId,
      titulo: titleTaken(st, titleBase) ? uniqueMarketTitle(st, Math.random, genreId, studio.nome) : titleBase,
      budget, critics: sc.critics, audience: sc.audience,
      rating: Math.random() < 0.82 ? "R" : "PG-13",
      duration: pick(["90", "90", "105"]),
      franchise: fr?.nome,
      sequel: chapter > 1,
      // ~1 em 12 vira o "terror do ano" (estreia de US$ 40M+ com orçamento minúsculo).
      openingBudget: budget * rand(3.2, 5.4) * (chapter > 1 ? 1.2 : 1) * (Math.random() < 0.08 ? 2.2 : 1),
      marketing: rand(6e6, 16e6),
      audienceShift: rand(0, 7),
    };
  }
  // arthouse
  const genreId = weightedPick<string>([["horror", 5], ["terror", 2], ["drama", 2.2], ["suspense", 1.5]]);
  const breakout = Math.random() < 0.07;
  const budget = rand(2.5e6, 16e6);
  const sc = mixedScores(Math.random, genreId, rand(72, 97), rand(28, 70));
  const critics = Math.round(clamp(Math.max(sc.critics, rand(80, 98)), 0, 99));
  const horrorish = genreId === "horror" || genreId === "terror";
  return {
    studio: studio.nome, genreId,
    titulo: uniqueMarketTitle(st, Math.random, genreId, studio.nome),
    budget, critics, audience: sc.audience,
    rating: Math.random() < 0.9 ? "R" : "PG-13",
    duration: pick(["105", "120", "135", "150"]),
    openingBudget: budget * rand(1.0, 2.0) * (breakout ? 2.4 : 1),
    marketing: rand(3e6, 9e6),
    audienceShift: breakout ? rand(8, 14) : horrorish ? -rand(8, 20) : -rand(0, 8),
  };
}

/** Filme arrematado por um rival em leilão: entra na fila de estreias dele. */
export function marketFilmFromAuction(st: GameState, a: Auction, studio: string): MarketFilm {
  const f = makeMarketFilm(st, "upcoming", undefined, {
    studio, genreId: a.genreId, titulo: a.titulo, budget: Number(a.productionCost || 0) + Number(a.bid || 0),
    critics: a.critics || 65, audience: a.audience || 65, rating: a.rating, duration: a.duration,
  });
  return f;
}

function makeMarketFilm(st: GameState, kind: "upcoming" | "cinema", forcedFranchiseId?: string, ov?: MarketOverride): MarketFilm {
  const forcedFranchise = forcedFranchiseId ? RIVAL_FRANCHISES.find((f) => f.id === forcedFranchiseId) : null;
  const studio = ov ? (STUDIOS.find((s) => s.nome === ov.studio) || pickRivalStudio()) : forcedFranchise ? (STUDIOS.find((s) => s.nome === forcedFranchise.studio) || pickRivalStudio()) : pickRivalStudio();
  if (!ov && (studio.perfil === "terror-barato" || studio.perfil === "arthouse")) return makeMarketFilm(st, kind, undefined, profileOverride(st, studio, forcedFranchise));
  if (!ov && studio.perfil === "universo") {
    const U = RIVAL_UNIVERSES.find((u) => u.studio === studio.nome);
    if (U) return makeUniverseFilm(st, U, universeState(st, U), kind);
  }
  // Cada estúdio só toca as próprias franquias.
  const eligibleFranchises = RIVAL_FRANCHISES.filter((f) => f.studio === studio.nome);
  const useFranchise = Math.random() < (studio.tier === "gigante" ? 0.52 : studio.tier === "medio" ? 0.30 : 0.18) && eligibleFranchises.length > 0;
  const franchise = ov ? null : forcedFranchise || (useFranchise ? pick(eligibleFranchises) : null);
  const spec = franchise?.genre || pick(studio.especialidade);
  const genreObj = G.find((g) => g.id === (ov?.genreId || spec)) || pick([...G]);
  const craft = franchise ? rand(studio.tier === "gigante" ? 58 : 48, studio.tier === "gigante" ? 96 : 90) : rand(28, 94);
  const starPower = franchise ? rand(studio.tier === "gigante" ? 58 : 40, 94) : rand(30, 92);
  const scores = ov ? { ...mixedScores(Math.random, genreObj.id, craft, starPower), critics: ov.critics, audience: ov.audience } : mixedScores(Math.random, genreObj.id, craft, starPower);
  const budget = ov ? ov.budget :
    studio.tier === "gigante" ? rand(95e6, 250e6) : studio.tier === "medio" ? rand(28e6, 110e6) : rand(5e6, 28e6);
  const marketing = ov?.marketing ?? budget * rand(0.22, 0.55);
  // Terror custa bem menos para ser feito (e encarece com a franquia), mas o
  // potencial de bilheteria segue a escala "equivalente" de um filme comum.
  const rivalChapter = franchise ? 1 + [...st.marketFilms, ...(st.releasedFilms || [])].filter((f: any) => (f.franchise || "") === franchise.nome).length : 1;
  const costFactor = ov ? 1 : genreCostFactor(genreObj.id, rivalChapter);
  const tier = budgetTier(ov?.openingBudget ?? budget);
  const rating = ov?.rating || pick(RATINGS);
  const weeksAhead = kind === "upcoming" ? Math.floor(rand(2, 12)) : 0;
  let year = st.ano;
  let week = st.week + weeksAhead;
  while (week > 52) { week -= 52; year++; }
  if (ov?.at) { year = ov.at.year; week = ov.at.week; }
  else {
    const spaced = spacedMarketReleaseDate(st, studio.nome, year, week);
    year = spaced.year;
    week = spaced.week;
  }
  const releaseWeekForSeason = week;
  const inSeason = isInSeason(genreObj.id, releaseWeekForSeason, year);
  // Nota do público exibida no CinemaTrend — a mesma que define as pernas.
  const trendAudience = Math.round(clamp((st.genreTrends[genreObj.id] || 50) * 0.58 + (scores.critics + scores.audience) / 2 * 0.42 + rand(-2, 2) + (ov?.audienceShift || 0), 20, 98));
  const rivalCinema = cinemaLetter(trendAudience);
  const nextY = week >= 52 ? year + 1 : year, nextW = week >= 52 ? 1 : week + 1;
  const openingsAt = (y: number, w: number) => st.marketFilms.filter((f) => f.releaseYear === y && f.releaseWeek === w).map((f) => Number(f.openingUS || f.weeklyUS?.[0] || 0));
  const opening = computeOpening({
    cinemaScore: rivalCinema,
    rivalsSameWeek: openingsAt(year, week),
    rivalsNextWeek: openingsAt(nextY, nextW),
    production: ov?.openingBudget ?? budget,
    quality: (scores.critics + scores.audience) / 2,
    critics: scores.critics,
    audience: scores.audience,
    marketing,
    mktImpact: impactFromSpend(marketing),
    trendPct: st.genreTrends[genreObj.id] || 50,
    inSeason,
    decemberSeason: releaseWeekForSeason >= 49,
    sequel: ov ? !!ov.sequel : !!franchise && Math.random() < 0.38,
    eventMult: ov?.eventMult ?? 1,
    tier,
    genreId: genreObj.id,
    rating,
    // Rivais também amadurecem ao longo da simulação; isso mantém o mercado
    // competitivo sem fazer toda semana parecer uma disputa de recordes.
    studioMaturity: Math.min(1, 0.74 + Math.min(8, Math.max(0, st.ano - st.startYear)) * 0.032),
  });
  // Mesma compressão de estreias gigantes aplicada ao jogador.
  {
    const comp = compressOpening(opening.openingUS, true, marketEra(st));
    const ramp = rivalRamp(st);
    // Filmes-evento (equipes do universo) escapam em parte da compressão —
    // mas, nos primeiros anos, também crescem junto com o mercado.
    const us = (ov?.event ? comp + Math.max(0, opening.openingUS - comp) * ov.event * ramp : comp) * ramp;
    const k = opening.openingUS > 0 ? us / opening.openingUS : 1;
    opening.openingUS = us;
    opening.openingIntl *= k;
  }
  const franchiseTitle = franchise ? franchiseTitleFor(st, franchise) : uniqueMarketTitle(st, Math.random, genreObj.id, studio.nome);
  const title = ov ? ov.titulo : titleTaken(st, franchiseTitle) ? uniqueMarketTitle(st, Math.random, genreObj.id, studio.nome) : franchiseTitle;
  // Ao iniciar uma partida, os filmes que já estão "em cartaz" começam no
  // 1º fim de semana. As semanas seguintes só são acumuladas quando o jogador
  // avança o calendário.
  const weeksIn = 0;
  const weeklyUS: number[] = [];
  const weeklyIntl: number[] = [];
  const weeklyGlobal: number[] = [];
  let us = opening.openingUS;
  let intl = opening.openingIntl;
  for (let i = 0; i <= weeksIn; i++) {
    if (i > 0) { us *= 1 - opening.dropFactor; intl *= 1 - opening.dropFactor; }
    weeklyUS.push(us); weeklyIntl.push(intl); weeklyGlobal.push(us + intl);
  }
  const theatrical = weeklyGlobal.reduce((a, b) => a + b, 0);
  const theatricalUS = weeklyUS.reduce((a, b) => a + b, 0);
  const theatricalIntl = weeklyIntl.reduce((a, b) => a + b, 0);
  const quality = (scores.critics + scores.audience) / 2;
  return {
    id: "m" + Math.random().toString(36).slice(2, 9),
    titulo: title, title,
    studioNome: studio.nome,
    genreId: genreObj.id, genre: genreObj.nome,
    franchise: ov?.franchise || franchise?.nome || "Sem franquia",
    duration: ov?.duration || pick(DURATIONS), rating,
    filmBudget: budget * costFactor, marketing: marketing * costFactor,
    critics: scores.critics, audience: trendAudience,
    cinemaScore: rivalCinema, tomato: tomatoLabel(scores.critics),
    releaseYear: year, releaseWeek: week,
    stage: kind, weekInStage: weeksIn, cinemaWeeksTotal: CINEMA_WEEKS,
    dropFactor: opening.dropFactor, sleeper: opening.sleeper || undefined, hold: opening.hold || undefined, intlMult: opening.intlRatio, intlLegs: opening.intlLegs,
    weeklyUS, weeklyIntl, weeklyGlobal, theatrical, theatricalUS, theatricalIntl, theatricalGlobal: theatrical,
    previewUS: opening.openingUS * 0.18, previewIntl: opening.openingIntl * 0.18, previewGlobal: opening.openingUS * 0.18 + opening.openingIntl * 0.18,
    openingUS: opening.openingUS, openingGlobal: opening.openingUS + opening.openingIntl,
    releaseDate: releaseDate(year, week).toISOString(), lifetimeGross: theatrical, opening: opening.openingUS + opening.openingIntl,
    isPlayer: false, won: false,
    dirNome: "Equipe " + studio.nome, writerNome: "Roteiro " + studio.nome, castNames: ["Elenco " + studio.nome],
    vodRevenue: 0, blurayRevenue: 0, streamHistory: [], currentDeal: null,
  };
}

// ---------------------------------------------------------------------------
// Universos compartilhados de heróis (modelo MCU)
// ---------------------------------------------------------------------------

const absOf = (year: number, week: number) => year * 52 + week;
const fromAbs = (abs: number) => ({ year: Math.floor((abs - 1) / 52), week: ((abs - 1) % 52) + 1 });

function nextUniverseSlot(U: RivalUniverse, fromAbsWeek: number) {
  for (let a = fromAbsWeek; a < fromAbsWeek + 60; a++) if (U.slots.includes(fromAbs(a).week)) return a;
  return fromAbsWeek + 17;
}

function universeState(st: GameState, U: RivalUniverse): RivalUniverseState {
  st.rivalUniverses = st.rivalUniverses || {};
  let u = st.rivalUniverses[U.id];
  if (!u) {
    u = st.rivalUniverses[U.id] = { filmes: 0, equipes: 0, desdeEquipe: 0, fase: 1, hype: 1, heroi: {}, prox: nextUniverseSlot(U, absOf(st.ano, st.week) + 3) };
  }
  return u;
}

/** Monta o próximo filme do universo e avança o calendário/fase. */
function makeUniverseFilm(st: GameState, U: RivalUniverse, u: RivalUniverseState, kind: "upcoming" | "cinema", atAbs?: number): MarketFilm {
  // O primeiro filme de equipe precisa de mais heróis apresentados e só chega
  // depois de ~3 anos de partida (o universo vai sendo construído aos poucos).
  const yearsIn = st.ano - st.startYear + (st.week - 1) / 52;
  const isTeam = u.equipes === 0
    ? u.desdeEquipe >= U.equipeACada + 2 && yearsIn >= 3
    : u.desdeEquipe >= U.equipeACada;
  let titulo: string;
  let chapter = 1;
  let heroId = "";
  let rating = "PG-13";
  if (isTeam) {
    const n = u.equipes;
    titulo = n < U.equipe.titulos.length ? U.equipe.titulos[n] : `${U.equipe.nome} ${n + 1}`;
  } else {
    // Heróis entram aos poucos: cada fase apresenta novos nomes.
    const unlocked = U.herois.slice(0, Math.min(U.herois.length, 3 + u.fase * 2));
    let pool = unlocked.filter((h) => h.id !== u.ultimo && (u.heroi[h.id] || 0) < h.titulos.length);
    if (!pool.length) pool = U.herois.filter((h) => h.id !== u.ultimo);
    // Origens novas um pouco mais frequentes que continuações.
    const hero = weightedPick(pool.map((h) => [h, (u.heroi[h.id] || 0) === 0 ? 1.3 : 1] as [typeof h, number]));
    heroId = hero.id;
    chapter = (u.heroi[hero.id] || 0) + 1;
    titulo = chapter <= hero.titulos.length ? hero.titulos[chapter - 1] : `${hero.nome} ${chapter}`;
    rating = hero.rating || "PG-13";
  }
  for (let k = 2; titleTaken(st, titulo) && k < 20; k++) titulo = `${titulo.replace(/ \d+$/, "")} ${k}`;
  // Desgaste: depois de muitos filmes o universo passa a errar mais (fase 4 do MCU).
  const fatigue = Math.max(0, u.filmes - 10) * 0.022;
  const misfire = Math.random() < Math.min(0.45, (isTeam ? 0.05 : 0.12) + fatigue + Math.max(0, 1 - u.hype) * 0.3);
  const critics = Math.round(misfire ? rand(40, 66) : rand(isTeam ? 80 : 72, 96));
  const audience = Math.round(misfire ? rand(56, 76) : rand(isTeam ? 86 : 78, 97));
  const budget = isTeam ? rand(330e6, 400e6) : chapter === 1 ? rand(150e6, 200e6) : rand(185e6, 250e6);
  const eventMult = (isTeam ? 1.9 + Math.min(0.5, u.equipes * 0.16) : chapter === 1 ? 0.5 : 0.58 + Math.min(0.18, chapter * 0.05)) * u.hype;
  const now = absOf(st.ano, st.week);
  const when = fromAbs(atAbs ?? (kind === "cinema" ? now : Math.max(u.prox, now + 1)));
  const studio = STUDIOS.find((s) => s.nome === U.studio)!;
  const film = makeMarketFilm(st, kind, undefined, {
    studio: studio.nome, genreId: "super", titulo, budget, critics, audience, rating,
    duration: pick(isTeam ? ["150", "165", "180"] : ["120", "135", "135", "150"]),
    franchise: U.nome, eventMult, sequel: isTeam || chapter > 1, at: when, event: isTeam ? 0.62 : undefined, audienceShift: misfire ? -rand(6, 14) : 0,
    marketing: budget * rand(isTeam ? 0.45 : 0.35, isTeam ? 0.6 : 0.5),
  });
  u.filmes++;
  if (isTeam) {
    pushNews(st, { id: `univ-${U.id}-team-${u.equipes}`, cat: "estreias", studio: studio.nome, filmId: film.id, tone: "neutral", weight: 9,
      headline: `${studio.nome} marca "${titulo}" e promete fechar a Fase ${u.fase} do ${U.nome}`,
      body: `O evento reúne os heróis dos últimos filmes e estreia na semana ${when.week} de ${when.year}. Com orçamento perto de ${Math.round(budget / 1e6)} milhões, é o lançamento mais aguardado do calendário.` });
    u.equipes++;
    u.desdeEquipe = 0;
    u.fase++;
    u.ultimo = undefined;
  } else {
    u.heroi[heroId] = chapter;
    u.ultimo = heroId;
    u.desdeEquipe++;
  }
  u.prox = nextUniverseSlot(U, absOf(when.year, when.week) + 6);
  return film;
}

/** Mantém sempre o próximo filme de cada universo anunciado com antecedência. */
export function scheduleRivalUniverses(st: GameState) {
  const now = absOf(st.ano, st.week);
  for (const U of RIVAL_UNIVERSES) {
    const u = universeState(st, U);
    if (st.marketFilms.some((f) => f.franchise === U.nome && f.stage === "upcoming")) continue;
    if (u.prox < now + 2) u.prox = nextUniverseSlot(U, now + 2);
    if (u.prox - now > 14) continue;
    st.marketFilms.push(makeUniverseFilm(st, U, u, "upcoming"));
  }
}

/** A reação do público a cada estreia mexe na empolgação com o universo inteiro. */
function universeAfterOpening(st: GameState, f: MarketFilm) {
  const U = RIVAL_UNIVERSES.find((x) => x.nome === f.franchise);
  if (!U) return;
  const u = universeState(st, U);
  const g = String(f.cinemaScore || "B");
  const delta = g === "A+" ? 0.05 : g === "A" ? 0.025 : g === "A-" ? 0 : g === "B+" ? -0.03 : g === "B" ? -0.07 : g === "B-" ? -0.1 : g.startsWith("C") ? -0.14 : -0.2;
  const before = u.hype;
  // Desgaste natural depois de muitos filmes no mesmo universo.
  const wear = u.filmes > 12 ? 0.015 : 0;
  u.hype = clamp(u.hype + delta - wear, 0.55, 1.25);
  if (before >= 0.85 && u.hype < 0.85) {
    pushNews(st, { id: `univ-${U.id}-fatigue-${u.filmes}`, cat: "estreias", studio: U.studio, filmId: f.id, tone: "down", weight: 7,
      headline: `Cansaço de super-herói? "${f.titulo}" acende o alerta no ${U.nome}`,
      body: `A recepção morna (nota ${g} no CinemaTrend) derruba a empolgação com o universo. Analistas dizem que os próximos filmes precisam reconquistar o público.` });
  }
}

function rebalanceSameWeekendMarket(films: MarketFilm[], st: GameState) {
  const groups = new Map<string, MarketFilm[]>();
  films.forEach((f) => {
    const key = `${f.releaseYear}-${f.releaseWeek}`;
    const arr = groups.get(key) || [];
    arr.push(f);
    groups.set(key, arr);
  });
  const maturity = Math.min(1, 0.74 + Math.min(8, Math.max(0, st.ano - st.startYear)) * 0.032);
  groups.forEach((group) => {
    const sorted = group.slice().sort((a, b) => Number(b.openingUS || 0) - Number(a.openingUS || 0));
    sorted.forEach((f, rank) => {
      // O evento de um universo de heróis pode estrear acima do teto normal.
      if (rank === 0 && UNIVERSE_NAMES.has(f.franchise)) return;
      const cap = competitiveOpeningCap(rank, sorted.length, maturity);
      const current = Number(f.openingUS || f.weeklyUS?.[0] || 0);
      if (current > cap) rescaleOpeningSeries(f, cap);
    });
  });
}

export function seedMarket(st: GameState) {
  const films: MarketFilm[] = [];
  const usedTitles = new Set<string>([
    ...(st.marketFilms || []),
    ...(st.activeReleases || []),
    ...(st.scheduledReleases || []),
    ...(st.releasedFilms || []),
    ...(st.history || []),
  ].map((f: any) => String(f.titulo || f.title || "").trim().toLocaleLowerCase()).filter(Boolean));

  // Durante o seed os filmes ainda estão em um array local e, portanto, não
  // são vistos por titleTaken(). Registre cada título imediatamente para que
  // duas franquias/filmes gerados no mesmo lote nunca recebam o mesmo nome.
  const addSeedFilm = (film: MarketFilm) => {
    const original = String(film.titulo || film.title || "Filme").trim() || "Filme";
    let candidate = original;
    if (usedTitles.has(candidate.toLocaleLowerCase())) {
      candidate = film.franchise && film.franchise !== "Sem franquia"
        ? `${original} ${2 + Math.floor(Math.random() * 3)}`
        : pickGenreTitle(film.genreId, Math.random, (t) => usedTitles.has(t.toLocaleLowerCase()));
    }
    film.titulo = candidate;
    film.title = candidate;
    usedTitles.add(candidate.toLocaleLowerCase());
    films.push(film);
  };

  for (const U of RIVAL_UNIVERSES) {
    const u = universeState(st, U);
    addSeedFilm(makeUniverseFilm(st, U, u, "cinema", absOf(st.ano, st.week)));
    addSeedFilm(makeUniverseFilm(st, U, u, "upcoming", u.prox));
  }
  addSeedFilm(makeMarketFilm(st, "cinema", "aegis-vanguard"));
  addSeedFilm(makeMarketFilm(st, "upcoming", "nightfall-protocol"));
  addSeedFilm(makeMarketFilm(st, "cinema", "meridian-frontier"));
  addSeedFilm(makeMarketFilm(st, "cinema", Math.random() < 0.5 ? "static-night" : "the-cleansing"));
  addSeedFilm(makeMarketFilm(st, "upcoming", "hollowmask"));
  for (let i = films.length; i < 11; i++) addSeedFilm(makeMarketFilm(st, "cinema"));
  for (let i = films.length; i < 20; i++) addSeedFilm(makeMarketFilm(st, "upcoming"));
  rebalanceSameWeekendMarket(films, st);
  films.forEach((f) => {
    if (f.stage === "cinema") {
      creditBoxOffice(st, f.studioNome, f.theatricalUS || 0, f.theatricalIntl || 0, true);
    }
  });
  return films;
}

function pushChart(
  arr: GameState["vodCharts"],
  film: MarketFilm,
  platform: string,
  score: number,
) {
  arr.push({
    titulo: film.titulo,
    plataforma: platform,
    viewScore: clamp(score, 10, 100),
    semanas: 1,
    isPlayer: false,
    filmId: film.id,
    studioNome: film.studioNome,
  });
}

/**
 * Filme arquivado (fora de cartaz) ocupa menos espaço: valores semanais
 * arredondados em dólares inteiros e sem as séries diárias. O save fica
 * menor e cada semana do jogo serializa/clona bem menos dados.
 */
export function compactArchivedFilm<T extends Record<string, any>>(f: T): T {
  const out: Record<string, any> = { ...f };
  for (const k of ["weeklyUS", "weeklyIntl", "weeklyGlobal", "grossWeeks", "weeklyCinemaGross"]) {
    if (Array.isArray(out[k])) out[k] = out[k].map((v: number) => Math.round(Number(v) || 0));
  }
  delete out.weekdayUS; delete out.weekdayIntl; delete out.weekdayGlobal;
  return out as T;
}

export function processMarket(st: GameState) {
  st.marketFilms.forEach((f) => {
    if (f.stage === "upcoming") {
      if (f.releaseYear < st.ano || (f.releaseYear === st.ano && f.releaseWeek <= st.week)) {
        f.stage = "cinema";
        f.weekInStage = 0;
        if (!f.weeklyUS.length) {
          f.weeklyUS = [f.opening * 0.4];
          f.weeklyIntl = [f.opening * 0.6];
          f.weeklyGlobal = [f.opening];
          f.theatrical = f.opening;
          f.theatricalUS = f.weeklyUS[0];
          f.theatricalIntl = f.weeklyIntl[0];
        }
        const us = f.weeklyUS[0] || 0;
        const intl = f.weeklyIntl[0] || 0;
        creditBoxOffice(st, f.studioNome, us, intl, true);
        // Estúdios rivais também reagem na bolsa às próprias estreias (com
        // menos intensidade: são empresas maiores e diversificadas).
        rivalStockShock(st, f.studioNome, openingSurprise(us + intl, Number(f.filmBudget || 0) + Number(f.marketing || 0)) * 0.45);
        if (UNIVERSE_NAMES.has(f.franchise)) universeAfterOpening(st, f);
      }
    } else if (f.stage === "cinema") {
      if (f.weeklyUS.length < f.cinemaWeeksTotal) {
        const prevU = f.weeklyUS[f.weeklyUS.length - 1] || f.opening * 0.4;
        const prevI = f.weeklyIntl[f.weeklyIntl.length - 1] || f.opening * 0.6;
        if (f.dropFactor == null) {
          // Saves antigos: o fator do 2º fim de semana é calculado uma vez e fica
          // guardado no filme; a curva semana a semana sai de weeklyDrop().
          const baseDrop = clamp(0.40 - (f.critics / 100) * 0.075 - (f.audience / 100) * 0.065, 0.22, 0.48);
          const decemberSeason = (f.releaseWeek || 0) >= 49;
          f.dropFactor = secondWeekendBand(audienceDrivenDropFactor({
            baseDrop: decemberSeason && f.critics >= 80 && f.audience >= 80 ? Math.max(0.10, Math.min(0.19, baseDrop - 0.09)) : baseDrop,
            cinemaScore: f.cinemaScore,
            rating: f.rating,
            genreId: f.genreId,
            openingGlobal: f.weeklyGlobal[0] || f.opening,
            decemberSeason,
            spend: Number(f.filmBudget || 0) + Number(f.marketing || 0),
          }), f.cinemaScore, f.rating, f.genreId);
        }
        const weekend = f.weeklyUS.length + 1;
        const legs = f.intlLegs ?? defaultIntlLegs(f.genreId);
        const cumGlobal = Number(f.theatrical || 0) / saturationScale(st);
        let us = prevU * (1 - weeklyDrop({ secondWeekendDrop: f.dropFactor, weekend, region: "us", cumGlobal, sleeper: f.sleeper, hold: f.hold })) * rand(0.95, 1.04);
        let intl = prevI * (1 - weeklyDrop({ secondWeekendDrop: f.dropFactor, weekend, region: "intl", intlLegs: legs, cumGlobal, sleeper: f.sleeper, hold: f.hold })) * rand(0.95, 1.04);
        if (f.sleeper && weekend === 3 && us > prevU) {
          pushNews(st, { id: `sleeper-${f.id}`, cat: "estreias", studio: f.studioNome, filmId: f.id, tone: "up", weight: 8,
            headline: `Fenômeno: "${f.titulo}" sobe ${Math.round((us / prevU - 1) * 100)}% no terceiro fim de semana`,
            body: `Com nota ${f.cinemaScore} no CinemaTrend e crítica de ${f.critics}%, o filme da ${f.studioNome} ganha público a cada semana em vez de perder. Analistas já falam em um dos maiores sucessos do ano e em meses de cartaz.` });
        }
        {
          const maxR = maxIntlRatioFor(st);
          const room = (Number(f.theatricalUS || 0) + us) * maxR - Number(f.theatricalIntl || 0);
          if (intl > room) intl = Math.max(room, 0) + (intl - Math.max(room, 0)) * 0.25;
        }
        const remainingGlobal = Math.max(0, 3.5e9 - (f.theatrical || 0));
        const remainingUS = Math.max(0, 1.5e9 - (f.theatricalUS || 0));
        const nextGlobal = us + intl;
        const scale = Math.min(1, nextGlobal > remainingGlobal && nextGlobal > 0 ? remainingGlobal / nextGlobal : 1, us > remainingUS && us > 0 ? remainingUS / us : 1);
        us *= scale;
        intl *= scale;
        // Nunca deixe um fim de semana teatral terminar visualmente em US$ 0,0M.
        // A queda pode ficar muito agressiva em filmes mal recebidos e, depois de
        // algumas semanas, os valores ficavam tão pequenos que a interface os
        // arredondava para zero. Mantemos uma cauda mínima até o 12º fim de semana,
        // sem criar um piso artificial alto: 0,1% da abertura ou US$ 100 mil.
        const openingFloor = Math.max(100_000, Number(f.openingUS || f.weeklyUS[0] || 0) * 0.001);
        const floorUS = Math.min(openingFloor, Math.max(0, remainingUS));
        const floorGlobal = Math.min(openingFloor * (1 + Math.max(0.15, f.intlMult || 0.8)), Math.max(0, remainingGlobal));
        if (us < floorUS && floorUS > 0) {
          us = floorUS;
          intl = Math.max(intl, Math.max(50_000, floorGlobal - us));
        }
        if (us + intl > remainingGlobal && remainingGlobal > 0) {
          const finalScale = remainingGlobal / (us + intl);
          us *= finalScale;
          intl *= finalScale;
        }
        f.weeklyUS.push(us);
        f.weeklyIntl.push(intl);
        f.weeklyGlobal.push(us + intl);
        f.theatrical += us + intl;
        f.theatricalUS = (f.theatricalUS || 0) + us;
        f.theatricalIntl = (f.theatricalIntl || 0) + intl;
        f.theatricalGlobal = f.theatrical;
        f.lifetimeGross = f.theatrical;
        creditBoxOffice(st, f.studioNome, us, intl, true);
      } else {
        f.vodRevenue = vodFromTheatrical(f.theatrical, f.audience);
        f.blurayRevenue = blurayFromTheatrical(f.theatrical, f.audience);
        f.stage = "vod";
        f.weekInStage = 0;
        pushChart(st.vodCharts, f, pick(VOD_PLATFORMS).nome, f.audience * 0.7 + f.critics * 0.2 + rand(-4, 10));
      }
    } else if (f.stage === "vod") {
      f.weekInStage++;
      const pay = ((f.vodRevenue || 0) * 0.7) / 4;
      const books = st.studioBooks[f.studioNome];
      if (books) books.cash += pay;
      f.lifetimeGross = f.theatrical + (f.vodRevenue || 0) * (f.weekInStage / 4);
      if (f.weekInStage >= 4) {
        f.stage = "bluray";
        f.weekInStage = 0;
      }
    } else if (f.stage === "bluray") {
      f.weekInStage++;
      const pay = ((f.blurayRevenue || 0) * 0.8) / 4;
      const books = st.studioBooks[f.studioNome];
      if (books) books.cash += pay;
      if (f.weekInStage >= 4) {
        const platform = pick(PLATFORMS);
        const bid = autoStreamBid(f.theatrical, (f.critics + f.audience) / 2, platform.mult);
        f.streamHistory = f.streamHistory || [];
        f.streamHistory.push({ platform: platform.nome, weeks: 8, bid, weekInDeal: 0 });
        f.currentDeal = { platform: platform.nome, weeks: 8, bid, weekInDeal: 0 };
        if (books) books.cash += bid;
        f.lifetimeGross = f.theatrical + (f.vodRevenue || 0) + (f.blurayRevenue || 0) + bid;
        f.stage = "streaming";
        f.weekInStage = 0;
        pushChart(st.streamCharts, f, platform.nome, f.audience * 0.55 + f.critics * 0.3 + rand(-6, 12));
        st.platformCatalog[platform.nome] = st.platformCatalog[platform.nome] || [];
        st.platformCatalog[platform.nome].push({
          titulo: f.titulo,
          viewScore: clamp(f.audience * 0.6 + rand(-4, 10), 12, 99),
          semanas: 1,
          isPlayer: false,
          filmId: f.id,
          studioNome: f.studioNome,
        });
      }
    } else if (f.stage === "streaming") {
      const books = st.studioBooks[f.studioNome];
      f.weekInStage++;
      if (f.currentDeal) f.currentDeal.weekInDeal = (f.currentDeal.weekInDeal || 0) + 1;
      if (f.weekInStage >= 8) {
        const deals = f.streamHistory || [];
        if (deals.length < 2) {
          const nextPlatform = pick(PLATFORMS);
          const nextBid = autoStreamBid(f.theatrical, (f.critics + f.audience) / 2, nextPlatform.mult) * 0.82;
          f.streamHistory.push({ platform: nextPlatform.nome, weeks: 8, bid: nextBid, weekInDeal: 0 });
          f.currentDeal = { platform: nextPlatform.nome, weeks: 8, bid: nextBid, weekInDeal: 0 };
          if (books) books.cash += nextBid;
          f.lifetimeGross = f.theatrical + (f.vodRevenue || 0) + (f.blurayRevenue || 0) + f.streamHistory.reduce((sum: number, d: any) => sum + d.bid, 0);
          f.weekInStage = 0;
        } else {
          f.stage = "catalog";
        st.releasedFilms = st.releasedFilms || [];
        st.releasedFilms.push(compactArchivedFilm(marketAsHistory(f)));
        if (st.releasedFilms.length > 400) st.releasedFilms = st.releasedFilms.slice(-400);
        }
      }
    }
  });
  st.marketFilms = st.marketFilms.filter((f) => f.stage !== "catalog");
  scheduleRivalUniverses(st);
  const upcomingCount = st.marketFilms.filter((f) => f.stage === "upcoming").length;
  const cartaz = st.marketFilms.filter((f) => f.stage === "cinema").length;
  if (upcomingCount < 8 && Math.random() < 0.7) st.marketFilms.push(makeMarketFilm(st, "upcoming"));
  if (cartaz < 8 && Math.random() < 0.45) {
    const fresh = makeMarketFilm(st, "cinema");
    const sameWeekend = st.marketFilms.filter((f) => f.releaseYear === fresh.releaseYear && f.releaseWeek === fresh.releaseWeek);
    rebalanceSameWeekendMarket([...sameWeekend, fresh], st);
    st.marketFilms.push(fresh);
  }
}

const platformSeed = seededRand(0xc1e0fa);
export const PLATFORMS = [
  "Universal Crest+",
  "Paramount Meridian",
  "Aurelia Stream",
  "Zenith Premiere",
  "CrownPlay",
  "Meridian Watch",
  "Silverline+",
  "Northstar Cinema",
  "Solstice Prime",
  "Obsidian Max",
].map((n) => ({
  nome: n,
  mult: 0.85 + platformSeed() * 0.4,
  subs: Math.round(28 + platformSeed() * 232),
  profit: Math.round(45e6 + platformSeed() * 575e6),
}));

const vodSeed = seededRand(0xb0d5e7);
export const VOD_PLATFORMS = ["BuyReel", "CineShop", "FlickMarket", "FirstRun VOD", "PrimeScreen Rentals"].map((n) => ({
  nome: n,
  mult: 0.85 + vodSeed() * 0.35,
}));
