import { PLATFORMS } from "./market";
import { creditBoxOffice } from "./studios";
import { TIERS } from "./constants";
import {
  acceptDeal,
  advanceWeek,
  makeReviews,
  chooseContract,
  contractCost,
  extendRelease,
  fresh,
  recostProduction,
  scheduleRelease,
  toast,
} from "./engine";
import { calculateFilmBudgetFromParts, filmTitle, fmt, getPerson, isPersonBusy, marketingTotal, weeksBetween } from "./helpers";
import { hydrateState } from "./save";
import type { GameAction, GameState, RoleKey } from "./types";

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
      const after = marketingTotal({ marketingSelections: nextSelections });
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
    const after = marketingTotal({ marketingSelections: nextSelections });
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

  const st = structuredClone(state) as GameState;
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
      const title = st.newProd.title || "Sem título";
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
      if (prod?.cashSpent) st.money += prod.cashSpent;
      st.productions = st.productions.filter((x) => x.id !== st.managingProduction);
      st.managingProduction = null;
      toast(st, prod?.cashSpent ? `Produção cancelada. ${fmt(prod.cashSpent)} devolvidos ao caixa.` : "Produção cancelada.", "ok");
      break;
    }
    case "OPEN_PICKER":
      st.picker = { role: action.role as RoleKey, gtab: "todos", q: "", detail: null, ageMin: 18, ageMax: 80, genre: "todos", page: 0 };
      break;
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
      if (isPersonBusy(st, p.id)) {
        toast(st, "Essa pessoa já está contratada e filmando outro projeto.");
        break;
      }
      st.picker.detail = String(action.id);
      break;
    }
    case "PICKER_BACK":
      if (st.picker) {
        st.picker.detail = null;
        st.picker.roleChoice = false;
      }
      break;
    case "CHOOSE_CONTRACT": {
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      if (!prod || !st.picker) break;
      const p = getPerson(st, st.picker.role, st.picker.detail || "");
      if (!p) {
        toast(st, "Pessoa não encontrada.");
        break;
      }
      const ctype = Number(action.ctype);
      const existing = st.contracts[p.id];
      const base = contractCost(st, p);
      const cache = existing?.remaining ? existing.cache : ctype === 3 ? base + 2e6 : ctype === 6 ? base + 5e6 : base;
      if (st.money < cache) {
        toast(st, `Dinheiro insuficiente. Você precisa de ${fmt(cache)} para contratar ${p.nome}.`);
        break;
      }
      // Para elenco, o contrato só é efetivado quando o jogador define o papel.
      // Assim, voltar sem escolher protagonista/coadjuvante não cobra o caixa.
      if (st.picker.role === "elenco") {
        st.picker.pendingCache = cache;
        st.picker.pendingContractType = ctype;
        st.picker.roleChoice = true;
      } else {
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
      }
      break;
    }
    case "CHOOSE_CAST_ROLE": {
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      if (!prod || !st.picker?.detail) break;
      const p = getPerson(st, "elenco", st.picker.detail);
      if (!p) break;
      const cache = st.picker.pendingCache || contractCost(st, p);
      if (st.money < cache) {
        toast(st, `Dinheiro insuficiente. Você precisa de ${fmt(cache)} para contratar ${p.nome}.`);
        break;
      }
      const committedCache = chooseContract(st, p, Number(st.picker.pendingContractType || 1));
      st.money -= committedCache;
      prod.cashSpent = Math.max(0, (prod.cashSpent || 0) + committedCache);
      prod.cast.push({
        id: p.id,
        cache: committedCache,
        role: action.role as "protagonista" | "coadjuvante" | "apoio",
      });
      recostProduction(prod);
      toast(st, `${p.nome} contratado por ${fmt(committedCache)}.`, "ok");
      st.picker = null;
      break;
    }
    case "USE_PERSON_IN_PRODUCTION": {
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      const person = getPerson(st, "elenco", String(action.id || ""));
      if (!prod || prod.stage !== "cast" || !person) {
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
      toast(st, `${person.nome} adicionado ao elenco como ${(action.role as string) || "coadjuvante"}.`, "ok");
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
      const after = marketingTotal({ marketingSelections: nextSelections });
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
    case "SET_PROD_FRANCHISE": {
      const prod = st.productions.find((x) => x.id === st.managingProduction);
      if (!prod) break;
      const value = String(action.value);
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
      if (!/^\d+$/.test(prod.duration) || Number(prod.duration) < 60 || Number(prod.duration) > 200) {
        toast(st, "A duração deve estar entre 60 e 200 minutos.");
        break;
      }
      recostProduction(prod);
      prod.stage = "writer";
      break;
    }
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
      r.releaseYear = y; r.releaseWeek = w; r.releaseDateSelected = true;
      toast(st, `Lançamento adiado para ${y}, semana ${w}.`, "ok");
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
      const source = [...st.history, ...st.activeReleases].find((x) => x.id === String(action.id));
      if (!source) { toast(st, "Filme original não encontrado."); break; }
      const sequelId = "p" + Math.random().toString(36).slice(2, 9);
      const sourceTitle = source.titulo || source.title;
      let franchise = source.franchise || "Sem franquia";
      if (franchise === "Sem franquia") {
        franchise = sourceTitle + " Saga";
        const original = st.history.find((x) => x.id === source.id);
        if (original) original.franchise = franchise;
        const activeOriginal = st.activeReleases.find((x) => x.id === source.id);
        if (activeOriginal) activeOriginal.franchise = franchise;
      }
      const nextNumber = [...st.history, ...st.activeReleases, ...st.scheduledReleases, ...st.productions]
        .filter((x) => (x.franchise || "") === franchise)
        .length + 1;
      const writerId = "writerId" in source ? String((source as any).writerId || "") : "";
      const dirId = "dirId" in source ? String((source as any).dirId || "") : "";
      const castIds = "castIds" in source ? ((source as any).castIds || []) : [];
      const writer = writerId ? getPerson(st, "roteiristas", writerId) : null;
      const dir = dirId ? getPerson(st, "diretores", dirId) : null;
      const castSlots = castIds.map((slot: any) => ({ slot, person: getPerson(st, "elenco", slot.id) })).filter((x: any) => x.person);

      // Sequências preservam todo o time do filme anterior, mesmo quando os
      // contratos originais já terminaram. Cada profissional recebe um novo
      // cachê/uso de contrato para esta produção.
      const useWriter = !!writer;
      const useDir = !!dir;
      const useCast = castSlots;
      const estimatedCrewCost = (useWriter ? contractCost(st, writer!) : 0)
        + (useDir ? contractCost(st, dir!) : 0)
        + useCast.reduce((sum: number, x: any) => sum + contractCost(st, x.person), 0);
      // Reserva margem para o bônus de sucesso recente aplicado ao cachê.
      if (st.money < estimatedCrewCost * 1.2) {
        toast(st, `Caixa insuficiente para manter todo o time original. Você precisa de aproximadamente ${fmt(estimatedCrewCost * 1.2)}.`);
        break;
      }
      const writerCache = useWriter ? chooseContract(st, writer!, 1) : 0;
      const dirCache = useDir ? chooseContract(st, dir!, 1) : 0;
      const castWithCache = useCast.map((x: any) => ({
        ...x,
        cache: chooseContract(st, x.person, 1),
      }));
      const prod: any = {
        id: sequelId, title: String(action.title || `${sourceTitle} ${nextNumber}`), titulo: String(action.title || `${sourceTitle} ${nextNumber}`), duration: String(action.duration || source.duration || "120").match(/^\d+$/) ? String(action.duration || source.duration || "120") : "120",
        rating: String(action.rating || source.rating || "PG-13"), franchise, customFranchise: "", genre: source.genreId, modo: "cinema", stage: useWriter ? "writing" : "writer", weekInStage: 0,
        writer: useWriter ? { id: writer!.id, cache: writerCache } : null,
        dir: useDir ? { id: dir!.id, cache: dirCache } : null,
        cast: castWithCache.map((x: any) => ({ id: x.person.id, cache: x.cache, role: x.slot?.role || "apoio" })),
        filmBudget: 0, marketing: 0, marketingSelections: [], cashSpent: 0, producao: 0, tipoFilme: source.genreId, roteiroEstilo: "rags-to-riches", sequel: true, sequelOfId: source.id, platform: PLATFORMS[0].nome, releaseYear: st.ano, releaseWeek: st.week + 1, releaseDateSelected: false, reviews: null,
      };

      recostProduction(prod);
      const autoSpent = writerCache + dirCache + prod.cast.reduce((sum: number, c: any) => sum + c.cache, 0);
      prod.cashSpent = autoSpent;
      st.money -= autoSpent;
      st.productions.push(prod); st.managingProduction = prod.id; st.viewingFilm = null; st.viewingFranchise = null;
      toast(st, `Sequência de "${sourceTitle}" criada com diretor, roteirista e elenco do filme anterior.`, "ok");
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
      const a = st.auctions.find((x) => x.id === action.id);
      if (!a) break;
      const val = Math.max(a.bid, Number(action.val) || a.bid);
      if (val > st.money) { toast(st, "Você não tem esse dinheiro em caixa."); break; }
      st.money -= val;
      const genre = a.genreId;
      const id = "p" + Math.random().toString(36).slice(2, 9);
      const title = a.titulo;
      const prod: any = {
        id, title, titulo: title, duration: a.duration || "110", rating: a.rating || "PG-13", franchise: "Sem franquia", customFranchise: "",
        tipoFilme: genre, roteiroEstilo: "rags-to-riches", genre, modo: "cinema", stage: "ready", weekInStage: 0, writer: null, dir: null, cast: [],
        filmBudget: 0, marketing: 0, marketingSelections: [], producao: 0, acquisitionCost: val, acquiredReady: true, sequel: false, platform: PLATFORMS[0].nome,
        releaseYear: st.ano, releaseWeek: st.week + 1, releaseDateSelected: false, reviews: { critics: a.critics || 70, audience: a.audience || 70, cinema: a.cinemaScore || "B+", tomato: "🍅 Maduro" },
        totalCost: val, quality: ((a.critics || 70) + (a.audience || 70)) / 2, dirName: "—", writerName: "—", castNames: [],
      };
      st.productions.push(prod);
      st.managingProduction = id;
      st.auctions = st.auctions.filter((x) => x.id !== a.id);
      toast(st, `Filme pronto de ${a.studioNome} adquirido por ${fmt(val)}. Escolha o marketing e a data de lançamento.`, "ok");
      break;
    }
    case "BID_AUCTION": {
      const a = st.auctions.find((x) => x.id === action.id);
      if (!a) break;
      const val = Number(action.val);
      if (val <= a.bid) {
        toast(st, "O lance precisa ser maior que o lance atual.");
        break;
      }
      if (val > st.money) {
        toast(st, "Você não tem esse dinheiro em caixa.");
        break;
      }
      a.bid = val;
      a.bidder = "você";
      break;
    }
    case "RERELEASE": {
      const f = st.history[Number(action.idx)];
      if (!f) break;
      const weekends = Math.max(1, Math.min(3, Number(action.weekends) || 1));
      const year = Number(action.year) || st.ano;
      const week = Number(action.week) || st.week + 1;
      const last = f.lastRereleaseYear || 0;
      if (f.pendingRerelease) { toast(st, "Esse filme já tem um relançamento agendado."); break; }
      if (last && weeksBetween(last, f.lastRereleaseWeek || 1, year, week) < 156) { toast(st, "Esse filme só poderá ser relançado novamente após 3 anos."); break; }
      if (year < st.ano || (year === st.ano && week <= st.week)) { toast(st, "Escolha uma data futura."); break; }
      const cost = weekends === 1 ? 4e6 : weekends === 2 ? 8e6 : 16e6;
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
