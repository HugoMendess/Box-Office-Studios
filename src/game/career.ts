/**
 * Carreira do produtor — XP, níveis e marcos ("conquistas com progresso").
 *
 * Diferente do rank do estúdio (tamanho da empresa), a carreira mede feitos:
 * primeiros 200M nos EUA, primeiro bilhão, primeira nota A+, Melhor Filme...
 * Cada marco dá XP conforme a raridade; filmes também dão XP. Subir de nível
 * rende bônus de investidores, reputação e habilidades permanentes.
 */
import type { GameState, HistoryFilm } from "./types";

export type Tier = "bronze" | "prata" | "ouro" | "lenda";
export const TIER_XP: Record<Tier, number> = { bronze: 120, prata: 300, ouro: 700, lenda: 1600 };
export const TIER_LABEL: Record<Tier, string> = { bronze: "Bronze", prata: "Prata", ouro: "Ouro", lenda: "Lenda" };

export type CareerBand = { id: "bronze" | "prata" | "ouro" | "platina" | "lenda"; nome: string };
export const CAREER_BANDS: CareerBand[] = [
  { id: "bronze", nome: "Bronze" },
  { id: "prata", nome: "Prata" },
  { id: "ouro", nome: "Ouro" },
  { id: "platina", nome: "Platina" },
  { id: "lenda", nome: "Lenda" },
];

/** Escada de títulos do produtor: 20 níveis em 5 faixas de 4. */
export const CAREER_LEVELS: { nome: string; icone: string }[] = [
  // Bronze — começando no set
  { nome: "Estagiário de Set", icone: "📋" },
  { nome: "Assistente de Produção", icone: "🎒" },
  { nome: "Coordenador de Produção", icone: "📣" },
  { nome: "Produtor Associado", icone: "🎬" },
  // Prata — o nome nos créditos
  { nome: "Produtor", icone: "🎥" },
  { nome: "Produtor Criativo", icone: "💡" },
  { nome: "Produtor Executivo", icone: "💼" },
  { nome: "Showrunner", icone: "🎞️" },
  // Ouro — comandando o estúdio
  { nome: "Diretor de Desenvolvimento", icone: "📝" },
  { nome: "Executivo de Estúdio", icone: "🏢" },
  { nome: "Vice-Presidente de Produção", icone: "📈" },
  { nome: "Presidente de Estúdio", icone: "🏛️" },
  // Platina — dono do jogo
  { nome: "Magnata do Cinema", icone: "🎩" },
  { nome: "Rei das Bilheterias", icone: "🎟️" },
  { nome: "Arquiteto de Franquias", icone: "🌌" },
  { nome: "Visionário", icone: "🔭" },
  // Lenda — história do cinema
  { nome: "Ícone da Indústria", icone: "🌟" },
  { nome: "Lenda Viva", icone: "🏆" },
  { nome: "Mito do Cinema", icone: "🎭" },
  { nome: "Lenda de Hollywood", icone: "👑" },
];
export const CAREER_TITLES = CAREER_LEVELS.map((l) => l.nome);

/** Título, ícone e faixa (Bronze → Lenda) de um nível. */
export function careerLevelInfo(level: number) {
  const i = Math.max(0, Math.min(CAREER_LEVELS.length - 1, (level || 1) - 1));
  const band = CAREER_BANDS[Math.min(CAREER_BANDS.length - 1, Math.floor(i / 4))];
  return { ...CAREER_LEVELS[i], level: i + 1, band };
}
export const MAX_LEVEL = CAREER_TITLES.length;

export const LEVEL_PERKS: Record<number, { nome: string; desc: string }> = {
  4: { nome: "Olho para talentos", desc: "−5% no cachê de todos os talentos" },
  8: { nome: "Faro de produtor", desc: "+2 pontos na crítica de todos os filmes" },
  12: { nome: "Rede de exibidores", desc: "+4% na estreia de todos os filmes" },
  16: { nome: "Lenda viva", desc: "+2 pontos no público de todos os filmes" },
};

/** XP para ir do nível L para L+1. */
export function xpToNext(level: number) {
  return Math.round(110 * Math.pow(level, 1.4));
}

export function levelReward(level: number) {
  return { cash: Math.round(1.5e6 * Math.pow(level, 1.6) / 1e5) * 1e5, rep: 2 };
}

export function careerPerks(st: Pick<GameState, "career">) {
  const l = st.career?.level || 1;
  return {
    feeDiscount: l >= 4 ? 0.05 : 0,
    criticsBonus: l >= 8 ? 2 : 0,
    openingBonus: l >= 12 ? 0.04 : 0,
    audienceBonus: l >= 16 ? 2 : 0,
  };
}

export function initCareer(): NonNullable<GameState["career"]> {
  return { xp: 0, level: 1, done: {}, stats: { no1Weekends: 0, no1Streak: 0, bestNo1Streak: 0, yearsNo1: 0 }, pendingLevelUp: null };
}

/* ------------------------------------------------------------------ */
/* Métricas                                                             */
/* ------------------------------------------------------------------ */

function myFilms(st: GameState): any[] {
  const seen = new Map<string, any>();
  [...(st.history || []).filter((f) => f.isPlayer !== false), ...(st.activeReleases || [])].forEach((f: any) => seen.set(f.id, f));
  return [...seen.values()];
}
const released = (st: GameState) => myFilms(st).filter((f) => Number(f.theatricalGlobal || f.theatrical || 0) > 0 || f.tier === "streaming");
const maxOf = (arr: any[], fn: (f: any) => number) => arr.reduce((a, f) => Math.max(a, Number(fn(f)) || 0), 0);
const countOf = (arr: any[], fn: (f: any) => boolean) => arr.filter(fn).length;
const finished = (st: GameState) => (st.history || []).filter((f) => f.isPlayer !== false) as HistoryFilm[];
const gradeRank = (g?: string) => ["F", "D-", "D", "D+", "C-", "C", "C+", "B-", "B", "B+", "A-", "A", "A+"].indexOf(g || "");

function awardsCount(st: GameState, kind: "nom" | "win" | "picture") {
  let n = 0;
  (st.awardsHistory || []).forEach((s) => s.categories.forEach((c) => c.nominees.forEach((x) => {
    if (!x.isPlayer) return;
    if (kind === "nom") n++;
    else if (x.filmId === c.winnerId && (kind === "win" || c.id === "filme")) n++;
  })));
  return n;
}

function franchiseStats(st: GameState) {
  const by = new Map<string, { films: number; gross: number }>();
  released(st).forEach((f) => {
    const fr = f.franchise;
    if (!fr || fr === "Sem franquia") return;
    const cur = by.get(fr) || { films: 0, gross: 0 };
    cur.films++;
    cur.gross += Number(f.theatricalGlobal || f.theatrical || 0);
    by.set(fr, cur);
  });
  const vals = [...by.values()];
  return { maxFilms: Math.max(0, ...vals.map((v) => v.films)), maxGross: Math.max(0, ...vals.map((v) => v.gross)) };
}

export type Milestone = {
  id: string;
  cat: string;
  icon: string;
  nome: string;
  desc: string;
  tier: Tier;
  goal: number;
  /** Valor atual da métrica (marco concluído quando >= goal). */
  metric: (st: GameState) => number;
  /** Formatação do progresso. */
  unit?: "money" | "count" | "pct" | "x";
};

const M = 1e6, B = 1e9;

export const MILESTONES: Milestone[] = [
  // ---------- Primeiros passos
  { id: "first-release", cat: "Primeiros passos", icon: "🎬", nome: "Luz, câmera, ação", desc: "Lance seu primeiro filme.", tier: "bronze", goal: 1, metric: (st) => released(st).length, unit: "count" },
  { id: "films-5", cat: "Primeiros passos", icon: "🎞️", nome: "Filmografia", desc: "Lance 5 filmes.", tier: "bronze", goal: 5, metric: (st) => released(st).length, unit: "count" },
  { id: "films-15", cat: "Primeiros passos", icon: "📚", nome: "Catálogo de peso", desc: "Lance 15 filmes.", tier: "prata", goal: 15, metric: (st) => released(st).length, unit: "count" },
  { id: "films-40", cat: "Primeiros passos", icon: "🏭", nome: "Fábrica de sonhos", desc: "Lance 40 filmes.", tier: "ouro", goal: 40, metric: (st) => released(st).length, unit: "count" },
  { id: "genres-5", cat: "Primeiros passos", icon: "🎨", nome: "Versátil", desc: "Lance filmes de 5 gêneros diferentes.", tier: "prata", goal: 5, metric: (st) => new Set(released(st).map((f) => f.genreId)).size, unit: "count" },
  // ---------- Bilheteria EUA
  { id: "us-100", cat: "Bilheteria", icon: "🇺🇸", nome: "Clube dos 100 milhões", desc: "Um filme com US$ 100M nos EUA.", tier: "bronze", goal: 100 * M, metric: (st) => maxOf(released(st), (f) => f.theatricalUS), unit: "money" },
  { id: "us-200", cat: "Bilheteria", icon: "🇺🇸", nome: "Clube dos 200 milhões", desc: "Um filme com US$ 200M nos EUA.", tier: "prata", goal: 200 * M, metric: (st) => maxOf(released(st), (f) => f.theatricalUS), unit: "money" },
  { id: "us-400", cat: "Bilheteria", icon: "🗽", nome: "Fenômeno americano", desc: "Um filme com US$ 400M nos EUA.", tier: "ouro", goal: 400 * M, metric: (st) => maxOf(released(st), (f) => f.theatricalUS), unit: "money" },
  { id: "us-600", cat: "Bilheteria", icon: "🦅", nome: "Recorde doméstico", desc: "Um filme com US$ 600M nos EUA.", tier: "lenda", goal: 600 * M, metric: (st) => maxOf(released(st), (f) => f.theatricalUS), unit: "money" },
  // ---------- Bilheteria mundial
  { id: "ww-500", cat: "Bilheteria", icon: "🌍", nome: "Meio bilhão", desc: "Um filme com US$ 500M no mundo.", tier: "prata", goal: 500 * M, metric: (st) => maxOf(released(st), (f) => f.theatricalGlobal || f.theatrical), unit: "money" },
  { id: "ww-1b", cat: "Bilheteria", icon: "💎", nome: "Clube do Bilhão", desc: "Um filme com US$ 1 bilhão no mundo.", tier: "ouro", goal: 1 * B, metric: (st) => maxOf(released(st), (f) => f.theatricalGlobal || f.theatrical), unit: "money" },
  { id: "ww-1.5b", cat: "Bilheteria", icon: "👑", nome: "Titã das bilheterias", desc: "Um filme com US$ 1,5 bilhão no mundo.", tier: "lenda", goal: 1.5 * B, metric: (st) => maxOf(released(st), (f) => f.theatricalGlobal || f.theatrical), unit: "money" },
  { id: "ww-2b", cat: "Bilheteria", icon: "🌌", nome: "Inalcançável", desc: "Um filme com US$ 2 bilhões no mundo.", tier: "lenda", goal: 2 * B, metric: (st) => maxOf(released(st), (f) => f.theatricalGlobal || f.theatrical), unit: "money" },
  { id: "billion-club-3", cat: "Bilheteria", icon: "💰", nome: "Máquina de bilhões", desc: "Tenha 3 filmes acima de US$ 1 bilhão.", tier: "lenda", goal: 3, metric: (st) => countOf(released(st), (f) => Number(f.theatricalGlobal || f.theatrical || 0) >= 1 * B), unit: "count" },
  // ---------- Estreias e ranking
  { id: "open-50", cat: "Estreias", icon: "🎟️", nome: "Estreia forte", desc: "Abra com US$ 50M nos EUA.", tier: "bronze", goal: 50 * M, metric: (st) => maxOf(released(st), (f) => f.openingUS || f.weeklyUS?.[0]), unit: "money" },
  { id: "open-100", cat: "Estreias", icon: "🔥", nome: "Abertura monstro", desc: "Abra com US$ 100M nos EUA.", tier: "ouro", goal: 100 * M, metric: (st) => maxOf(released(st), (f) => f.openingUS || f.weeklyUS?.[0]), unit: "money" },
  { id: "open-150", cat: "Estreias", icon: "🌋", nome: "Fim de semana histórico", desc: "Abra com US$ 150M nos EUA.", tier: "lenda", goal: 150 * M, metric: (st) => maxOf(released(st), (f) => f.openingUS || f.weeklyUS?.[0]), unit: "money" },
  { id: "no1", cat: "Estreias", icon: "🥇", nome: "Número 1", desc: "Lidere a bilheteria de um fim de semana nos EUA.", tier: "bronze", goal: 1, metric: (st) => st.career?.stats.no1Weekends || 0, unit: "count" },
  { id: "streak-3", cat: "Estreias", icon: "👑", nome: "Reinado", desc: "Fique 3 fins de semana seguidos em 1º lugar.", tier: "prata", goal: 3, metric: (st) => st.career?.stats.bestNo1Streak || 0, unit: "count" },
  { id: "streak-5", cat: "Estreias", icon: "🏰", nome: "Dinastia", desc: "Fique 5 fins de semana seguidos em 1º lugar.", tier: "ouro", goal: 5, metric: (st) => st.career?.stats.bestNo1Streak || 0, unit: "count" },
  { id: "no1-20", cat: "Estreias", icon: "🗓️", nome: "Dono do calendário", desc: "Acumule 20 fins de semana em 1º lugar.", tier: "ouro", goal: 20, metric: (st) => st.career?.stats.no1Weekends || 0, unit: "count" },
  { id: "legs-4x", cat: "Estreias", icon: "🦵", nome: "Pernas de ouro", desc: "Um filme que arrecade 4x a estreia nos EUA.", tier: "ouro", goal: 4, metric: (st) => maxOf(finished(st).filter((f) => Number(f.openingUS || 0) > 3 * M), (f) => Number(f.originalTheatricalUS || f.theatricalUS || 0) / Number(f.openingUS || 1)), unit: "x" },
  // ---------- Crítica e público
  { id: "fresh", cat: "Crítica e público", icon: "🍅", nome: "Tomate Dourado", desc: "Um filme com 75%+ da crítica.", tier: "bronze", goal: 75, metric: (st) => maxOf(released(st), (f) => f.critics), unit: "pct" },
  { id: "acclaim", cat: "Crítica e público", icon: "🏛️", nome: "Aclamação universal", desc: "Um filme com 90%+ da crítica.", tier: "prata", goal: 90, metric: (st) => maxOf(released(st), (f) => f.critics), unit: "pct" },
  { id: "perfect", cat: "Crítica e público", icon: "💯", nome: "Obra-prima", desc: "Um filme com 97%+ da crítica.", tier: "lenda", goal: 97, metric: (st) => maxOf(released(st), (f) => f.critics), unit: "pct" },
  { id: "grade-a", cat: "Crítica e público", icon: "🍿", nome: "O público amou", desc: "Tire nota A no CinemaTrend.", tier: "prata", goal: 1, metric: (st) => countOf(released(st), (f) => gradeRank(f.cinemaScore) >= gradeRank("A")), unit: "count" },
  { id: "grade-aplus", cat: "Crítica e público", icon: "🌟", nome: "A+ raríssimo", desc: "Tire nota A+ no CinemaTrend.", tier: "lenda", goal: 1, metric: (st) => countOf(released(st), (f) => f.cinemaScore === "A+"), unit: "count" },
  { id: "double", cat: "Crítica e público", icon: "🤝", nome: "Crítica e público juntos", desc: "Um filme com 85%+ da crítica e nota A- ou melhor.", tier: "ouro", goal: 1, metric: (st) => countOf(released(st), (f) => Number(f.critics || 0) >= 85 && gradeRank(f.cinemaScore) >= gradeRank("A-")), unit: "count" },
  // ---------- Prêmios
  { id: "nom", cat: "Prêmios", icon: "🎖️", nome: "Indicado", desc: "Receba sua primeira indicação.", tier: "bronze", goal: 1, metric: (st) => awardsCount(st, "nom"), unit: "count" },
  { id: "nom-10", cat: "Prêmios", icon: "📜", nome: "Queridinho da Academia", desc: "Acumule 10 indicações.", tier: "prata", goal: 10, metric: (st) => awardsCount(st, "nom"), unit: "count" },
  { id: "win", cat: "Prêmios", icon: "🏆", nome: "Vencedor", desc: "Ganhe seu primeiro prêmio.", tier: "prata", goal: 1, metric: (st) => awardsCount(st, "win"), unit: "count" },
  { id: "win-10", cat: "Prêmios", icon: "🏺", nome: "Estante cheia", desc: "Ganhe 10 prêmios.", tier: "ouro", goal: 10, metric: (st) => awardsCount(st, "win"), unit: "count" },
  { id: "picture", cat: "Prêmios", icon: "🎬", nome: "Melhor Filme", desc: "Vença a categoria Melhor Filme.", tier: "lenda", goal: 1, metric: (st) => awardsCount(st, "picture"), unit: "count" },
  // ---------- Negócios
  { id: "profit-1", cat: "Negócios", icon: "💵", nome: "No azul", desc: "Termine a carreira de um filme com lucro.", tier: "bronze", goal: 1, metric: (st) => countOf(finished(st), (f) => Number(f.profit || 0) > 0), unit: "count" },
  { id: "profit-100", cat: "Negócios", icon: "💼", nome: "Lucro de 9 dígitos", desc: "Um filme com US$ 100M de lucro.", tier: "prata", goal: 100 * M, metric: (st) => maxOf(finished(st), (f) => f.profit), unit: "money" },
  { id: "profit-500", cat: "Negócios", icon: "🏦", nome: "Mina de ouro", desc: "Um filme com US$ 500M de lucro.", tier: "ouro", goal: 500 * M, metric: (st) => maxOf(finished(st), (f) => f.profit), unit: "money" },
  { id: "cash-1b", cat: "Negócios", icon: "🪙", nome: "Cofre bilionário", desc: "Tenha US$ 1 bilhão em caixa.", tier: "ouro", goal: 1 * B, metric: (st) => Number(st.money || 0), unit: "money" },
  { id: "stock-2x", cat: "Negócios", icon: "📈", nome: "Queridinho de Wall Street", desc: "Ação a 2x o preço do IPO.", tier: "ouro", goal: 2, metric: (st) => st.stock ? st.stock.price / st.stock.ipoPrice : 0, unit: "x" },
  { id: "year-no1", cat: "Negócios", icon: "🏅", nome: "Rei do ano", desc: "Termine um ano como o estúdio nº 1 em bilheteria global.", tier: "lenda", goal: 1, metric: (st) => st.career?.stats.yearsNo1 || 0, unit: "count" },
  // ---------- Franquias
  { id: "sequel", cat: "Franquias", icon: "2️⃣", nome: "Continua...", desc: "Lance uma sequência.", tier: "bronze", goal: 1, metric: (st) => countOf(released(st), (f) => !!f.sequelOfId), unit: "count" },
  { id: "trilogy", cat: "Franquias", icon: "3️⃣", nome: "Trilogia", desc: "Uma franquia com 3 filmes lançados.", tier: "prata", goal: 3, metric: (st) => franchiseStats(st).maxFilms, unit: "count" },
  { id: "saga", cat: "Franquias", icon: "🐉", nome: "Saga épica", desc: "Uma franquia com US$ 3 bilhões no mundo.", tier: "lenda", goal: 3 * B, metric: (st) => franchiseStats(st).maxGross, unit: "money" },
  // ---------- Especiais
  { id: "indie-darling", cat: "Especiais", icon: "💡", nome: "Queridinho indie", desc: "Um filme de até US$ 40M de custo que faça US$ 200M no mundo.", tier: "ouro", goal: 1, metric: (st) => countOf(released(st), (f) => Number(f.cost || 0) > 0 && Number(f.cost) <= 40 * M && Number(f.theatricalGlobal || f.theatrical || 0) >= 200 * M), unit: "count" },
  { id: "global-hit", cat: "Especiais", icon: "🗺️", nome: "Sucesso mundial", desc: "Um filme de US$ 300M+ com 70%+ da bilheteria fora dos EUA.", tier: "prata", goal: 1, metric: (st) => countOf(released(st), (f) => { const g = Number(f.theatricalGlobal || f.theatrical || 0); return g >= 300 * M && Number(f.theatricalIntl || 0) / g >= 0.7; }), unit: "count" },
  { id: "rerelease", cat: "Especiais", icon: "🔁", nome: "Clássico eterno", desc: "Relance um filme e arrecade US$ 50M no relançamento.", tier: "prata", goal: 50 * M, metric: (st) => maxOf(finished(st), (f) => maxOf(f.rereleaseHistory || [], (r: any) => r.global)), unit: "money" },
  { id: "stream-1", cat: "Especiais", icon: "📺", nome: "Topo do streaming", desc: "Estreie em 1º lugar nas paradas de streaming.", tier: "prata", goal: 1, metric: (st) => countOf(released(st), (f) => f.streamingRecord?.rank === 1), unit: "count" },
  { id: "facilities-3", cat: "Especiais", icon: "🏗️", nome: "Complexo de estúdios", desc: "Todas as instalações no nível 3.", tier: "ouro", goal: 3, metric: (st) => Math.min(...["stages", "vfx", "marketing", "distribution", "talent"].map((id) => Number(st.facilities?.[id] || 0))), unit: "count" },
];

/* ------------------------------------------------------------------ */
/* XP e níveis                                                          */
/* ------------------------------------------------------------------ */

function money(n: number) {
  return n >= 1e9 ? "US$ " + (n / 1e9).toFixed(2).replace(/\.?0+$/, "") + "B" : "US$ " + Math.round(n / 1e6) + "M";
}

export function formatProgress(m: Milestone, v: number) {
  if (m.unit === "money") return money(v);
  if (m.unit === "pct") return Math.round(v) + "%";
  if (m.unit === "x") return v.toFixed(1).replace(".", ",") + "x";
  return String(Math.floor(v));
}

export function addXp(st: GameState, amount: number, quiet = false) {
  if (!st.career) st.career = initCareer();
  const c = st.career;
  if (c.level >= MAX_LEVEL || amount <= 0) { c.xp += Math.max(0, amount); return; }
  c.xp += amount;
  const gained: number[] = [];
  while (c.level < MAX_LEVEL && c.xp >= xpToNext(c.level)) {
    c.xp -= xpToNext(c.level);
    c.level += 1;
    gained.push(c.level);
  }
  if (!gained.length || quiet) return;
  // Vários níveis na mesma semana: soma tudo num único aviso.
  const prev = c.pendingLevelUp;
  let cash = prev?.cash || 0;
  let repSum = prev?.rep || 0;
  const perks = [...(prev?.perks || [])];
  gained.forEach((lvl) => {
    const r = levelReward(lvl);
    st.money += r.cash;
    st.rep = Math.min(100, Number(st.rep || 0) + r.rep);
    cash += r.cash;
    repSum += r.rep;
    const perk = LEVEL_PERKS[lvl];
    if (perk) perks.push(`✨ Nova habilidade — ${perk.nome}: ${perk.desc}`);
  });
  const top = gained[gained.length - 1];
  const from = prev?.from ?? gained[0] - 1;
  const rewards = [`💰 Bônus de investidores: ${money(cash)}`, `⭐ +${repSum} de reputação`, ...perks];
  c.pendingLevelUp = { level: top, from, cash, rep: repSum, perks, rewards };
  st.achievements = st.achievements || [];
  if (!st.achievements.find((a) => a.id === "lvl-" + top)) st.achievements.push({ id: "lvl-" + top, txt: `🎖️ Nível ${top}: ${CAREER_TITLES[top - 1]}` });
}

/** XP de cada filme: lançamento e fim de carreira. */
export function xpForRelease(st: GameState) {
  addXp(st, 40);
}
export function xpForCareerEnd(st: GameState, global: number, status: string) {
  const bonus = status === "hit" ? 90 : status === "ok" ? 35 : 10;
  addXp(st, 25 + bonus + Math.min(200, Math.floor(global / 100e6) * 12));
}

/** Atualiza a sequência de fins de semana em 1º lugar (chamado após cada semana). */
export function trackWeekend(st: GameState) {
  if (!st.career) st.career = initCareer();
  const top = st.lastWeekend?.rows?.[0];
  const s = st.career.stats;
  if (top?.isPlayer) {
    s.no1Weekends += 1;
    s.no1Streak += 1;
    s.bestNo1Streak = Math.max(s.bestNo1Streak, s.no1Streak);
  } else {
    s.no1Streak = 0;
  }
}

/** Verifica todos os marcos; novos concluídos rendem XP e uma manchete. */
export function checkMilestones(st: GameState, silent = false) {
  if (!st.career) st.career = initCareer();
  const c = st.career;
  MILESTONES.forEach((m) => {
    if (c.done[m.id]) return;
    let v = 0;
    try { v = m.metric(st); } catch { v = 0; }
    if (!(v >= m.goal)) return;
    c.done[m.id] = { year: st.ano, week: st.week };
    if (silent) { addXp(st, TIER_XP[m.tier], true); return; }
    const xp = TIER_XP[m.tier];
    st.newsQueue.push({ id: "ms-" + m.id, kind: "milestone", title: `🏅 Marco ${TIER_LABEL[m.tier]}: ${m.nome}`, text: `${m.desc} +${xp} XP de carreira.` });
    addXp(st, xp);
  });
}

export function careerSummary(st: GameState) {
  const c = st.career || initCareer();
  const doneCount = MILESTONES.filter((m) => c.done[m.id]).length;
  return { ...c, title: CAREER_TITLES[Math.min(MAX_LEVEL, c.level) - 1], need: xpToNext(c.level), doneCount, total: MILESTONES.length };
}

/** Marcos ainda abertos, ordenados pelo mais próximo de ser concluído. */
export function nextMilestones(st: GameState, n = 3) {
  const c = st.career || initCareer();
  return MILESTONES.filter((m) => !c.done[m.id])
    .map((m) => { let v = 0; try { v = m.metric(st); } catch { v = 0; } return { m, v, pct: Math.max(0, Math.min(1, v / m.goal)) }; })
    .sort((a, b) => b.pct - a.pct || TIER_XP[a.m.tier] - TIER_XP[b.m.tier])
    .slice(0, n);
}
