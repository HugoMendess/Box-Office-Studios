/**
 * Leilão de filmes prontos (baixo orçamento) para distribuição.
 *
 * Um estúdio independente terminou um filme (US$ 5M–50M) e vende os direitos
 * de distribuição. O comprador reembolsa o custo de produção e paga o lance
 * vencedor por cima. Ex.: filme custou US$ 35M, lance de US$ 25M → o filme
 * entra no catálogo do comprador com orçamento de US$ 60M.
 *
 * Os rivais têm um teto secreto (quanto o filme vale para eles) e cobrem
 * automaticamente os lances até esse teto, como um leilão por procuração.
 */
import { G, STUDIOS } from "./constants";
import { cinemaLetter, clamp, fmt, pick, rand, tomatoLabel } from "./helpers";
import { marketFilmFromAuction, PLATFORMS, uniqueMarketTitle } from "./market";
import { pushNews } from "./news";
import type { Auction, GameState } from "./types";

export const PLAYER_BIDDER = "você";
const MAX_OPEN = 5;

const round = (v: number, step = 250_000) => Math.max(step, Math.round(v / step) * step);

/** Incremento mínimo de um lance para o próximo. */
export function auctionMinIncrement(a: Auction) {
  return round(Math.max(500_000, a.bid * 0.06), 250_000);
}

/** Custo de produção do filme (saves antigos não tinham esse campo). */
export function auctionCost(a: Auction) {
  return Number(a.productionCost || 0);
}

/** Total que sai do caixa ao vencer com o lance `bid`: produção + lance. */
export function auctionTotal(a: Auction, bid = a.bid) {
  return auctionCost(a) + bid;
}

/** Quanto, acima do custo, o mercado acha que o filme vale. */
function marketPremium(st: GameState, a: Auction) {
  const q = ((a.critics || 65) + (a.audience || 65)) / 2;
  const trend = st.genreTrends[a.genreId] || 60;
  const mult = clamp(0.12 + ((q - 55) / 45) * 0.5 + ((trend - 60) / 100) * 0.4, 0.05, 1.0);
  return auctionCost(a) * mult;
}

function usedTitles(st: GameState) {
  return new Set(
    [...(st.auctions || []), ...(st.productions || []), ...(st.scheduledReleases || []), ...(st.activeReleases || [])]
      .map((x: any) => String(x.titulo || x.title || "").toLocaleLowerCase()),
  );
}

export function makeAuction(st: GameState): Auction {
  const seller = pick(STUDIOS.filter((s) => s.tier === "indie" && !s.perfil));
  const genreObj = pick([...G].filter((g) => g.id !== "super")) || pick([...G]);
  // Orçamentos baixos são bem mais comuns que os de US$ 40M+.
  const productionCost = round(5e6 + Math.pow(Math.random(), 1.6) * 45e6, 500_000);
  const critics = Math.round(rand(42, 92));
  const audience = Math.round(clamp((st.genreTrends[genreObj.id] || 60) * 0.55 + rand(40, 92) * 0.45, 30, 94));
  let titulo = uniqueMarketTitle(st, Math.random, genreObj.id, seller.nome);
  const taken = usedTitles(st);
  for (let i = 0; i < 6 && taken.has(titulo.toLocaleLowerCase()); i++) titulo = uniqueMarketTitle(st, Math.random, genreObj.id, seller.nome);
  const a: Auction = {
    id: "a" + Math.random().toString(36).slice(2, 8),
    studioNome: seller.nome,
    titulo,
    genreId: genreObj.id,
    weeksLeft: Math.random() < 0.5 ? 4 : 5,
    bid: 0,
    bidder: null,
    duration: pick(["88", "95", "102", "108", "115", "124"]),
    rating: pick(["G", "PG", "PG-13", "PG-13", "R"]),
    critics, audience, cinemaScore: cinemaLetter(audience), tomato: tomatoLabel(critics),
    productionCost,
    rivals: [],
    bids: [],
  };
  const premium = marketPremium(st, a);
  a.bid = round(productionCost * rand(0.04, 0.1));
  a.buyNow = round(Math.max(premium * rand(1.25, 1.45), a.bid * 2.5), 500_000);
  // 2–4 estúdios interessados, cada um com o seu teto secreto.
  // O estúdio do universo de heróis não compra filmes avulsos; os estúdios de
  // nicho (terror barato / autoral) só disputam os gêneros em que atuam.
  const pool = STUDIOS.filter((s) => s.nome !== seller.nome && s.nome !== st.studio && s.perfil !== "universo" && (!s.perfil || s.especialidade.includes(genreObj.id)));
  const n = 2 + Math.floor(Math.random() * 3);
  const chosen = pool.slice().sort(() => Math.random() - 0.5).slice(0, n);
  a.rivals = chosen.map((s) => {
    const fits = (s.especialidade as readonly string[] | undefined)?.includes(genreObj.id) ? 1.15 : 1;
    const deep = s.tier === "gigante" ? 1.1 : s.tier === "medio" ? 1 : 0.85;
    return { studio: s.nome, max: round(Math.min(a.buyNow! * 0.97, premium * rand(0.55, 1.15) * fits * deep)) };
  });
  return a;
}

function logBid(st: GameState, a: Auction, who: string, val: number) {
  a.bid = val;
  a.bidder = who;
  a.bids = [{ who, val, year: st.ano, week: st.week }, ...(a.bids || [])].slice(0, 8);
}

/** Rivais cobrem um lance se ainda estiver abaixo do teto deles. */
function rivalCounter(st: GameState, a: Auction, chance = 1) {
  const inc = auctionMinIncrement(a);
  const able = (a.rivals || []).filter((r) => r.studio !== a.bidder && r.max >= a.bid + inc);
  if (!able.length || Math.random() > chance) return null;
  // Quem tem o teto mais alto tende a cobrir; às vezes um menor tenta antes.
  able.sort((x, y) => y.max - x.max);
  const r = Math.random() < 0.7 ? able[0] : pick(able);
  const jump = inc * (Math.random() < 0.6 ? 1 : 2);
  logBid(st, a, r.studio, round(Math.min(r.max, a.bid + jump)));
  return r.studio;
}

/** Lance do jogador. Devolve mensagem para o toast. */
export function playerBid(st: GameState, id: string, val: number): { ok: boolean; msg: string } {
  const a = (st.auctions || []).find((x) => x.id === id);
  if (!a) return { ok: false, msg: "Esse leilão já foi encerrado." };
  const min = a.bidder ? a.bid + auctionMinIncrement(a) : a.bid;
  if (a.bidder === PLAYER_BIDDER) return { ok: false, msg: "Você já está liderando este leilão." };
  if (!(val >= min)) return { ok: false, msg: `O lance mínimo agora é ${fmt(min)}.` };
  if (a.buyNow && val >= a.buyNow) return playerBuyNow(st, id);
  if (auctionTotal(a, val) > st.money) return { ok: false, msg: `Caixa insuficiente: vencer custaria ${fmt(auctionTotal(a, val))} (produção ${fmt(auctionCost(a))} + lance ${fmt(val)}).` };
  logBid(st, a, PLAYER_BIDDER, round(val));
  const counter = rivalCounter(st, a);
  if (counter) return { ok: false, msg: `${counter} cobriu na hora: lance atual ${fmt(a.bid)}.` };
  return { ok: true, msg: `Você lidera "${a.titulo}" com ${fmt(a.bid)}. Orçamento total se vencer: ${fmt(auctionTotal(a))}.` };
}

/** Compra imediata pelo preço "compre já". */
export function playerBuyNow(st: GameState, id: string): { ok: boolean; msg: string } {
  const a = (st.auctions || []).find((x) => x.id === id);
  if (!a || !a.buyNow) return { ok: false, msg: "Esse leilão já foi encerrado." };
  const total = auctionTotal(a, a.buyNow);
  if (total > st.money) return { ok: false, msg: `Caixa insuficiente: ${fmt(total)} (produção ${fmt(auctionCost(a))} + compra ${fmt(a.buyNow)}).` };
  logBid(st, a, PLAYER_BIDDER, a.buyNow);
  const prodId = acquireForPlayer(st, a);
  st.managingProduction = prodId;
  st.auctions = st.auctions.filter((x) => x.id !== a.id);
  return { ok: true, msg: `"${a.titulo}" comprado por ${fmt(a.buyNow)}. Orçamento total: ${fmt(total)}. Escolha marketing e data de estreia.` };
}

/** Transforma o filme arrematado em produção pronta do jogador. */
function acquireForPlayer(st: GameState, a: Auction) {
  const cost = auctionCost(a);
  const total = cost + a.bid;
  st.money -= total;
  const id = "p" + Math.random().toString(36).slice(2, 9);
  const q = ((a.critics || 65) + (a.audience || 65)) / 2;
  st.productions.push({
    id, title: a.titulo, titulo: a.titulo, duration: a.duration || "105", rating: a.rating || "PG-13", franchise: "Sem franquia", customFranchise: "",
    tipoFilme: a.genreId, roteiroEstilo: "rags-to-riches", genre: a.genreId, modo: "cinema", stage: "ready", weekInStage: 0, writer: null, dir: null, cast: [],
    filmBudget: total, marketing: 0, marketingSelections: [], producao: cost, acquisitionCost: a.bid, acquisitionProdCost: cost, acquiredFrom: a.studioNome,
    acquiredReady: true, cashSpent: total, sequel: false, platform: PLATFORMS[0].nome,
    releaseYear: st.ano, releaseWeek: st.week + 1, releaseDateSelected: false,
    reviews: { critics: a.critics || 65, audience: a.audience || 65, cinema: a.cinemaScore || cinemaLetter(a.audience || 65), tomato: a.tomato || tomatoLabel(a.critics || 65) },
    totalCost: total, quality: q, dirName: "—", writerName: "—", castNames: [],
  } as any);
  pushNews(st, { cat: "producao", studio: st.studio, filmId: id, tone: "up", weight: 3, headline: `${st.studio} compra "${a.titulo}" em leilão`, body: `Os direitos de distribuição saíram por ${fmt(a.bid)}, além do reembolso de ${fmt(cost)} de produção à ${a.studioNome}. Orçamento total: ${fmt(total)}.` });
  return id;
}

/** O filme vai para o catálogo de lançamentos do estúdio rival. */
function acquireForRival(st: GameState, a: Auction, studio: string) {
  const film = marketFilmFromAuction(st, a, studio);
  st.marketFilms.push(film);
  const total = auctionTotal(a);
  pushNews(st, { cat: "mercado", studio, filmId: film.id, tone: "neutral", weight: 2, headline: `${studio} arremata "${a.titulo}" por ${fmt(a.bid)}`, body: `O filme da ${a.studioNome}, que custou ${fmt(auctionCost(a))}, sai com orçamento total de ${fmt(total)} e estreia em breve.` });
  return film;
}

/** Semana a semana: rivais disputam, leilões fecham e novos entram. */
export function processAuctions(st: GameState) {
  st.auctions = (st.auctions || []).filter((a) => a.productionCost);
  if (st.auctions.length < MAX_OPEN && Math.random() < (st.auctions.length === 0 ? 0.85 : st.auctions.length < 3 ? 0.45 : 0.2)) st.auctions.push(makeAuction(st));

  st.auctions.forEach((a) => {
    const wasLeading = a.bidder === PLAYER_BIDDER;
    // Disputa entre os rivais (e contra o jogador). Na reta final ela esquenta.
    const heat = a.weeksLeft <= 1 ? 0.85 : 0.6;
    const counter = rivalCounter(st, a, heat);
    if (counter && wasLeading) {
      st.newsQueue.push({ id: "outbid-" + a.id + "-" + st.ano + "-" + st.week, kind: "milestone", title: "🎟️ Seu lance foi superado", text: `${counter} ofereceu ${fmt(a.bid)} por "${a.titulo}". ${a.weeksLeft > 1 ? `Faltam ${a.weeksLeft - 1} semana(s) para o fechamento.` : "O leilão fecha nesta semana."} Veja em Estúdios & Leilões.` });
    }
    a.weeksLeft--;
  });

  const done = st.auctions.filter((a) => a.weeksLeft <= 0);
  done.forEach((a) => {
    if (a.bidder === PLAYER_BIDDER) {
      if (st.money >= auctionTotal(a)) {
        acquireForPlayer(st, a);
        st.newsQueue.push({ id: "won-" + a.id, kind: "milestone", title: "🏆 Leilão vencido", text: `"${a.titulo}" agora é seu: produção ${fmt(auctionCost(a))} + lance ${fmt(a.bid)} = orçamento de ${fmt(auctionTotal(a))}. Abra em Produzir para escolher marketing e estreia.` });
        return;
      }
      // Sem caixa para honrar o lance: o segundo colocado leva.
      const runner = (a.rivals || []).slice().sort((x, y) => y.max - x.max)[0];
      st.newsQueue.push({ id: "lost-" + a.id, kind: "milestone", title: "❌ Lance cancelado", text: `Você não tinha ${fmt(auctionTotal(a))} em caixa para fechar "${a.titulo}". O filme foi para ${runner?.studio || a.studioNome}.` });
      if (runner) logBid(st, a, runner.studio, Math.min(runner.max, a.bid));
      acquireForRival(st, a, runner?.studio || a.studioNome);
      return;
    }
    const playerTried = (a.bids || []).some((b) => b.who === PLAYER_BIDDER);
    const winner = a.bidder || a.studioNome; // sem lances: o próprio estúdio lança
    acquireForRival(st, a, winner);
    if (playerTried) st.newsQueue.push({ id: "lost-" + a.id, kind: "milestone", title: "🎟️ Leilão perdido", text: `${winner} levou "${a.titulo}" por ${fmt(a.bid)} (orçamento total ${fmt(auctionTotal(a))}).` });
  });
  st.auctions = st.auctions.filter((a) => a.weeksLeft > 0);
}
