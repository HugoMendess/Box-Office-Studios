/**
 * Bolsa de Hollywood — ação do estúdio do jogador e dos estúdios rivais.
 *
 * A cotação do jogador anda em direção a um "valor justo" (fundamentos: caixa,
 * produções, instalações, histórico de bilheteria e rank) e sofre choques nos
 * eventos que o mercado acompanha: estreias acima/abaixo do esperado, sucessos
 * e fracassos ao fim da carreira, promoções e prêmios. O jogador pode captar
 * recursos emitindo ações (diluição) ou recomprar ações com o caixa.
 */
import { FACILITIES, STUDIOS } from "./constants";
import { clamp, fmt, rand } from "./helpers";
import { lifetimeGross, rankIdx } from "./progression";
import type { GameState, PlayerStock, RivalStock } from "./types";
import { pushNews } from "./news";

const HISTORY_MAX = 156;
const MIN_OWNER_PCT = 0.51;
/** Semanas sem lançar antes de o mercado começar a punir a ação. */
export const IDLE_GRACE_WEEKS = 26;
/** Ação abaixo desta fração da máxima histórica = zona de falência. */
export const BANKRUPT_LINE = 0.25;
/** Semanas seguidas na zona de falência até o estúdio quebrar. */
export const BANKRUPT_WEEKS = 12;

export function tickerFor(name: string) {
  const words = name.replace(/[^A-Za-zÀ-ÿ ]/g, "").split(/\s+/).filter(Boolean);
  const base = words.length >= 3 ? words.slice(0, 4).map((w) => w[0]).join("") : (words[0] || "STU").slice(0, 4);
  return base.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().slice(0, 4);
}

/** Valor justo da empresa (market cap) a partir dos fundamentos. */
export function fairMarketCap(st: GameState) {
  const pipeline = [...(st.productions || []), ...(st.scheduledReleases || [])].reduce((a, p) => a + Number(p.cashSpent || p.totalCost || 0), 0);
  const facilities = FACILITIES.reduce((a, f) => {
    const l = Number(st.facilities?.[f.id] || 0);
    return a + (l ? f.base * (Math.pow(2.3, l) - 1) / 1.3 : 0);
  }, 0);
  const activeValue = (st.activeReleases || []).reduce((a, r) => a + Math.max(0, Number(r.theatricalGlobal || 0) * 0.12), 0);
  const brand = lifetimeGross(st) * 0.28 + rankIdx(st) * 150e6 + Number(st.rep || 0) * 2e6;
  return Math.max(Number(st.startBudget || 100e6) * 0.35, Number(st.money || 0) + pipeline + facilities + activeValue + brand);
}

export function initPlayerStock(st: GameState): PlayerStock {
  const fair = fairMarketCap(st);
  const ipoPrice = 20;
  const shares = Math.round(fair / ipoPrice);
  return {
    ticker: tickerFor(st.studio),
    price: ipoPrice,
    ipoPrice,
    shares,
    ownerShares: Math.round(shares * 0.6),
    history: [ipoPrice],
    events: [{ year: st.ano, week: st.week, text: `IPO: ${st.studio} estreia na bolsa a ${money(ipoPrice)} por ação.`, pct: 0 }],
    lastIssueAbs: null,
    lastBuybackAbs: null,
    lowAlertAbs: null,
  };
}

export function initRivalStocks(): Record<string, RivalStock> {
  const out: Record<string, RivalStock> = {};
  STUDIOS.forEach((s) => {
    const price = s.tier === "gigante" ? rand(70, 180) : s.tier === "medio" ? rand(22, 70) : rand(4, 22);
    // Valores de mercado realistas: majors ~15–100B, médios ~1–10B, indies ~50–900M.
    const shares = s.tier === "gigante" ? rand(0.2e9, 0.55e9) : s.tier === "medio" ? rand(45e6, 140e6) : rand(10e6, 40e6);
    out[s.nome] = { ticker: tickerFor(s.nome), price, shares, history: [price] };
  });
  return out;
}

function money(n: number) {
  return "US$ " + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function absWeek(st: GameState) {
  return st.ano * 52 + st.week;
}

function gauss() {
  return (Math.random() + Math.random() + Math.random() - 1.5) / 0.5;
}

export function marketCap(s: { price: number; shares: number }) {
  return s.price * s.shares;
}

export function ownerPct(s: PlayerStock) {
  return s.ownerShares / Math.max(1, s.shares);
}

/** Choque de preço na ação do jogador, registrado na linha do tempo. */
export function playerStockShock(st: GameState, pct: number, text: string) {
  const s = st.stock;
  if (!s || !Number.isFinite(pct) || Math.abs(pct) < 0.002) return;
  s.price = Math.max(0.5, s.price * (1 + pct));
  s.events = [{ year: st.ano, week: st.week, text, pct }, ...(s.events || [])].slice(0, 30);
  if (Math.abs(pct) >= 0.06) pushNews(st, { cat: "bolsa", studio: st.studio, tone: pct > 0 ? "up" : "down", weight: Math.abs(pct) >= 0.12 ? 3 : 2, headline: `${s.ticker} ${pct > 0 ? "sobe" : "cai"} ${(Math.abs(pct) * 100).toFixed(1)}%`, body: text });
  if (Math.abs(pct) >= 0.08) {
    st.newsQueue.push({
      id: "stock-" + st.ano + "-" + st.week + "-" + Math.round(pct * 1000),
      kind: "milestone",
      title: pct > 0 ? `📈 ${s.ticker} dispara ${(pct * 100).toFixed(1)}%` : `📉 ${s.ticker} despenca ${(Math.abs(pct) * 100).toFixed(1)}%`,
      text,
    });
  }
}

export function rivalStockShock(st: GameState, studioNome: string, pct: number) {
  const r = st.stockMarket?.[studioNome];
  if (!r || !Number.isFinite(pct)) return;
  r.price = Math.max(0.5, r.price * (1 + pct));
}

/**
 * Reação do mercado à estreia: compara a abertura global com o que Wall Street
 * espera para aquele orçamento (~55% do custo no primeiro fim de semana).
 */
export function openingSurprise(openingGlobal: number, cost: number) {
  const expected = Math.max(5e6, cost * 0.55);
  return clamp(Math.log(Math.max(0.05, openingGlobal / expected)) * 0.075, -0.16, 0.12);
}

/** Registra um lançamento do jogador: zera o relógio de inatividade. */
export function markPlayerRelease(st: GameState) {
  if (st.stock) st.stock.lastReleaseAbs = absWeek(st);
}

/** Semanas desde o último lançamento do jogador. */
export function idleWeeks(st: GameState) {
  const s = st.stock;
  if (!s) return 0;
  return Math.max(0, absWeek(st) - Number(s.lastReleaseAbs ?? absWeek(st)));
}

/** Situação de risco da ação para a interface. */
export function stockRisk(st: GameState) {
  const s = st.stock;
  const idle = idleWeeks(st);
  const peak = s ? Math.max(Number(s.peakPrice || 0), s.ipoPrice, ...(s.history || [])) : 1;
  const ratio = s ? s.price / Math.max(0.01, peak) : 1;
  const distress = Number(s?.distressWeeks || 0);
  const level: "ok" | "idle" | "warning" | "danger" = distress > 0 ? "danger" : ratio <= BANKRUPT_LINE * 1.6 ? "warning" : idle > IDLE_GRACE_WEEKS ? "idle" : "ok";
  return { idle, peak, ratio, distress, weeksLeft: Math.max(0, BANKRUPT_WEEKS - distress), level, graceLeft: Math.max(0, IDLE_GRACE_WEEKS - idle) };
}

export function onPlayerOpening(st: GameState, titulo: string, openingGlobal: number, cost: number) {
  markPlayerRelease(st);
  const pct = openingSurprise(openingGlobal, cost) * (0.85 + Math.random() * 0.3);
  const verdict = pct >= 0.05 ? "estreia muito acima do esperado" : pct >= 0.015 ? "estreia acima do esperado" : pct <= -0.05 ? "estreia bem abaixo do esperado" : pct <= -0.015 ? "estreia abaixo do esperado" : "estreia dentro do esperado";
  playerStockShock(st, pct, `"${titulo}" — ${verdict}: ${fmt(openingGlobal)} no mundo para um custo de ${fmt(cost)}.`);
}

/** Fim de carreira: o resultado financeiro pesa conforme o tamanho da empresa. */
export function onPlayerCareerEnd(st: GameState, titulo: string, profit: number, cost: number, status: string) {
  const s = st.stock;
  if (!s) return;
  const cap = Math.max(1, marketCap(s));
  const roi = cost > 0 ? profit / cost : 0;
  let pct = clamp((profit / cap) * 0.9, -0.22, 0.14);
  if (status === "flop") pct -= 0.03 + Math.min(0.06, Math.abs(roi) * 0.05);
  else if (status === "hit") pct += 0.02 + Math.min(0.05, roi * 0.02);
  const label = status === "hit" ? "sucesso" : status === "flop" ? "fracasso" : "resultado mediano";
  playerStockShock(st, clamp(pct, -0.25, 0.18), `"${titulo}" encerra a carreira como ${label}: ${profit >= 0 ? "lucro" : "prejuízo"} de ${fmt(Math.abs(profit))} (ROI ${(roi * 100).toFixed(0)}%).`);
}

/** Movimento semanal: deriva ao valor justo + volatilidade. Rivais: passeio aleatório. */
export function weeklyStockTick(st: GameState) {
  const s = st.stock;
  if (s) {
    const nowAbs = absWeek(st);
    if (s.lastReleaseAbs == null) s.lastReleaseAbs = nowAbs;
    // Inatividade: sem lançamentos, o mercado desconta o valor do estúdio
    // semana após semana. Ter um filme já agendado ameniza a cobrança.
    const idle = nowAbs - s.lastReleaseAbs;
    const over = Math.max(0, idle - IDLE_GRACE_WEEKS);
    const pipelineRelief = (st.scheduledReleases || []).length > 0 ? 0.45 : (st.productions || []).length > 0 ? 0.75 : 1;
    const idleFactor = over > 0 ? Math.max(0.15, 1 - over * 0.02 * pipelineRelief) : 1;
    const idlePenalty = over > 0 ? Math.min(0.03, 0.004 + over * 0.0005) * pipelineRelief : 0;
    const fairPrice = (fairMarketCap(st) * idleFactor) / Math.max(1, s.shares);
    const drift = clamp((fairPrice / s.price - 1) * 0.06, -0.035, 0.035);
    const vol = 0.018 + (rankIdx(st) <= 1 ? 0.01 : 0);
    s.price = Math.max(0.5, s.price * (1 + drift - idlePenalty + gauss() * vol));
    if (over > 0 && (over === 1 || over % 13 === 0) && s.idleAlertAbs !== nowAbs) {
      s.idleAlertAbs = nowAbs;
      const months = Math.round(idle / 4.33);
      s.events = [{ year: st.ano, week: st.week, text: `${idle} semanas sem lançamentos: investidores descontam o valor do estúdio.`, pct: -idlePenalty }, ...(s.events || [])].slice(0, 30);
      pushNews(st, { cat: "bolsa", studio: st.studio, tone: "down", weight: 3, headline: `Sem estreias há ${months} meses, ${st.studio} perde valor na bolsa`, body: `${s.ticker} recua enquanto o mercado espera o próximo lançamento do estúdio.` });
      st.newsQueue.push({ id: "idle-" + nowAbs, kind: "milestone", title: `📉 Investidores cobram novos filmes`, text: `${st.studio} está há ${idle} semanas sem lançar. Enquanto não houver estreia, ${s.ticker} vai perder valor toda semana — e uma queda forte pode levar o estúdio à falência.` });
    }
    s.history = [...(s.history || []), Math.round(s.price * 100) / 100].slice(-HISTORY_MAX);
    s.peakPrice = Math.max(Number(s.peakPrice || 0), s.ipoPrice, s.price, ...s.history);
    // Falência: a ação abaixo de 25% da máxima por 12 semanas seguidas.
    const ratio = s.price / s.peakPrice;
    if (ratio <= BANKRUPT_LINE) {
      s.distressWeeks = Number(s.distressWeeks || 0) + 1;
      const left = BANKRUPT_WEEKS - s.distressWeeks;
      if (s.distressWeeks === 1 || left === 6 || left === 2) {
        st.newsQueue.push({ id: "distress-" + nowAbs, kind: "milestone", title: `🚨 Risco de falência`, text: `${s.ticker} vale só ${(ratio * 100).toFixed(0)}% da sua máxima. Se a ação não se recuperar em ${left} semanas, ${st.studio} vai à falência. Lance um filme para reconquistar os investidores.` });
        pushNews(st, { cat: "bolsa", studio: st.studio, tone: "down", weight: 4, headline: `${st.studio} corre risco de falência`, body: `${s.ticker} acumula queda de ${(100 - ratio * 100).toFixed(0)}% desde a máxima.` });
      }
      if (s.distressWeeks >= BANKRUPT_WEEKS) {
        st.bankrupt = { year: st.ano, week: st.week, price: s.price, peakPrice: s.peakPrice, idleWeeks: idle, money: Number(st.money || 0) };
        pushNews(st, { cat: "bolsa", studio: st.studio, tone: "down", weight: 5, headline: `${st.studio} decreta falência`, body: `Depois de ${idle} semanas sem estreias, ${s.ticker} desabou e o estúdio fechou as portas.` });
      }
    } else if (ratio > BANKRUPT_LINE * 1.3) {
      s.distressWeeks = 0;
    }
    // Pressão dos acionistas: queda de 40% em relação à máxima de 52 semanas.
    const year = s.history.slice(-52);
    const high = Math.max(...year);
    const now = absWeek(st);
    if (s.price < high * 0.6 && (!s.lowAlertAbs || now - s.lowAlertAbs > 26)) {
      s.lowAlertAbs = now;
      st.rep = clamp(Number(st.rep || 0) - 3, 0, 100);
      st.newsQueue.push({ id: "stock-low-" + now, kind: "milestone", title: `😟 Acionistas pressionam ${st.studio}`, text: `${s.ticker} caiu ${(100 - (s.price / high) * 100).toFixed(0)}% desde a máxima do ano. A imprensa questiona a gestão do estúdio (−3 de reputação).` });
    }
  }
  Object.entries(st.stockMarket || {}).forEach(([nome, r]) => {
    const books = st.studioBooks?.[nome];
    const momentum = books ? clamp((Number(books.yearGlobal || 0) / Math.max(1, r.price * r.shares)) * 0.004, 0, 0.004) : 0;
    r.price = Math.max(0.5, r.price * (1 + 0.0008 + momentum + gauss() * 0.022));
    r.history = [...(r.history || []), Math.round(r.price * 100) / 100].slice(-HISTORY_MAX);
  });
}

export function issueCooldown(st: GameState) {
  const s = st.stock;
  if (!s?.lastIssueAbs) return 0;
  return Math.max(0, 26 - (absWeek(st) - s.lastIssueAbs));
}

export function buybackCooldown(st: GameState) {
  const s = st.stock;
  if (!s?.lastBuybackAbs) return 0;
  return Math.max(0, 13 - (absWeek(st) - s.lastBuybackAbs));
}

/** Prévia de uma emissão de `pct` sobre as ações existentes. */
export function issuePreview(st: GameState, pct: number) {
  const s = st.stock!;
  const newShares = Math.round(s.shares * pct);
  const raised = newShares * s.price * 0.96; // 4% de taxas de subscrição
  const after = s.ownerShares / (s.shares + newShares);
  return { newShares, raised, ownerAfter: after, allowed: after >= MIN_OWNER_PCT };
}

export function buybackPreview(st: GameState, pct: number) {
  const s = st.stock!;
  const shares = Math.round((s.shares - s.ownerShares) * pct);
  const cost = shares * s.price * 1.06; // prêmio para convencer os acionistas a vender
  const after = s.ownerShares / Math.max(1, s.shares - shares);
  return { shares, cost, ownerAfter: after };
}

function setToast(st: GameState, msg: string, kind = "err") {
  st.toast = { msg, kind, key: Math.random() };
}

export function issueShares(st: GameState, pct: number) {
  const s = st.stock;
  if (!s) return;
  const wait = issueCooldown(st);
  if (wait > 0) { setToast(st, `O mercado ainda está digerindo a última emissão. Nova captação em ${wait} semanas.`); return; }
  const prev = issuePreview(st, pct);
  if (!prev.allowed) { setToast(st, `Essa emissão deixaria você com ${(prev.ownerAfter * 100).toFixed(1)}% do estúdio. É preciso manter pelo menos 51% para não perder o controle.`); return; }
  s.shares += prev.newShares;
  st.money += prev.raised;
  s.lastIssueAbs = absWeek(st);
  playerStockShock(st, -(0.03 + pct * 0.25), `Emissão de ${(pct * 100).toFixed(0)}% em novas ações: ${fmt(prev.raised)} captados. A diluição pressiona o preço.`);
  setToast(st, `💰 ${fmt(prev.raised)} captados na bolsa. Sua participação agora é ${(prev.ownerAfter * 100).toFixed(1)}%.`, "ok");
}

export function buybackShares(st: GameState, pct: number) {
  const s = st.stock;
  if (!s) return;
  const wait = buybackCooldown(st);
  if (wait > 0) { setToast(st, `Nova recompra liberada em ${wait} semanas.`); return; }
  const prev = buybackPreview(st, pct);
  if (prev.shares <= 0) { setToast(st, "Não há ações no mercado para recomprar."); return; }
  if (st.money < prev.cost) { setToast(st, `Caixa insuficiente: a recompra custa ${fmt(prev.cost)}.`); return; }
  st.money -= prev.cost;
  s.shares -= prev.shares;
  s.ownerShares = Math.min(s.shares, s.ownerShares);
  s.lastBuybackAbs = absWeek(st);
  playerStockShock(st, 0.02 + pct * 0.12, `Recompra de ${(pct * 100).toFixed(0)}% das ações em circulação por ${fmt(prev.cost)}. O mercado lê como confiança da gestão.`);
  // A recompra cancela ações: a participação do fundador sobe.
  setToast(st, `📈 Recompra concluída. Sua participação agora é ${(prev.ownerAfter * 100).toFixed(1)}%.`, "ok");
}

export function stockChange(history: number[], weeks: number) {
  if (!history?.length) return 0;
  const last = history[history.length - 1];
  const base = history[Math.max(0, history.length - 1 - weeks)];
  return base ? last / base - 1 : 0;
}
