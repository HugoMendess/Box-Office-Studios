import { blurayFromTheatrical, competitiveOpeningCap, computeOpening, studioCut, vodFromTheatrical } from "./boxoffice";
import { BASE_GENRE_TRENDS, EVENTS, G, GENRE_TREND_PROFILES, PRESTIGE, RIVAL_STUDIOS, RIVAL_TITLES, STORY_STYLES, STUDIOS, TIERS } from "./constants";
import { localeForLanguage, loadUISettings } from "./ui";
import { runYearAwards } from "./awards";
import {
  budgetTier,
  cinemaLetter,
  clamp,
  feeTotal,
  calculateFilmBudgetFromParts,
  grossRevenueFormula,
  filmBudgetTotal,
  filmTitle,
  franchiseName,
  genreById,
  getPerson,
  marketingImpact,
  marketingTotal,
  pick,
  productionBudget,
  rand,
  tomatoLabel,
  zoneOf,
  releaseDate,
  realisticTheatricalCeiling,
  weeksBetween,
} from "./helpers";
import { PLATFORMS, VOD_PLATFORMS, mixedScores, processMarket, seedMarket } from "./market";
import { ageUpPeople, initPeople } from "./people";
import {
  creditBoxOffice,
  industryBaseline,
  initStudioBooks,
  resetYearBooks,
  syncPlayerBooks,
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
    view: "form",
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
    version: 5,
  };
  st.marketFilms = seedMarket(st);
  return st;
}

export function affinBonus(p: Person, genreId: string) {
  return ((p.affin[genreId] ?? 50) - 50) / 50 * 15;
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
  const critics = Math.round(clamp(criticsBase + rand(-3, 3), 18, 98));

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
  let audienceBase = trend * 0.62 + fanAppeal * 0.20 + quality * 0.10 + styleTrend * 0.08;

  // A recepção popular tende a ficar um pouco acima da crítica em filmes
  // comerciais. Grandes franquias e gêneros de evento também têm um apelo
  // específico junto ao público: quem compra o ingresso já está buscando
  // espetáculo, personagens conhecidos e continuidade. Isso deve elevar a
  // satisfação média sem transformar automaticamente todo blockbuster em A+.
  const audienceBias = rand(2, 6);
  audienceBase += audienceBias;

  const hasFranchise = !!p.franchiseId || (!!p.franchise && !["Sem franquia", "Nova franquia"].includes(p.franchise));
  const eventGenre = ["acao", "super", "fantasia", "animacao"].includes(p.genre);
  if (eventGenre) {
    if (trend >= 90) audienceBase += 3;
    else if (trend >= 80) audienceBase += 2;
    if (quality >= 90) audienceBase += 3;
    else if (quality >= 82) audienceBase += 2;
  }
  if (hasFranchise) {
    audienceBase += 3;
    if (p.sequel) audienceBase += 2;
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
  if ((p.genre === "terror" || p.genre === "horror") && audience >= 97 && Math.random() >= 0.012) {
    audience = 96;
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
    if (c._p) c._p.fama = clamp(c._p.fama + delta * (c.role === "protagonista" ? 1 : 0.6), 3, 99);
  });
  if (dir) dir.fama = clamp(dir.fama + delta * 0.8, 3, 99);
  if (writer) writer.fama = clamp(writer.fama + delta * 0.6, 3, 99);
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

function processAuctions(st: GameState) {
  if (st.auctions.length < 4 && Math.random() < 0.3) {
    const studio = pick(STUDIOS.filter((s) => s.tier === "indie"));
    const genreObj = pick([...G]);
    const critics = Math.round(rand(55, 88));
    const audience = Math.round(clamp((st.genreTrends[genreObj.id] || 60) * 0.62 + rand(45, 88) * 0.38, 35, 92));
    st.auctions.push({
      id: "a" + Math.random().toString(36).slice(2, 8),
      studioNome: studio.nome,
      titulo: pick(RIVAL_TITLES),
      genreId: genreObj.id,
      weeksLeft: 3,
      bid: Math.round(rand(4e6, 16e6)),
      bidder: null,
      duration: pick(["95", "105", "110", "120", "130"]),
      rating: pick(["G", "PG", "PG-13", "R"]),
      critics, audience, cinemaScore: cinemaLetter(audience), tomato: tomatoLabel(critics),
    });
  }
  st.auctions.forEach((a) => {
    a.weeksLeft--;
    if (Math.random() < 0.45) {
      const rivalStudio = pick(STUDIOS.filter((s) => s.tier !== "indie"));
      a.bid += Math.round(rand(1e6, 4e6));
      a.bidder = rivalStudio.nome;
    }
  });
  const done = st.auctions.filter((a) => a.weeksLeft <= 0);
  done.forEach((a) => {
    if (a.bidder !== "você" || st.money < a.bid) return;
    st.money -= a.bid;
    const id = "p" + Math.random().toString(36).slice(2, 9);
    st.productions.push({
      id, title: a.titulo, titulo: a.titulo, duration: a.duration || "110", rating: a.rating || "PG-13", franchise: "Sem franquia", customFranchise: "",
      tipoFilme: a.genreId, roteiroEstilo: "rags-to-riches", genre: a.genreId, modo: "cinema", stage: "ready", weekInStage: 0, writer: null, dir: null, cast: [],
      filmBudget: 0, marketing: 0, marketingSelections: [], producao: 0, acquisitionCost: a.bid, acquiredReady: true, sequel: false, platform: PLATFORMS[0].nome,
      releaseYear: st.ano, releaseWeek: st.week + 1, releaseDateSelected: false, reviews: { critics: a.critics || 70, audience: a.audience || 70, cinema: a.cinemaScore || "B+", tomato: a.tomato || "🍅 Maduro" },
      totalCost: a.bid, quality: ((a.critics || 70) + (a.audience || 70)) / 2, dirName: "—", writerName: "—", castNames: [],
    });
    toast(st, `Leilão vencido: ${a.titulo} está pronto para distribuição.`, "ok");
  });
  st.auctions = st.auctions.filter((a) => a.weeksLeft > 0);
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

function findSequelSource(st: GameState, sequelOfId?: string, franchise?: string) {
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
  ].filter((f: any) => (f.franchise || "") === franchise).sort((a: any, b: any) => {
    const ay = Number(a.releaseYear || a.ano || 0);
    const by = Number(b.releaseYear || b.ano || 0);
    const aw = Number(a.releaseWeek || a.week || 0);
    const bw = Number(b.releaseWeek || b.week || 0);
    return by * 100 + bw - (ay * 100 + aw);
  })[0] || null;
}

function sequelDemandMultiplier(source: any, sequel: boolean) {
  if (!sequel || !source) return 1;
  const audience = Number(source.audience || 0);
  const critics = Number(source.critics || 0);
  const originalGross = Number(source.theatricalGlobal || source.theatrical || source.lifetimeGross || 0);
  const originalCost = Number(source.cost || source.filmBudget || source.productionBudget || 0);
  const hit = source.status === "hit" || (originalCost > 0 && originalGross >= originalCost * 1.35);
  if (audience < 60 || (critics > 0 && critics < 55)) return 0.82;
  if (audience < 72) return 0.94;
  if (hit && audience >= 88 && critics >= 82) return 1.28;
  if (hit && audience >= 80) return 1.18;
  if (audience >= 82) return 1.10;
  return 1.04;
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

function activateScheduledReleases(st: GameState) {
  const due = st.scheduledReleases.filter(
    (r) => r.releaseYear < st.ano || (r.releaseYear === st.ano && r.releaseWeek <= st.week),
  );
  due.forEach((p) => {
    const genre = genreById(p.genre);
    const reviews = p.reviews || makeReviews(p, st);
    if (p.modo === "streaming") {
      const platform = PLATFORMS.find((pl) => pl.nome === p.platform) || PLATFORMS[0];
      const licensing = clamp(5e6 + (p.producao * 0.08 + (p.quality || reviews.critics) * 220000) * platform.mult * rand(0.9, 1.1), 5e6, 40e6);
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
        phases: [{ n: "Licenciamento (" + platform.nome + ")", v: licensing }],
        grossWeeks: [licensing],
        streamHistory: [{ platform: platform.nome, weeks: 1, bid: licensing }],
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
      st.lastResult = result;
      st.productions = st.productions.filter((x) => x.id !== p.id);
      st.filme++;
      st.money += licensing;
      return;
    }
    const productionValue = p.acquiredReady ? Math.max(8e6, p.acquisitionCost || 8e6) : Math.max(8e6, p.producao || productionBudget(p));
    const tier = budgetTier(productionValue);
    const info = TIERS[tier];
    const quality = clamp(p.quality || (reviews.critics + reviews.audience) / 2, 0, 100);
    const zone = zoneOf(p.releaseWeek);
    const ev = EVENTS.find((x) => x.id === st.event);
    const eventMult = 1 + (ev?.fx.grossBonus || 0) - (ev?.fx.grossPenalty || 0);
    const sequelSource = findSequelSource(st, p.sequelOfId, franchiseName(p));
    const sequelLift = sequelDemandMultiplier(sequelSource, !!p.sequel);
    let opening = computeOpening({
      production: productionValue,
      quality,
      critics: reviews.critics,
      audience: reviews.audience,
      marketing: p.marketing || 0,
      mktImpact: marketingImpact(p),
      trendPct: st.genreTrends[p.genre] || 50,
      inSeason: zone.fav.includes(p.genre),
      sequel: p.sequel,
      eventMult,
      tier,
      genreId: p.genre,
      rating: p.rating,
      // Christmas is the final month of the game's 52-week calendar (weeks 49–52).
      // Pass the actual December window to the opening and word-of-mouth model.
      decemberSeason: zone.nome === "Natal",
      studioMaturity: Math.min(1, 0.62 + Math.min(8, Math.max(0, st.ano - st.startYear)) * 0.0475 + st.rep * 0.0015),
    });
    if (sequelLift !== 1) {
      opening = {
        ...opening,
        openingUS: opening.openingUS * sequelLift,
        openingIntl: opening.openingIntl * sequelLift,
      };
    }
    // Competição de calendário: vários filmes fortes na mesma data dividem o
    // público. O ajuste é aplicado antes do crédito financeiro, evitando que
    // quatro lançamentos do mesmo fim de semana abram artificialmente acima
    // de US$100M nos primeiros anos.
    const sameWeekend = [
      ...st.activeReleases.filter((r) => r.releaseYear === p.releaseYear && r.releaseWeek === p.releaseWeek),
      ...st.marketFilms.filter((f) => f.releaseYear === p.releaseYear && f.releaseWeek === p.releaseWeek),
    ];
    const sequelCompetition = sequelCompetitionMultiplier(sameWeekend, !!p.sequel);
    if (sequelCompetition !== 1) {
      opening = { ...opening, openingUS: opening.openingUS * sequelCompetition, openingIntl: opening.openingIntl * sequelCompetition };
    }
    const projectedOpenings = sameWeekend.map((f: any) => Number(f.openingUS || f.weeklyUS?.[0] || 0));
    const rank = 1 + projectedOpenings.filter((v) => v > opening.openingUS).length;
    const marketSize = sameWeekend.length + 1;
    const maturity = Math.min(1, 0.62 + Math.min(8, Math.max(0, st.ano - st.startYear)) * 0.0475 + st.rep * 0.0015);
    const competitionCap = competitiveOpeningCap(rank - 1, marketSize, maturity);
    if (opening.openingUS > competitionCap) {
      const ratio = competitionCap / opening.openingUS;
      opening = { ...opening, openingUS: competitionCap, openingIntl: opening.openingIntl * ratio };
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
      cinemaWeeksTotal: 12,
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
      intlMult: opening.intlRatio,
      quality,
      critics: reviews.critics,
      audience: reviews.audience,
      cinemaScore: reviews.cinema,
      studioRevenueTotal: cut,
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
    };
    st.money += cut;
    creditBoxOffice(st, st.studio, opening.openingUS, opening.openingIntl, false);
    st.activeReleases.push(release);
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
      if (p.weekInStage >= 4) p.stage = p.dir ? (p.cast.some((c) => c.role === "protagonista") && p.cast.some((c) => c.role === "coadjuvante") ? "filming" : "cast") : "director";
    } else if (p.stage === "director" && p.dir) {
      p.stage = p.cast.some((c) => c.role === "protagonista") && p.cast.some((c) => c.role === "coadjuvante") ? "filming" : "cast";
      if (p.stage === "filming") p.weekInStage = 0;
    } else if (p.stage === "cast" && p.dir && p.cast.some((c) => c.role === "protagonista") && p.cast.some((c) => c.role === "coadjuvante")) {
      p.stage = "filming";
      p.weekInStage = 0;
    } else if (p.stage === "filming") {
      if (!hasRequiredCrew(p)) {
        repairProductionStage(p);
        return;
      }
      p.weekInStage = (p.weekInStage || 0) + 1;
      if (p.weekInStage >= 10) {
        p.stage = "ready";
        p.reviews = makeReviews(p, st);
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
        let us = prevU * (1 - r.dropFactor) * rand(0.92, 1.06);
        let intl = us * r.intlMult;
        let global = us + intl;
        // Não aplicar teto rígido por semana: isso zerava artificialmente a
        // bilheteria quando o acumulado encostava no limite estimado, causando
        // quedas de 95–99% mesmo em blockbusters com boa recepção. A sustentação
        // agora é determinada pelo dropFactor (boca a boca) ao longo da janela.
        // A exibição normal dura 12 fins de semana e cada um deles precisa ter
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
        creditBoxOffice(st, st.studio, us, intl, false);
        st.weekReports.push({ week: st.week, ano: st.ano, us, intl, global });
      } else {
        r.vodRevenue = vodFromTheatrical(r.theatrical, r.audience);
        r.blurayRevenue = blurayFromTheatrical(r.theatrical, r.audience);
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
      const pay = (r.blurayRevenue * 0.6) / r.blurayWeeksTotal;
      st.money += pay;
      r.studioRevenueTotal += pay;
      if (r.weekInStage >= r.blurayWeeksTotal) {
        r.streamingWeeksNeeded = 16;
        r.offers = generateOffers(r);
        r.stage = "negotiate";
        r.weekInStage = 0;
      }
    } else if (r.stage === "streaming" && r.currentDeal) {
      r.weekInStage++;
      r.currentDeal.weekInDeal = (r.currentDeal.weekInDeal || 0) + 1;
      r.streamingWeeksDone++;
      if (r.streamingWeeksDone >= r.streamingWeeksNeeded) {
        finalizeRelease(st, r);
        r.finished = true;
      } else if ((r.currentDeal.weekInDeal || 0) >= r.currentDeal.weeks) {
        r.offers = generateOffers(r);
        r.stage = "negotiate";
        r.currentDeal = null;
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
    phases: [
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

export function extendRelease(st: GameState, id: string) {
  const r = st.activeReleases.find((x) => x.id === id);
  if (!r || r.stage !== "cinema" || r.extWeeks >= 3 || r.cinemaWeeksTotal >= 12) return;
  const cost = 5e6 + r.extWeeks * 1e6;
  if (cost > st.money) {
    toast(st, "Dinheiro insuficiente para estender a exibição.");
    return;
  }
  st.money -= cost;
  r.extWeeks++;
  r.cinemaWeeksTotal = Math.min(12, r.cinemaWeeksTotal + 1);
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

export function contractCost(st: GameState, p: Person) {
  const c = st.contracts[p.id];
  return c && c.remaining > 0 ? c.cache : personCostSafe(p);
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
  return profit >= cost * 0.75 ? 1.20 : 1.10;
}

export function chooseContract(st: GameState, p: Person, type: number) {
  const existing = st.contracts[p.id];
  if (existing && existing.remaining > 0) {
    existing.remaining--;
    const cache = existing.cache * recentSuccessBonus(st, p);
    if (existing.remaining <= 0) delete st.contracts[p.id];
    return cache;
  }
  const base = personCostSafe(p) * recentSuccessBonus(st, p);
  if (type === 3) { st.contracts[p.id] = { cache: base + 2e6, remaining: 2, type: 3 }; return base + 2e6; }
  if (type === 6) { st.contracts[p.id] = { cache: base + 5e6, remaining: 5, type: 6 }; return base + 5e6; }
  return base;
}

export function recostProduction(prod: Production) {
  prod.marketing = marketingTotal(prod);
  if (prod.acquiredReady) {
    prod.filmBudget = prod.acquisitionCost || 0;
    prod.producao = 0;
    return;
  }
  prod.filmBudget = calculateFilmBudgetFromParts(prod);
  prod.producao = productionBudget(prod);
}

export function scheduleRelease(st: GameState, prod: Production) {
  if (prod.stage !== "ready") return;
  if (!hasRequiredCrew(prod)) {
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
  const baseProduction = prod.acquiredReady ? (prod.acquisitionCost || 0) : prod.producao;
  const tier = budgetTier(Math.max(8e6, baseProduction));
  const info = TIERS[tier];
  const total = (prod.acquiredReady ? (prod.acquisitionCost || 0) : filmBudgetTotal(prod)) + marketingTotal(prod);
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

export function advanceWeek(st: GameState, n = 1) {
  st.weekReports = [];
  for (let i = 0; i < n; i++) {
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
    processMarket(st);
    if (Math.random() < 0.3) st.event = pick(EVENTS).id;
    PLATFORMS.forEach((p) => {
      p.mult = clamp(p.mult + rand(-0.04, 0.04), 0.7, 1.4);
    });
    st.rivals.forEach((r) => {
      r.total += rand(1e6, 4e6) * (1 + st.rep / 180);
    });
  }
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
