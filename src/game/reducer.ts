import { PLATFORMS } from "./market";
import { creditBoxOffice } from "./studios";
import { TIERS } from "./constants";
import {
  acceptDeal,
  advanceWeek,
  buyScript,
  sequelTeam,
  reunionTeam,
  crossoverTeam,
  franchiseNameForSource,
  talentLocked,
  upgradeFacility,
  makeReviews,
  testScreeningCost,
  reshootCost,
  reshootWeeksRange,
  premiereAtFestival,
  merchOffers,
  extendedCutOffer,
  FESTIVALS,
  rereleaseCost,
  chooseContract,
  contractCost,
  extendRelease,
  fresh,
  recostProduction,
  scheduleRelease,
  acquiredBudget,
  toast,
} from "./engine";
import { AWARDS_CAMPAIGNS } from "./awards";
import { calculateFilmBudgetFromParts, filmTitle, fmt, gameDateLabel, getPerson, isPersonBusy, marketingTotal, weeksBetween } from "./helpers";
import { hydrateState } from "./save";
import { buybackShares, issueShares, playerStockShock } from "./stocks";
import { pushNews } from "./news";
import { playerBid, playerBuyNow } from "./auctions";
import { MARKETING_UNLOCK, STUDIO_RANKS, famousRankNeeded, rankIdx } from "./progression";
import { MARKETING_OPTIONS } from "./constants";
import type { CastRole, GameAction, GameState, RoleKey } from "./types";
import { loadUISettings } from "./ui";

import { pickGenreTitle } from "./titles";

const UNTITLED: Record<string, string> = { "pt-BR": "Sem título", en: "Untitled", es: "Sin título" };

/** Fecha o contrato da pessoa aberta no seletor. Retorna true se contratou (ou avançou para o papel). */
function hireFromPicker(st: GameState, ctype: number): boolean {
  const prod = st.productions.find((x) => x.id === st.managingProduction);
  if (!prod || !st.picker) return false;
  const p = getPerson(st, st.picker.role, st.picker.detail || "");
  if (!p) { toast(st, "Pessoa não encontrada."); return false; }
  if (prod.writer?.id === p.id || prod.dir?.id === p.id || prod.cast.some((c) => c.id === p.id)) { toast(st, `${p.nome} já está neste filme.`); return false; }
  if (isPersonBusy(st, p.id)) { toast(st, "Essa pessoa já está contratada e filmando outro projeto."); return false; }
  if (talentLocked(st, p.fama)) { toast(st, `${p.nome} (fama ${p.fama}) só trabalha com estúdios de rank ${STUDIO_RANKS[famousRankNeeded(p.fama)].nome} ou maior.`); return false; }
  const existing = st.contracts[p.id];
  const base = contractCost(st, p);
  const cache = existing?.remaining ? base : ctype === 3 ? base + 2e6 : ctype === 6 ? base + 5e6 : base;
  if (st.money < cache) { toast(st, `Dinheiro insuficiente. Você precisa de ${fmt(cache)} para contratar ${p.nome}.`); return false; }
  if (st.picker.role === "elenco") {
    if (prod.cast.length >= 10) { toast(st, "O elenco já está completo (10 pessoas)."); return false; }
    // Para elenco, o contrato só é efetivado quando o papel é definido.
    st.picker.pendingCache = cache;
    st.picker.pendingContractType = ctype;
    st.picker.roleChoice = true;
    if (st.picker.castRole) return hireCastRole(st, st.picker.castRole);
    return true;
  }
  const committedCache = chooseContract(st, p, ctype);
  st.money -= committedCache;
  prod.cashSpent = Math.max(0, (prod.cashSpent || 0) + committedCache);
  if (st.picker.role === "roteiristas") {
    prod.writer = { id: p.id, cache: committedCache };
    prod.stage = "writing";
    prod.weekInStage = 0;
  } else if (st.picker.role === "diretores") {
    prod.dir = { id: p.id, cache: committedCache };
    prod.stage = "cast";
  }
  recostProduction(prod);
  toast(st, `${p.nome} contratado por ${fmt(committedCache)}.`, "ok");
  st.picker = null;
  return true;
}

function hireCastRole(st: GameState, role: CastRole): boolean {
  const prod = st.productions.find((x) => x.id === st.managingProduction);
  if (!prod || !st.picker?.detail) return false;
  const p = getPerson(st, "elenco", st.picker.detail);
  if (!p) return false;
  const cache = st.picker.pendingCache || contractCost(st, p);
  if (st.money < cache) { toast(st, `Dinheiro insuficiente. Você precisa de ${fmt(cache)} para contratar ${p.nome}.`); return false; }
  const committedCache = chooseContract(st, p, Number(st.picker.pendingContractType || 1));
  st.money -= committedCache;
  prod.cashSpent = Math.max(0, (prod.cashSpent || 0) + committedCache);
  prod.cast.push({ id: p.id, cache: committedCache, role });
  recostProduction(prod);
  const lbl = role === "protagonista" ? "protagonista" : role === "coadjuvante" ? "coadjuvante" : "elenco de apoio";
  toast(st, `${p.nome} entra como ${lbl} por ${fmt(committedCache)}.`, "ok");
  st.picker = null;
  return true;
}

const SHALLOW_ACTIONS = new Set<string>([
  "SET_VIEW", "TOGGLE_CAL", "VIEW_FILM", "VIEW_PERSON", "NAV_BACK", "CLOSE_FILM", "VIEW_FRANCHISE", "CLOSE_FRANCHISE",
  "VIEW_STUDIO", "CLOSE_STUDIO", "NEXT_RESULT", "VIEW_RELEASE", "CLOSE_RELEASE", "SET_CHARTS_TAB", "SET_NOWPLAYING_TAB",
  "VIEW_PLATFORM", "CLOSE_PLATFORM", "SET_STUDIO_TAB", "CLEAR_TOAST", "CLEAR_BOXMODAL", "SET_BOXOFFICE_CONTEXT",
  "SET_LIST_CONTEXT", "CLEAR_FLASH", "CLEAR_TRACKING", "CLEAR_LEVELUP", "CLEAR_PROMOTION", "CLEAR_YEAREND",
  "OPEN_PICKER", "CLOSE_PICKER", "PICKER_PAGE", "AWARDS_NEXT", "END_CONTINUE", "ASK_CONFIRM", "CANCEL_CONFIRM",
  "MANAGE_PRODUCTION", "CLOSE_PRODUCTION_MANAGE", "VIEW_NEWS", "CLOSE_NEWS", "CLEAR_NEWS_TOAST",
]);

/**
 * Arquivos que só crescem (filmes fora de cartaz, notícias, prêmios): a lista
 * é copiada, mas os itens antigos são compartilhados. Depois de alguns anos
 * eles somam a maior parte do save, e clonar tudo a cada ação deixava o jogo
 * cada vez mais lento.
 */
const ARCHIVE_KEYS = ["releasedFilms", "newsFeed", "awardsHistory"] as const;
function cloneGame(state: GameState): GameState {
  const rest: Record<string, unknown> = { ...state };
  ARCHIVE_KEYS.forEach((k) => { delete rest[k]; });
  const copy = structuredClone(rest) as unknown as GameState;
  const src = state as unknown as Record<string, unknown>;
  const dst = copy as unknown as Record<string, unknown>;
  ARCHIVE_KEYS.forEach((k) => {
    const v = src[k];
    if (v !== undefined) dst[k] = Array.isArray(v) ? [...v] : v;
  });
  return copy;
}

export function reducer(state: GameState | null, action: GameAction): GameState | null {
  if (action.type === "START") {
    const freshState = fresh(String(action.name || ""), String(action.icon || "🎬"), Number(action.budget || 500e6), Number(action.startYear || new Date().getFullYear()));
    freshState.viewingPerson = null;
    freshState.navHistory = [];
    return freshState;
  }
  if (action.type === "RESET") return null;
  if (action.type === "IMPORT_STATE") {
    return hydrateState(action.state as GameState);
  }
  if (state === null) return state;

  const pushNav = (st: GameState) => {
    st.navHistory = [...(st.navHistory || []), {
      view: st.view, viewingFilm: st.viewingFilm, viewingFranchise: st.viewingFranchise,
      viewingStudio: st.viewingStudio, viewingPlatform: st.viewingPlatform, viewingPerson: st.viewingPerson || null,
    }].slice(-20);
  };

  // Canais de marketing premium são liberados conforme o estúdio cresce.
  if (action.type === "TOGGLE_MARKETING") {
    const need = MARKETING_UNLOCK[String(action.id)] ?? 0;
    const target = state.productions.find((x) => x.id === state.managingProduction) || state.scheduledReleases.find((x) => x.id === state.viewingFilm);
    const already = (target?.marketingSelections || []).includes(String(action.id));
    if (!already && rankIdx(state) < need) {
      const next = { ...state, toast: null };
      const m = MARKETING_OPTIONS.find((x) => x.id === action.id);
      toast(next, `${m?.nome || "Esse canal"} é liberado quando o estúdio chegar a ${STUDIO_RANKS[need].nome}.`);
      return next;
    }
  }

  // Ações de alta frequência não precisam clonar pessoas, mercado, histórico e
  // demais estruturas do jogo. Clonar o GameState inteiro a cada tecla/clique
  // era uma das principais fontes do atraso percebido na tela de produção.
  if (action.type === "SET_PROD_TEXT") {
    const id = state.managingProduction;
    if (!id) return { ...state, toast: null };
    const field = String(action.field);
    const value = String(action.value ?? "");
    return {
      ...state,
      toast: null,
      productions: state.productions.map((prod) => {
        if (prod.id !== id) return prod;
        const next = { ...prod, [field]: value };
        if (field === "title") next.titulo = value;
        return next;
      }),
    };
  }

  if (action.type === "TOGGLE_MARKETING") {
    const idProd = state.managingProduction;
    const id = String(action.id);

    if (idProd) {
      const prod = state.productions.find((x) => x.id === idProd);
      if (!prod) return { ...state, toast: null };
      const current = prod.marketingSelections || [];
      const has = current.includes(id);
      const nextSelections = has ? current.filter((x) => x !== id) : [...current, id];
      const before = marketingTotal(prod);
      const after = marketingTotal({ marketingSelections: nextSelections, customMarketing: prod.customMarketing });
      const delta = after - before;
      if (delta > 0 && state.money < delta) {
        const next = { ...state, toast: null };
        toast(next, "Dinheiro insuficiente para esta ação de marketing.");
        return next;
      }
      const nextProd = { ...prod, marketingSelections: nextSelections, cashSpent: Math.max(0, (prod.cashSpent || 0) + delta) };
      recostProduction(nextProd);
      const next = {
        ...state,
        money: state.money - delta,
        toast: null,
        productions: state.productions.map((x) => (x.id === idProd ? nextProd : x)),
      };
      toast(next, delta > 0 ? `Marketing reservado: ${fmt(delta)}.` : `Marketing removido: ${fmt(Math.abs(delta))} devolvidos.`, "ok");
      return next;
    }

    const scheduledId = state.viewingFilm;
    if (!scheduledId) return { ...state, toast: null };
    const scheduled = state.scheduledReleases.find((x) => x.id === scheduledId);
    if (!scheduled || scheduled.stage !== "scheduled") return { ...state, toast: null };

    const before = marketingTotal(scheduled);
    const current = scheduled.marketingSelections || [];
    const has = current.includes(id);
    const nextSelections = has ? current.filter((x) => x !== id) : [...current, id];
    const after = marketingTotal({ marketingSelections: nextSelections, customMarketing: scheduled.customMarketing });
    const delta = after - before;
    if (delta > 0 && state.money < delta) {
      const next = { ...state, toast: null };
      toast(next, "Dinheiro insuficiente para esta ação de marketing.");
      return next;
    }

    const nextScheduled = {
      ...scheduled,
      marketingSelections: nextSelections,
      marketing: after,
      totalCost: Math.max(0, (scheduled.totalCost || 0) + delta),
      cashSpent: Math.max(0, (scheduled.cashSpent || 0) + delta),
    };
    const next = {
      ...state,
      money: state.money - delta,
      toast: null,
      scheduledReleases: state.scheduledReleases.map((x) => (x.id === scheduledId ? nextScheduled : x)),
    };
    toast(next, delta > 0 ? `Marketing adicionado: ${fmt(delta)}.` : `Marketing removido: ${fmt(Math.abs(delta))} devolvidos.`, "ok");
    return next;
  }

  // Verba livre de mídia (qualquer valor de US$ 0 a 400M).
  if (action.type === "SET_MARKETING_BUDGET") {
    const value = Math.max(0, Math.min(400e6, Math.round((Number(action.value) || 0) / 1e5) * 1e5));
    const prod = state.productions.find((x) => x.id === state.managingProduction);
    const sched = !prod ? state.scheduledReleases.find((x) => x.id === state.viewingFilm && x.stage === "scheduled") : undefined;
    const target = prod || sched;
    if (!target) return { ...state, toast: null };
    const before = marketingTotal(target);
    const after = marketingTotal({ ...target, customMarketing: value });
    const delta = after - before;
    if (delta === 0) return { ...state, toast: null };
    if (delta > 0 && state.money < delta) {
      const next = { ...state, toast: null };
      toast(next, `Dinheiro insuficiente: faltam ${fmt(delta - state.money)} para essa verba.`);
      return next;
    }
    const next = { ...state, money: state.money - delta, toast: null };
    if (prod) {
      const nextProd = { ...prod, customMarketing: value, cashSpent: Math.max(0, (prod.cashSpent || 0) + delta) };
      recostProduction(nextProd);
      next.productions = state.productions.map((x) => (x.id === prod.id ? nextProd : x));
    } else if (sched) {
      const nextSched = { ...sched, customMarketing: value, marketing: after, totalCost: Math.max(0, (sched.totalCost || 0) + delta), cashSpent: Math.max(0, (sched.cashSpent || 0) + delta) };
      next.scheduledReleases = state.scheduledReleases.map((x) => (x.id === sched.id ? nextSched : x));
    }
    toast(next, delta > 0 ? `Verba de mídia: +${fmt(delta)} reservados.` : `Verba de mídia reduzida: ${fmt(Math.abs(delta))} devolvidos.`, "ok");
    return next;
  }

  if (action.type === "SET_PROD_NUM") {
    const idProd = state.managingProduction;
    if (!idProd) return { ...state, toast: null };
    if (action.field === "filmBudget" || action.field === "marketing") {
      const next = { ...state, toast: null };
      toast(next, "O orçamento é calculado automaticamente pelos cachês e pelo marketing.");
      return next;
    }
    return {
      ...state,
      toast: null,
      productions: state.productions.map((prod) => {
        if (prod.id !== idProd) return prod;
        const next = { ...prod, [String(action.field)]: Math.max(0, Number(action.value) || 0) };
        recostProduction(next);
        return next;
      }),
    };
  }

  if (action.type === "SET_PROD_FRANCHISE" || action.type === "SET_PROD_CUSTOM_FRANCHISE") {
    const idProd = state.managingProduction;
    if (!idProd) return { ...state, toast: null };
    return {
      ...state,
      toast: null,
      productions: state.productions.map((prod) => {
        if (prod.id !== idProd) return prod;
        const next = { ...prod };
        // Trocar de opção desfaz uma sequência/reunião escolhida no seletor.
        if (action.type === "SET_PROD_FRANCHISE" && next.stage === "setup") {
          if (next.sequelOfId) { next.sequelOfId = undefined; next.sequel = false; }
          if (String(action.value) !== "Nova franquia") next.crossover = undefined;
        }
        if (action.type === "SET_PROD_CUSTOM_FRANCHISE") {
          next.franchise = "Nova franquia";
          next.customFranchise = String(action.value ?? "");
        } else {
          const value = String(action.value);
          if (value === "Sem franquia" || value === "Nova franquia") {
            next.franchise = value;
            if (value === "Sem franquia") next.customFranchise = "";
          } else if (next.franchise === "Nova franquia") {
            next.customFranchise = value;
          } else {
            next.franchise = value;
            next.customFranchise = "";
          }
        }
        return next;
      }),
    };
  }

  if (action.type === "SET_PROD_CROSSOVER") {
    const idProd = state.managingProduction;
    if (!idProd) return state;
    const names = (Array.isArray(action.names) ? action.names : []).map(String).slice(0, 6);
    return {
      ...state,
      toast: null,
      productions: state.productions.map((prod) => {
        if (prod.id !== idProd || prod.stage !== "setup") return prod;
        const next = { ...prod, crossover: names.length ? names : undefined, sequelOfId: undefined, sequel: false };
        if (next.franchise !== "Nova franquia") { next.franchise = "Nova franquia"; next.customFranchise = next.customFranchise || ""; }
        return next;
      }),
    };
  }

  if (action.type === "SET_NEWPROD_FIELD" || action.type === "SET_NEWPROD_GENRE") {
    const nextNewProd = { ...state.newProd };
    if (action.type === "SET_NEWPROD_GENRE") nextNewProd.genre = String(action.genre);
    else (nextNewProd as Record<string, unknown>)[String(action.field)] = action.value;
    return { ...state, toast: null, newProd: nextNewProd };
  }

  if (action.type === "PICKER_Q" || action.type === "PICKER_GTAB" || action.type === "PICKER_FILTER") {
    if (!state.picker) return { ...state, toast: null };
    const picker = { ...state.picker };
    if (action.type === "PICKER_Q") { picker.q = String(action.q); picker.page = 0; }
    else if (action.type === "PICKER_GTAB") { picker.gtab = String(action.gtab); picker.page = 0; }
    else {
      if (action.field === "ageMin") picker.ageMin = Math.max(18, Math.min(80, Number(action.value) || 18));
      if (action.field === "ageMax") picker.ageMax = Math.max(18, Math.min(80, Number(action.value) || 80));
      if (action.field === "genre") picker.genre = String(action.value);
      picker.page = 0;
    }
    return { ...state, toast: null, picker };
  }

  // Ações de navegação/interface só trocam campos do topo do estado: uma cópia
  // rasa basta. Clonar o jogo inteiro a cada toque deixava o celular lento.
  const st = (SHALLOW_ACTIONS.has(action.type)
    ? {
        ...state,
        navHistory: state.navHistory ? [...state.navHistory] : state.navHistory,
        newsQueue: state.newsQueue ? [...state.newsQueue] : state.newsQueue,
        pendingTracking: state.pendingTracking ? [...state.pendingTracking] : state.pendingTracking,
        newsToasts: state.newsToasts ? [...state.newsToasts] : state.newsToasts,
        picker: state.picker ? { ...state.picker } : state.picker,
        career: state.career ? { ...state.career } : state.career,
      }
    : cloneGame(state)) as GameState;
  st.toast = null;
  switch (action.type) {
    case "CLEAR_TOAST":
      st.toast = null;
      break;
    case "CLEAR_BOXMODAL":
      st.boxOfficeModal = null;
      break;
    case "SET_BOXOFFICE_CONTEXT":
      if (action.year != null) st.boxOfficeSelectedYear = Number(action.year);
      if (action.week != null) st.boxOfficeSelectedWeek = Number(action.week);
      if (action.ranking != null) st.boxOfficeRanking = String(action.ranking);
      break;
    case "SET_LIST_CONTEXT": {
      const prev = st.listSearchContext || {};
      const next = { ...prev };
      if (action.tomatoesTab === "all" || action.tomatoesTab === "mine") next.tomatoesTab = action.tomatoesTab;
      if (action.tomatoesQuery != null) next.tomatoesQuery = String(action.tomatoesQuery);
      if (action.crowdQuery != null) next.crowdQuery = String(action.crowdQuery);
      st.listSearchContext = next;
      break;
    }
    case "CLEAR_FLASH":
      st.activeFlash = st.newsQueue.length ? st.newsQueue.shift() || null : null;
      break;
    case "ISSUE_SHARES":
      issueShares(st, Math.max(0.01, Math.min(0.2, Number(action.pct) || 0.05)));
      break;
    case "BUYBACK_SHARES":
      buybackShares(st, Math.max(0.01, Math.min(0.2, Number(action.pct) || 0.05)));
      break;
    case "CLEAR_TRACKING":
      st.pendingTracking = (st.pendingTracking || []).slice(1);
      break;
    case "VIEW_NEWS":
      st.viewingNews = String(action.id);
      st.newsToasts = (st.newsToasts || []).filter((x) => x !== action.id);
      break;
    case "CLOSE_NEWS":
      st.viewingNews = null;
      break;
    case "CLEAR_NEWS_TOAST":
      st.newsToasts = action.id ? (st.newsToasts || []).filter((x) => x !== action.id) : [];
      break;
    case "CLEAR_LEVELUP":
      if (st.career) st.career.pendingLevelUp = null;
      break;
    case "CLEAR_PROMOTION":
      st.pendingPromotion = null;
      break;
    case "CLEAR_YEAREND":
      st.yearEndReport = null;
      break;
    case "SET_VIEW": {
      const view = String(action.view);
      if (view === "retire") {
        st.ended = true;
        st.lastResult = null;
        st.showAwards = false;
        st.view = "form";
        break;
      }
      if (st.viewingFilm || st.viewingFranchise || st.viewingStudio || st.viewingPlatform || st.viewingPerson) pushNav(st);
      st.view = view;
      st.picker = null;
      st.showAwards = false;
      st.viewingFilm = null;
      st.viewingFranchise = null;
      st.viewingStudio = null;
      st.viewingPlatform = null;
      st.viewingPerson = null;
      st.viewingRelease = null;
      break;
    }
    case "ADV_WEEK":
      if (st.bankrupt) break;
      advanceWeek(st, Number(action.n || 1));
      break;
    case "TOGGLE_CAL":
      st.showCalendar = Boolean(action.open);
      break;
    case "SET_NEWPROD_MODE":
      st.newProd.modo = action.modo === "streaming" ? "streaming" : "cinema";
      break;
    case "SET_NEWPROD_GENRE":
      st.newProd.genre = String(action.genre);
      break;
    case "SET_NEWPROD_FIELD":
      (st.newProd as Record<string, unknown>)[String(action.field)] = action.value;
      break;
    case "START_PROD": {
      const id = "p" + Math.random().toString(36).slice(2, 9);
      const lang = loadUISettings().language;
      const title = st.newProd.title || (lang === "pt-BR" || !lang
        ? pickGenreTitle(st.newProd.genre || "drama", Math.random, (t) => [...st.productions, ...st.scheduledReleases, ...st.history].some((x) => (x.titulo || x.title) === t))
        : UNTITLED[lang]) || "Sem título";
      st.productions.push({
        id,
        title,
        titulo: title,
        duration: st.newProd.duration,
        rating: st.newProd.rating,
        franchise: st.newProd.franchise,
        customFranchise: st.newProd.customFranchise,
        tipoFilme: st.newProd.tipoFilme,
        roteiroEstilo: st.newProd.roteiroEstilo,
        genre: st.newProd.genre,
        modo: st.newProd.modo,
        stage: "setup",
        weekInStage: 0,
        writer: null,
        dir: null,
        cast: [],
        filmBudget: 0,
        marketing: 0,
        marketingSelections: [],
        cashSpent: 0,
        producao: 0,
        sequel: false,
        platform: PLATFORMS[0].nome,
        releaseYear: st.ano,
        releaseWeek: st.week + 1,
        releaseDateSelected: false,
        reviews: null,
      });
      st.managingProduction = id;
      st.newProd = {
        ...st.newProd,
        title: "",
        tipoFilme: "",
        roteiroEstilo: "rags-to-riches",
        genre: "",
        franchise: "Sem franquia",
        customFranchise: "",
        filmBudget: 0,
        marketing: 0,
        marketingSelections: [],
      };
      break;
    }
    case "MANAGE_PRODUCTION":
      st.managingProduction = String(action.id);
      st.viewingFilm = null;
      break;
    case "CLOSE_PRODUCTION_MANAGE":
      st.managingProduction = null;
      break;
    case "CANCEL_PROD": {
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      // Filme comprado em leilão: a compra não é reembolsável, só o marketing volta.
      const refund = Math.max(0, (prod?.cashSpent || 0) - (prod?.acquiredReady ? acquiredBudget(prod) : 0));
      if (refund) st.money += refund;
      st.productions = st.productions.filter((x) => x.id !== st.managingProduction);
      st.managingProduction = null;
      toast(st, refund ? `Produção cancelada. ${fmt(refund)} devolvidos ao caixa.` : "Produção cancelada.", "ok");
      break;
    }
    case "OPEN_PICKER": {
      // Já abre focado no gênero do filme, com os recomendados primeiro.
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      const castRole = action.castRole ? (String(action.castRole) as CastRole) : undefined;
      st.picker = { role: action.role as RoleKey, gtab: "todos", q: "", detail: null, ageMin: 18, ageMax: 80, genre: prod?.genre || "todos", page: 0, castRole, sort: "rec", onlyAvail: false };
      break;
    }
    case "QUICK_HIRE": {
      // Contratação direta (sugestões e botão "Contratar" do card): contrato de 1 filme.
      const role = String(action.role) as RoleKey;
      const opened = !st.picker;
      if (!st.picker || st.picker.role !== role) st.picker = { role, gtab: "todos", q: "", detail: null, ageMin: 18, ageMax: 80, genre: "todos", page: 0, sort: "rec" };
      if (action.castRole) st.picker.castRole = String(action.castRole) as CastRole;
      st.picker.detail = String(action.id);
      const ok = hireFromPicker(st, 1);
      if (!ok && opened) st.picker = null;
      else if (!ok && st.picker) { st.picker.detail = null; st.picker.roleChoice = false; }
      break;
    }
    case "CLOSE_PICKER":
      st.picker = null;
      break;
    case "PICKER_Q":
      if (st.picker) { st.picker.q = String(action.q); st.picker.page = 0; }
      break;
    case "PICKER_GTAB":
      if (st.picker) { st.picker.gtab = String(action.gtab); st.picker.page = 0; }
      break;
    case "PICKER_FILTER":
      if (st.picker) {
        if (action.field === "ageMin") st.picker.ageMin = Math.max(18, Math.min(80, Number(action.value) || 18));
        if (action.field === "ageMax") st.picker.ageMax = Math.max(18, Math.min(80, Number(action.value) || 80));
        if (action.field === "genre") st.picker.genre = String(action.value);
        if (action.field === "sort") st.picker.sort = String(action.value) as any;
        if (action.field === "onlyAvail") st.picker.onlyAvail = !!action.value;
        if (action.field === "castRole") st.picker.castRole = action.value ? (String(action.value) as CastRole) : undefined;
        st.picker.page = 0;
      }
      break;
    case "PICKER_PAGE":
      if (st.picker) st.picker.page = Math.max(0, Number(action.page) || 0);
      break;
    case "PICKER_SELECT": {
      if (!st.picker) break;
      const p = getPerson(st, st.picker.role, String(action.id));
      if (!p || p.status !== "ativo") {
        toast(st, "Essa pessoa não está disponível.");
        break;
      }
      // Ocupados e estrelas acima do rank também podem ser consultados;
      // o bloqueio acontece apenas na hora de fechar o contrato.
      st.picker.detail = String(action.id);
      break;
    }
    case "PICKER_BACK":
      if (st.picker) {
        st.picker.detail = null;
        st.picker.roleChoice = false;
      }
      break;
    case "CHOOSE_CONTRACT":
      hireFromPicker(st, Number(action.ctype));
      break;
    case "CHOOSE_CAST_ROLE":
      hireCastRole(st, action.role as CastRole);
      break;
    case "USE_PERSON_IN_PRODUCTION": {
      const prod = st.productions.find((x) => x.id === (action.prodId ? String(action.prodId) : st.managingProduction));
      const person = getPerson(st, "elenco", String(action.id || ""));
      const castOpen = prod && (prod.stage === "cast" || (prod.sequel && ["writer", "writing", "director"].includes(prod.stage)));
      if (!prod || !castOpen || !person) {
        toast(st, "Abra uma produção na etapa de montagem do elenco para adicionar esta pessoa.");
        break;
      }
      if (prod.cast.some((c) => c.id === person.id)) {
        toast(st, `${person.nome} já está no elenco deste filme.`);
        break;
      }
      if (isPersonBusy(st, person.id)) {
        toast(st, `${person.nome} já está filmando outro projeto.`);
        break;
      }
      if (talentLocked(st, person.fama)) {
        toast(st, `${person.nome} só trabalha com estúdios de rank ${STUDIO_RANKS[famousRankNeeded(person.fama)].nome} ou maior.`);
        break;
      }
      const cache = contractCost(st, person);
      if (st.money < cache) {
        toast(st, `Dinheiro insuficiente. Você precisa de ${fmt(cache)} para contratar ${person.nome}.`);
        break;
      }
      const committedCache = chooseContract(st, person, 1);
      st.money -= committedCache;
      prod.cashSpent = Math.max(0, (prod.cashSpent || 0) + committedCache);
      prod.cast.push({ id: person.id, cache: committedCache, role: (action.role as any) || "coadjuvante" });
      recostProduction(prod);
      toast(st, `${person.nome} entrou no elenco de "${prod.titulo || "Sem título"}" como ${(action.role as string) || "coadjuvante"}.`, "ok");
      break;
    }
    case "REMOVE_CAST": {
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      if (!prod) break;
      const [removed] = prod.cast.splice(Number(action.idx), 1);
      if (removed?.cache) {
        st.money += removed.cache;
        prod.cashSpent = Math.max(0, (prod.cashSpent || 0) - removed.cache);
        toast(st, `${fmt(removed.cache)} devolvidos ao caixa pela saída do elenco.`, "ok");
      }
      recostProduction(prod);
      break;
    }
    case "SET_PROD_NUM": {
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      if (!prod) break;
      if (action.field === "filmBudget" || action.field === "marketing") {
        toast(st, "O orçamento é calculado automaticamente pelos cachês e pelo marketing.");
      } else {
        (prod as unknown as Record<string, unknown>)[String(action.field)] = Math.max(0, Number(action.value) || 0);
      }
      recostProduction(prod);
      break;
    }
    case "TOGGLE_MARKETING": {
      const id = String(action.id);
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      const scheduled = st.scheduledReleases.find((x) => x.id === st.viewingFilm || x.id === st.managingProduction);
      const target = prod || scheduled;
      if (!target) break;

      const before = marketingTotal(target);
      target.marketingSelections = target.marketingSelections || [];
      const has = target.marketingSelections.includes(id);
      const nextSelections = has
        ? target.marketingSelections.filter((x) => x !== id)
        : [...target.marketingSelections, id];
      const after = marketingTotal({ marketingSelections: nextSelections, customMarketing: target.customMarketing });
      const delta = after - before;

      if (target.stage === "scheduled") {
        if (delta > 0 && st.money < delta) {
          toast(st, "Dinheiro insuficiente para esta ação de marketing.");
          break;
        }
        st.money -= delta;
        target.marketingSelections = nextSelections;
        target.marketing = after;
        target.totalCost = Math.max(0, (target.totalCost || 0) + delta);
        toast(st, delta > 0 ? `Marketing adicionado: ${fmt(delta)}.` : `Marketing removido: ${fmt(Math.abs(delta))} devolvidos.`, "ok");
      } else {
        target.marketingSelections = nextSelections;
        recostProduction(target);
      }
      break;
    }
    case "SET_PROD_TEXT": {
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      if (!prod) break;
      const field = String(action.field);
      const value = String(action.value ?? "");
      (prod as unknown as Record<string, unknown>)[field] = value;
      if (field === "title") prod.titulo = value;
      break;
    }
    case "SET_PROD_SEQUEL_OF": {
      // Sequência de um filme que era história original: ele vira o capítulo 1
      // de uma franquia com nome derivado do próprio título.
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      if (!prod) break;
      const source: any = [...st.history, ...st.activeReleases].find((f: any) => f.id === String(action.id));
      if (!source) break;
      const sourceTitle = String(source.titulo || source.title || "").trim();
      prod.franchise = franchiseNameForSource(st, source);
      prod.customFranchise = "";
      prod.sequel = true;
      prod.sequelOfId = source.id;
      if (!prod.title.trim() || prod.title.trim() === "Sem título") { prod.title = `${sourceTitle} 2`; prod.titulo = prod.title; }
      break;
    }
    case "SET_PROD_FRANCHISE": {
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      if (!prod) break;
      const value = String(action.value);
      // Trocar de opção desfaz uma sequência escolhida no seletor.
      if (prod.stage === "setup" && prod.sequelOfId) { prod.sequelOfId = undefined; prod.sequel = false; }
      if (value === "Sem franquia" || value === "Nova franquia") {
        prod.franchise = value;
        if (value === "Sem franquia") prod.customFranchise = "";
      } else if (prod.franchise === "Nova franquia") {
        prod.customFranchise = value;
      } else {
        prod.franchise = value;
        prod.customFranchise = "";
      }
      break;
    }
    case "SET_PROD_CUSTOM_FRANCHISE": {
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      if (prod) {
        prod.franchise = "Nova franquia";
        prod.customFranchise = String(action.value ?? "");
      }
      break;
    }
    case "FINISH_SETUP": {
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      if (!prod) break;
      if (!prod.title.trim()) {
        toast(st, "Digite o nome do filme.");
        break;
      }
      if (!/^\d+$/.test(prod.duration) || Number(prod.duration) < 40 || Number(prod.duration) > 300) {
        toast(st, "A duração deve estar entre 40 e 300 minutos.");
        break;
      }
      // Sequência de um original: o primeiro filme passa a fazer parte da franquia.
      if (prod.sequelOfId && prod.franchise && prod.franchise !== "Sem franquia" && prod.franchise !== "Nova franquia") {
        [...st.history, ...st.activeReleases, ...(st.releasedFilms || [])].forEach((x: any) => {
          if (x.id === prod.sequelOfId && (!x.franchise || x.franchise === "Sem franquia")) x.franchise = prod.franchise;
        });
      }
      recostProduction(prod);
      // Roteiro comprado no mercado já está pronto: pula direto para a direção.
      prod.stage = prod.writer?.id ? (prod.dir?.id ? "cast" : "director") : "writer";
      break;
    }
    case "UPGRADE_FACILITY":
      upgradeFacility(st, String(action.id));
      break;
    case "BUY_SCRIPT":
      buyScript(st, String(action.id));
      break;
    case "FINISH_CAST": {
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      if (!prod) break;
      recostProduction(prod);
      const finalCost = calculateFilmBudgetFromParts(prod) + marketingTotal(prod);
      const alreadySpent = prod.cashSpent || 0;
      const remaining = finalCost - alreadySpent;
      if (remaining > 0 && st.money < remaining) {
        toast(st, `Dinheiro insuficiente para iniciar a filmagem. Faltam ${fmt(remaining)}.`);
        break;
      }
      st.money -= remaining;
      prod.cashSpent = finalCost;
      prod.totalCost = finalCost;
      prod.stage = "filming";
      prod.weekInStage = 0;
      toast(st, `Filmagem iniciada. ${fmt(Math.max(0, remaining))} foram reservados para produção física/equipe.`, "ok");
      break;
    }
    case "SET_PLATFORM": {
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      if (prod) prod.platform = String(action.name);
      break;
    }
    case "SET_RELEASE": {
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      if (!prod) break;
      prod.releaseYear = Number(action.year);
      prod.releaseWeek = Number(action.week);
      prod.releaseDateSelected = true;
      prod.reviews = prod.reviews || makeReviews(prod, st);
      break;
    }
    case "TEST_SCREENING": {
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      if (!prod || prod.testScreening) break;
      const cost = testScreeningCost(prod.producao);
      if (st.money < cost) { st.toast = { msg: `Caixa insuficiente: a sessão-teste custa ${fmt(cost)}.`, kind: "err", key: Math.random() }; break; }
      prod.reviews = prod.reviews || makeReviews(prod, st);
      const jitter = (v: number, spread: number) => {
        const c = v + (Math.random() - 0.5) * spread;
        const lo = Math.max(0, Math.round(c - spread / 2 - 3));
        return { lo, hi: Math.min(100, Math.max(lo + 8, Math.round(c + spread / 2 + 3))) };
      };
      const cr = jitter(prod.reviews.critics, 12);
      const au = jitter(prod.reviews.audience, 10);
      st.money -= cost;
      prod.cashSpent = Number(prod.cashSpent || 0) + cost;
      prod.testScreening = { critLo: cr.lo, critHi: cr.hi, audLo: au.lo, audHi: au.hi, cost, year: st.ano, week: st.week };
      st.toast = { msg: `🎟️ Sessão-teste concluída: plateia deu entre ${au.lo}% e ${au.hi}% de aprovação.`, kind: "ok", key: Math.random() };
      break;
    }
    case "RESHOOT": {
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      const kind = action.kind === "grande" ? "grande" : "pontual";
      if (!prod || prod.stage !== "ready" || !prod.testScreening || prod.reshoot) break;
      const base = Number(prod.producao || 0);
      const cost = reshootCost(base, kind);
      if (st.money < cost) { st.toast = { msg: `Caixa insuficiente: as refilmagens custam ${fmt(cost)}.`, kind: "err", key: Math.random() }; break; }
      const [lo, hi] = reshootWeeksRange(kind);
      const weeks = lo + Math.floor(Math.random() * (hi - lo + 1));
      st.money -= cost;
      prod.cashSpent = Number(prod.cashSpent || 0) + cost;
      prod.reshoot = { kind, cost, weeks, done: false, dCrit: 0, dAud: 0, trouble: false };
      prod.filmBudget = Number(prod.filmBudget || 0) + cost;
      prod.producao = base + cost;
      // O filme volta ao set: a data escolhida precisa ser revista depois.
      prod.stage = "filming";
      prod.weekInStage = 0;
      prod.releaseDateSelected = false;
      st.toast = { msg: `🎬 "${filmTitle(prod)}" voltou ao set: ${weeks} ${weeks === 1 ? "semana" : "semanas"} de ${kind === "grande" ? "refilmagens" : "ajustes"} (+${fmt(cost)} no orçamento).`, kind: "ok", key: Math.random() };
      break;
    }
    case "MERCH_DEAL": {
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      if (!prod || prod.merch || !["ready", "filming", "cast"].includes(prod.stage)) break;
      const deal = merchOffers(prod).find((d) => d.tier === action.tier);
      if (!deal) break;
      prod.merch = deal;
      st.money += deal.advance;
      pushNews(st, {
        id: `merch-${prod.id}`, cat: "estreias", studio: st.studio, filmId: prod.id, tone: "up", weight: deal.tier === "global" ? 3 : 1,
        headline: deal.tier === "global" ? `${deal.partner} fecha parceria milionária com "${filmTitle(prod)}"` : `"${filmTitle(prod)}" ganha linha de produtos licenciados`,
        body: `O acordo garante ${fmt(deal.advance)} adiantados à ${st.studio} e ${(deal.rate * 100).toFixed(1).replace(".0", "")}% em royalties.${deal.promo ? " Brinquedos, lanches temáticos e anúncios conjuntos devem reforçar a estreia." : ""}`,
      });
      st.toast = { msg: `🧸 Acordo de licenciamento fechado: +${fmt(deal.advance)} no caixa.`, kind: "ok", key: Math.random() };
      break;
    }
    case "EXTENDED_CUT": {
      const r = st.activeReleases.find((x) => x.id === action.releaseId);
      if (!r) break;
      const offer = extendedCutOffer(r as any);
      if (!offer) break;
      if (st.money < offer.cost) { st.toast = { msg: `Caixa insuficiente: a edição custa ${fmt(offer.cost)}.`, kind: "err", key: Math.random() }; break; }
      st.money -= offer.cost;
      r.cost = Number(r.cost || 0) + offer.cost;
      r.extendedCut = { cost: offer.cost, boost: offer.boost };
      // Já em home video: a edição nova turbina o que ainda falta receber.
      if (r.stage === "vod") { r.vodRevenue *= 1 + offer.boost * 0.5; r.blurayRevenue *= 1 + offer.boost; }
      else if (r.stage === "bluray") r.blurayRevenue *= 1 + offer.boost;
      pushNews(st, {
        id: `cut-${r.id}`, cat: "estreias", studio: st.studio, filmId: r.id, tone: "up", weight: 2,
        headline: `"${r.titulo}" ganha versão do diretor com cenas inéditas`,
        body: `A ${st.studio} anunciou uma edição estendida para o VOD e o Blu-ray, com cenas cortadas, final alternativo e making of.`,
      });
      st.toast = { msg: `🎞️ Versão do diretor encomendada (${fmt(offer.cost)}). O home video deve render ~${fmt(offer.gain)} a mais.`, kind: "ok", key: Math.random() };
      break;
    }
    case "AWARDS_CAMPAIGN": {
      const tier = Number(action.tier);
      const camp = AWARDS_CAMPAIGNS.find((c) => c.tier === tier);
      const id = String(action.filmId || "");
      if (!camp || !id) break;
      const prev = AWARDS_CAMPAIGNS.find((c) => c.tier === (st.awardsCampaigns?.[id] || 0));
      if (prev && prev.tier >= tier) break;
      const cost = camp.cost - (prev?.cost || 0);
      if (st.money < cost) { st.toast = { msg: `Caixa insuficiente: a campanha custa ${fmt(cost)}.`, kind: "err", key: Math.random() }; break; }
      st.money -= cost;
      st.awardsCampaigns = { ...(st.awardsCampaigns || {}), [id]: tier };
      const film: any = st.activeReleases.find((r) => r.id === id) || st.history.find((h) => h.id === id);
      if (film) film.cost = Number(film.cost || 0) + cost;
      st.toast = { msg: `🏆 ${camp.name} iniciada: ${fmt(cost)} para conquistar os votantes.`, kind: "ok", key: Math.random() };
      break;
    }
    case "TOGGLE_LIMITED": {
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      if (!prod || prod.stage !== "ready" || prod.modo === "streaming") break;
      prod.limitedRelease = !prod.limitedRelease;
      break;
    }
    case "FESTIVAL_PREMIERE": {
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      const fest = FESTIVALS.find((f) => f.id === action.festival);
      if (!prod || !fest || prod.stage !== "ready" || prod.festival || prod.acquiredReady) break;
      if (st.money < fest.cost) { st.toast = { msg: `Caixa insuficiente: a ida ao festival custa ${fmt(fest.cost)}.`, kind: "err", key: Math.random() }; break; }
      st.money -= fest.cost;
      prod.cashSpent = Number(prod.cashSpent || 0) + fest.cost;
      const run = premiereAtFestival(st, prod, fest.id);
      st.toast = { msg: `${fest.icon} ${fest.name}: ${run.reaction}. Crítica: ${prod.reviews?.critics}%.`, kind: run.buzz >= 0.98 ? "ok" : "err", key: Math.random() };
      break;
    }
    case "SCHEDULE_RELEASE": {
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      if (prod) scheduleRelease(st, prod);
      break;
    }
    case "CHANGE_RELEASE_DATE": {
      const id = String(action.id || st.viewingFilm || "");
      const r = st.scheduledReleases.find((x) => x.id === id);
      if (!r) break;
      const y = Number(action.year), w = Number(action.week);
      if (!Number.isFinite(y) || !Number.isFinite(w) || y < st.ano || (y === st.ano && w <= st.week)) { toast(st, "Escolha uma nova data futura para o lançamento."); break; }
      const conflict = [...st.scheduledReleases, ...st.activeReleases, ...st.marketFilms, ...st.history, ...st.releasedFilms].some((f: any) => {
        if (f.id === id || (f.studioNome || st.studio) !== st.studio) return false;
        const fy = Number(f.releaseYear || f.ano || 0), fw = Number(f.releaseWeek || f.week || 0);
        return fy === y && Math.abs(fw - w) < 2;
      });
      if (conflict) { toast(st, "Seu estúdio precisa espaçar os lançamentos. Escolha outra semana."); break; }
      const oy = Number(r.releaseYear), ow = Number(r.releaseWeek);
      const delta = (y - oy) * 52 + (w - ow);
      r.releaseYear = y; r.releaseWeek = w; r.releaseDateSelected = true;
      r.trackingDone = [];
      r.trailerPlan = undefined; // o calendário de trailers é refeito para a nova data
      if (delta !== 0) {
        const titulo = filmTitle(r);
        const quando = gameDateLabel(y, w);
        const antes = gameDateLabel(oy, ow);
        const late = delta > 0;
        // Adiar assusta o mercado (-2%); antecipar mostra confiança (+1%).
        playerStockShock(st, late ? -0.02 : 0.01, late ? `Adiamento de "${titulo}" para ${quando}.` : `"${titulo}" tem a estreia antecipada para ${quando}.`);
        pushNews(st, {
          id: `redate-${r.id}-${st.ano}-${st.week}-${y}-${w}`, cat: "estreias", studio: st.studio, filmId: r.id, tone: late ? "down" : "up", weight: 3,
          headline: late ? `"${titulo}" é adiado para ${quando}` : `"${titulo}" tem estreia antecipada para ${quando}`,
          body: late
            ? `A ${st.studio} tirou o filme de ${antes} e empurrou a estreia ${delta} ${delta === 1 ? "semana" : "semanas"} para frente. Analistas veem o adiamento com cautela, e as ações do estúdio caem 2%.`
            : `A ${st.studio} adiantou a estreia em ${-delta} ${delta === -1 ? "semana" : "semanas"}, saindo de ${antes}. O mercado leu a mudança como sinal de confiança no filme, e as ações sobem 1%.`,
        });
        toast(st, late ? `"${titulo}" adiado para ${quando}. Ações −2%.` : `"${titulo}" antecipado para ${quando}. Ações +1%.`, late ? "warn" : "ok");
      }
      break;
    }
    case "VIEW_FILM":
      pushNav(st);
      st.viewingFilm = String(action.id);
      st.viewingRelease = null;
      st.viewingFranchise = null;
      st.viewingStudio = null;
      st.viewingPlatform = null;
      st.viewingPerson = null;
      break;
    case "VIEW_PERSON":
      pushNav(st);
      st.viewingPerson = { id: String(action.id), role: "elenco" };
      st.viewingFilm = null;
      st.viewingFranchise = null;
      st.viewingStudio = null;
      st.viewingPlatform = null;
      break;
    case "NAV_BACK": {
      const prev = st.navHistory?.pop();
      if (prev) {
        st.view = prev.view;
        st.viewingFilm = prev.viewingFilm;
        st.viewingFranchise = prev.viewingFranchise;
        st.viewingStudio = prev.viewingStudio;
        st.viewingPlatform = prev.viewingPlatform;
        st.viewingPerson = prev.viewingPerson || null;
        st.viewingRelease = null;
      } else {
        st.viewingFilm = null; st.viewingFranchise = null; st.viewingStudio = null; st.viewingPlatform = null; st.viewingPerson = null;
      }
      break;
    }
    case "CREATE_SEQUEL": {
      const team = sequelTeam(st, String(action.id));
      if (!team) { toast(st, "Filme original não encontrado."); break; }
      const { source, franchise } = team;
      const sourceTitle = source.titulo || source.title;
      // Primeira sequência: o filme original passa a abrir uma franquia.
      if (!source.franchise || source.franchise === "Sem franquia") {
        [...st.history, ...st.activeReleases, ...(st.releasedFilms || [])].forEach((x) => {
          if (x.id === source.id) x.franchise = franchise;
        });
      }
      // Por padrão todo o time disponível volta; o modal pode desmarcar pessoas.
      const keep = Array.isArray(action.keep) ? new Set((action.keep as string[]).map(String)) : null;
      const chosen = team.members.filter((m) => m.available && (!keep || keep.has(m.key)));
      const estimated = chosen.reduce((a, m) => a + m.fee, 0);
      if (st.money < estimated) {
        toast(st, `Caixa insuficiente para trazer a equipe escolhida de volta. Você precisa de ${fmt(estimated)}.`);
        break;
      }
      const writerM = chosen.find((m) => m.kind === "writer");
      const dirM = chosen.find((m) => m.kind === "dir");
      const castM = chosen.filter((m) => m.kind === "cast");
      const cf = team.costFactor ?? 1;
      const writerCache = writerM ? chooseContract(st, writerM.person, 1, cf) : 0;
      const dirCache = dirM ? chooseContract(st, dirM.person, 1, cf) : 0;
      const cast = castM.map((m) => ({ id: m.person.id, cache: chooseContract(st, m.person, 1, cf), role: m.role as "protagonista" | "coadjuvante" | "apoio" }));
      const rawDuration = Math.round(Number(action.duration) || Number(source.duration) || 120);
      const duration = String(Math.max(40, Math.min(300, rawDuration)));
      const title = String(action.title || `${sourceTitle} ${team.chapter}`).trim();
      const sequelId = "p" + Math.random().toString(36).slice(2, 9);
      const prod: any = {
        id: sequelId, title, titulo: title, duration,
        rating: String(action.rating || source.rating || "PG-13"), franchise, customFranchise: "", genre: source.genreId, modo: "cinema",
        stage: writerM ? "writing" : "writer", weekInStage: 0,
        writer: writerM ? { id: writerM.person.id, cache: writerCache } : null,
        dir: dirM ? { id: dirM.person.id, cache: dirCache } : null,
        cast,
        filmBudget: 0, marketing: 0, marketingSelections: [], cashSpent: 0, producao: 0, tipoFilme: source.genreId,
        roteiroEstilo: String(action.style || "rags-to-riches"), sequel: true, sequelOfId: source.id, platform: PLATFORMS[0].nome,
        releaseYear: st.ano, releaseWeek: st.week + 1, releaseDateSelected: false, reviews: null,
      };
      recostProduction(prod);
      const autoSpent = writerCache + dirCache + cast.reduce((sum: number, c: any) => sum + c.cache, 0);
      prod.cashSpent = autoSpent;
      st.money -= autoSpent;
      st.productions.push(prod);
      st.managingProduction = prod.id;
      st.viewingFilm = null; st.viewingFranchise = null; st.viewingStudio = null; st.viewingPerson = null;
      st.view = "form";
      pushNews(st, { cat: "producao", studio: st.studio, tone: "up", weight: 3, headline: `${st.studio} confirma "${title}", sequência de "${sourceTitle}"`, body: `${chosen.length} integrantes da equipe original voltam para o novo capítulo de ${franchise}.` });
      const missing = team.members.filter((m) => !m.available).map((m) => `${m.person.nome} (${m.reason?.toLowerCase()})`);
      toast(st, `"${title}" entrou em produção com ${chosen.length} ${chosen.length === 1 ? "integrante" : "integrantes"} da equipe original${missing.length ? `. Fora: ${missing.join(", ")}` : ""}.`, "ok");
      break;
    }
    case "CREATE_REUNION": {
      const franchise = String(action.franchise || "");
      const team = reunionTeam(st, franchise);
      if (!team) { toast(st, "A franquia precisa de pelo menos 2 filmes lançados para uma reunião."); break; }
      if (team.inProgress) { toast(st, `Já existe uma reunião de ${franchise} em andamento.`); break; }
      const keep = Array.isArray(action.keep) ? new Set((action.keep as string[]).map(String)) : null;
      const chosen = team.members.filter((m) => m.available && (!keep || keep.has(m.key)));
      const estimated = chosen.reduce((a, m) => a + m.fee, 0);
      if (st.money < estimated) {
        toast(st, `Caixa insuficiente para reunir esse elenco. Você precisa de ${fmt(estimated)}.`);
        break;
      }
      const writerM = chosen.find((m) => m.kind === "writer");
      const dirM = chosen.find((m) => m.kind === "dir");
      const castM = chosen.filter((m) => m.kind === "cast");
      const cf = team.costFactor ?? 1;
      const writerCache = writerM ? chooseContract(st, writerM.person, 1, cf) : 0;
      const dirCache = dirM ? chooseContract(st, dirM.person, 1, cf) : 0;
      const cast = castM.map((m) => ({ id: m.person.id, cache: chooseContract(st, m.person, 1, cf), role: m.role as "protagonista" | "coadjuvante" | "apoio" }));
      const rawDuration = Math.round(Number(action.duration) || 150);
      const duration = String(Math.max(40, Math.min(300, rawDuration)));
      const title = String(action.title || `${franchise}: Reunião`).trim();
      const last = team.last;
      // Uma produção vazia, ainda no conceito, é substituída pela reunião.
      if (action.replaceId) {
        const old = st.productions.find((x) => x.id === String(action.replaceId));
        if (old && old.stage === "setup" && !old.writer && !old.dir && !old.cast.length) st.productions = st.productions.filter((x) => x.id !== old.id);
      }
      const prod: any = {
        id: "p" + Math.random().toString(36).slice(2, 9), title, titulo: title, duration,
        rating: String(action.rating || last.rating || "PG-13"), franchise, customFranchise: "", genre: team.genre, modo: "cinema",
        stage: writerM ? "writing" : "writer", weekInStage: 0,
        writer: writerM ? { id: writerM.person.id, cache: writerCache } : null,
        dir: dirM ? { id: dirM.person.id, cache: dirCache } : null,
        cast,
        filmBudget: 0, marketing: 0, marketingSelections: [], cashSpent: 0, producao: 0, tipoFilme: team.genre,
        roteiroEstilo: String(action.style || "rags-to-riches"), sequel: true, sequelOfId: last.id, reunion: franchise, platform: PLATFORMS[0].nome,
        releaseYear: st.ano, releaseWeek: st.week + 1, releaseDateSelected: false, reviews: null,
      };
      recostProduction(prod);
      const autoSpent = writerCache + dirCache + cast.reduce((sum: number, c: any) => sum + c.cache, 0);
      prod.cashSpent = autoSpent;
      st.money -= autoSpent;
      st.productions.push(prod);
      st.managingProduction = prod.id;
      st.viewingFilm = null; st.viewingFranchise = null; st.viewingStudio = null; st.viewingPerson = null;
      st.view = "form";
      const leads = cast.filter((c) => c.role === "protagonista").length;
      pushNews(st, { cat: "producao", studio: st.studio, tone: "up", weight: 6, headline: `É oficial: ${st.studio} anuncia "${title}", a grande reunião de ${franchise}`,
        body: `${leads} protagonistas de ${team.films.length} filmes da franquia voltam juntos num só filme. Os fãs já falam no maior evento da série.` });
      toast(st, `🤝 "${title}" entrou em produção com ${chosen.length} integrantes de ${team.films.length} filmes de ${franchise}.`, "ok");
      break;
    }
    case "CREATE_CROSSOVER": {
      const names = (Array.isArray(action.names) ? action.names : []).map(String);
      const team = crossoverTeam(st, names);
      if (!team) { toast(st, "Escolha pelo menos 2 franquias para o crossover."); break; }
      if (!team.check.ok) { toast(st, team.check.problems[0]); break; }
      const keep = Array.isArray(action.keep) ? new Set((action.keep as string[]).map(String)) : null;
      const chosen = team.members.filter((m) => m.available && (!keep || keep.has(m.key)));
      const estimated = chosen.reduce((a, m) => a + m.fee, 0);
      if (st.money < estimated) { toast(st, `Caixa insuficiente para juntar esses elencos. Você precisa de ${fmt(estimated)}.`); break; }
      const writerM = chosen.find((m) => m.kind === "writer");
      const dirM = chosen.find((m) => m.kind === "dir");
      const castM = chosen.filter((m) => m.kind === "cast");
      const cf = team.costFactor ?? 1;
      const writerCache = writerM ? chooseContract(st, writerM.person, 1, cf) : 0;
      const dirCache = dirM ? chooseContract(st, dirM.person, 1, cf) : 0;
      const cast = castM.map((m) => ({ id: m.person.id, cache: chooseContract(st, m.person, 1, cf), role: m.role as "protagonista" | "coadjuvante" | "apoio" }));
      const duration = String(Math.max(40, Math.min(300, Math.round(Number(action.duration) || 150))));
      const series = team.check.series.map((x) => x.name);
      const title = String(action.title || series.join(" × ")).trim();
      const franchiseName = String(action.franchise || series.join(" × ")).trim();
      const prod: any = {
        id: "p" + Math.random().toString(36).slice(2, 9), title, titulo: title, duration,
        rating: String(action.rating || team.last.rating || "PG-13"), franchise: "Nova franquia", customFranchise: franchiseName, genre: team.genre, modo: "cinema",
        stage: writerM ? "writing" : "writer", weekInStage: 0,
        writer: writerM ? { id: writerM.person.id, cache: writerCache } : null,
        dir: dirM ? { id: dirM.person.id, cache: dirCache } : null,
        cast,
        filmBudget: 0, marketing: 0, marketingSelections: [], cashSpent: 0, producao: 0, tipoFilme: team.genre,
        roteiroEstilo: String(action.style || "rags-to-riches"), sequel: false, crossover: series, platform: PLATFORMS[0].nome,
        releaseYear: st.ano, releaseWeek: st.week + 1, releaseDateSelected: false, reviews: null,
      };
      recostProduction(prod);
      const autoSpent = writerCache + dirCache + cast.reduce((sum: number, c: any) => sum + c.cache, 0);
      prod.cashSpent = autoSpent;
      st.money -= autoSpent;
      st.productions.push(prod);
      st.managingProduction = prod.id;
      st.viewingFilm = null; st.viewingFranchise = null; st.viewingStudio = null; st.viewingPerson = null;
      st.view = "form";
      pushNews(st, { cat: "producao", studio: st.studio, tone: "up", weight: 6, headline: `${st.studio} confirma "${title}": ${series.join(" e ")} no mesmo filme`,
        body: `O crossover junta os heróis de ${team.films.length} filmes de ${series.length} franquias. Fãs das duas séries já contam os dias.` });
      toast(st, `⚡ Crossover "${title}" entrou em produção.`, "ok");
      break;
    }
    case "CLOSE_FILM":
      { const prev = st.navHistory?.pop(); if (prev) { st.view = prev.view; st.viewingFilm = prev.viewingFilm; st.viewingFranchise = prev.viewingFranchise; st.viewingStudio = prev.viewingStudio; st.viewingPlatform = prev.viewingPlatform; st.viewingPerson = prev.viewingPerson || null; } else { st.viewingFilm = null; } }
      st.viewingRelease = null;
      break;
    case "VIEW_FRANCHISE":
      pushNav(st);
      st.viewingFranchise = String(action.name);
      st.viewingFilm = null;
      st.viewingStudio = null;
      st.viewingPlatform = null;
      st.viewingPerson = null;
      break;
    case "CLOSE_FRANCHISE":
      { const prev = st.navHistory?.pop(); if (prev) { st.view = prev.view; st.viewingFilm = prev.viewingFilm; st.viewingFranchise = prev.viewingFranchise; st.viewingStudio = prev.viewingStudio; st.viewingPlatform = prev.viewingPlatform; st.viewingPerson = prev.viewingPerson || null; } else st.viewingFranchise = null; }
      break;
    case "VIEW_STUDIO":
      pushNav(st);
      st.viewingStudio = String(action.name);
      st.viewingFilm = null;
      st.viewingFranchise = null;
      st.viewingPlatform = null;
      st.viewingPerson = null;
      break;
    case "CLOSE_STUDIO":
      { const prev = st.navHistory?.pop(); if (prev) { st.view = prev.view; st.viewingFilm = prev.viewingFilm; st.viewingFranchise = prev.viewingFranchise; st.viewingStudio = prev.viewingStudio; st.viewingPlatform = prev.viewingPlatform; st.viewingPerson = prev.viewingPerson || null; } else st.viewingStudio = null; }
      break;
    case "NEXT_RESULT":
      st.lastResult = null;
      break;
    case "VIEW_RELEASE":
      st.viewingFilm = String(action.id);
      st.viewingRelease = String(action.id);
      break;
    case "CLOSE_RELEASE":
      st.viewingRelease = null;
      st.viewingFilm = null;
      break;
    case "EXTEND_RELEASE":
      extendRelease(st, String(st.viewingFilm || st.viewingRelease || ""));
      break;
    case "ACCEPT_DEAL":
      acceptDeal(st, String(st.viewingFilm || st.viewingRelease || ""), Number(action.idx));
      break;
    case "SET_CHARTS_TAB":
      st.chartsTab = String(action.tab);
      break;
    case "SET_NOWPLAYING_TAB":
      st.nowPlayingTab = action.tab === "proximos" ? "proximos" : "cartaz";
      break;
    case "VIEW_PLATFORM":
      pushNav(st);
      st.viewingPlatform = String(action.name);
      st.viewingFilm = null; st.viewingFranchise = null; st.viewingStudio = null; st.viewingPerson = null;
      break;
    case "CLOSE_PLATFORM":
      { const prev = st.navHistory?.pop(); if (prev) { st.view = prev.view; st.viewingFilm = prev.viewingFilm; st.viewingFranchise = prev.viewingFranchise; st.viewingStudio = prev.viewingStudio; st.viewingPlatform = prev.viewingPlatform; st.viewingPerson = prev.viewingPerson || null; } else st.viewingPlatform = null; }
      break;
    case "SET_STUDIO_TAB":
      st.studioTab = String(action.tab);
      break;
    case "BUY_AUCTION": {
      const r = playerBuyNow(st, String(action.id));
      toast(st, r.msg, r.ok ? "ok" : "err");
      break;
    }
    case "BID_AUCTION": {
      const r = playerBid(st, String(action.id), Number(action.val));
      toast(st, r.msg, r.ok ? "ok" : "err");
      break;
    }
    case "RERELEASE": {
      const f = st.history[Number(action.idx)];
      if (!f) break;
      const weekends = Math.max(3, Math.min(5, Number(action.weekends) || 3));
      const year = Number(action.year) || st.ano;
      const week = Number(action.week) || st.week + 1;
      const last = f.lastRereleaseYear || 0;
      if (f.pendingRerelease) { toast(st, "Esse filme já tem um relançamento agendado."); break; }
      if (last && weeksBetween(last, f.lastRereleaseWeek || 1, year, week) < 156) { toast(st, "Esse filme só poderá ser relançado novamente após 3 anos."); break; }
      if (year < st.ano || (year === st.ano && week <= st.week)) { toast(st, "Escolha uma data futura."); break; }
      const cost = rereleaseCost(weekends);
      if (cost > st.money) { toast(st, "Dinheiro insuficiente para esse relançamento."); break; }
      st.money -= cost;
      f.pendingRerelease = { year, week, weekends, cost };
      toast(st, `Relançamento de "${filmTitle(f)}" agendado para ${year}, semana ${week}, por ${weekends} fim de semana(s).`, "ok");
      break;
    }
    case "AWARDS_NEXT":
      st.showAwards = false;
      st.view = "awards";
      break;
    case "END_CONTINUE":
      st.ended = false;
      break;
    case "ASK_CONFIRM":
      st.confirm = { msg: String(action.msg), action: action.action as GameAction };
      break;
    case "CANCEL_CONFIRM":
      st.confirm = null;
      break;
    case "DO_CONFIRM": {
      const inner = st.confirm?.action;
      st.confirm = null;
      if (inner) return reducer(st, inner);
      break;
    }
    default:
      break;
  }
  return st;
}
