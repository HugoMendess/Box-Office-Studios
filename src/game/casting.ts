import { PRESTIGE, STORY_STYLES } from "./constants";
import { careerPerks } from "./career";
import { affinBonus, contractCost, facilityLevel, findSequelSource, talentLocked } from "./engine";
import { franchiseName } from "./helpers";
import { getPerson, isPersonBusy } from "./helpers";
import type { CastRole, GameState, Person, Production, RoleKey } from "./types";

/* ------------------------------------------------------------------ */
/* Ferramentas de escalação: previsão de nota, encaixe e sugestões.     */
/* A previsão usa a mesma fórmula da crítica (makeReviews), sem o       */
/* sorteio, para o jogador ver o efeito de cada contratação.            */
/* ------------------------------------------------------------------ */

const ROLE_W: Record<CastRole, number> = { protagonista: 2, coadjuvante: 1.3, apoio: 1 };

export type Candidate = { role: RoleKey; person: Person; castRole?: CastRole };

export type Prediction = { critics: number; audience: number; score: number };

/** Crítica prevista (0–100) da equipe atual, opcionalmente com um candidato extra. */
export function predictCritics(st: GameState, p: Production, cand?: Candidate | null) {
  return predictFilm(st, p, cand).critics;
}

/**
 * Previsão de crítica e público (mesmas fórmulas de makeReviews, sem sorteio).
 * `score` = média dos dois, que é a "qualidade" usada pela bilheteria.
 */
export function predictFilm(st: GameState, p: Production, cand?: Candidate | null): Prediction {
  const writer = cand?.role === "roteiristas" ? cand.person : p.writer ? getPerson(st, "roteiristas", p.writer.id) : null;
  const dir = cand?.role === "diretores" ? cand.person : p.dir ? getPerson(st, "diretores", p.dir.id) : null;
  const cast = p.cast
    .map((c) => ({ role: c.role, person: getPerson(st, "elenco", c.id) }))
    .filter((x) => x.person) as { role: CastRole; person: Person }[];
  if (cand?.role === "elenco" && !cast.some((c) => c.person.id === cand.person.id)) cast.push({ role: cand.castRole || "coadjuvante", person: cand.person });
  const writerFama = writer?.fama ?? 42;
  const dirFama = dir?.fama ?? 42;
  const wSum = cast.reduce((a, x) => a + ROLE_W[x.role], 0);
  const avgCast = cast.length ? cast.reduce((a, x) => a + x.person.fama * ROLE_W[x.role], 0) / wSum : 40;
  const castAff = cast.length ? cast.reduce((a, x) => a + (x.person.affin[p.genre] || 50), 0) / cast.length : 50;
  const wrAff = writer ? affinBonus(writer, p.genre) : 0;
  const dirAff = dir ? affinBonus(dir, p.genre) : 0;
  const styleTrend = STORY_STYLES.find((x) => x.id === p.roteiroEstilo)?.tendencia ?? 70;
  const prestige = PRESTIGE.includes(p.genre);
  const scriptLift = p.scriptQuality != null ? (p.scriptQuality - 60) * 0.22 : 0;
  // Produção ainda não definida: estima pela soma de cachês (mesma ordem de grandeza).
  const producao = p.producao || 0;
  const base =
    12 + writerFama * 0.3 + dirFama * 0.24 + avgCast * 0.12 +
    castAff * 0.08 + (50 + wrAff * 1.8 + dirAff * 1.3) * 0.16 +
    styleTrend * 0.08 + Math.min(8, (producao / 100e6) * 8) + (prestige ? 3 : 0);
  const perkC = careerPerks(st);
  const stages = facilityLevel(st, "stages");
  const clampN = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
  const critics = Math.round(clampN(base + stages * 2 + scriptLift + perkC.criticsBonus, 18, 98));
  // Público: tendência do gênero + apelo das estrelas + execução.
  const trend = st.genreTrends[p.genre] || 50;
  const quality = clampN(writerFama * 0.26 + dirFama * 0.24 + avgCast * 0.18 + castAff * 0.12 + trend * 0.12 + styleTrend * 0.08, 15, 98);
  const fanAppeal = clampN(avgCast * 0.34 + castAff * 0.26 + dirFama * 0.1 + writerFama * 0.06 + styleTrend * 0.1 + trend * 0.14, 15, 98);
  let aud = trend * 0.62 + fanAppeal * 0.2 + quality * 0.1 + styleTrend * 0.08 + 4 + stages * 1.5 + scriptLift * 0.5 + perkC.audienceBonus;
  const hasFranchise = !!p.franchiseId || (!!p.franchise && !["Sem franquia", "Nova franquia"].includes(p.franchise));
  if (["acao", "super", "fantasia", "animacao"].includes(p.genre)) aud += (trend >= 90 ? 3 : trend >= 80 ? 2 : 0) + (quality >= 90 ? 3 : quality >= 82 ? 2 : 0);
  if (hasFranchise) aud += 2 + (p.sequel ? 1 : 0);
  if (hasFranchise) {
    const src: any = findSequelSource(st, p.sequelOfId, franchiseName(p));
    if (src) {
      const fall = (Number(src.audience || 60) + Number(src.critics || 60)) / 2 - base - 10;
      if (fall > 0) aud -= Math.min(14, fall * 0.4);
    }
  }
  if (quality < 48 && fanAppeal < 48) aud -= 11;
  if (p.genre === "fantasia") aud += 6 + (trend >= 85 ? 6 : trend >= 70 ? 3 : 0) + (quality >= 82 ? 5 : quality >= 72 ? 2 : 0);
  const audience = Math.round(clampN(aud, 20, 96));
  return { critics, audience, score: Math.round((critics + audience) / 2) };
}

export type FitInfo = { score: number; label: string; tone: "great" | "good" | "ok" | "bad" };
export function genreFit(person: Person, genreId?: string | null): FitInfo {
  const score = genreId ? Math.round(person.affin[genreId] ?? 50) : Math.round(Object.values(person.affin).reduce((a, v) => a + Number(v), 0) / Math.max(1, Object.keys(person.affin).length));
  if (score >= 80) return { score, label: "Especialista", tone: "great" };
  if (score >= 62) return { score, label: "Bom encaixe", tone: "good" };
  if (score >= 45) return { score, label: "Encaixe ok", tone: "ok" };
  return { score, label: "Fora do estilo", tone: "bad" };
}

/** Gênero em que a pessoa é mais forte. */
export function topGenre(person: Person) {
  return Object.entries(person.affin).sort((a, b) => Number(b[1]) - Number(a[1]))[0] as [string, number] | undefined;
}

export function fameStars(fama: number) {
  return fama >= 85 ? 5 : fama >= 70 ? 4 : fama >= 50 ? 3 : fama >= 30 ? 2 : 1;
}

export type Availability = "ok" | "busy" | "locked" | "onfilm" | "broke";
export function availability(st: GameState, p: Production | null, person: Person, cost: number): Availability {
  if (p && (p.writer?.id === person.id || p.dir?.id === person.id || p.cast.some((c) => c.id === person.id))) return "onfilm";
  if (isPersonBusy(st, person.id)) return "busy";
  if (talentLocked(st, person.fama)) return "locked";
  if (st.money < cost) return "broke";
  return "ok";
}

/** Já trabalhou com o estúdio do jogador? */
export function workedWithStudio(st: GameState, person: Person) {
  const films = [...(st.history || []), ...(st.releasedFilms || []), ...(st.activeReleases || []), ...(st.scheduledReleases || [])] as any[];
  return films.some((f) =>
    f.writerId === person.id || f.writer?.id === person.id || f.dirId === person.id || f.dir?.id === person.id ||
    (f.castIds || f.cast || []).some((c: any) => (c?.id || c) === person.id));
}

export type Scored = {
  person: Person;
  cost: number;
  critics: number;
  audience: number;
  /** Nota prevista do filme (média crítica + público) com essa pessoa. */
  score: number;
  gain: number;
  fit: FitInfo;
  avail: Availability;
  worked: boolean;
};

export function scoreCandidates(st: GameState, p: Production | null, role: RoleKey, castRole?: CastRole): Scored[] {
  const genre = p?.genre || null;
  const baseline = p ? predictFilm(st, p).score : 0;
  return (st.people[role] || [])
    .filter((x) => x.status === "ativo")
    .map((person) => {
      const cost = contractCost(st, person);
      const pr = p ? predictFilm(st, p, { role, person, castRole }) : { critics: 0, audience: 0, score: 0 };
      return {
        person, cost, critics: pr.critics, audience: pr.audience, score: pr.score,
        gain: pr.score - baseline,
        fit: genreFit(person, genre),
        avail: availability(st, p, person, cost),
        worked: workedWithStudio(st, person),
      };
    });
}

export type Suggestion = Scored & { why: string; icon: string };

/** Três sugestões para a vaga: melhor nota, melhor custo-benefício e especialista no gênero. */
export function suggestions(st: GameState, p: Production, role: RoleKey, castRole?: CastRole): Suggestion[] {
  const pool = scoreCandidates(st, p, role, castRole).filter((s) => s.avail === "ok");
  if (!pool.length) return [];
  const used = new Set<string>();
  const out: Suggestion[] = [];
  const take = (list: Scored[], why: string, icon: string) => {
    const s = list.find((x) => !used.has(x.person.id));
    if (!s) return;
    used.add(s.person.id);
    out.push({ ...s, why, icon });
  };
  take(pool.slice().sort((a, b) => b.score - a.score || a.cost - b.cost), "Melhor nota prevista", "🏆");
  const best = Math.max(...pool.map((s) => s.score));
  take(
    pool.filter((s) => s.score >= best - 6).sort((a, b) => a.cost - b.cost || b.score - a.score),
    "Melhor custo-benefício", "💰",
  );
  take(pool.slice().sort((a, b) => b.fit.score - a.fit.score || b.score - a.score), "Especialista no gênero", "🎯");
  return out;
}

export type PickerSort = "rec" | "fit" | "fama" | "cheap";
export function sortCandidates(list: Scored[], sort: PickerSort) {
  const availRank = (s: Scored) => (s.avail === "ok" ? 0 : s.avail === "broke" ? 1 : s.avail === "onfilm" ? 3 : 2);
  const cmp: Record<PickerSort, (a: Scored, b: Scored) => number> = {
    rec: (a, b) => availRank(a) - availRank(b) || b.score - a.score || a.cost - b.cost,
    fit: (a, b) => b.fit.score - a.fit.score || b.person.fama - a.person.fama,
    fama: (a, b) => b.person.fama - a.person.fama || a.person.nome.localeCompare(b.person.nome),
    cheap: (a, b) => availRank(a) - availRank(b) || a.cost - b.cost || b.score - a.score,
  };
  return list.slice().sort(cmp[sort]);
}
