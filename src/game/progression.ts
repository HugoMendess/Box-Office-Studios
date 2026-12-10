/**
 * Progressão do estúdio — ranks de carreira e tudo o que cada rank libera.
 *
 * O rank sobe com BILHETERIA acumulada E LUCRO acumulado (não basta lançar
 * filmes caros que dão prejuízo). Uma vez alcançado, o rank não regride.
 * Cada rank libera: níveis de instalações,
 * estrelas mais famosas, canais de marketing premium, roteiros melhores e
 * maior alcance de distribuição (número de salas na estreia).
 */
import type { GameState } from "./types";

export const STUDIO_RANKS = [
  { min: 0, minProfit: 0, nome: "Garagem", icone: "🎞️" },
  { min: 250e6, minProfit: 40e6, nome: "Independente", icone: "🎬" },
  { min: 1e9, minProfit: 150e6, nome: "Estúdio Emergente", icone: "⭐" },
  { min: 3e9, minProfit: 500e6, nome: "Mini-Major", icone: "🏢" },
  { min: 7e9, minProfit: 1.3e9, nome: "Major", icone: "🏛️" },
  { min: 15e9, minProfit: 3.5e9, nome: "Titã de Hollywood", icone: "👑" },
] as const;

export const RANK_PERKS = [
  { facilityCap: 1, maxFame: 55, reach: 0.62, scriptCap: 68 },
  { facilityCap: 1, maxFame: 64, reach: 0.72, scriptCap: 78 },
  { facilityCap: 2, maxFame: 73, reach: 0.82, scriptCap: 86 },
  { facilityCap: 3, maxFame: 999, reach: 0.9, scriptCap: 92 },
  { facilityCap: 4, maxFame: 999, reach: 0.96, scriptCap: 96 },
  { facilityCap: 5, maxFame: 999, reach: 1.0, scriptCap: 97 },
];

/** Rank mínimo para cada instalação ser construída. */
export const FACILITY_UNLOCK: Record<string, number> = { stages: 0, talent: 0, marketing: 1, distribution: 1, vfx: 2 };

/** Rank mínimo para cada canal de marketing. */
export const MARKETING_UNLOCK: Record<string, number> = {
  // Todos os canais ficam disponíveis desde o início: o jogador decide
  // livremente quanto investir em marketing.
  digital: 0, social: 0, "trailers-small": 0, "trailers-medium": 0, influencers: 0, press: 0,
  tv: 0, billboards: 0, "trailers-large": 0, premiere: 0,
  brand: 0, "premium-trailers": 0, international: 0, viral: 0, imax: 0, "3d": 0, plf: 0, "4dx": 0,
};

export function lifetimeGross(st: GameState) {
  return Math.max(
    Number(st.studioBooks?.[st.studio]?.lifetimeGlobal || 0),
    (st.history || []).reduce((a, f) => a + Number(f.theatricalGlobal || f.theatrical || 0), 0)
      + (st.activeReleases || []).reduce((a, r) => a + Number(r.theatricalGlobal || 0), 0),
  );
}

/** Lucro acumulado: filmes encerrados + retorno já recebido pelos filmes em circulação. */
export function lifetimeProfit(st: GameState) {
  const done = (st.history || []).filter((f) => f.isPlayer !== false).reduce((a, f) => a + Number(f.profit || 0), 0);
  const live = (st.activeReleases || []).reduce((a, r) => a + (Number(r.studioRevenueTotal || 0) - Number(r.cost || 0)), 0);
  return done + live;
}

export function computedRankIdx(st: GameState) {
  const gross = lifetimeGross(st);
  const profit = lifetimeProfit(st);
  let idx = 0;
  STUDIO_RANKS.forEach((r, i) => { if (gross >= r.min && profit >= r.minProfit) idx = i; });
  return idx;
}

export function rankIdx(st: GameState) {
  return Math.max(Number(st.rankIdx || 0), 0);
}

export function perks(st: GameState) {
  return RANK_PERKS[Math.min(RANK_PERKS.length - 1, rankIdx(st))];
}

export function studioProgress(st: GameState) {
  const idx = rankIdx(st);
  const cur = STUDIO_RANKS[idx];
  const next = STUDIO_RANKS[idx + 1];
  const gross = lifetimeGross(st);
  const profit = lifetimeProfit(st);
  const grossPct = next ? Math.min(100, Math.max(0, (gross / next.min) * 100)) : 100;
  const profitPct = next ? Math.min(100, Math.max(0, (profit / next.minProfit) * 100)) : 100;
  return { ...cur, idx, next, gross, profit, grossPct, profitPct, pct: Math.min(grossPct, profitPct) };
}

export function famousRankNeeded(fama: number) {
  return RANK_PERKS.findIndex((p) => fama <= p.maxFame);
}

/** O que o rank `idx` libera (usado na tela de promoção e na Sede). */
export function unlocksAt(idx: number) {
  const p = RANK_PERKS[idx];
  const prev = RANK_PERKS[idx - 1];
  const out: string[] = [];
  if (!prev || p.facilityCap > prev.facilityCap) out.push(`🏗️ Instalações até o nível ${p.facilityCap}`);
  Object.entries(FACILITY_UNLOCK).filter(([, r]) => r === idx && idx > 0).forEach(([id]) => out.push(`🔓 Nova instalação: ${FACILITY_NAMES[id] || id}`));
  if (prev && p.maxFame > prev.maxFame) out.push(p.maxFame > 100 ? "🌟 Todas as estrelas de Hollywood aceitam seus convites" : `🌟 Talentos até fama ${p.maxFame}`);
  const mk = Object.entries(MARKETING_UNLOCK).filter(([, r]) => r === idx && idx > 0).map(([id]) => MARKETING_NAMES[id] || id);
  if (mk.length) out.push(`📣 Marketing: ${mk.join(", ")}`);
  if (prev && p.reach > prev.reach) out.push(`🌍 Distribuição em mais salas (${Math.round(p.reach * 100)}% do alcance máximo)`);
  if (prev && p.scriptCap > prev.scriptCap) out.push(`📜 Roteiros de qualidade até ${p.scriptCap}`);
  return out;
}

const FACILITY_NAMES: Record<string, string> = { stages: "Estúdios de Filmagem", vfx: "Departamento de VFX", marketing: "Agência de Marketing", distribution: "Distribuição Internacional", talent: "Agência de Talentos" };
const MARKETING_NAMES: Record<string, string> = {
  tv: "TV Nacional", billboards: "Outdoors", "trailers-large": "Trailer em grandes cinemas", premiere: "Red Carpet",
  brand: "Parcerias de marca", "premium-trailers": "Trailer premium", international: "Campanha internacional",
  viral: "Ação viral", imax: "IMAX", "3d": "3D",
};
