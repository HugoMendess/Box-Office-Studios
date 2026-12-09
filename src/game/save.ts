import { recordsNeedReseed, seedRecords } from "./news";
import { SAVE_KEY, SAVE_VERSION } from "./constants";
import { industryBaseline, initStudioBooks } from "./studios";
import { CINEMA_WEEKS, competitiveOpeningCap, rescaleOpeningSeries, runWeeks } from "./boxoffice";
import { genPerson } from "./people";
import { refreshScriptMarket } from "./engine";
import { compactArchivedFilm } from "./market";
import { computedRankIdx } from "./progression";
import { initPlayerStock, initRivalStocks } from "./stocks";
import { checkMilestones, initCareer } from "./career";
import { stateToTxt, txtToState } from "./txtdb";
import type { GameState } from "./types";

function normalizeDuration(value: unknown) {
  const raw = String(value ?? "120").trim();
  const legacy = raw.match(/^(\d+)h(?:([0-5]\d))?$/i);
  if (legacy) return String(Math.max(40, Math.min(300, Number(legacy[1]) * 60 + Number(legacy[2] || 0))));
  const n = Number(raw);
  return String(Math.max(40, Math.min(300, Number.isFinite(n) && n > 0 ? n : 120)));
}

function normalizeFilm<T extends { id?: string; title?: string; titulo?: string; duration?: string }>(f: T, prefix: string) {
  const title = f.title || f.titulo || "Sem título";
  return {
    ...f,
    id: f.id || prefix + Math.random().toString(36).slice(2, 9),
    title,
    titulo: f.titulo || title,
    duration: normalizeDuration(f.duration),
  };
}

function repairDuplicateFilmTitles(s: GameState) {
  // Um mesmo filme aparece em mais de uma coleção (por exemplo, activeReleases
  // e releasedFilms). Por isso deduplicamos por ID antes de verificar nomes.
  const collections: any[][] = [
    s.productions || [],
    s.scheduledReleases || [],
    s.activeReleases || [],
    s.marketFilms || [],
    s.history || [],
    s.releasedFilms || [],
  ];
  const byId = new Map<string, any>();
  collections.flat().forEach((f: any) => {
    const id = String(f.id || '');
    if (id && !byId.has(id)) byId.set(id, f);
  });

  // Preserva o título do jogador sempre que houver conflito; o rival recebe
  // uma variação. Assim saves antigos também deixam de exibir nomes iguais.
  const records = Array.from(byId.values()).sort((a: any, b: any) => Number(!!a.isPlayer) - Number(!!b.isPlayer));
  const used = new Set<string>();
  records.forEach((f: any) => {
    const original = String(f.titulo || f.title || 'Sem título').trim() || 'Sem título';
    let candidate = original;
    let n = 0;
    while (used.has(candidate.toLocaleLowerCase())) {
      n++;
      candidate = `${original}: Edição ${n + 1}`;
    }
    f.titulo = candidate;
    f.title = candidate;
    used.add(candidate.toLocaleLowerCase());
  });
}

/**
 * Saves antigos: franquias criadas a partir de um filme único se chamavam
 * "Título Saga". Agora a franquia leva o nome do primeiro filme.
 */
function renameLegacySagas(s: GameState) {
  const all: any[] = [...(s.history || []), ...(s.releasedFilms || []), ...(s.activeReleases || []), ...(s.scheduledReleases || []), ...(s.productions || [])];
  const names = new Set(all.map((f) => String(f.franchise || "")).filter((n) => n.endsWith(" Saga")));
  names.forEach((name) => {
    const base = name.slice(0, -" Saga".length).trim();
    const isPlayerSaga = all.some((f) => (f.titulo || f.title) === base && f.franchise === name);
    if (!isPlayerSaga) return;
    all.forEach((f) => { if (f.franchise === name) f.franchise = base; });
    if (s.newProd?.franchise === name) s.newProd.franchise = base;
  });
}

function rebalanceSavedRivalOpenings(s: GameState) {
  const films: any[] = [
    ...(s.marketFilms || []),
    ...(s.releasedFilms || []).filter((f: any) => !f.isPlayer),
  ];
  const groups = new Map<string, any[]>();
  films.forEach((f) => {
    const y = Number(f.releaseYear || f.ano || s.startYear);
    const w = Number(f.releaseWeek || f.week || 1);
    const key = `${y}-${w}`;
    const arr = groups.get(key) || [];
    arr.push(f);
    groups.set(key, arr);
  });
  const maturity = Math.min(1, 0.74 + Math.min(8, Math.max(0, s.ano - s.startYear)) * 0.032);
  groups.forEach((group) => {
    const sorted = group.slice().sort((a, b) => Number(b.openingUS || b.weeklyUS?.[0] || 0) - Number(a.openingUS || a.weeklyUS?.[0] || 0));
    sorted.forEach((f, rank) => {
      const current = Number(f.openingUS || f.weeklyUS?.[0] || 0);
      const cap = competitiveOpeningCap(rank, sorted.length, maturity);
      if (current > cap && Array.isArray(f.weeklyUS) && f.weeklyUS.length) rescaleOpeningSeries(f, cap);
    });
  });
}

function backfillBoxOfficeRecords(s: GameState) {
  const films = Array.from(new Map([...(s.history || []), ...(s.releasedFilms || [])].map((f: any) => [f.id, f])).values());
  const metric = (f:any, key:string) => key === "openingUS" ? Number(f.openingUS || f.weeklyUS?.[0] || 0) : key === "openingGlobal" ? Number(f.openingGlobal || f.opening || f.weeklyGlobal?.[0] || 0) : key === "us" ? Number(f.theatricalUS || 0) : key === "intl" ? Number(f.theatricalIntl || 0) : Number(f.theatricalGlobal || f.theatrical || 0);
  const defs: [string,string][] = [["openingUS","Maior estreia nos EUA"],["openingGlobal","Maior estreia global"],["us","Maior bilheteria nos EUA"],["intl","Maior bilheteria internacional"],["global","Maior bilheteria global"]];
  films.forEach((film:any) => {
    if (film.boxOfficeRecords?.length) return;
    const fy = Number(film.releaseYear || film.ano || s.startYear);
    const fw = Number(film.releaseWeek || film.week || 1);
    film.boxOfficeRecords = defs.map(([key, category]) => {
      const eligible = films.filter((x:any) => { const y=Number(x.releaseYear || x.ano || s.startYear); const w=Number(x.releaseWeek || x.week || 1); return y < fy || (y === fy && w <= fw); });
      const sorted = eligible.slice().sort((a:any,b:any) => metric(b,key)-metric(a,key));
      const rank = sorted.findIndex((x:any) => x.id === film.id)+1;
      return rank > 0 && rank <= 10 ? { category, rank, year: fy } : null;
    }).filter(Boolean);
  });
}

export function hydrateState(s: GameState): GameState {
  if (!s.startYear) s.startYear = s.ano && s.ano > 1900 ? s.ano : new Date().getFullYear();
  s.startYear = Math.max(1970, Math.min(2100, Number(s.startYear) || 1970));
  const minimumIndustryYear = s.startYear;
  if (!s.ano || s.ano < s.startYear) s.ano = s.startYear;
  const normalizeHistoricalYear = (year: number | undefined) => {
    if (!year || year < 1900) return s.startYear;
    return Math.max(s.startYear, Math.min(s.ano, year));
  };
  const normalizeScheduledYear = (year: number | undefined) => {
    if (!year || year < 1900) return s.ano;
    return Math.max(s.startYear, Math.min(2100, year));
  };
  s.genreTrends = s.genreTrends || {};
  // Migração de saves antigos: preserva a distribuição existente, mas garante
  // que o mercado tenha sempre um gênero líder em 100%. A evolução passa a ser
  // feita por ciclos longos no engine, em vez de ficar presa ao valor inicial.
  const trendIds = [
    "super", "acao", "ficcao", "animacao", "aventura", "fantasia", "comedia", "terror",
    "thriller", "romance", "holiday", "drama", "suspense", "crime", "horror", "musical",
    "slasher", "monstro", "biografico", "western", "documentario",
  ];
  trendIds.forEach((id) => {
    const n = Number(s.genreTrends[id]);
    s.genreTrends[id] = Number.isFinite(n) ? Math.max(35, Math.min(100, n)) : 60;
  });
  const trendLeader = trendIds.reduce((best, id) => (s.genreTrends[id] > s.genreTrends[best] ? id : best), trendIds[0]);
  s.genreTrends[trendLeader] = 100;

  s.people = s.people || { elenco: [], diretores: [], roteiristas: [] };
  (['elenco','diretores','roteiristas'] as const).forEach((role) => {
    s.people[role] = s.people[role] || [];
    if (role === "elenco") {
      for (const genero of ["M", "F"] as const) {
        let activeGender = s.people.elenco.filter((p) => p.status === "ativo" && p.genero === genero).length;
        while (activeGender < 300) {
          s.people.elenco.push(genPerson("elenco", genero));
          activeGender++;
        }
      }
    } else {
      let active = s.people[role].filter((p) => p.status === "ativo").length;
      while (active < 300) { s.people[role].push(genPerson(role, Math.random() < 0.5 ? "M" : "F")); active++; }
    }
  });
  (["elenco", "diretores", "roteiristas"] as const).forEach((role) => s.people[role].forEach((p) => { p.fama = Math.round(Number(p.fama) || 0); }));
  s.newProd = {
    ...(s.newProd || {}),
    tipoFilme: s.newProd?.tipoFilme || "",
    roteiroEstilo: s.newProd?.roteiroEstilo || "rags-to-riches",
    genre: s.newProd?.genre || "",
    modo: s.newProd?.modo || "cinema",
    title: s.newProd?.title || "",
    duration: s.newProd?.duration || "120",
    rating: s.newProd?.rating || "PG-13",
    franchise: s.newProd?.franchise || "Sem franquia",
    customFranchise: s.newProd?.customFranchise || "",
    filmBudget: s.newProd?.filmBudget || 0,
    marketing: s.newProd?.marketing || 0,
    marketingSelections: s.newProd?.marketingSelections || [],
  };
  s.scheduledReleases = s.scheduledReleases || [];
  s.history = (s.history || []).map((f) => ({ ...normalizeFilm(f, "f"), releaseYear: normalizeHistoricalYear(f.releaseYear) || s.ano, previewUS: f.previewUS || 0, previewIntl: f.previewIntl || 0, previewGlobal: f.previewGlobal || 0 }));
  s.activeReleases = (s.activeReleases || []).map((f) => {
    const clean: any = { ...normalizeFilm(f, "r"), releaseYear: normalizeHistoricalYear(f.releaseYear) || s.ano, previewUS: f.previewUS || 0, previewIntl: f.previewIntl || 0, previewGlobal: f.previewGlobal || 0, cinemaWeeksTotal: f.runAdjust ? runWeeks(f.cinemaWeeksTotal) : CINEMA_WEEKS };
    const oldDone = Number(f.streamingWeeksDone || 0);
    clean.streamingWeeksNeeded = 16;
    clean.streamingWeeksDone = Math.min(16, oldDone);
    if (clean.currentDeal) clean.currentDeal = { ...clean.currentDeal, weeks: Math.max(8, Number(clean.currentDeal.weeks || 0)), weekInDeal: Math.min(8, Number(clean.currentDeal.weekInDeal || 0)) };
    if (Array.isArray(clean.streamHistory)) clean.streamHistory = clean.streamHistory.map((d: any) => ({ ...d, weeks: Math.max(8, Number(d.weeks || 0)) }));
    return clean;
  });
  s.scheduledReleases = s.scheduledReleases.map((f) => {
    const clean: any = { ...normalizeFilm(f, "r"), releaseYear: normalizeScheduledYear(f.releaseYear) || s.ano };
    // Scheduled films cannot have theatrical revenue yet. Remove stale fields from older saves.
    ["weeklyUS","weeklyIntl","weeklyGlobal","theatrical","theatricalUS","theatricalIntl","theatricalGlobal","openingUS","openingGlobal","previewUS","previewIntl","previewGlobal","vodRevenue","blurayRevenue","streamHistory"].forEach((k) => delete clean[k]);
    clean.stage = "scheduled";
    return clean;
  });
  s.productions = (s.productions || []).map((p) => ({
    ...p,
    id: p.id || "p" + Math.random().toString(36).slice(2, 9),
    title: p.title || p.titulo || "Sem título",
    titulo: p.titulo || p.title || "Sem título",
    duration: normalizeDuration(p.duration),
    rating: p.rating || "PG-13",
    franchise: p.franchise || "Sem franquia",
    customFranchise: p.customFranchise || "",
    marketing: p.marketing || 0,
    marketingSelections: p.marketingSelections || [],
    tipoFilme: p.tipoFilme || "",
    roteiroEstilo: p.roteiroEstilo || "rags-to-riches",
    releaseDateSelected: p.releaseDateSelected ?? p.stage === "scheduled",
    // Filmes comprados prontos em saves antigos: a compra já saiu do caixa.
    cashSpent: p.acquiredReady && !Number(p.cashSpent) ? Number(p.acquisitionProdCost || 0) + Number(p.acquisitionCost || 0) + Number(p.marketing || 0) : Math.max(0, Number(p.cashSpent) || 0),
  }));
  s.marketFilms = (s.marketFilms || []).map((f) => ({ ...f, cinemaWeeksTotal: (f as { runAdjust?: string }).runAdjust ? runWeeks(f.cinemaWeeksTotal) : CINEMA_WEEKS, releaseYear: f.releaseYear && f.releaseYear >= s.startYear ? Math.min(f.releaseYear, s.ano) : s.startYear, releaseWeek: f.releaseYear && f.releaseYear > s.ano ? 1 : (f.releaseWeek || 1) }));
  s.releasedFilms = (s.releasedFilms || []).map((f) => compactArchivedFilm({ ...normalizeFilm(f, "rf"), releaseYear: normalizeHistoricalYear(f.releaseYear) || s.startYear, ano: normalizeHistoricalYear(f.ano) || s.startYear }));
  repairDuplicateFilmTitles(s);
  renameLegacySagas(s);
  rebalanceSavedRivalOpenings(s);
  backfillBoxOfficeRecords(s);
  s.nowPlayingTab = s.nowPlayingTab || "cartaz";
  s.awardsHistory = s.awardsHistory || [];
  s.newsQueue = s.newsQueue || [];
  s.activeFlash = s.activeFlash || null;
  s.milestonesHit = s.milestonesHit || [];
  s.yearBoxOfficeUS = s.yearBoxOfficeUS || 0;
  s.yearBoxOfficeGlobal = s.yearBoxOfficeGlobal || 0;
  const baseline = industryBaseline();
  s.lastYearBoxOfficeUS = s.lastYearBoxOfficeUS || baseline.us;
  s.lastYearBoxOfficeGlobal = s.lastYearBoxOfficeGlobal || baseline.global;
  s.yearEndReport = s.yearEndReport || null;
  if (!s.studioBooks || !Object.keys(s.studioBooks).length) {
    s.studioBooks = initStudioBooks(s.studio || "Meu Estúdio", s.icon || "🎬", s.money || 0);
  }
  Object.values(s.studioBooks).forEach((b) => {
    if (b.nome !== s.studio) { b.lifetimeUS = 0; b.lifetimeGlobal = 0; b.yearUS = 0; b.yearGlobal = 0; }
  });
  // Sistemas novos (instalações, mercado de roteiros, ranking do FDS, gráficos).
  s.facilities = s.facilities && typeof s.facilities === "object" ? s.facilities : {};
  s.cashHistory = Array.isArray(s.cashHistory) && s.cashHistory.length ? s.cashHistory.slice(-52) : [s.money || 0];
  s.lastWeekend = s.lastWeekend || null;
  if (!Array.isArray(s.scriptMarket) || !s.scriptMarket.length) {
    s.scriptMarket = [];
    refreshScriptMarket(s, 6);
  }
  if (!s.view || s.view === "retire" || s.view === "reset") s.view = "hq";
  // Progressão: saves antigos recebem o rank que já merecem, sem tela de promoção.
  if (typeof s.rankIdx !== "number") s.rankIdx = computedRankIdx(s);
  s.pendingPromotion = s.pendingPromotion ?? null;
  s.construction = s.construction ?? null;
  // Bolsa: saves antigos abrem capital no momento em que são carregados.
  if (!s.stock) s.stock = initPlayerStock(s);
  if (!s.stockMarket) s.stockMarket = initRivalStocks();
  // Estúdios rivais adicionados depois do save ser criado entram no mercado agora.
  {
    const freshBooks = initStudioBooks(s.studio || "Meu Estúdio", s.icon || "🎬", s.money || 0);
    const freshStocks = initRivalStocks();
    for (const k of Object.keys(freshStocks)) {
      if (!s.studioBooks[k] && freshBooks[k]) s.studioBooks[k] = freshBooks[k];
      if (!s.stockMarket[k]) s.stockMarket[k] = freshStocks[k];
    }
  }
  // Carreira: saves antigos recebem o XP dos marcos já conquistados, em silêncio.
  if (!s.career) { s.career = initCareer(); checkMilestones(s, true); }
  s.newsFeed = Array.isArray(s.newsFeed) ? s.newsFeed : [];
  s.newsFlags = Array.isArray(s.newsFlags) ? s.newsFlags : [];
  if (recordsNeedReseed(s.records)) s.records = seedRecords(s);
  // Leilões do formato antigo (sem custo de produção) são substituídos pelos novos.
  s.auctions = (s.auctions || []).filter((x: any) => Number(x.productionCost) > 0);
  s.pendingTracking = Array.isArray(s.pendingTracking) ? s.pendingTracking : [];
  s.newsToasts = Array.isArray(s.newsToasts) ? s.newsToasts.slice(-4) : [];
  s.viewingNews = null;
  s.viewingFilm = null;
  s.viewingPerson = null;
  s.navHistory = s.navHistory || [];
  s.viewingFranchise = null;
  s.viewingStudio = null;
  s.viewingRelease = null;
  s.boxOfficeModal = null;
  s.weekReports = [];
  s.toast = null;
  s.confirm = null;
  s.version = SAVE_VERSION;
  return s;
}

export function loadSave(): GameState | null {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw =
      localStorage.getItem(SAVE_KEY) ||
      localStorage.getItem("bos_save_react_v2") ||
      localStorage.getItem("bos_save_react_v1");
    if (!raw) return null;
    const parsed = txtToState(raw) || (JSON.parse(raw) as GameState);
    return hydrateState(parsed);
  } catch {
    return null;
  }
}

/** Grava o save e devolve o texto serializado (para reaproveitar no IndexedDB). */
export function persistSave(state: GameState | null): string | undefined {
  try {
    if (typeof localStorage === "undefined") return;
    if (state) { const txt = stateToTxt(state); localStorage.setItem(SAVE_KEY, txt); return txt; }
    else {
      localStorage.removeItem(SAVE_KEY);
      localStorage.removeItem("bos_save_react_v2");
      localStorage.removeItem("bos_save_react_v1");
    }
  } catch {
    /* quota / private mode */
  }
}
