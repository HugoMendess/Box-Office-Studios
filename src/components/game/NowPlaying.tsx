import { useMemo, useState, type Dispatch } from "react";
import { filmTitle, fmt, gameDateLabel, genreById, zoneOf } from "@/game/helpers";
import { weeksUntilRelease } from "@/game/lookup";
import type { GameAction, GameState } from "@/game/types";
import { PageHead, Pager, Poster, Segmented, gradeTone, usePaged } from "./bits";

const lastOf = (arr: number[] | undefined, back = 1) => (!arr || arr.length < back ? null : Number(arr[arr.length - back] || 0));

type Showing = {
  id: string; title: string; studio: string; genreId: string; weekend: number; weeks: number;
  last: number; prev: number | null; lastUS: number; total: number; mine: boolean; rerelease?: boolean; grade?: string; franchise?: string;
};
type Upcoming = { id: string; title: string; studio: string; genreId: string; year: number; week: number; mine: boolean; rerelease: boolean; power: number; projected?: number };

function strength(power: number) {
  if (power >= 80e6) return { k: "blockbuster", label: "Blockbuster", tone: "hot" };
  if (power >= 40e6) return { k: "forte", label: "Forte", tone: "warm" };
  if (power >= 15e6) return { k: "medio", label: "Médio", tone: "calm" };
  return { k: "pequeno", label: "Pequeno", tone: "cool" };
}

function pressureOf(items: Upcoming[]) {
  const p = items.filter((u) => !u.mine).reduce((a, u) => a + u.power, 0);
  if (p >= 120e6) return { label: "Disputa acirrada", tone: "hot", pct: 100 };
  if (p >= 70e6) return { label: "Concorrência alta", tone: "warm", pct: 75 };
  if (p >= 30e6) return { label: "Concorrência média", tone: "calm", pct: 50 };
  return { label: "Semana tranquila", tone: "cool", pct: 22 };
}

export function NowPlayingScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const tab = st.nowPlayingTab || "cartaz";
  const [filter, setFilter] = useState<"all" | "mine" | "new">("all");
  const [ufilter, setUfilter] = useState<"all" | "mine" | "big">("all");

  const shows: Showing[] = useMemo(() => [
    ...st.activeReleases.filter((r) => r.stage === "cinema").map((r) => ({ id: r.id, title: r.titulo, studio: st.studio, genreId: r.genreId, weekend: r.weeklyUS.length, weeks: r.cinemaWeeksTotal, last: lastOf(r.weeklyGlobal) || 0, prev: lastOf(r.weeklyGlobal, 2), lastUS: lastOf(r.weeklyUS) || 0, total: r.theatricalGlobal, mine: true, grade: r.cinemaScore, franchise: r.franchise })),
    ...(st.history || []).filter((f) => !!f.rereleaseActive).map((f) => { const rr = f.rereleaseActive!; return { id: f.id, title: f.titulo, studio: f.studioNome || st.studio, genreId: f.genreId, weekend: rr.currentWeekend, weeks: rr.weekends, last: lastOf(rr.weeklyGlobal) || 0, prev: lastOf(rr.weeklyGlobal, 2), lastUS: lastOf(rr.weeklyUS) || 0, total: rr.global, mine: true, rerelease: true, grade: f.cinemaScore }; }),
    ...st.marketFilms.filter((f) => f.stage === "cinema").map((f) => ({ id: f.id, title: f.titulo, studio: f.studioNome, genreId: f.genreId, weekend: f.weeklyUS.length, weeks: f.cinemaWeeksTotal, last: lastOf(f.weeklyGlobal) || 0, prev: lastOf(f.weeklyGlobal, 2), lastUS: lastOf(f.weeklyUS) || 0, total: f.theatrical, mine: false, grade: weeksUntilRelease(st, f.releaseYear, f.releaseWeek) < 0 ? f.cinemaScore : undefined, franchise: f.franchise })),
  ].sort((a, b) => b.last - a.last), [st]);
  // Posição na semana anterior (para ▲▼ no ranking)
  const prevRank = useMemo(() => {
    const m = new Map<string, number>();
    shows.filter((s) => s.prev != null && s.prev > 0).slice().sort((a, b) => (b.prev || 0) - (a.prev || 0)).forEach((s, i) => m.set(s.id + (s.rerelease ? "-rr" : ""), i + 1));
    return m;
  }, [shows]);

  const upcoming: Upcoming[] = useMemo(() => [
    ...st.scheduledReleases.map((p) => ({ id: p.id, title: filmTitle(p), studio: st.studio, genreId: p.genre, year: p.releaseYear, week: p.releaseWeek, mine: true, rerelease: false, power: 0, projected: p.trackingHistory?.[p.trackingHistory.length - 1]?.mid })),
    ...(st.history || []).filter((f) => !!f.pendingRerelease).map((f) => ({ id: f.id, title: filmTitle(f), studio: f.studioNome || st.studio, genreId: f.genreId, year: f.pendingRerelease!.year, week: f.pendingRerelease!.week, mine: true, rerelease: true, power: 0 })),
    ...st.marketFilms.filter((f) => f.stage === "upcoming").map((f) => ({ id: f.id, title: f.titulo, studio: f.studioNome, genreId: f.genreId, year: f.releaseYear, week: f.releaseWeek, mine: false, rerelease: false, power: Number(f.openingUS || 0) })),
  ].sort((a, b) => (a.year - b.year) || (a.week - b.week) || (b.power - a.power)), [st]);

  const weekendGlobal = shows.reduce((a, c) => a + c.last, 0);
  const weekendUS = shows.reduce((a, c) => a + c.lastUS, 0);
  const mineShows = shows.filter((s) => s.mine);
  const mineShare = weekendGlobal ? mineShows.reduce((a, c) => a + c.last, 0) / weekendGlobal : 0;
  const leader = shows[0];
  const listed = shows.filter((s) => filter === "all" || (filter === "mine" ? s.mine : s.weekend <= 1));
  const pg = usePaged(listed, 12, tab + filter);
  const maxLast = Math.max(1, ...shows.map((s) => s.last));

  const ulisted = upcoming.filter((u) => ufilter === "all" || (ufilter === "mine" ? u.mine : u.power >= 80e6 || u.mine));
  const weeks = useMemo(() => {
    const m = new Map<string, Upcoming[]>();
    ulisted.forEach((u) => { const k = u.year + "-" + u.week; m.set(k, [...(m.get(k) || []), u]); });
    return Array.from(m.entries());
  }, [ulisted]);
  const allWeeks = useMemo(() => {
    const m = new Map<string, Upcoming[]>();
    upcoming.forEach((u) => { const k = u.year + "-" + u.week; m.set(k, [...(m.get(k) || []), u]); });
    return Array.from(m.entries()).slice(0, 10);
  }, [upcoming]);
  const wpg = usePaged(weeks, 5, tab + ufilter);
  const maxPower = Math.max(1, ...upcoming.map((u) => u.power || u.projected || 0));
  const lastDate = st.lastWeekend ? gameDateLabel(st.lastWeekend.year, st.lastWeekend.week) : null;

  return (
    <div className="screen np">
      <PageHead kicker="Mercado" icon="🎟️" title={tab === "cartaz" ? "Em Cartaz" : "Em Breve"} desc={tab === "cartaz" ? "O ranking do último fim de semana nos cinemas: quem lidera, quem cresce e quem está saindo de cartaz." : "O calendário das próximas estreias, semana a semana, com a força de cada lançamento."} />
      <Segmented value={tab} options={[{ id: "cartaz", label: "🎬 Em cartaz", count: shows.length }, { id: "proximos", label: "📅 Em breve", count: upcoming.length }]} onChange={(v) => dispatch({ type: "SET_NOWPLAYING_TAB", tab: v })} />

      {tab === "cartaz" ? (
        shows.length === 0 ? <div className="empty-state">🎬<b>Nenhum filme em cartaz.</b><span>Avance o calendário para novas estreias.</span></div> : (
          <>
            <section className="np-summary">
              {leader && (
                <button className={"np-leader" + (leader.mine ? " mine" : "")} onClick={() => dispatch({ type: "VIEW_FILM", id: leader.id })}>
                  <Poster genreId={leader.genreId} title={leader.title} size="md" film={leader} />
                  <span className="np-leader-copy">
                    <span className="np-crown">👑 Nº 1 do fim de semana{lastDate ? ` · ${lastDate}` : ""}</span>
                    <b>{leader.title}</b>
                    <small>{leader.studio} · {genreById(leader.genreId).icone} {genreById(leader.genreId).nome} · {leader.weekend <= 1 ? "estreia" : `${leader.weekend}ª semana`}</small>
                    <span className="np-leader-nums">
                      <span><small>Fim de semana</small><b>{fmt(leader.last)}</b></span>
                      <span><small>Total no mundo</small><b>{fmt(leader.total)}</b></span>
                    </span>
                  </span>
                </button>
              )}
              <div className="np-kpis">
                <div><small>Fim de semana · mundo</small><b>{fmt(weekendGlobal)}</b><em>{fmt(weekendUS)} nos EUA</em></div>
                <div><small>Filmes em cartaz</small><b>{shows.length}</b><em>{shows.filter((s) => s.weekend <= 1).length} estreias nesta semana</em></div>
                <div className={mineShows.length ? "mine" : ""}><small>Seus filmes</small><b>{mineShows.length}</b><em>{mineShows.length ? `${(mineShare * 100).toFixed(0)}% da bilheteria do FDS` : "nenhum em cartaz"}</em></div>
              </div>
            </section>

            <div className="np-toolbar">
              <div className="np-chips">
                {([["all", "Todos"], ["mine", "⭐ Meus filmes"], ["new", "🆕 Estreias"]] as const).map(([id, l]) => <button key={id} className={filter === id ? "on" : ""} onClick={() => setFilter(id)}>{l}</button>)}
              </div>
              <span className="np-legend"><i className="up" /> subiu <i className="down" /> caiu · barra = semanas em cartaz</span>
            </div>

            <div className="np-table" role="table">
              <div className="np-row np-head" role="row">
                <span>#</span><span>Filme</span><span>Fim de semana</span><span>Variação</span><span>Total no mundo</span><span>Público</span>
              </div>
              {pg.slice.map((c) => {
                const rank = shows.indexOf(c) + 1;
                const key = c.id + (c.rerelease ? "-rr" : "");
                const pr = prevRank.get(key);
                const move = c.weekend <= 1 || pr == null ? "new" : pr > rank ? "up" : pr < rank ? "down" : "same";
                const chg = c.prev ? c.last / c.prev - 1 : null;
                const ending = !c.rerelease && c.weeks && c.weekend >= c.weeks - 1;
                return (
                  <button key={key} className={"np-row" + (c.mine ? " mine" : "") + (rank === 1 ? " first" : "")} role="row" onClick={() => dispatch({ type: "VIEW_FILM", id: c.id })}>
                    <span className="np-rank"><b>{rank}</b>
                      <em className={"mv " + move}>{move === "new" ? "NOVO" : move === "up" ? `▲${pr! - rank}` : move === "down" ? `▼${rank - pr!}` : "="}</em>
                    </span>
                    <span className="np-film">
                      <Poster genreId={c.genreId} title={c.title} size="sm" />
                      <span className="np-film-copy">
                        <b>{c.title}</b>
                        <small>{c.studio} · {genreById(c.genreId).nome}</small>
                        <span className="np-tags">
                          {c.mine && !c.rerelease && <span className="t mine">Seu filme</span>}
                          {c.rerelease && <span className="t rr">🔁 Relançamento</span>}
                          {c.weekend <= 1 && <span className="t new">Estreia</span>}
                          {ending && <span className="t end">Últimas semanas</span>}
                          {!c.mine && c.franchise && c.franchise !== "Sem franquia" && <span className="t">{c.franchise}</span>}
                        </span>
                      </span>
                    </span>
                    <span className="np-wk">
                      <b>{fmt(c.last)}</b>
                      <span className="bar"><i style={{ width: Math.max(3, (c.last / maxLast) * 100) + "%" }} /></span>
                    </span>
                    <span className="np-chg">{chg == null ? <em className="chg new">—</em> : <em className={"chg " + (chg >= 0 ? "up" : "down")}>{chg >= 0 ? "+" : "−"}{Math.abs(chg * 100).toFixed(0)}%</em>}</span>
                    <span className="np-total">
                      <b>{fmt(c.total)}</b>
                      <span className="run"><span className="bar"><i style={{ width: Math.min(100, (c.weekend / Math.max(1, c.weeks)) * 100) + "%" }} /></span><small>{c.weekend}/{c.weeks} sem.</small></span>
                    </span>
                    <span className="np-grade">{c.grade ? <b className={"grade g-" + gradeTone(c.grade)}>{c.grade}</b> : <small>—</small>}</span>
                  </button>
                );
              })}
              {pg.slice.length === 0 && <div className="np-empty">Nenhum filme neste filtro.</div>}
            </div>
            <Pager page={pg.page} pages={pg.pages} onPage={pg.setPage} total={pg.total} />
          </>
        )
      ) : (
        upcoming.length === 0 ? <div className="empty-state">📅<b>Nenhuma estreia anunciada.</b></div> : (
          <>
            <section className="np-radar">
              <header><b>📡 Radar das próximas semanas</b><small>Altura = força somada das estreias. Use para fugir de semanas disputadas.</small></header>
              <div className="np-radar-cols">
                {allWeeks.map(([k, items]) => {
                  const { year, week } = items[0];
                  const w = weeksUntilRelease(st, year, week);
                  const pr = pressureOf(items);
                  const total = items.filter((u) => !u.mine).reduce((a, u) => a + u.power, 0);
                  const maxT = Math.max(1, ...allWeeks.map(([, its]) => its.filter((u) => !u.mine).reduce((a, u) => a + u.power, 0)));
                  const mine = items.some((u) => u.mine);
                  return (
                    <div key={k} className={"np-radar-col " + pr.tone + (mine ? " mine" : "")} title={`${gameDateLabel(year, week)} · ${pr.label}`}>
                      <span className="n">{items.length}</span>
                      <span className="bar"><i style={{ height: Math.max(8, (total / maxT) * 100) + "%" }} /></span>
                      <b>{w <= 0 ? "Esta" : `+${w}`}</b>
                      <small>{gameDateLabel(year, week).replace(/ de \d{4}$/, "").replace(/ de (\w{3})\w*/, " $1")}</small>
                      {mine && <em>⭐</em>}
                    </div>
                  );
                })}
              </div>
            </section>

            <div className="np-toolbar">
              <div className="np-chips">
                {([["all", "Todas"], ["mine", "⭐ Minhas"], ["big", "🔥 Blockbusters"]] as const).map(([id, l]) => <button key={id} className={ufilter === id ? "on" : ""} onClick={() => setUfilter(id)}>{l}</button>)}
              </div>
              <span className="np-legend">Força = expectativa do mercado para a estreia nos EUA</span>
            </div>

            <div className="np-weeks">
              {wpg.slice.map(([key, items]) => {
                const { year, week } = items[0];
                const w = weeksUntilRelease(st, year, week);
                const zone = zoneOf(week);
                const pr = pressureOf(items);
                return (
                  <section key={key} className="np-week">
                    <header>
                      <span className={"np-when" + (w <= 1 ? " soon" : "")}><b>{w <= 0 ? "Esta" : w}</b><small>{w <= 0 ? "semana" : w === 1 ? "semana" : "semanas"}</small></span>
                      <span className="np-week-copy"><b>{gameDateLabel(year, week)}</b><small>{zone.icone} {zone.nome} · {items.length} {items.length === 1 ? "estreia" : "estreias"}</small></span>
                      <span className={"np-pressure " + pr.tone}><span className="bar"><i style={{ width: pr.pct + "%" }} /></span><small>{pr.label}</small></span>
                    </header>
                    <div className="np-week-items">
                      {items.map((u) => {
                        const s = strength(u.power);
                        const val = u.mine ? u.projected : u.power;
                        return (
                          <button key={u.id + (u.rerelease ? "-rr" : "")} className={"np-up" + (u.mine ? " mine" : "")} onClick={() => dispatch({ type: "VIEW_FILM", id: u.id })}>
                            <Poster genreId={u.genreId} title={u.title} size="sm" />
                            <span className="np-up-copy">
                              <b>{u.title}</b>
                              <small>{u.mine ? "⭐ " : ""}{u.studio} · {genreById(u.genreId).icone} {genreById(u.genreId).nome}</small>
                            </span>
                            <span className="np-up-power">
                              {u.rerelease ? <span className="t rr">Relançamento</span> : u.mine ? <span className="t mine">Seu filme</span> : <span className={"t " + s.tone}>{s.label}</span>}
                              {val ? <><span className="bar"><i style={{ width: Math.max(4, (val / maxPower) * 100) + "%" }} /></span><small>{u.mine ? "projeção" : "expectativa"} ~{fmt(val)}</small></> : <small>{u.mine ? "projeção em breve" : ""}</small>}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
              {wpg.slice.length === 0 && <div className="np-empty">Nenhuma estreia neste filtro.</div>}
            </div>
            <Pager page={wpg.page} pages={wpg.pages} onPage={wpg.setPage} />
          </>
        )
      )}
    </div>
  );
}
