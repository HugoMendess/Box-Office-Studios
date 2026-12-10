import { useState, type Dispatch } from "react";
import type { GameAction, GameState, TrailerKind, TrailerLogEntry } from "@/game/types";
import { filmTitle, gameDateLabel, weeksBetween } from "@/game/helpers";
import { TRAILER_LABEL, isBigTrailerFilm, isDuoTrailerFilm, isSmallTrailerFilm, trailerPlan } from "@/game/engine";
import { PageHead, Pager, Segmented, posterInfoOf, usePaged } from "./bits";
import { TrailerViewer, type TrailerVideo } from "./TrailerViewer";
import { findAnyFilm } from "@/game/lookup";

/* ------------------------------------------------------------------ */
/* Trailers: agenda dos próximos lançamentos, recordes e rankings.     */
/* ------------------------------------------------------------------ */

type Upcoming = { filmId: string; titulo: string; studio: string; kind: TrailerKind; inWeeks: number; release: string; player: boolean; genre: string };

const KIND_ICON: Record<TrailerKind, string> = { teaser: "👀", oficial: "🎬", final: "🔥", unico: "🎬", comiccon: "🎪" };

function viewsLabel(v: number) {
  if (v >= 1000) return (v / 1000).toFixed(2).replace(".", ",") + " bi";
  return (v >= 10 ? Math.round(v) : v.toFixed(1).replace(".", ",")) + " mi";
}

/** Histórico: o registro salvo + trailers ainda presentes nos filmes (saves antigos). */
function trailerHistory(st: GameState): TrailerLogEntry[] {
  const out: TrailerLogEntry[] = [...(st.trailerLog || [])];
  const seen = new Set(out.map((e) => e.filmId + ":" + e.kind));
  const add = (f: any, player: boolean, studio: string, genre: string) => {
    for (const t of (f.trailers || []) as any[]) {
      const key = String(f.id) + ":" + t.kind;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ filmId: String(f.id), titulo: filmTitle(f), studio, genre, kind: t.kind, views: t.views, likes: t.likes, reception: t.reception, year: t.year, week: t.week, player, total: t.total });
    }
  };
  st.scheduledReleases.forEach((p) => add(p, true, st.studio, p.genre));
  (st.activeReleases as any[]).forEach((f) => add(f, true, st.studio, f.genreId || f.genre));
  (st.history as any[]).forEach((f) => add(f, true, st.studio, f.genreId || f.genre));
  st.marketFilms.forEach((f) => add(f, false, f.studioNome, f.genreId));
  return out;
}

function upcomingTrailers(st: GameState): Upcoming[] {
  const list: Upcoming[] = [];
  const push = (f: any, player: boolean, studio: string, genre: string, budget: number, streaming = false) => {
    const left = weeksBetween(st.ano, st.week, f.releaseYear, f.releaseWeek);
    if (left < 1) return;
    // Filmes que ainda não ganharam plano usam o plano padrão (só para a agenda).
    const plan = (f.trailerPlan || trailerPlan(isSmallTrailerFilm(genre, budget), left, isBigTrailerFilm(genre, budget), isDuoTrailerFilm(genre), streaming)) as { kind: TrailerKind; at: number }[];
    const done: any[] = f.trailers || [];
    for (const step of plan) {
      if (done.some((t) => t.kind === step.kind)) continue;
      list.push({ filmId: String(f.id), titulo: filmTitle(f), studio, kind: step.kind, inWeeks: Math.max(0, left - step.at), release: gameDateLabel(f.releaseYear, f.releaseWeek), player, genre });
    }
  };
  st.scheduledReleases.forEach((p) => push(p, true, st.studio, p.genre, Number(p.producao || 0), p.modo === "streaming"));
  st.marketFilms.forEach((f) => { if (f.stage === "upcoming") push(f, false, f.studioNome, f.genreId, Number(f.filmBudget || 0)); });
  return list.sort((a, b) => a.inWeeks - b.inWeeks || Number(b.player) - Number(a.player));
}

export function TrailersScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const [tab, setTab] = useState<"next" | "top" | "recent" | "mine">("next");
  const [scope, setScope] = useState<"all" | "year">("all");
  const hist = trailerHistory(st);
  const next = upcomingTrailers(st);
  const rec = st.trailerRecord;
  const yearList = hist.filter((e) => e.year === st.ano);
  const top = (scope === "year" ? yearList : hist).slice().sort((a, b) => b.views - a.views).slice(0, 10);
  const loved = (scope === "year" ? yearList : hist).filter((e) => e.views >= 5).sort((a, b) => b.likes - a.likes || b.views - a.views).slice(0, 5);
  const recent = hist.slice().sort((a, b) => (b.year * 60 + b.week) - (a.year * 60 + a.week));
  const mine = recent.filter((e) => e.player);
  const yearViews = yearList.reduce((s, e) => s + Math.max(e.views, e.total || 0), 0);
  const listFor = tab === "recent" ? recent : mine;
  const pg = usePaged<Upcoming | TrailerLogEntry>(tab === "next" ? next : listFor, 12, tab + scope);
  const open = (id: string) => dispatch({ type: "VIEW_FILM", id });
  const [video, setVideo] = useState<TrailerVideo | null>(null);
  const play = (e: TrailerLogEntry) => {
    const f: any = findAnyFilm(st, e.filmId);
    setVideo({ filmId: e.filmId, titulo: e.titulo, studio: e.studio, genreId: e.genre, kind: e.kind, views: e.views, likes: e.likes, reception: e.reception, year: e.year, week: e.week, viral: e.viral, total: e.total, poster: f ? posterInfoOf({ ...(f.source || {}), ...f }) : undefined });
  };

  const row = (e: TrailerLogEntry, rank?: number) => (
    <button key={e.filmId + e.kind + e.year + e.week} type="button" className={"trl-row" + (e.player ? " mine" : "")} onClick={() => play(e)}>
      {rank != null ? <span className={"trl-rank" + (rank <= 3 ? " podium" : "")}>{rank}</span> : <span className="trl-ico">{KIND_ICON[e.kind]}</span>}
      <span className="trl-copy">
        <b>{e.titulo}</b>
        <small>{`${TRAILER_LABEL[e.kind]} · ${e.studio} · ${gameDateLabel(e.year, e.week)}`}</small>
      </span>
      <span className="trl-num">
        <b>{viewsLabel(e.views)}<em className="trl-total">{` em 24h · ${viewsLabel(Math.max(e.views, e.total || 0))} no total`}</em></b>
        <small className={"rx-" + e.reception}>{`👍 ${e.likes}%${e.viral ? " · viral" : ""}`}</small>
      </span>
    </button>
  );

  return (
    <div className="screen trl-screen">
      <PageHead kicker="Mercado" icon="🎞️" title="Trailers" desc="A agenda das prévias que vão estrear, os vídeos mais vistos em 24 horas e a reação do público." />
      <div className="trl-kpis">
        <div className="trl-kpi gold"><small>Recorde em 24h</small><b>{rec?.titulo ? viewsLabel(rec.views) : "—"}</b><span>{rec?.titulo ? `"${rec.titulo}" · ${rec.studio}${rec.year ? " · " + rec.year : ""}` : "Nenhum recorde ainda"}</span></div>
        <div className="trl-kpi"><small>{`Views em ${st.ano}`}</small><b>{viewsLabel(yearViews)}</b><span>{`${yearList.length} trailers lançados`}</span></div>
        <div className="trl-kpi"><small>Próximas 4 semanas</small><b>{next.filter((n) => n.inWeeks <= 4).length}</b><span>trailers agendados</span></div>
      </div>
      <Segmented value={tab} onChange={setTab} options={[
        { id: "next", label: "📅 Próximos", count: next.length },
        { id: "top", label: "🏆 Top 10" },
        { id: "recent", label: "🆕 Recentes" },
        { id: "mine", label: "⭐ Seus", count: mine.length },
      ]} />
      {tab === "next" && (
        <section className="card trl-card">
          {next.length === 0 && <p className="trl-empty">Nenhum trailer agendado. Filmes com data de estreia ganham trailers automaticamente conforme a estreia se aproxima.</p>}
          <div className="trl-list">
            {(pg.slice as unknown as Upcoming[]).map((u) => (
              <button key={u.filmId + u.kind} type="button" className={"trl-row" + (u.player ? " mine" : "")} onClick={() => open(u.filmId)}>
                <span className={"trl-when" + (u.inWeeks === 0 ? " now" : "")}><b>{u.inWeeks === 0 ? "Já" : u.inWeeks}</b><small>{u.inWeeks === 0 ? "esta sem." : u.inWeeks === 1 ? "semana" : "semanas"}</small></span>
                <span className="trl-copy"><b>{u.titulo}</b><small>{`${KIND_ICON[u.kind]} ${TRAILER_LABEL[u.kind]} · ${u.studio}`}</small></span>
                <span className="trl-num"><small>Estreia</small><b className="trl-date">{u.release}</b></span>
              </button>
            ))}
          </div>
          <Pager page={pg.page} pages={pg.pages} onPage={pg.setPage} />
        </section>
      )}
      {tab === "top" && (
        <>
          <Segmented value={scope} onChange={setScope} options={[{ id: "all", label: "Todos os tempos" }, { id: "year", label: `Só ${st.ano}` }]} />
          <section className="card trl-card">
            <h3 className="trl-h">🏆 Mais vistos em 24 horas</h3>
            {top.length === 0 && <p className="trl-empty">Ainda não há trailers lançados nesse período.</p>}
            <div className="trl-list">{top.map((e, i) => row(e, i + 1))}</div>
          </section>
          {loved.length > 0 && (
            <section className="card trl-card">
              <h3 className="trl-h">💖 Mais curtidos</h3>
              <div className="trl-list">{loved.map((e, i) => row(e, i + 1))}</div>
            </section>
          )}
        </>
      )}
      {(tab === "recent" || tab === "mine") && (
        <section className="card trl-card">
          {listFor.length === 0 && <p className="trl-empty">{tab === "mine" ? "Seus filmes ainda não lançaram trailers. Agende uma estreia com antecedência para ganhar teaser, trailer oficial e final." : "Nenhum trailer lançado ainda."}</p>}
          <div className="trl-list">{(pg.slice as unknown as TrailerLogEntry[]).map((e) => row(e))}</div>
          <Pager page={pg.page} pages={pg.pages} onPage={pg.setPage} />
        </section>
      )}
      {video && <TrailerViewer video={video} nowYear={st.ano} nowWeek={st.week} onClose={() => setVideo(null)} onOpenFilm={findAnyFilm(st, video.filmId) ? () => { const id = video.filmId; setVideo(null); open(id); } : undefined} />}
    </div>
  );
}
