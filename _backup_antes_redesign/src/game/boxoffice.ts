import { cinemaLetter, clamp, rand } from "./helpers";
import type { BudgetTier } from "./types";

const FAMILY_RATINGS = new Set(["G", "PG", "PG-13"]);
const POOR_CINEMA_TRENDS = new Set(["B-", "C+", "C", "C-", "D+", "D", "D-", "F"]);

/**
 * Audience-driven legs: front-loaded family films with weak CinemaTrend and poorly received R-rated horror
 * should collapse sharply after a big opening, while B+ family films retain average legs.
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
}) {
  const openingGlobal = Math.max(0, opts.openingGlobal || 0);
  const family = FAMILY_RATINGS.has(opts.rating || "");
  const poor = POOR_CINEMA_TRENDS.has(opts.cinemaScore);
  const horror = opts.genreId === "terror" || opts.genreId === "horror";
  const december = !!opts.decemberSeason;

  if (december && !poor && (opts.critics ?? 0) >= 80 && (opts.audience ?? 0) >= 80) {
    // Holiday legs: strong word-of-mouth titles can lose under 20% from weekend
    // to weekend, especially when December keeps schools/offices on holiday.
    return clamp(opts.baseDrop, 0.10, 0.19);
  }

  if (horror) {
    // Terror/horror tem uma régua própria de boca a boca. B e B+ são bons
    // resultados para o gênero e ajudam as pernas; A- é fantástico, A é
    // excepcional e A+ é tratado como um evento raríssimo.
    if (opts.cinemaScore === "A+") return clamp(opts.baseDrop - 0.10, 0.10, 0.18);
    if (opts.cinemaScore === "A") return clamp(opts.baseDrop - 0.07, 0.12, 0.22);
    if (opts.cinemaScore === "A-") return clamp(opts.baseDrop - 0.04, 0.16, 0.28);
    if (opts.cinemaScore === "B+") return clamp(Math.min(opts.baseDrop, 0.32), 0.20, 0.32);
    if (opts.cinemaScore === "B") return clamp(Math.min(opts.baseDrop + 0.01, 0.36), 0.23, 0.36);
    if (opts.cinemaScore === "B-") return clamp(Math.min(opts.baseDrop + 0.025, 0.42), 0.28, 0.42);

    // C+ para baixo já é rejeição clara para terror/horror.
    return clamp(Math.max(opts.baseDrop + 0.10, 0.58), 0.58, 0.78);
  }

  if (family && poor) {
    // A huge opening followed by poor word-of-mouth creates a pronounced second-week collapse.
    const giantOpeningBoost = openingGlobal >= 250e6 ? 0.08 : openingGlobal >= 175e6 ? 0.05 : 0;
    return clamp(Math.max(opts.baseDrop + 0.06, 0.48 + giantOpeningBoost), 0.48, 0.64);
  }

  if (family && opts.cinemaScore === "B+") {
    // Solid, average legs: noticeably better than a flop, but deliberately more front-loaded than an A-range hit.
    const giantOpeningBoost = openingGlobal >= 250e6 ? 0.06 : openingGlobal >= 175e6 ? 0.03 : 0;
    return clamp(Math.max(opts.baseDrop + 0.015, 0.36 + giantOpeningBoost), 0.36, 0.46);
  }

  // Quedas semanais realistas: a maioria dos filmes mantém parte do público;
  // grandes quedas ficam reservadas a filmes mal recebidos e casos específicos.
  return clamp(opts.baseDrop, 0.22, 0.48);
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
}) {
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
  const qualityShare = 0.14 + q * 0.24 + audienceQ * 0.09;
  const scaleByTier = opts.tier === "indie" ? 0.90 : opts.tier === "medio" ? 1.07 : 1.20;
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
  const spendReach = Math.sqrt(mkt / 60e6);
  const channelReach = Math.sqrt(Math.max(0, impact) / 55);
  const campaignBase = clamp(0.38 + spendReach * 0.38 + channelReach * 0.48, 0.38, 1.48);
  const marketingGate = mkt < 500_000 ? 0.10 : mkt < 2_000_000 ? 0.30 : mkt < 5_000_000 ? 0.62 : 1;
  const mktBoost = clamp(campaignBase * marketingGate, 0.08, 1.48);
  const trendBoost = 0.94 + (opts.trendPct / 100) * 0.12;
  const seasonBoost = opts.inSeason ? 1.07 : 0.96;
  const decemberBoost = opts.decemberSeason ? 1.06 : 1;
  const weakFamilySequel = opts.sequel && ["G", "PG", "PG-13"].includes(opts.rating || "") && ["B+", "B", "B-", "C+", "C", "C-", "D+", "D", "D-", "F"].includes(cinemaLetter(opts.audience));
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
    super: 1.12, fantasia: 1.10, aventura: 1.08, animacao: 1.06,
    ficcao: 1.05, acao: 1.04, monstro: 1.02, holiday: 1.02,
    comedia: 1.00, musical: 0.98, terror: 0.96, horror: 0.94,
    thriller: 0.98, suspense: 0.96, crime: 0.96, slasher: 0.92,
    romance: 0.94, drama: 0.92, biografico: 0.90,
    western: 0.90, documentario: 0.82,
  };
  const genreScale = genreDemand[genre] ?? 1;
  const fromProduction =
    production * qualityShare * scaleByTier * productionScale * totalBudgetScale * genreScale * mktBoost * trendBoost * seasonBoost * decemberBoost * sequelBoost * luck * breakout * opts.eventMult;
  // Parte do P&A se converte diretamente em awareness e compra de ingressos
  // na estreia; qualidade continua determinando se o público sustenta a procura.
  const awareness = mkt * (0.075 + q * 0.075) * (0.58 + impact / 150);
  const rawUS = Math.max(0.45e6, fromProduction + awareness);
  // Teto por escala. Aberturas de US$150M+ são tratadas como raras;
  // especialmente nos primeiros anos do estúdio. O teto cresce com maturidade
  // e evita que vários filmes diferentes fiquem artificialmente colados em 190M.
  const baseOpeningCapUS = opts.tier === "indie" ? 95e6 : opts.tier === "medio" ? 225e6 : 360e6;
  const openingCapUS = baseOpeningCapUS * maturity;
  const noMarketingCap = mkt < 500_000 ? 1.5e6 : mkt < 2_000_000 ? 5e6 : Infinity;
  const openingUS = clamp(rawUS, 0.45e6, Math.min(openingCapUS, noMarketingCap));

  // Internacional também é forte, mas não deve transformar toda produção grande
  // automaticamente em um evento global de bilhões.
  // A bilheteria internacional costuma superar a norte-americana para muitos
  // gêneros. Fantasia tem apelo global especialmente forte; ação também recebe
  // um bônus moderado. Qualidade e alcance da campanha global aumentam a força
  // internacional sem garantir sucesso a filmes fracos ou pouco divulgados.
  const fantasy = genre.includes("fantasia") || genre.includes("fantasy");
  const action = genre.includes("acao") || genre.includes("ação") || genre.includes("action");
  const qualityLift = clamp(((opts.quality - 60) / 100) * 0.22, -0.08, 0.10);
  const campaignLift = clamp(Math.sqrt(Math.max(0, opts.marketing) / 100e6) * 0.10
    + Math.sqrt(Math.max(0, opts.mktImpact) / 100) * 0.06, 0, 0.20);
  const internationalGenreLift: Record<string, number> = {
    fantasia: 0.40, super: 0.36, aventura: 0.30, animacao: 0.28,
    ficcao: 0.24, acao: 0.18, monstro: 0.14, holiday: 0.12,
    comedia: 0.06, musical: 0.04, terror: 0.02, horror: 0.00,
    thriller: 0.02, suspense: 0.00, crime: -0.02, romance: -0.04,
    drama: -0.08, biografico: -0.10, western: -0.12,
    documentario: -0.18, slasher: -0.08,
  };
  const genreLift = internationalGenreLift[genre] ?? (fantasy ? 0.40 : action ? 0.16 : 0);
  const tierBase = opts.tier === "indie" ? 0.90 : opts.tier === "medio" ? 1.12 : 1.28;
  const intlRatio = clamp(rand(tierBase - 0.16, tierBase + 0.18) + genreLift + qualityLift + campaignLift, 0.55, 2.20);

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
  const dropFactor = audienceDrivenDropFactor({
    baseDrop,
    cinemaScore: cinemaLetter(opts.audience),
    rating: opts.rating,
    genreId: opts.genreId,
    openingGlobal: openingUS + openingUS * intlRatio,
    critics: opts.critics,
    audience: opts.audience,
    decemberSeason: opts.decemberSeason,
  });
  return { openingUS, openingIntl: openingUS * intlRatio, dropFactor, intlRatio };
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
