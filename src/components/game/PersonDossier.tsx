import { useState, type Dispatch, type ReactNode } from "react";
import { G } from "@/game/constants";
import { contractCost, talentLocked } from "@/game/engine";
import { fmt, genreById, isPersonBusy } from "@/game/helpers";
import { findAnyFilm } from "@/game/lookup";
import { STUDIO_RANKS, famousRankNeeded } from "@/game/progression";
import type { GameAction, GameState, Person, RoleKey } from "@/game/types";
import { Avatar, Poster } from "./bits";

export type CareerFilm = {
  id: string; titulo: string; genreId: string; role: "protagonista" | "coadjuvante" | "apoio" | "direcao" | "roteiro";
  gross: number; year: number; week: number; critics: number | null; status: "producao" | "agendado" | "cartaz" | "lancado";
  won: boolean; nominated: boolean;
};

const IN_PROD = new Set(["setup", "writing", "directing", "cast", "filming", "post", "pre"]);

/** Carreira de uma pessoa com o estúdio do jogador (os rivais não registram equipe). */
export function personCareer(st: GameState, person: Person, roleKey: RoleKey) {
  const all = Array.from(new Map([
    ...(st.history || []), ...(st.releasedFilms || []), ...(st.activeReleases || []), ...(st.scheduledReleases || []), ...(st.productions || []),
  ].map((f: any) => [f.id, f])).values()) as any[];
  const mine = all.filter((f) => roleKey === "elenco"
    ? (f.castIds || f.cast || []).some((c: any) => (c.id || c) === person.id)
    : roleKey === "diretores" ? (f.dirId === person.id || f.dir?.id === person.id)
    : (f.writerId === person.id || f.writer?.id === person.id));
  const films: CareerFilm[] = mine.map((f) => {
    const any = findAnyFilm(st, f.id);
    let role: CareerFilm["role"] = roleKey === "diretores" ? "direcao" : roleKey === "roteiristas" ? "roteiro" : "apoio";
    if (roleKey === "elenco") role = ((f.castIds || f.cast || []).find((c: any) => (c.id || c) === person.id)?.role) || "apoio";
    const awards: string[] = any?.awards || f.awards || [];
    const noms: string[] = any?.nominations || f.nominations || [];
    const lead = person.genero === "F" ? "Melhor Atriz" : "Melhor Ator";
    const cats = role === "protagonista" ? [lead] : role === "coadjuvante" ? [lead + " Coadjuvante"] : role === "direcao" ? ["Melhor Direção"]
      : role === "roteiro" ? ["Melhor Roteiro Original", "Melhor Roteiro Adaptado"] : [];
    const status: CareerFilm["status"] = IN_PROD.has(f.stage) ? "producao" : f.stage === "scheduled" || any?.kind === "scheduled" ? "agendado" : any?.kind === "active" ? "cartaz" : "lancado";
    return {
      id: f.id, titulo: any?.titulo || f.titulo || "Sem título", genreId: any?.genreId || f.genre, role,
      gross: Number(any?.theatrical || 0), year: any?.releaseYear || f.releaseYear || f.ano || st.ano, week: any?.releaseWeek || f.releaseWeek || 1,
      critics: any?.critics ?? null, status,
      won: cats.some((c) => awards.includes(c)), nominated: cats.some((c) => noms.includes(c) || awards.includes(c)),
    };
  }).sort((a, b) => (b.year * 52 + b.week) - (a.year * 52 + a.week));
  const released = films.filter((f) => f.status === "lancado" || f.status === "cartaz");
  const total = released.reduce((a, f) => a + f.gross, 0);
  const best = released.slice().sort((a, b) => b.gross - a.gross)[0];
  const crit = released.filter((f) => f.critics != null);
  return {
    films, released, total, best,
    avg: released.length ? total / released.length : 0,
    critAvg: crit.length ? crit.reduce((a, f) => a + Number(f.critics), 0) / crit.length : 0,
    hits: released.filter((f) => f.gross >= 500e6).length,
    wins: films.filter((f) => f.won).length,
    noms: films.filter((f) => f.nominated).length,
    leads: films.filter((f) => f.role === "protagonista").length,
  };
}

export const ROLE_TXT: Record<CareerFilm["role"], string> = { protagonista: "⭐ Protagonista", coadjuvante: "🎭 Coadjuvante", apoio: "🎬 Apoio", direcao: "🎬 Direção", roteiro: "✍️ Roteiro" };
const STATUS_TXT: Record<CareerFilm["status"], string> = { producao: "🎥 Em produção", agendado: "📅 Agendado", cartaz: "🍿 Em cartaz", lancado: "" };
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function fameTier(fame: number) {
  return fame >= 85 ? "Superestrela" : fame >= 70 ? "Estrela de primeira linha" : fame >= 50 ? "Nome em ascensão" : fame >= 30 ? "Profissional de carreira" : "Revelação";
}

export function availability(st: GameState, person: Person) {
  if (person.status !== "ativo") return { t: "Aposentado(a)", c: "off" };
  if (isPersonBusy(st, person.id)) return { t: "Filmando outro projeto", c: "busy" };
  if (talentLocked(st, person.fama)) return { t: `Exige rank ${STUDIO_RANKS[famousRankNeeded(person.fama)].nome}`, c: "lock" };
  return { t: "Disponível", c: "ok" };
}

/** Anel de fama com avatar. */
export function FameAvatar({ person, size = 112 }: { person: Person; size?: number }) {
  const R = 52, C = 2 * Math.PI * R, fame = Math.round(person.fama);
  return (
    <div className="pp-portrait" style={{ width: size * 1.34, height: size * 1.34 }}>
      <svg viewBox="0 0 120 120" className="pp-ring" aria-hidden="true">
        <circle cx="60" cy="60" r={R} className="trk" />
        <circle cx="60" cy="60" r={R} className="val" strokeDasharray={C} strokeDashoffset={C * (1 - fame / 100)} />
      </svg>
      <Avatar p={person} size={size} />
      <span className="pp-fame">⭐ {fame}</span>
    </div>
  );
}

/** Indicadores + filmografia organizados (usado ao escolher equipe). */
export function PersonDossier({ st, dispatch, person, roleKey, focusGenre, openFilms = true }: {
  st: GameState; dispatch: Dispatch<GameAction>; person: Person; roleKey: RoleKey; focusGenre?: string | null; openFilms?: boolean;
}) {
  const c = personCareer(st, person, roleKey);
  const [showAll, setShowAll] = useState(false);
  const list = showAll ? c.films : c.films.slice(0, 5);
  const affin = G.map((g) => ({ g, v: Math.round(person.affin?.[g.id] || 0) })).sort((a, b) => b.v - a.v);
  const focus = focusGenre ? affin.find((a) => a.g.id === focusGenre) : null;
  const top = affin.slice(0, 5).filter((a) => a.g.id !== focusGenre).slice(0, focus ? 4 : 5);
  const rows = focus ? [focus, ...top] : top;
  return (
    <div className="pd">
      <div className="pd-stats">
        <Stat l="Filmes no estúdio" v={String(c.films.length)} s={roleKey === "elenco" ? plural(c.leads, "como protagonista", "como protagonista") : plural(c.released.length, "lançado", "lançados")} />
        <Stat l="Bilheteria total" v={c.released.length ? fmt(c.total) : "—"} s={c.hits ? plural(c.hits, "sucesso de +500M", "sucessos de +500M") : "soma dos lançados"} gold />
        <Stat l="Média por filme" v={c.released.length ? fmt(c.avg) : "—"} s="bilheteria mundial" />
        <Stat l="Crítica média" v={c.critAvg ? Math.round(c.critAvg) + "%" : "—"} s="Golden Tomatoes" />
        <Stat l="Prêmios" v={"🏆 " + c.wins} s={plural(c.noms, "indicação", "indicações")} />
      </div>

      <div className="pd-cols">
        <section className="pd-box">
          <header><h4>🎬 Filmografia</h4>{c.best && <span className="pd-best">🏆 Maior sucesso: <b>{c.best.titulo}</b> · {fmt(c.best.gross)}</span>}</header>
          {c.films.length === 0 ? (
            <div className="pd-empty">🎞️ <span><b>Nunca trabalhou com o seu estúdio.</b> Será a primeira parceria — o histórico aparece aqui depois do lançamento.</span></div>
          ) : (
            <div className="pd-films">
              {list.map((f) => {
                const share = c.best?.gross ? f.gross / c.best.gross : 0;
                return (
                  <button key={f.id} className={"pd-film" + (f.role === "protagonista" || f.role === "direcao" ? " lead" : "")} disabled={!openFilms} onClick={() => openFilms && dispatch({ type: "VIEW_FILM", id: f.id })}>
                    <Poster genreId={f.genreId} title={f.titulo} size="sm" />
                    <span className="pd-film-info">
                      <b>{f.titulo}</b>
                      <small>{f.year} · {genreById(f.genreId).icone} {genreById(f.genreId).nome}</small>
                      <span className="pp-film-tags">
                        <span className={"pp-role " + f.role}>{ROLE_TXT[f.role]}</span>
                        {f.won ? <span className="pp-award">🏆 Venceu</span> : f.nominated ? <span className="pp-award nom">🎖️ Indicado</span> : null}
                        {STATUS_TXT[f.status] && <span className="pp-st">{STATUS_TXT[f.status]}</span>}
                      </span>
                    </span>
                    <span className="pd-film-gross">
                      {f.gross > 0 ? <b>{fmt(f.gross)}</b> : <small className="pp-soon">{f.status === "agendado" ? "estreia em " + f.year : "em breve"}</small>}
                      {f.gross > 0 && <span className="pd-bar"><i style={{ width: Math.max(4, share * 100) + "%" }} /></span>}
                      {f.critics != null && f.gross > 0 && <small>🍅 {Math.round(Number(f.critics))}%</small>}
                    </span>
                  </button>
                );
              })}
              {c.films.length > 5 && <button className="ghost pp-more" onClick={() => setShowAll(!showAll)}>{showAll ? "Mostrar menos" : `Ver todos os ${c.films.length} filmes`}</button>}
            </div>
          )}
        </section>

        <section className="pd-box">
          <header><h4>🎯 Afinidade</h4>{focus && <span className="pd-best">para o seu filme de {focus.g.nome.toLowerCase()}</span>}</header>
          <div className="pp-aff">
            {rows.map(({ g, v }) => (
              <div key={g.id} className={"pp-aff-row" + (g.id === focusGenre ? " fav focus" : "") + (v >= 70 ? " hi" : v >= 45 ? " mid" : " lo")}>
                <span className="n">{g.icone} {g.nome}</span>
                <span className="bar"><i style={{ width: v + "%" }} /></span>
                <b>{v}</b>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function Stat({ l, v, s, gold }: { l: string; v: ReactNode; s?: string; gold?: boolean }) {
  return <div><small>{l}</small><b className={gold ? "gold" : ""}>{v}</b>{s && <em>{s}</em>}</div>;
}

/** Cabeçalho compacto do talento (avatar, nome, etiquetas, cachê). */
export function PersonHeader({ st, person, roleLabel, focusGenre, children }: { st: GameState; person: Person; roleLabel: string; focusGenre?: string | null; children?: ReactNode }) {
  const av = availability(st, person);
  const top = G.map((g) => ({ g, v: person.affin?.[g.id] || 0 })).sort((a, b) => b.v - a.v)[0]?.g;
  const fit = focusGenre ? Math.round(person.affin?.[focusGenre] || 0) : null;
  return (
    <section className="pp-hero pd-hero" data-genre={top?.id}>
      <div className="pp-hero-bg" aria-hidden="true"><span>{top?.icone}</span></div>
      <FameAvatar person={person} size={92} />
      <div className="pp-id">
        <span className="gs-kicker">{roleLabel} · {fameTier(person.fama)}</span>
        <h1>{person.nome}</h1>
        <div className="pp-tags">
          <span>{person.idade} anos</span>
          <span className={"pp-avail " + av.c}><i />{av.t}</span>
          {top && <span>{top.icone} Especialista em {top.nome.toLowerCase()}</span>}
          {fit != null && focusGenre && <span className={"pd-fit " + (fit >= 70 ? "hi" : fit >= 45 ? "mid" : "lo")}>{genreById(focusGenre).icone} Encaixe no seu filme: {fit}/100</span>}
        </div>
        <div className="pp-cta"><span>Cachê base <b>{fmt(contractCost(st, person))}</b></span>{children}</div>
      </div>
    </section>
  );
}
