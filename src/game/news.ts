/**
 * The Hollywood Ledger — o jornal do jogo.
 *
 * Gera manchetes a partir dos eventos da simulação (fins de semana, estreias,
 * clube do bilhão, anúncios, fracassos, bolsa, prêmios e tudo do jogador).
 * Cada notícia tem estúdio, categoria, tom e peso (para a capa).
 */
import { filmTitle, fmt, gameDateLabel, weeksBetween } from "./helpers";
import { criticsRevealWeeks, firstReactionWeeks } from "./lookup";
import type { BoxOfficeRecords, GameState, NewsItem, RecordEntry } from "./types";

export const NEWS_CATS: Record<NewsItem["cat"], { label: string; icon: string }> = {
  bilheteria: { label: "Bilheteria", icon: "🎟️" },
  estreias: { label: "Estreias", icon: "🎬" },
  producao: { label: "Produção", icon: "🎥" },
  mercado: { label: "Mercado", icon: "📣" },
  bolsa: { label: "Bolsa", icon: "📈" },
  premios: { label: "Prêmios", icon: "🏆" },
  estudio: { label: "Seu estúdio", icon: "⭐" },
  recordes: { label: "Recordes", icon: "📜" },
};

const MAX_NEWS = 700;

export function pushNews(st: GameState, item: Omit<NewsItem, "id" | "year" | "week"> & { id?: string }) {
  const id = item.id || `n-${st.ano}-${st.week}-${Math.random().toString(36).slice(2, 8)}`;
  if ((st.newsFeed || []).some((n) => n.id === id)) return;
  st.newsFeed = [{ ...item, id, year: st.ano, week: st.week }, ...(st.newsFeed || [])].slice(0, MAX_NEWS);
  // Aviso na tela: notícias dos seus filmes e recordes de bilheteria.
  if (item.cat === "recordes" || (item.studio === st.studio && item.filmId && item.weight >= 3)) {
    st.newsToasts = [...(st.newsToasts || []).filter((x) => x !== id), id].slice(-3);
  }
}

function flag(st: GameState, key: string) {
  st.newsFlags = st.newsFlags || [];
  if (st.newsFlags.includes(key)) return false;
  st.newsFlags.push(key);
  if (st.newsFlags.length > 3000) st.newsFlags = st.newsFlags.slice(-2000);
  return true;
}

const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

type RecordKind = "openingUS" | "openingGlobal" | "totalGlobal";
const sumArr = (a?: number[]) => (Array.isArray(a) ? a.reduce((x, y) => x + Number(y || 0), 0) : 0);

/**
 * Recordes calculados a partir dos MESMOS filmes que aparecem na Bilheteria
 * (histórico do jogador, lançados, em cartaz e filmes do mercado) — nada de
 * filme que não existe no jogo.
 */
/** Bilheteria total de todos os filmes que já estrearam (mesma base da Bilheteria). */
export function filmTotals(st: GameState) {
  const pool: any[] = [
    ...(st.history || []),
    ...(st.releasedFilms || []),
    ...(st.activeReleases || []).map((r) => ({ ...r, studioNome: st.studio })),
    ...(st.marketFilms || []).filter((f) => f.stage !== "upcoming"),
  ];
  const films = Array.from(new Map(pool.map((f) => [f.id, f])).values());
  return films.map((f) => {
    const rerelease = (f.rereleaseHistory || []).reduce((a: number, r: any) => a + Number(r.global || 0), 0) + Number(f.rereleaseActive?.global || 0);
    const total = (sumArr(f.weeklyGlobal) || Number(f.theatricalGlobal || f.theatrical || 0)) + rerelease;
    return { id: String(f.id), titulo: String(f.titulo || f.title || ""), studio: String(f.studioNome || st.studio), total };
  });
}

const bigLabel = (v: number) => v === 1e9 ? "US$ 1 bilhão" : v === 1.5e9 ? "US$ 1,5 bilhão" : `US$ ${(v / 1e9).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} bilhões`;

export function allTimeRecords(st: GameState, exclude?: Set<string>) {
  const pool: any[] = [
    ...(st.history || []),
    ...(st.releasedFilms || []),
    ...(st.activeReleases || []).map((r) => ({ ...r, studioNome: st.studio })),
    ...(st.marketFilms || []).filter((f) => f.stage !== "upcoming"),
  ];
  const films = Array.from(new Map(pool.map((f) => [f.id, f])).values()).filter((f) => !exclude?.has(f.id));
  const best: Record<RecordKind, RecordEntry> = {
    openingUS: { v: 0, titulo: "", studio: "", year: st.ano },
    openingGlobal: { v: 0, titulo: "", studio: "", year: st.ano },
    totalGlobal: { v: 0, titulo: "", studio: "", year: st.ano },
  };
  films.forEach((f) => {
    const entry = (v: number): RecordEntry => ({ v, titulo: String(f.titulo || f.title || ""), studio: String(f.studioNome || st.studio), year: Number(f.releaseYear || f.ano || st.ano), filmId: f.id });
    const opUS = Number(f.openingUS || f.weeklyUS?.[0] || 0);
    const opG = Number(f.openingGlobal || f.opening || f.weeklyGlobal?.[0] || 0);
    const rerelease = (f.rereleaseHistory || []).reduce((a: number, r: any) => a + Number(r.global || 0), 0) + Number(f.rereleaseActive?.global || 0);
    const total = (sumArr(f.weeklyGlobal) || Number(f.theatricalGlobal || f.theatrical || 0)) + rerelease;
    if (opUS > best.openingUS.v) best.openingUS = entry(opUS);
    if (opG > best.openingGlobal.v) best.openingGlobal = entry(opG);
    if (total > best.totalGlobal.v) best.totalGlobal = entry(total);
  });
  return best;
}

export function seedRecords(st: GameState, exclude?: Set<string>): BoxOfficeRecords {
  const b = allTimeRecords(st, exclude);
  return { ...b, history: [] };
}

/** Recordes antigos (de saves anteriores) apontavam para filmes inventados. */
export function recordsNeedReseed(rec?: BoxOfficeRecords | null) {
  if (!rec || !rec.openingUS) return true;
  return (["openingUS", "openingGlobal", "totalGlobal"] as const).some((k) => rec[k]?.legacy || (rec[k]?.v > 0 && !rec[k]?.filmId));
}

/** Gênero em forma de adjetivo/locução, para manchetes de recorde. */
const GENRE_LABEL: Record<string, string> = {
  acao: "de um filme de ação", comedia: "de uma comédia", drama: "de um drama", terror: "de um filme de terror", horror: "de um filme de horror",
  slasher: "de um slasher", romance: "de um romance", ficcao: "de uma ficção científica", animacao: "de uma animação", suspense: "de um suspense",
  musical: "de um musical", biografico: "de uma cinebiografia", fantasia: "de uma fantasia", thriller: "de um thriller", crime: "de um filme policial",
  monstro: "de um filme de monstro", western: "de um faroeste", holiday: "de um filme de fim de ano", aventura: "de uma aventura",
};

const US_BARRIERS = [100e6, 150e6, 200e6, 250e6, 300e6, 350e6, 400e6];
const GLOBAL_OPEN_BARRIERS = [300e6, 500e6, 750e6, 1e9];
const TOTAL_BARRIERS = [2e9, 2.5e9, 3e9];
const mi = (v: number) => `US$ ${Math.round(v / 1e6)} milhões`;
const bil = (v: number) => `US$ ${(v / 1e9).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} bilhões`;

function setRecord(rec: BoxOfficeRecords, kind: RecordKind, entry: RecordEntry) {
  const prev = rec[kind];
  if (prev.filmId !== entry.filmId && prev.v > 0) rec.history = [{ kind, entry: { ...prev } }, ...(rec.history || [])].slice(0, 40);
  rec[kind] = entry;
  return prev;
}

/** Confere recordes de estreia (EUA/mundo) e de bilheteria total. */
function checkRecords(st: GameState) {
  const wk = st.lastWeekend;
  if (recordsNeedReseed(st.records)) {
    // Base = melhor filme que já existe no jogo, sem contar as estreias desta semana.
    st.records = seedRecords(st, new Set((wk?.rows || []).filter((r) => r.isNew).map((r) => r.id)));
  }
  const rec = st.records!;
  const prevText = (p: RecordEntry) => (p.v > 0 && p.titulo ? `"${p.titulo}" (${p.studio}, ${p.year})` : "");
  (wk?.rows || []).filter((r) => r.isNew).forEach((r) => {
    const player = r.isPlayer;
    let barrierUS = false, barrierG = false;
    // Barreiras inéditas (EUA)
    US_BARRIERS.forEach((b) => {
      if (r.us >= b && rec.openingUS.v < b && flag(st, `first-us-${b}`)) {
        barrierUS = true;
        pushNews(st, { id: `rec-us-${b}`, cat: "recordes", studio: r.studioNome, filmId: r.id, tone: "up", weight: 9 + (player ? 2 : 0),
          headline: `"${r.titulo}" é o primeiro filme da história a estrear com mais de ${mi(b)} nos EUA`,
          body: `Com ${fmt(r.us)} no fim de semana de estreia, a ${r.studioNome} rompe uma barreira que parecia impossível para Hollywood.` });
      }
    });
    if (r.us > rec.openingUS.v) {
      const big = rec.openingUS.v > 0 && r.us >= rec.openingUS.v * 1.03;
      const prev = setRecord(rec, "openingUS", { v: r.us, titulo: r.titulo, studio: r.studioNome, year: st.ano, filmId: r.id });
      if (big && !barrierUS) pushNews(st, { id: `rec-open-${r.id}`, cat: "recordes", studio: r.studioNome, filmId: r.id, tone: "up", weight: 8 + (player ? 2 : 0),
        headline: pick([`"${r.titulo}" tem a maior estreia da história nos EUA`, `Recorde! "${r.titulo}" faz a maior abertura de todos os tempos nos EUA`]),
        body: prevText(prev) ? `${fmt(r.us)} no primeiro fim de semana. O recorde anterior era de "${prev.titulo}" (${prev.studio}, ${prev.year}), com ${fmt(prev.v)}.` : `${fmt(r.us)} no primeiro fim de semana nos EUA.` });
    }
    GLOBAL_OPEN_BARRIERS.forEach((b) => {
      if (r.global >= b && rec.openingGlobal.v < b && flag(st, `first-gopen-${b}`)) {
        barrierG = true;
        pushNews(st, { id: `rec-gopen-${b}`, cat: "recordes", studio: r.studioNome, filmId: r.id, tone: "up", weight: 8 + (player ? 2 : 0),
          headline: `Primeira estreia mundial acima de ${b >= 1e9 ? "US$ 1 bilhão" : mi(b)}: "${r.titulo}" faz história`,
          body: `O filme da ${r.studioNome} abriu com ${fmt(r.global)} somando todos os mercados.` });
      }
    });
    if (r.global > rec.openingGlobal.v) {
      const big = rec.openingGlobal.v > 0 && r.global >= rec.openingGlobal.v * 1.03;
      const prev = setRecord(rec, "openingGlobal", { v: r.global, titulo: r.titulo, studio: r.studioNome, year: st.ano, filmId: r.id });
      if (big && !barrierG) pushNews(st, { id: `rec-gopen-${r.id}`, cat: "recordes", studio: r.studioNome, filmId: r.id, tone: "up", weight: 7 + (player ? 2 : 0),
        headline: `"${r.titulo}" faz a maior estreia mundial da história`,
        body: prevText(prev) ? `${fmt(r.global)} no mundo no fim de semana de abertura, superando "${prev.titulo}" (${prev.year}, ${fmt(prev.v)}).` : `${fmt(r.global)} no mundo no fim de semana de abertura.` });
    }
  });
  // Fim de semana do mercado inteiro (todos os filmes somados).
  const nowAbs = st.ano * 52 + st.week;
  if (rec.weekendSeed == null) rec.weekendSeed = nowAbs;
  // Só vira manchete depois de meio ano medindo (antes disso a marca ainda está "se formando").
  const weekendMature = nowAbs - rec.weekendSeed >= 26;
  if (wk && wk.totalUS > 0) {
    const label = `Fim de semana de ${gameDateLabel(wk.year, wk.week)}`;
    const prevUS = rec.weekendUS;
    if (!prevUS || wk.totalUS > prevUS.v) {
      rec.weekendUS = { v: wk.totalUS, titulo: label, studio: wk.rows[0]?.titulo || "—", year: st.ano };
      if (weekendMature && prevUS && prevUS.v > 0 && wk.totalUS >= prevUS.v * 1.02) {
        const leader = wk.rows[0];
        pushNews(st, { id: `rec-wkd-${st.ano}-${st.week}`, cat: "recordes", studio: leader?.studioNome || "Mercado", filmId: leader?.id, tone: "up", weight: 8,
          headline: `Maior fim de semana da história nos EUA: ${fmt(wk.totalUS)} somando todos os filmes`,
          body: `Os cinemas americanos nunca venderam tanto num único fim de semana. ${leader ? `"${leader.titulo}" (${leader.studioNome}) liderou com ${fmt(leader.us)}. ` : ""}O recorde anterior era de ${fmt(prevUS.v)} (${prevUS.year}).` });
      }
    }
    const tg = Number(wk.totalGlobal || 0);
    const prevG = rec.weekendGlobal;
    if (tg > 0 && (!prevG || tg > prevG.v)) {
      rec.weekendGlobal = { v: tg, titulo: label, studio: wk.rows[0]?.titulo || "—", year: st.ano };
      if (weekendMature && prevG && prevG.v > 0 && tg >= prevG.v * 1.03 && !(prevUS && wk.totalUS > prevUS.v)) {
        pushNews(st, { id: `rec-wkg-${st.ano}-${st.week}`, cat: "recordes", studio: wk.rows[0]?.studioNome || "Mercado", filmId: wk.rows[0]?.id, tone: "up", weight: 7,
          headline: `Fim de semana histórico: cinemas do mundo faturam ${fmt(tg)}`,
          body: `A soma de todos os filmes em cartaz no planeta bateu o recorde anterior, de ${fmt(prevG.v)} (${prevG.year}).` });
      }
    }
  }
  // Maior estreia de cada gênero.
  if (!rec.genreOpen) {
    // Base: a maior estreia de cada gênero entre os filmes que já existem.
    rec.genreOpen = {};
    ([...st.history, ...(st.releasedFilms || []), ...st.marketFilms, ...st.activeReleases] as any[]).forEach((f) => {
      const g = String(f.genreId || f.genre || "");
      const v = Number(f.openingUS || f.weeklyUS?.[0] || 0);
      if (!g || !(v > 0)) return;
      if (!rec.genreOpen![g] || v > rec.genreOpen![g].v) rec.genreOpen![g] = { v, titulo: filmTitle(f), studio: f.studioNome || st.studio, year: Number(f.releaseYear || f.ano || st.ano), filmId: f.id };
    });
  }
  (wk?.rows || []).filter((r) => r.isNew).forEach((r) => {
    const f: any = st.activeReleases.find((x) => x.id === r.id) || st.marketFilms.find((x) => x.id === r.id);
    const g = String(f?.genreId || f?.genre || "");
    if (!g || g === "super" || r.us < 30e6) return;
    const prev = rec.genreOpen![g];
    if (!prev || r.us > prev.v) {
      rec.genreOpen![g] = { v: r.us, titulo: r.titulo, studio: r.studioNome, year: st.ano, filmId: r.id };
      if (prev && prev.v > 0 && r.us >= prev.v * 1.12 && r.us < rec.openingUS.v) {
        const nome = GENRE_LABEL[g] || g;
        pushNews(st, { id: `rec-genre-${r.id}`, cat: "recordes", studio: r.studioNome, filmId: r.id, tone: "up", weight: 6 + (r.isPlayer ? 2 : 0),
          headline: `"${r.titulo}" faz a maior estreia ${nome} da história`,
          body: `${fmt(r.us)} no fim de semana de abertura nos EUA, superando "${prev.titulo}" (${prev.studio}, ${prev.year}), que tinha ${fmt(prev.v)}.` });
      }
    }
  });
  // Bilheteria total
  const live = [
    ...st.activeReleases.filter((r) => r.stage === "cinema").map((r) => ({ id: r.id, titulo: r.titulo, studio: st.studio, g: Number(r.theatricalGlobal || 0), player: true })),
    ...st.marketFilms.filter((f) => f.stage === "cinema").map((f) => ({ id: f.id, titulo: f.titulo, studio: f.studioNome, g: Number(f.theatrical || 0), player: false })),
  ];
  live.forEach((f) => {
    let barrierT = false;
    TOTAL_BARRIERS.forEach((b) => {
      if (f.g >= b && rec.totalGlobal.v < b && flag(st, `first-total-${b}`)) {
        barrierT = true;
        pushNews(st, { id: `rec-total-${b}`, cat: "recordes", studio: f.studio, filmId: f.id, tone: "up", weight: 10 + (f.player ? 2 : 0),
          headline: `"${f.titulo}" é o primeiro filme da história a passar de ${bil(b)}`,
          body: `A produção da ${f.studio} acumula ${fmt(f.g)} no mundo e entra para a história do cinema.` });
      }
    });
    if (f.g > rec.totalGlobal.v) {
      if (rec.totalGlobal.filmId === f.id) { rec.totalGlobal.v = f.g; return; }
      const prev = setRecord(rec, "totalGlobal", { v: f.g, titulo: f.titulo, studio: f.studio, year: st.ano, filmId: f.id });
      if (!barrierT && prev.v > 0) pushNews(st, { id: `rec-total-${f.id}`, cat: "recordes", studio: f.studio, filmId: f.id, tone: "up", weight: 10 + (f.player ? 2 : 0),
        headline: `"${f.titulo}" se torna a maior bilheteria de todos os tempos`,
        body: prevText(prev) ? `Com ${fmt(f.g)}, o filme da ${f.studio} supera "${prev.titulo}" (${prev.studio}, ${prev.year}), que tinha ${fmt(prev.v)}.` : `O filme da ${f.studio} acumula ${fmt(f.g)} no mundo.` });
    }
  });
}

/** Notícias geradas a cada semana, depois que o fim de semana é apurado. */
export function weeklyNews(st: GameState) {
  const wk = st.lastWeekend;
  checkRecords(st);
  // 1) Líder do fim de semana
  const top = wk?.rows?.[0];
  if (top && top.us > 0) {
    const second = wk!.rows[1];
    const isNew = top.isNew;
    pushNews(st, {
      id: `top-${st.ano}-${st.week}`,
      cat: "bilheteria",
      studio: top.studioNome,
      filmId: top.id,
      tone: "up",
      weight: (isNew ? 4 : 3) + (top.isPlayer ? 2 : 0) + (top.us >= 100e6 ? 2 : 0),
      headline: isNew
        ? pick([`"${top.titulo}" estreia em 1º lugar com ${fmt(top.us)}`, `"${top.titulo}" domina o fim de semana de estreia: ${fmt(top.us)}`])
        : pick([`"${top.titulo}" segue no topo pela ${top.weekend}ª semana`, `Ninguém segura "${top.titulo}": ${fmt(top.us)} no ${top.weekend}º fim de semana`]),
      body: `O filme da ${top.studioNome} faturou ${fmt(top.us)} nos EUA e já soma ${fmt(top.totalGlobal)} no mundo.${second ? ` Em 2º lugar ficou "${second.titulo}" (${second.studioNome}), com ${fmt(second.us)}.` : ""}`,
    });
  }
  // 2) Estreias fortes (além do líder)
  (wk?.rows || []).slice(1).filter((r) => r.isNew && (r.us >= 25e6 || r.isPlayer)).slice(0, 2).forEach((r) => {
    pushNews(st, {
      id: `open-${r.id}`, cat: "estreias", studio: r.studioNome, filmId: r.id, tone: r.us >= 25e6 ? "up" : "neutral",
      weight: 2 + (r.isPlayer ? 2 : 0) + (r.us >= 60e6 ? 1 : 0),
      headline: `"${r.titulo}" abre com ${fmt(r.us)} nos EUA`,
      body: `A estreia da ${r.studioNome} ficou em ${wk!.rows.indexOf(r) + 1}º lugar no fim de semana, com ${fmt(r.global)} no mundo.`,
    });
  });
  // 3) Clube do bilhão e marcos de bilheteria
  const live = [
    ...st.activeReleases.filter((r) => r.stage === "cinema").map((r) => ({ id: r.id, titulo: r.titulo, studio: st.studio, g: Number(r.theatricalGlobal || 0), player: true })),
    ...st.marketFilms.filter((f) => f.stage === "cinema").map((f) => ({ id: f.id, titulo: f.titulo, studio: f.studioNome, g: Number(f.theatrical || 0), player: false })),
  ];
  const pool = filmTotals(st);
  live.forEach((f) => {
    const levels: number[] = [3e9, 2.5e9, 2e9, 1.5e9, 1e9, 500e6];
    levels.some((lvl, i) => {
      if (!(f.g >= lvl && flag(st, `mile-${lvl}-${f.id}`))) return false;
      // marcos menores já ficam implícitos: não viram manchete atrasada
      levels.slice(i + 1).forEach((low) => flag(st, `mile-${low}-${f.id}`));
      if (lvl < 1e9) {
        pushNews(st, { cat: "bilheteria", studio: f.studio, filmId: f.id, tone: "up", weight: 2 + (f.player ? 2 : 0),
          headline: `"${f.titulo}" passa de US$ 500 milhões no mundo`,
          body: `Com ${fmt(f.g)} acumulados, o filme da ${f.studio} é um dos grandes sucessos do ano.` });
        return true;
      }
      const others = pool.filter((x) => x.id !== f.id);
      const histCount = others.filter((x) => x.total >= lvl).length;
      const studioCount = others.filter((x) => x.studio === f.studio && x.total >= lvl).length;
      const studioRank = 1 + others.filter((x) => x.studio === f.studio && x.total > f.g).length;
      const allRank = 1 + others.filter((x) => x.total > f.g).length;
      const label = bigLabel(lvl);
      // O 1º filme acima de 2B+ já ganha a manchete de recorde histórico.
      if (histCount === 0 && lvl >= 2e9) return true;
      const headline = histCount === 0
        ? `"${f.titulo}" é o primeiro filme da história a passar de ${label}`
        : studioCount === 0
        ? `"${f.titulo}" é o primeiro filme da ${f.studio} a passar de ${label}`
        : lvl === 1e9 ? `"${f.titulo}" entra para o clube do bilhão`
        : `"${f.titulo}" passa de ${label} no mundo`;
      const parts = [allRank === 1 ? `Com ${fmt(f.g)} acumulados no mundo, o filme é a maior bilheteria de todos os tempos.` : `Com ${fmt(f.g)} acumulados no mundo, o filme é a ${allRank}ª maior bilheteria de todos os tempos.`];
      if (histCount > 0) parts.push(`É o ${histCount + 1}º filme da história a passar de ${label}.`);
      if (studioCount > 0) parts.push(`Para a ${f.studio}, é o ${studioCount + 1}º filme acima de ${label}.`);
      parts.push(studioRank === 1 ? `Já é a maior bilheteria da história da ${f.studio}.` : `Já é a ${studioRank}ª maior bilheteria da história da ${f.studio}.`);
      pushNews(st, { cat: histCount === 0 ? "recordes" : "bilheteria", studio: f.studio, filmId: f.id, tone: "up",
        weight: (histCount === 0 ? 9 : studioCount === 0 ? 7 : 5) + (lvl >= 2e9 ? 1 : 0) + (f.player ? 2 : 0), headline, body: parts.join(" ") });
      for (let r = studioRank; r <= 3; r++) flag(st, `srank-${f.id}-${r}`);
      if (f.player) st.newsQueue.push({ id: `bil-${lvl}-${f.id}`, kind: "milestone", title: `🏆 ${label}!`, text: `${headline}. ${parts.join(" ")}` });
      return true;
    });
    // Subiu no ranking do próprio estúdio (sem precisar cruzar um marco).
    const studioFilms = pool.filter((x) => x.studio === f.studio);
    const rank = 1 + studioFilms.filter((x) => x.id !== f.id && x.total > f.g).length;
    const minGross = f.player ? 100e6 : 500e6;
    if (studioFilms.length >= 3 && f.g >= minGross && rank <= (f.player ? 3 : 1) && flag(st, `srank-${f.id}-${rank}`)) {
      // posições piores já ficam implícitas
      for (let r = rank + 1; r <= 3; r++) flag(st, `srank-${f.id}-${r}`);
      const passed = studioFilms.filter((x) => x.id !== f.id && x.total <= f.g).sort((a, b) => b.total - a.total)[0];
      pushNews(st, { cat: "bilheteria", studio: f.studio, filmId: f.id, tone: "up", weight: (rank === 1 ? 5 : 3) + (f.player ? 2 : 0),
        headline: rank === 1 ? `"${f.titulo}" se torna a maior bilheteria da história da ${f.studio}` : `"${f.titulo}" já é a ${rank}ª maior bilheteria da ${f.studio}`,
        body: passed ? `Com ${fmt(f.g)} no mundo, o filme passou "${passed.titulo}" (${fmt(passed.total)}).` : `O filme soma ${fmt(f.g)} no mundo.` });
    }
  });
  // 4) Fim da temporada nos cinemas: fracassos e surpresas dos rivais
  st.marketFilms.filter((f) => f.stage === "cinema" && f.weeklyUS.length >= f.cinemaWeeksTotal).forEach((f) => {
    if (!flag(st, `run-${f.id}`)) return;
    const cost = Number(f.filmBudget || 0) + Number(f.marketing || 0);
    const g = Number(f.theatrical || 0);
    if (cost > 0 && g < cost * 0.9) {
      pushNews(st, { cat: "mercado", studio: f.studioNome, filmId: f.id, tone: "down", weight: cost >= 150e6 ? 4 : 2,
        headline: pick([`"${f.titulo}" vira fracasso para a ${f.studioNome}`, `Prejuízo à vista: "${f.titulo}" decepciona nas bilheterias`]),
        body: `O filme custou cerca de ${fmt(cost)} entre produção e marketing e encerrou a temporada nos cinemas com apenas ${fmt(g)} no mundo.` });
    } else if (cost > 0 && g >= cost * 4 && g >= 200e6) {
      pushNews(st, { cat: "mercado", studio: f.studioNome, filmId: f.id, tone: "up", weight: 3,
        headline: `"${f.titulo}" é o grande sucesso da ${f.studioNome}`,
        body: `Com ${fmt(g)} no mundo para um custo de ${fmt(cost)}, o filme rendeu mais de ${Math.floor(g / cost)}x o investimento.` });
    }
  });
  // 5) Anúncios de lançamentos dos rivais (franquias e grandes produções)
  st.marketFilms.filter((f) => f.stage === "upcoming" && ((f.franchise && f.franchise !== "Sem franquia") || Number(f.filmBudget || 0) >= 150e6))
    .filter((f) => flag(st, `ann-${f.id}`)).slice(0, 2).forEach((f) => {
      const franchise = f.franchise && f.franchise !== "Sem franquia";
      pushNews(st, { cat: "producao", studio: f.studioNome, filmId: f.id, tone: "neutral", weight: franchise ? 2 : 1,
        headline: franchise ? `${f.studioNome} marca novo capítulo de ${f.franchise}` : `${f.studioNome} aposta alto em "${f.titulo}"`,
        body: `"${f.titulo}" (${f.genre}) chega aos cinemas em ${gameDateLabel(f.releaseYear, f.releaseWeek)}, com orçamento estimado em ${fmt(f.filmBudget)}.` });
    });
  // 6) Bolsa: maior movimento semanal entre os rivais
  const movers = Object.entries(st.stockMarket || {}).map(([nome, r]) => {
    const h = r.history || [];
    const chg = h.length > 1 ? h[h.length - 1] / h[h.length - 2] - 1 : 0;
    return { nome, ticker: r.ticker, chg, price: r.price };
  }).sort((a, b) => Math.abs(b.chg) - Math.abs(a.chg));
  const m = movers[0];
  if (m && Math.abs(m.chg) >= 0.07) {
    pushNews(st, { cat: "bolsa", studio: m.nome, tone: m.chg > 0 ? "up" : "down", weight: 1,
      headline: `${m.ticker} ${m.chg > 0 ? "dispara" : "despenca"} ${(Math.abs(m.chg) * 100).toFixed(1)}% na semana`,
      body: `As ações da ${m.nome} fecharam a semana cotadas a US$ ${m.price.toFixed(2)}.` });
  }
  // 7) Primeiras reações e embargo da crítica
  criticsNews(st);
}

const OUTLETS = ["Reel Report", "Screen Pulse", "Marquee Daily", "Frame Rate", "CineVerso", "The Projection Booth", "Matinee Weekly", "Close-Up"];

const REACTIONS: Record<"great" | "good" | "weak", { head: string[]; quotes: string[]; tone: NewsItem["tone"] }> = {
  great: {
    tone: "up",
    head: [`Primeiras reações: "{t}" é aclamado após sessão para a imprensa`, `Críticos saem eufóricos da primeira exibição de "{t}"`, `"{t}" arranca aplausos de pé: primeiras reações são arrebatadoras`],
    quotes: ["um dos melhores filmes do ano", "cinema em estado puro", "saí da sessão sem palavras", "já nasce clássico", "emocionante do início ao fim", "a {s} acertou em cheio"],
  },
  good: {
    tone: "up",
    head: [`Primeiras reações a "{t}" são positivas`, `"{t}" agrada nas primeiras sessões para a imprensa`, `Boas notícias para a {s}: primeiras reações a "{t}" animam`],
    quotes: ["diversão garantida", "bem acima do esperado", "um programa sólido para o fim de semana", "elenco afiadíssimo", "não reinventa a roda, mas funciona muito bem"],
  },
  weak: {
    tone: "neutral",
    head: [`Primeiras reações a "{t}" dividem a crítica`, `"{t}" recebe reações mornas em sessão para a imprensa`, `Crítica sai dividida da primeira exibição de "{t}"`],
    quotes: ["tem bons momentos, mas se perde no terceiro ato", "irregular, mas o público pode gostar", "esquecível, apesar do elenco", "promete mais do que entrega", "ok para quem é fã do gênero"],
  },
};

const fill = (x: string, t: string, s: string) => x.replace("{t}", t).replace("{s}", s);

/** Primeiras reações e queda do embargo da crítica (jogador + grandes lançamentos rivais). */
function criticsNews(st: GameState) {
  type C = { id: string; titulo: string; studio: string; critics: number; left: number; player: boolean };
  const pool: C[] = [];
  st.scheduledReleases.forEach((p) => {
    if (p.reviews?.critics == null) return;
    pool.push({ id: p.id, titulo: filmTitle(p), studio: st.studio, critics: p.reviews.critics, left: weeksBetween(st.ano, st.week, p.releaseYear, p.releaseWeek), player: true });
  });
  st.activeReleases.forEach((r: any) => {
    if (r.critics == null || (r.weeklyUS?.length || 0) > 1) return;
    pool.push({ id: r.id, titulo: String(r.titulo), studio: st.studio, critics: Number(r.critics), left: 0, player: true });
  });
  st.marketFilms.filter((f) => (f.stage === "upcoming" || f.stage === "cinema") && f.critics != null && ((f.franchise && f.franchise !== "Sem franquia") || Number(f.filmBudget || 0) >= 120e6))
    .forEach((f) => pool.push({ id: f.id, titulo: f.titulo, studio: f.studioNome, critics: Number(f.critics), left: weeksBetween(st.ano, st.week, f.releaseYear, f.releaseWeek), player: false }));
  let rivalSlots = 3;
  pool.forEach((f) => {
    if (!f.player && rivalSlots <= 0) return;
    const c = Math.round(f.critics);
    const react = firstReactionWeeks(c);
    let used = false;
    if (react != null && f.left >= 0 && f.left <= react && flag(st, `react-${f.id}`)) {
      const kind = c >= 80 ? "great" : c >= 70 ? "good" : "weak";
      const R = REACTIONS[kind];
      const outlets = [...OUTLETS].sort(() => Math.random() - 0.5).slice(0, 2);
      const quotes = [...R.quotes].sort(() => Math.random() - 0.5).slice(0, 2).map((q) => fill(q, f.titulo, f.studio));
      pushNews(st, {
        id: `react-${f.id}`, cat: "estreias", studio: f.studio, filmId: f.id, tone: R.tone,
        weight: (kind === "great" ? 3 : 2) + (f.player ? 2 : 0),
        headline: fill(pick(R.head), f.titulo, f.studio),
        body: `A ${f.studio} exibiu "${f.titulo}" para a imprensa ${f.left > 0 ? `a ${f.left} ${f.left === 1 ? "semana" : "semanas"} da estreia` : "na semana da estreia"}. "${quotes[0]}", escreveu o ${outlets[0]}; o ${outlets[1]} resumiu: "${quotes[1]}". As resenhas completas seguem sob embargo.`,
      });
      used = true;
    }
    if (f.left >= 0 && f.left <= criticsRevealWeeks(c) && flag(st, `embargo-${f.id}`)) {
      const verdict = c >= 90 ? "aclamação quase unânime" : c >= 80 ? "críticas excelentes" : c >= 70 ? "críticas positivas" : c >= 55 ? "críticas mistas" : c >= 35 ? "críticas negativas" : "massacre da crítica";
      const hidden = react == null;
      pushNews(st, {
        id: `embargo-${f.id}`, cat: "estreias", studio: f.studio, filmId: f.id, tone: c >= 70 ? "up" : c >= 55 ? "neutral" : "down",
        weight: (c >= 85 || c < 40 ? 3 : 2) + (f.player ? 2 : 0),
        headline: hidden ? `Sem sessão para a imprensa, "${f.titulo}" estreia com ${c}% no Golden Tomatoes` : `Embargo cai: "${f.titulo}" tem ${c}% de aprovação no Golden Tomatoes`,
        body: hidden
          ? `A ${f.studio} escondeu o filme dos críticos até a estreia — e o motivo ficou claro: ${verdict}.`
          : `As resenhas de "${f.titulo}" foram liberadas ${f.left > 0 ? `a ${f.left} ${f.left === 1 ? "semana" : "semanas"} da estreia` : "na semana da estreia"}: ${verdict}.${c >= 80 ? " Estúdio que libera cedo é estúdio confiante." : ""}`,
      });
      used = true;
    }
    if (used && !f.player) rivalSlots--;
  });
}

export function newsYears(st: GameState) {
  return Array.from(new Set((st.newsFeed || []).map((n) => n.year))).sort((a, b) => b - a);
}
