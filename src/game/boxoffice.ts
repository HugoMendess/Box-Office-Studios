import { cinemaLetter, clamp, rand } from "./helpers";
import type { BudgetTier } from "./types";

const FAMILY_RATINGS = new Set(["G", "PG", "PG-13"]);
const POOR_CINEMA_TRENDS = new Set(["B-", "C+", "C", "C-", "D+", "D", "D-", "F"]);

const GRADES = ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "D-", "F"];
const HORROR_GENRES = new Set(["terror", "horror", "slasher"]);

/**
 * Queda do 2º fim de semana por classificação × nota do CinemaTrend.
 * - G/PG: público familiar não perdoa — B já é ruim, C para baixo é desastre.
 * - PG-13: B ainda passa (fraco), B- para baixo derruba.
 * - R: aguenta até B-; de C para baixo as pernas desabam.
 * - Terror R: A-, B+, B e B- são normais no gênero (que já é "front-loaded").
 */
const LEGS: Record<"family" | "pg13" | "r" | "horror", number[]> = {
  //          A+    A     A-    B+    B     B-    C+    C     C-    D+    D     D-    F
  family:  [0.16, 0.22, 0.30, 0.42, 0.66, 0.70, 0.73, 0.76, 0.79, 0.82, 0.84, 0.86, 0.88],
  pg13:    [0.17, 0.23, 0.30, 0.40, 0.61, 0.65, 0.69, 0.73, 0.76, 0.79, 0.82, 0.85, 0.88],
  r:       [0.16, 0.22, 0.28, 0.35, 0.43, 0.50, 0.56, 0.63, 0.67, 0.72, 0.77, 0.82, 0.87],
  horror:  [0.10, 0.14, 0.22, 0.29, 0.36, 0.42, 0.57, 0.64, 0.68, 0.73, 0.78, 0.83, 0.88],
};
/** A partir de qual nota a recepção é considerada ruim para cada régua. */
const POOR_FROM: Record<keyof typeof LEGS, number> = { family: 4, pg13: 4, r: 7, horror: 7 };

export function gradeIndex(grade: string) {
  const i = GRADES.indexOf(grade);
  return i < 0 ? 4 : i;
}

/**
 * Fôlego do terror por nota: o boca a boca do gênero segura as semanas seguintes.
 * A ≈ 10x a estreia (pernas malucas), A- ≈ 6x, B+ ≈ 4,5x (o ideal), B ≈ 3,3x,
 * B- ≈ 2,7x (aceitável). De C+ para baixo, pernas normais (médias a ruins).
 */
const HORROR_HOLD = [0.78, 0.68, 0.45, 0.3, 0.3, 0.26];
export function horrorHold(genreId: string | undefined, grade: string) {
  if (!HORROR_GENRES.has(genreId || "")) return 0;
  return HORROR_HOLD[gradeIndex(grade)] ?? 0;
}

function legsTable(rating?: string, genreId?: string): keyof typeof LEGS {
  // Fantasia familiar se comporta como saga de evento (régua PG-13), não como infantil.
  if ((rating === "G" || rating === "PG") && genreId === "fantasia") return "pg13";
  if (rating === "G" || rating === "PG") return "family";
  if (HORROR_GENRES.has(genreId || "")) return "horror";
  if (rating === "R" || rating === "NC-17") return "r";
  return "pg13";
}

/**
 * Pernas guiadas pelo público (CinemaTrend). Blockbusters caros e muito
 * divulgados que recebem nota ruim despencam 70%+ no 2º fim de semana: o
 * público de estreia foi comprado pelo marketing e o boca a boca não segura.
 */
export function audienceDrivenDropFactor(opts: {
  baseDrop: number;
  cinemaScore: string;
  rating?: string;
  genreId?: string;
  openingGlobal?: number;
  critics?: number;
  audience?: number;
  decemberSeason?: boolean;
  /** Produção + marketing (escala/hype do lançamento). */
  spend?: number;
}) {
  const table = legsTable(opts.rating, opts.genreId);
  const gi = gradeIndex(opts.cinemaScore);
  let d = LEGS[table][gi];
  // Variação fina dentro da mesma nota (crítica/público exatos).
  d += clamp((opts.baseDrop - 0.3) * 0.25, -0.03, 0.03);
  const poor = gi >= POOR_FROM[table];
  if (poor) {
    // Hype alto + nota ruim = desabamento. Gasto de US$ 400M+ ou estreia gigante
    // empurram a queda para 70–80%.
    const spend = Math.max(0, opts.spend || 0);
    const og = Math.max(0, opts.openingGlobal || 0);
    const hype = clamp(Math.max((spend - 150e6) / 250e6, (og - 120e6) / 250e6), 0, 1);
    const target = 0.72 + (gi - POOR_FROM[table]) * 0.025; // B ≈ 72%, F ≈ 92%+
    d = d + (Math.max(d, target) - d) * hype;
  }
  if (opts.decemberSeason && !poor && gi <= 2 && (opts.critics ?? 0) >= 80) d -= 0.06; // férias de fim de ano
  return clamp(d, 0.05, 0.95);
}

/**
 * Faixas do 2º fim de semana:
 * - Recepção boa: 5% a 58%. Abaixo de ~12% só em fenômeno de público, com
 *   estreia pequena e sem concorrência.
 * - Recepção ruim: 60% a 95%, variando com a nota do público, a crítica, a
 *   decepção dos fãs e a concorrência.
 */
export function secondWeekendBand(d: number, cinemaScore: string, rating?: string, genreId?: string) {
  const table = legsTable(rating, genreId);
  const poor = gradeIndex(cinemaScore) >= POOR_FROM[table];
  if (!poor) return clamp(d, 0.05, 0.58);
  // Acima de ~78% a queda se aproxima de 95% aos poucos, para que B, C e F de
  // um blockbuster rejeitado ainda sejam diferentes entre si.
  if (d > 0.78) d = 0.78 + (1 - Math.exp(-(d - 0.78) / 0.17)) * 0.17;
  return clamp(d, 0.60, 0.95);
}

/** Pressão da concorrência no 2º fim de semana (0 = livre, ~0.1+ = muito disputado). */
export function secondWeekendPressure(ourUS: number, sameWeekUS: number[] = [], nextWeekUS: number[] = []) {
  if (!(ourUS > 0)) return 0;
  return nextWeekUS.reduce((a, c) => a + Math.min(1.5, c / ourUS) * 0.05, 0)
    + sameWeekUS.reduce((a, c) => a + Math.min(1.5, c / ourUS) * 0.025, 0);
}

/** Ajustes finais do 2º fim de semana: crítica, concorrência e estreia pequena. */
export function adjustSecondWeekend(d: number, opts: { cinemaScore: string; rating?: string; genreId?: string; critics: number; openingUS: number; pressure?: number }) {
  const table = legsTable(opts.rating, opts.genreId);
  const gi = gradeIndex(opts.cinemaScore);
  const poor = gi >= POOR_FROM[table];
  const pressure = opts.pressure;
  if (poor) {
    if (opts.critics < 40) d += 0.05; else if (opts.critics < 55) d += 0.02; else if (opts.critics >= 80) d -= 0.03;
    if (pressure != null) d += Math.min(0.10, pressure);
  } else {
    if (opts.critics >= 90 && gi <= 1) d -= 0.03; else if (opts.critics < 50) d += 0.04;
    // Crítica e público aprovando juntos: o boca a boca segura o filme em cartaz.
    if (opts.critics >= 75 && gi <= 3) d -= 0.03;
    if (pressure != null) d += pressure === 0 ? -0.03 : Math.min(0.08, pressure * 0.6);
    // Estreias pequenas com público apaixonado seguram muito melhor.
    if (gi <= 1 && opts.openingUS < 25e6) d -= 0.04;
  }
  return secondWeekendBand(d, opts.cinemaScore, opts.rating, opts.genreId);
}

/**
 * Fenômeno de boca a boca (raríssimo): terror barato, estreia pequena e nota
 * A+ (ou A com crítica altíssima). O público cresce nas semanas seguintes e o
 * filme fica meses em cartaz — US$ 50M podem virar US$ 500M no mundo.
 */
export function isSleeperHit(opts: { genreId?: string; cinemaScore: string; critics: number; production: number; openingUS: number; sequel?: boolean; decemberSeason?: boolean; pressure?: number }) {
  // 1) Terror barato com estreia pequena (estilo "Obsessão").
  if (HORROR_GENRES.has(opts.genreId || "") && opts.production <= 80e6 && opts.openingUS <= 45e6) {
    if (opts.cinemaScore === "A+") return Math.random() < 0.75;
    if (opts.cinemaScore === "A" && opts.critics >= 90) return Math.random() < 0.12;
  }
  // 2) Fenômeno de qualquer gênero e tamanho (estilo "Titanic"/"Avatar"): o
  //    público é apaixonado, a crítica aplaude e o filme sobe no 3º fim de
  //    semana. Raríssimo — o A+ já é difícil — e mais provável nas férias de fim
  //    de ano ou sem concorrência forte.
  if (opts.critics < 85 || opts.openingUS > 110e6) return false;
  let chance = opts.cinemaScore === "A+" ? 0.30 : opts.cinemaScore === "A" && opts.critics >= 92 ? 0.025 : 0;
  if (!chance) return false;
  if (opts.decemberSeason) chance *= 1.6;
  if (opts.pressure === 0) chance *= 1.3;
  else if ((opts.pressure ?? 0) > 0.08) chance *= 0.5;
  if (opts.sequel) chance *= 0.5;
  return Math.random() < chance;
}

/**
 * Pernas da bilheteria — curva semana a semana.
 *
 * O modelo antigo aplicava o MESMO fator de queda em todas as semanas. Um filme
 * com 70% de queda no 2º fim de semana continuava caindo 70% toda semana, e após
 * quatro fins de semana restava 0,3% da estreia (queda acumulada de ~99,7%).
 *
 * Na vida real, a maior queda é a do 2º fim de semana (o público "de estreia"
 * já viu o filme). Depois disso a curva se estabiliza num platô, e só no fim
 * da janela as salas começam a sair de cartaz e a queda volta a crescer.
 *
 *  - `secondWeekendDrop` é o fator calculado pelo boca a boca (dropFactor).
 *  - Nenhuma semana cai mais que 70% (2º FDS) / 58% (demais).
 *  - O internacional estreia de forma escalonada e segura melhor (`intlLegs`).
 */
export function weeklyDrop(opts: {
  secondWeekendDrop: number;
  /** Número do fim de semana sendo calculado (2 = segundo fim de semana). */
  weekend: number;
  region?: "us" | "intl";
  intlLegs?: number;
  /** Bilheteria global acumulada até aqui (saturação do público). */
  cumGlobal?: number;
  /** Fenômeno de boca a boca: cresce nas primeiras semanas e quase não cai. */
  sleeper?: boolean;
  /** Fôlego extra (0–1): achata o platô de quedas (terror bem avaliado). */
  hold?: number;
  /** Lançamento limitado que deu certo: expande de salas nas semanas 2–4. */
  limited?: boolean;
}) {
  if (opts.limited && opts.sleeper) {
    const w = opts.weekend;
    // Cresce enquanto ganha salas (x1.8, x1.4, x1.12) e depois vive de boca a boca.
    let drop = w === 2 ? -0.8 : w === 3 ? -0.4 : w === 4 ? -0.12 : w === 5 ? 0.08 : w <= 10 ? 0.19 : 0.19 + 0.03 * (w - 10);
    if (opts.region === "intl" && drop > 0) drop *= clamp(opts.intlLegs ?? 0.92, 0.75, 1);
    drop += saturationDrop(opts.cumGlobal || 0);
    return clamp(drop, -1.0, 0.6);
  }
  if (opts.sleeper) {
    const w = opts.weekend;
    // 2º FDS segura (5–7%), 3º FDS SOBE, depois cai devagar por meses.
    let drop = w === 2 ? 0.06 : w === 3 ? -0.1 : w === 4 ? 0.03 : w === 5 ? 0.1 : w <= 10 ? 0.19 : 0.19 + 0.03 * (w - 10);
    if (opts.region === "intl" && drop > 0) drop *= clamp(opts.intlLegs ?? 0.92, 0.75, 1);
    drop += saturationDrop(opts.cumGlobal || 0);
    return clamp(drop, -0.2, 0.6);
  }
  const d2 = clamp(Number(opts.secondWeekendDrop) || 0.4, 0.05, 0.95);
  // Platô mínimo de 24%: mesmo filmes adorados perdem ~1/4 do público por
  // semana depois do início, o que limita multiplicadores a níveis reais (~3–4x).
  // Filmes rejeitados continuam afundando: o platô deles é bem mais alto.
  // Do 3º fim de semana em diante: a queda converge para um platô que depende
  // de quão bem o filme segurou o 2º FDS (22% para fenômenos, ~56% para fracassos).
  const hold = clamp(opts.hold || 0, 0, 0.8);
  const plateau = clamp(0.13 + d2 * 0.42, 0.19, 0.56) * (1 - hold);
  const k = Math.max(0, opts.weekend - 2);
  let drop = plateau + (d2 - plateau) * Math.pow(0.58, k);
  // Fim da janela: salas saem de cartaz, a queda volta a acelerar de leve.
  if (opts.weekend >= 8) drop += Math.min(0.12, 0.025 * (opts.weekend - 7)) * (1 - hold);
  drop = Math.min(drop, opts.weekend <= 2 ? 0.95 : opts.weekend === 3 ? 0.78 : 0.68);
  if (opts.region === "intl") drop *= clamp(opts.intlLegs ?? 0.92, 0.75, 1);
  drop += saturationDrop(opts.cumGlobal || 0);
  return clamp(drop, opts.weekend <= 2 ? 0.04 : 0.06, 0.95);
}

/**
 * Concorrência do fim de semana: filmes que estreiam na mesma data disputam o
 * mesmo público, e os da semana anterior (no 2º fim de semana) também pesam,
 * com metade da força. Um fim de semana livre rende um pequeno bônus.
 */
export function competitionDrag(ourUS: number, sameWeekUS: number[], holdoverUS: number[]) {
  if (!(ourUS > 0)) return 1;
  const strongHold = holdoverUS.some((h) => h >= ourUS * 0.5);
  if (!sameWeekUS.length && !strongHold) return 1.05;
  const pressure = sameWeekUS.reduce((a, c) => a + Math.min(1.5, c / ourUS) * 0.10, 0)
    + holdoverUS.reduce((a, h) => a + Math.min(1.5, h / ourUS) * 0.05, 0);
  return clamp(1 - pressure, 0.65, 1);
}

/** Janela fixa de cinema (fins de semana) para todos os filmes. */
export const CINEMA_WEEKS = 15;
/** Sucessos que seguem fortes podem ficar até 20 fins de semana em cartaz. */
export const MAX_CINEMA_WEEKS = 20;
/** Clamp da janela de cinema salva (fracassos podem sair antes). */
export function runWeeks(v: unknown) {
  const n = Math.round(Number(v) || CINEMA_WEEKS);
  return Math.max(3, Math.min(MAX_CINEMA_WEEKS, n));
}

/**
 * Carreira projetada nos cinemas, semana a semana, com a saturação do público
 * (a mesma do lançamento real). `scale` = saturationScale da era atual.
 */
export function projectRun(openUS: number, openIntl: number, drop: number, intlLegs: number | undefined, scale: number, maxIntlRatio = Infinity, hold = 0, sleeper = false, limited = false) {
  let u = openUS, i = openIntl, cu = u, ci = i;
  for (let w = 2; w <= CINEMA_WEEKS; w++) {
    const cumGlobal = (cu + ci) / Math.max(0.1, scale);
    u *= 1 - weeklyDrop({ secondWeekendDrop: drop, weekend: w, region: "us", cumGlobal, hold, sleeper, limited });
    i *= 1 - weeklyDrop({ secondWeekendDrop: drop, weekend: w, region: "intl", intlLegs, cumGlobal, hold, sleeper, limited });
    cu += u; ci += i;
  }
  return { us: cu, intl: Math.min(ci, cu * maxIntlRatio) };
}

/** Quantas vezes a estreia o filme deve fazer nos 15 fins de semana (sem saturação). */
export function legsMultiplier(secondWeekendDrop: number, region: "us" | "intl" = "us", intlLegs?: number, sleeper = false) {
  let cur = 1, sum = 1;
  for (let w = 2; w <= CINEMA_WEEKS; w++) {
    cur *= 1 - weeklyDrop({ secondWeekendDrop, weekend: w, region, intlLegs, sleeper });
    sum += cur;
  }
  return sum;
}

/**
 * Saturação: depois de US$ 1,5 bilhão no mundo, quase todo o público potencial
 * já viu o filme. Cada bilhão extra acelera as quedas — 3B vira façanha e
 * 5B fica praticamente fora de alcance.
 */
export function saturationDrop(cumGlobal: number) {
  // Depois de US$ 1B o público potencial vai se esgotando: cada bilhão extra
  // acelera a queda semanal. Passar de US$ 2B exige um fenômeno de verdade.
  // Curva mais íngreme: 1,5B já é raro, 2B exige um fenômeno e 3B+ só
  // aparece depois de muitos anos de mercado crescendo (saturationScale).
  return clamp((cumGlobal - 0.75e9) / 1e9 * 0.45, 0, 0.55);
}

/**
 * Compressão de estreias gigantes (EUA): acima de US$ 105M cada dólar extra
 * de potencial rende ~55%, e acima de US$ 165M só ~32% — empilhar bônus
 * tem retorno decrescente e estreias de US$ 150M+ ficam raras.
 */
export function compressOpening(us: number, rival = false, era = 1) {
  // A "era" do cinema (0.5 → 1) encolhe o teto: no começo da simulação as
  // maiores estreias ficam na casa dos US$ 80–100M e o teto sobe ano a ano.
  const e = Math.max(0.5, Math.min(1, era));
  // Rivais grandes têm máquinas de distribuição maduras: compressão um pouco
  // mais branda mantém alguns blockbusters de US$ 1B+ no mercado a cada ano.
  const [t1, s1, t2, s2] = rival ? [118e6, 0.6, 178e6, 0.35] : [118e6, 0.6, 178e6, 0.35];
  const a = t1 * e, b = t2 * e, sl2 = s2 * e;
  if (us <= a) return us;
  if (us <= b) return a + (us - a) * s1;
  return a + (b - a) * s1 + (us - b) * sl2;
}

/**
 * Participação internacional esperada por gênero (fração do global vinda de
 * fora dos EUA). Fantasia é o gênero mais global do mercado: grandes sagas de
 * fantasia costumam fazer ~70% fora dos EUA.
 */
export const INTL_SHARE: Record<string, number> = {
  // Participação na ESTREIA. Como o internacional segura melhor (intlLegs),
  // a participação no total da carreira fica ~3–6 p.p. acima destes valores.
  fantasia: 0.65, animacao: 0.60, aventura: 0.59, monstro: 0.60, acao: 0.62,
  ficcao: 0.58, super: 0.58, thriller: 0.51, musical: 0.49, terror: 0.48,
  suspense: 0.48, romance: 0.48, horror: 0.46, drama: 0.46, crime: 0.44,
  holiday: 0.41, slasher: 0.41, biografico: 0.40, comedia: 0.36,
  western: 0.34, documentario: 0.32,
};

/** Quão bem o internacional segura semana a semana (multiplica a queda). */
export function defaultIntlLegs(genreId?: string) {
  const g = String(genreId || "");
  if (g === "fantasia") return 0.88;
  if (g === "animacao" || g === "aventura" || g === "monstro") return 0.91;
  if (g === "acao") return 0.91;
  if (g === "ficcao" || g === "super") return 0.93;
  return 0.97;
}

/**
 * Gêneros-evento (super-herói, ação, fantasia...) e produções grandes fazem
 * mais fora dos EUA do que dentro, na estreia e no total: piso de participação.
 */
const WORLD_GENRES = ["super", "acao", "fantasia", "ficcao", "aventura", "animacao", "monstro"];
export function minIntlShare(genreId?: string, tier?: BudgetTier, production = 0) {
  const g = String(genreId || "").toLowerCase();
  if (WORLD_GENRES.includes(g)) return tier === "indie" ? 0.53 : g === "fantasia" ? 0.6 : 0.56;
  if (tier === "block" || production >= 100e6) return 0.53;
  return 0;
}
/** Menor razão internacional/EUA aceitável na estreia. */
export function minIntlRatio(genreId?: string, tier?: BudgetTier, production = 0) {
  const s = minIntlShare(genreId, tier, production);
  return s > 0 ? s / (1 - s) : 0;
}

/** Razão internacional/EUA da estreia, a partir da participação por gênero. */
export function internationalRatio(opts: {
  genreId?: string;
  tier: BudgetTier;
  quality: number;
  marketing: number;
  mktImpact: number;
  distributionLevel?: number;
  intlCampaign?: boolean;
  production?: number;
}) {
  const genre = String(opts.genreId || "").toLowerCase();
  let share = INTL_SHARE[genre] ?? 0.50;
  if (opts.tier === "indie") share -= 0.06;
  else if (opts.tier === "block") share += 0.02;
  share += clamp(((opts.quality - 60) / 100) * 0.10, -0.04, 0.04);
  share += clamp(Math.sqrt(Math.max(0, opts.marketing) / 100e6) * 0.02 + Math.max(0, opts.mktImpact) / 2500, 0, 0.04);
  if (opts.intlCampaign) share += 0.03;
  // Estúdio do jogador: sem escritórios no exterior, alcança menos mercados.
  // Rivais (distributionLevel indefinido) já têm rede de distribuição própria.
  if (opts.distributionLevel != null) share += clamp(opts.distributionLevel, 0, 5) * 0.024 - 0.07;
  // Fantasia de qualidade vira evento global: o mundo inteiro quer ver.
  if (genre === "fantasia" && opts.quality >= 75) share += 0.03;
  share += rand(-0.04, 0.04);
  share = clamp(share, 0.22, genre === "fantasia" ? 0.70 : 0.66);
  share = Math.max(share, minIntlShare(genre, opts.tier, opts.production || 0) + rand(0, 0.03));
  return share / (1 - share);
}

/**
 * Opening weekend. Production is talent + below-the-line (not marketing-only).
 * Full P&A should turn a decent movie into a recoup; no marketing still struggles.
 */
export function computeOpening(opts: {
  production: number;
  quality: number;
  critics: number;
  audience: number;
  marketing: number;
  mktImpact: number;
  trendPct: number;
  inSeason: boolean;
  sequel: boolean;
  eventMult: number;
  tier: BudgetTier;
  genreId?: string;
  rating?: string;
  decemberSeason?: boolean;
  studioMaturity?: number;
  /**
   * Força da marca do estúdio do jogador (0 = recém-fundado, 1 = consolidado).
   * Estúdio novo ainda não tem salas, parceiros e público fiel: a demanda cai.
   */
  brandStrength?: number;
  /** Nível da Rede de Distribuição Internacional (instalação do estúdio). */
  distributionLevel?: number;
  /** Campanha internacional contratada. */
  intlCampaign?: boolean;
  /** Nota do público no CinemaTrend (a mesma exibida no jogo). Guia as pernas. */
  cinemaScore?: string;
  /** Estreias da mesma data e da semana seguinte (US$ EUA), para a queda do 2º FDS. */
  rivalsSameWeek?: number[];
  rivalsNextWeek?: number[];
}) {
  const grade = opts.cinemaScore || cinemaLetter(opts.audience);
  const q = clamp(opts.quality / 100, 0, 1);
  const audienceQ = clamp(opts.audience / 100, 0, 1);
  const production = Math.max(8e6, opts.production);
  // Estúdios recém-criados ainda não têm a mesma força de distribuição, marca e
  // expectativa de um estúdio veterano. A maturidade reduz a chance de aberturas
  // gigantes nos primeiros anos, sem impedir um fenômeno excepcional.
  const maturity = clamp(opts.studioMaturity ?? 1, 0.55, 1);
  const mkt = Math.max(0, opts.marketing);
  const totalBudget = production + mkt;
  const impact = Math.max(0, opts.mktImpact);

  // A bilheteria deve variar bastante. Orçamento, qualidade, público e campanha
  // conseguem produzir aberturas grandes, mas somente uma combinação realmente
  // excepcional vira um fenômeno de bilheteria. O modelo anterior estava
  // conservador demais e comprimia os melhores filmes para poucas centenas de milhões.
  // A produção grande precisa ter escala comercial perceptível. Antes, mesmo
  // um blockbuster de US$300M convertia pouco do investimento em demanda.
  // Qualidade e recepção elevam o potencial; orçamento sozinho não garante hit.
  // Meio-termo de dificuldade: filmes bem feitos de orçamento médio precisam
  // conseguir se pagar. (+50% sobre a base; as estreias gigantes continuam
  // limitadas pela compressão, então o topo quase não muda.)
  const qualityShare = (0.14 + q * 0.24 + audienceQ * 0.09) * 1.5;
  const scaleByTier = opts.tier === "indie" ? 1.05 : opts.tier === "medio" ? 1.24 : 1.20;
  // Marketing is a real gate for theatrical awareness: great reviews do not
  // automatically create an audience. A movie released with almost no campaign
  // should behave like an underexposed indie release and can flop badly.
  // Marketing agora pesa de forma mais legível: a campanha compra awareness,
  // mas o impacto de canais diferentes também conta. Investimento pequeno pode
  // gerar curiosidade, enquanto uma campanha robusta aumenta alcance e abertura.
  // Campanhas fortes devem aparecer principalmente na estreia: combinar muitos
  // canais agora eleva de forma perceptível a procura inicial, sem garantir hit.
  // O gasto e a variedade de canais contam juntos, com retornos decrescentes.
  // A campaign should move the needle without letting spend alone guarantee a hit.
  // Square-root scaling gives large campaigns diminishing returns, while channel
  // impact rewards a varied plan. Tiny campaigns still leave the film underexposed.
  // Retorno decrescente forte: depois de ~US$ 150M a verba extra rende pouco.
  const spendReach = Math.min(Math.sqrt(mkt / 60e6), 1.6 + Math.log1p(Math.max(0, mkt - 154e6) / 150e6) * 0.35);
  const channelReach = Math.sqrt(Math.min(Math.max(0, impact), 90) / 55);
  const campaignBase = clamp(0.38 + spendReach * 0.34 + channelReach * 0.42, 0.38, 1.34);
  const marketingGate = mkt < 500_000 ? 0.10 : mkt < 2_000_000 ? 0.30 : mkt < 5_000_000 ? 0.62 : 1;
  // Cobertura: a campanha precisa ser proporcional ao tamanho do filme. Um
  // blockbuster de US$ 200M com só US$ 12M de TV quase não é notado; ele
  // precisa de algo como 45% da produção em mídia para alcançar todo o público.
  const neededMkt = Math.max(8e6, production * 0.45);
  const coverage = mkt / neededMkt;
  // Filme grande com campanha minúscula quase não é notado (TV Spot sozinho
  // não sustenta um blockbuster).
  const coverageMult = clamp(0.08 + 0.92 * Math.pow(Math.min(1, coverage), 1.1), 0.08, 1);
  const mktBoost = clamp(campaignBase * marketingGate * coverageMult, 0.08, 1.34);
  // Tendência pesa de verdade: gênero em alta + campanha completa num filme
  // grande vira "evento" (é assim que um filme original chega ao bilhão).
  const trendBoost = 0.86 + (clamp(opts.trendPct, 0, 100) / 100) * 0.26;
  const eventHype = production >= 120e6 && coverage >= 0.85 && opts.trendPct >= 75 ? 1 + ((Math.min(100, opts.trendPct) - 75) / 25) * 0.15 * Math.min(1, (coverage - 0.85) / 0.15) : 1;
  const seasonBoost = opts.inSeason ? 1.07 : 0.96;
  const decemberBoost = opts.decemberSeason ? 1.06 : 1;
  const weakFamilySequel = opts.sequel && ["G", "PG", "PG-13"].includes(opts.rating || "") && ["B+", "B", "B-", "C+", "C", "C-", "D+", "D", "D-", "F"].includes(grade);
  const sequelBoost = opts.sequel ? (weakFamilySequel ? 0.88 : 1) : 1;
  const luck = rand(0.91, 1.09);
  // Fenômenos de baixo/médio orçamento são raros, mas possíveis: execução forte,
  // gênero em alta e boca a boca podem transformar um filme barato em um evento.
  const lowBudgetPhenomenon = production <= 75e6 && opts.quality >= 78 && opts.audience >= 82 && opts.trendPct >= 65 && Math.random() < 0.055;
  const breakout = (opts.quality >= 88 && opts.audience >= 88 && Math.random() < (maturity < 0.78 ? 0.025 : 0.055))
    ? rand(1.10, 1.24)
    : lowBudgetPhenomenon ? rand(1.45, 2.25) : 1;

  // O tamanho da produção agora participa explicitamente do alcance do filme.
  // Marketing abre a porta, mas não substitui dinheiro gasto em produção: VFX,
  // sets, fotografia, pós-produção e escala de elenco aumentam o teto comercial.
  const productionScale = clamp(Math.pow(production / 100e6, 0.075), 0.86, 1.22);
  // Marketing affects reach, not production value; total spend has only a small
  // secondary effect so the same campaign isn't counted twice at full strength.
  const totalBudgetScale = clamp(Math.pow(totalBudget / 140e6, 0.05), 0.94, 1.12);
  const genre = String(opts.genreId || "").toLowerCase();
  // Potencial comercial estrutural por gênero. Fantasia, super-herói, aventura,
  // ficção científica e animação familiar têm maior alcance global; drama,
  // romance e documentário dependem muito mais de recepção e custo controlado.
  const genreDemand: Record<string, number> = {
    super: 1.14, fantasia: 1.10, aventura: 1.08, animacao: 1.06,
    ficcao: 1.06, acao: 1.09, monstro: 1.02, holiday: 1.02,
    comedia: 1.03, musical: 0.98, terror: 1.04, horror: 1.02,
    thriller: 0.98, suspense: 0.96, crime: 0.96, slasher: 1.00,
    romance: 0.94, drama: 0.92, biografico: 0.90,
    western: 0.90, documentario: 0.82,
  };
  const genreScale = genreDemand[genre] ?? 1;
  // Filmes baratos rendem mais por dólar investido (terror, comédia, indie):
  // até +60% para produções bem pequenas, sumindo em US$ 40M.
  // Terror é o gênero mais fácil de se pagar: público fiel ao gênero, que vai
  // ao cinema pela premissa e não pelas estrelas ou pela marca do estúdio.
  const isHorror = HORROR_GENRES.has(genre);
  const isLean = ["drama", "thriller", "comedia", "suspense", "crime"].includes(genre);
  const smallBudgetEfficiency = 1 + clamp((40e6 - production) / 40e6, 0, 1) * (isHorror ? 3.4 : isLean ? 1.2 : 0.6);
  const fromProduction =
    smallBudgetEfficiency * production * qualityShare * scaleByTier * productionScale * totalBudgetScale * genreScale * mktBoost * trendBoost * eventHype * seasonBoost * decemberBoost * sequelBoost * luck * breakout * opts.eventMult;
  // Parte do P&A se converte diretamente em awareness e compra de ingressos
  // na estreia; qualidade continua determinando se o público sustenta a procura.
  // Campanha vira ingresso: em gêneros baratos (terror acima de todos) cada
  // dólar de marketing rende bem mais, e o gênero em alta amplifica o efeito.
  // Acima de US$ 60M o retorno da verba extra diminui.
  const awarenessSpend = mkt <= 60e6 ? mkt : 60e6 + (mkt - 60e6) * 0.45;
  // Gênero em baixa ainda tem público fiel: a tendência amplia, mas não zera.
  const trendAmp = 0.78 + clamp(opts.trendPct, 0, 100) / 160;
  const awareness = awarenessSpend * (0.075 + q * 0.075) * (0.58 + impact / 150) * (isHorror ? 4.6 : isLean ? 4.3 : 1.15) * trendAmp;
  // Marca do estúdio do jogador: estúdio novo tem menos salas e parceiros, o
  // consolidado tem mais — mas a diferença é moderada (antes ia de 0,45x a 1x,
  // o que deixava o começo difícil e o fim do jogo fácil demais).
  // Rivais (sem brandStrength) usam a escala cheia, como antes.
  const brand = opts.brandStrength == null ? null : clamp(opts.brandStrength, 0, 1);
  const brandScale = brand == null ? 1 : isHorror ? 0.66 + 0.1 * brand : isLean ? 0.62 + 0.2 * brand : 0.56 + 0.24 * brand;
  const rawUS = Math.max(0.45e6, (fromProduction + awareness) * brandScale);
  // Teto por escala. Aberturas de US$150M+ são tratadas como raras;
  // especialmente nos primeiros anos do estúdio. O teto cresce com maturidade
  // e evita que vários filmes diferentes fiquem artificialmente colados em 190M.
  const baseOpeningCapUS = opts.tier === "indie" ? 95e6 : opts.tier === "medio" ? 225e6 : 360e6;
  const openingCapUS = baseOpeningCapUS * maturity;
  const noMarketingCap = mkt < 500_000 ? 1.5e6 : mkt < 2_000_000 ? 5e6 : Infinity;
  const openingUS = clamp(rawUS, 0.45e6, Math.min(openingCapUS, noMarketingCap));

  // Internacional: modelo por participação de mercado de cada gênero.
  // O modelo anterior somava um bônus pequeno sobre uma base ~1,3x e limitava
  // tudo a 2,2x — por isso fantasia ficava abaixo do que o gênero faz lá fora
  // (sagas de fantasia faturam ~70% do total fora dos EUA, ou seja ~2,3x+).
  const intlRatio = internationalRatio({
    genreId: genre,
    tier: opts.tier,
    quality: opts.quality,
    marketing: opts.marketing,
    mktImpact: opts.mktImpact,
    distributionLevel: opts.distributionLevel,
    intlCampaign: opts.intlCampaign,
    production: opts.production,
  });

  // Quedas mais naturais: boas recepções têm pernas, mas o primeiro fim de semana
  // não deve se repetir quase integralmente por oito semanas.
  // Week-to-week drops are driven primarily by word of mouth. Critics help,
  // audience scores matter slightly more, and marketing has only a modest
  // after-opening effect: awareness can create an opening but cannot replace WOM.
  // A queda inicial é importante, mas não deve destruir a bilheteria de um
  // filme bem recebido em apenas quatro fins de semana. A sustentação passa a
  // depender mais claramente da recepção do público, com quedas severas
  // reservadas a títulos mal avaliados e às exceções específicas abaixo.
  let baseDrop = clamp(
    0.46 - (opts.critics / 100) * 0.10 - (opts.audience / 100) * 0.12 - (impact / 80) * 0.01,
    0.12,
    0.48,
  );
  if (opts.decemberSeason && opts.critics >= 80 && opts.audience >= 80) {
    baseDrop = clamp(baseDrop - 0.09, 0.10, 0.28);
  }
  if (lowBudgetPhenomenon) baseDrop = clamp(baseDrop - 0.05, 0.10, 0.30);
  // Terror bem recebido vira programa de grupo: o boca a boca segura a queda.
  if (isHorror && opts.audience >= 75) baseDrop = clamp(baseDrop - 0.03 - (opts.audience - 75) * 0.002, 0.10, 0.48);
  const dropFactor = audienceDrivenDropFactor({
    baseDrop,
    cinemaScore: grade,
    rating: opts.rating,
    genreId: opts.genreId,
    openingGlobal: openingUS + openingUS * intlRatio,
    critics: opts.critics,
    audience: opts.audience,
    decemberSeason: opts.decemberSeason,
    spend: totalBudget,
  });
  // Estreias gigantes são "front-loaded": o público ansioso vê no primeiro
  // fim de semana e a queda seguinte é maior. Isso evita que todo evento de
  // US$ 200M+ vire automaticamente um filme de US$ 2–3 bilhões.
  const frontload = openingUS >= 170e6 ? 0.10 : openingUS >= 120e6 ? 0.07 : openingUS >= 80e6 ? 0.04 : 0;
  // Sequências são mais "front-loaded": os fãs correm na estreia.
  const sequelFront = opts.sequel ? 0.06 : 0;
  const pressure = opts.rivalsSameWeek || opts.rivalsNextWeek ? secondWeekendPressure(openingUS, opts.rivalsSameWeek, opts.rivalsNextWeek) : undefined;
  let finalDrop = adjustSecondWeekend(dropFactor + frontload + sequelFront, { cinemaScore: grade, rating: opts.rating, genreId: opts.genreId, critics: opts.critics, openingUS, pressure });
  // Sagas de fantasia têm pernas longas: o público volta e o boca a boca segura
  // por meses (o 2º FDS e o platô das semanas seguintes caem menos).
  if (genre === "fantasia") finalDrop = clamp(finalDrop - (gradeIndex(grade) <= 3 ? 0.07 : 0.04), 0.08, 0.95);
  const sleeper = isSleeperHit({ genreId: opts.genreId, cinemaScore: grade, critics: opts.critics, production, openingUS, sequel: opts.sequel, decemberSeason: opts.decemberSeason, pressure });
  return { openingUS, openingIntl: openingUS * intlRatio, dropFactor: finalDrop, intlRatio, intlLegs: defaultIntlLegs(genre), sleeper, hold: horrorHold(genre, grade) };
}


/**
 * Distribuição competitiva de aberturas quando vários filmes chegam ao mesmo fim
 * de semana. O mercado comporta poucos eventos gigantes simultaneamente; filmes
 * fortes demais para a mesma data perdem parte da demanda por salas e público.
 */
export function competitiveOpeningCap(rank: number, marketSize: number, maturity = 1) {
  const m = clamp(maturity, 0.7, 1);
  const caps = marketSize <= 1
    ? [Infinity]
    : marketSize === 2
      ? [285e6, 220e6]
      : marketSize === 3
        ? [255e6, 205e6, 170e6]
        : [225e6, 190e6, 160e6, 130e6];
  const base = caps[Math.min(rank, caps.length - 1)] ?? Infinity;
  // Nos primeiros anos, o teto efetivo é menor. A maturidade nunca reduz um
  // fenômeno abaixo de uma abertura plausível para o tamanho da competição.
  return Number.isFinite(base) ? base * (0.78 + m * 0.22) : Infinity;
}

export function rescaleOpeningSeries(f: {
  weeklyUS: number[]; weeklyIntl: number[]; weeklyGlobal: number[];
  theatrical: number; theatricalUS?: number; theatricalIntl?: number; theatricalGlobal?: number;
  openingUS?: number; openingGlobal?: number; opening?: number; previewUS?: number; previewIntl?: number; previewGlobal?: number; lifetimeGross?: number;
}, nextUS: number) {
  const oldUS = Number(f.openingUS || f.weeklyUS?.[0] || 0);
  if (!oldUS || !Number.isFinite(nextUS) || nextUS <= 0) return;
  const ratio = nextUS / oldUS;
  f.weeklyUS = f.weeklyUS.map((v) => v * ratio);
  f.weeklyIntl = f.weeklyIntl.map((v) => v * ratio);
  f.weeklyGlobal = f.weeklyGlobal.map((v) => v * ratio);
  f.openingUS = nextUS;
  f.openingGlobal = (f.openingGlobal || 0) * ratio;
  f.opening = (f.opening || 0) * ratio;
  f.previewUS = (f.previewUS || 0) * ratio;
  f.previewIntl = (f.previewIntl || 0) * ratio;
  f.previewGlobal = (f.previewGlobal || 0) * ratio;
  f.theatricalUS = (f.theatricalUS || 0) * ratio;
  f.theatricalIntl = (f.theatricalIntl || 0) * ratio;
  f.theatricalGlobal = (f.theatricalGlobal || 0) * ratio;
  f.theatrical = (f.theatrical || 0) * ratio;
  f.lifetimeGross = (f.lifetimeGross || 0) * ratio;
}

export function studioCut(us: number, intl: number) {
  return us * 0.5 + intl * 0.32;
}

export function vodFromTheatrical(theatrical: number, audience: number) {
  return theatrical * 0.12 * (0.55 + (audience / 100) * 0.5);
}

export function blurayFromTheatrical(theatrical: number, audience: number) {
  return theatrical * 0.04 * (0.5 + (audience / 100) * 0.45);
}

export function autoStreamBid(theatrical: number, quality: number, platformMult: number) {
  const gross = Math.max(0, theatrical);
  let minBid = 5e6;
  let maxBid = 10e6;
  if (gross > 700e6) { minBid = 20e6; maxBid = 40e6; }
  else if (gross > 500e6) { minBid = 14e6; maxBid = 24e6; }
  else if (gross >= 300e6) { minBid = 10e6; maxBid = 20e6; }
  const qualityMult = 0.88 + quality / 180;
  return Math.round(clamp(rand(minBid, maxBid) * qualityMult * (0.92 + platformMult * 0.12), minBid, maxBid));
}
