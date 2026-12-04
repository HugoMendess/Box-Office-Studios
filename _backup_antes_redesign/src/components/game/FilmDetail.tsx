import { useState, type Dispatch } from "react";
import { CRITICS_NAME, CROWD_NAME, G, MARKETING_OPTIONS } from "@/game/constants";
import { stageLabel } from "@/game/engine";
import { cinemaLetter, durationLabel, fmt, gameDateLabel, weeksBetween, futureReleaseOptions, getPerson } from "@/game/helpers";
import { findAnyFilm, weeksUntilRelease, type AnyFilm } from "@/game/lookup";
import type { ActiveRelease, GameAction, GameState } from "@/game/types";
import { Bar, Stat, WeekBars } from "./bits";

function Ratings({ film, criticsAvailable, audienceAvailable }: { film: AnyFilm; criticsAvailable: boolean; audienceAvailable: boolean }) {
  const critics = film.critics;
  const audience = film.audience;
  return (
    <div className="ratingbox">
      <div>
        <b>{criticsAvailable && critics != null ? Math.round(critics) + "%" : "—"}</b>
        <small>Crítica · {CRITICS_NAME}</small>
      </div>
      <div>
        <b>{audienceAvailable && audience != null ? Math.round(audience) + "%" : "—"}</b>
        <small>Público · {CROWD_NAME}</small>
      </div>
      <div>
        <b>{audienceAvailable ? (film.cinemaScore || (audience != null ? cinemaLetter(audience) : "—")) : "—"}</b>
        <small>{CROWD_NAME}</small>
      </div>
    </div>
  );
}

function weekendNumberFor(f: any, targetAbs: number, startYear: number) {
  const year = Number(f.releaseYear || f.ano || 0);
  const week = Number(f.releaseWeek || f.week || 0);
  if (!year || !week) return -1;
  const startAbs = (year - startYear) * 52 + (week - 1);
  return targetAbs - startAbs;
}

function firstPlaceWeekends(st: GameState, film: AnyFilm) {
  const all = [
    ...(st.history || []),
    ...(st.releasedFilms || []),
    ...(st.activeReleases || []),
    ...(st.marketFilms || []).filter((f: any) => f.stage !== "upcoming"),
  ];
  const unique = Array.from(new Map(all.map((f: any) => [f.id, f])).values());
  if (!film.weeklyUS?.length) return { us: 0, global: 0 };
  const startAbs = (Number(film.releaseYear || 0) - st.startYear) * 52 + (Number(film.releaseWeek || 0) - 1);
  let us = 0, global = 0;
  const usWeekends: number[] = [], globalWeekends: number[] = [];
  film.weeklyUS.forEach((filmUS, i) => {
    const targetAbs = startAbs + i;
    const filmGlobal = Number(film.weeklyGlobal?.[i] || 0);
    let usRank = 1, globalRank = 1;
    unique.forEach((other: any) => {
      if (other.id === film.id) return;
      const j = weekendNumberFor(other, targetAbs, st.startYear);
      if (j < 0) return;
      const otherUS = Number(other.weeklyUS?.[j] || 0);
      const otherGlobal = Number(other.weeklyGlobal?.[j] || 0);
      if (otherUS > filmUS) usRank++;
      if (otherGlobal > filmGlobal) globalRank++;
    });
    if (usRank === 1) { us++; usWeekends.push(i + 1); }
    if (globalRank === 1) { global++; globalWeekends.push(i + 1); }
  });
  return { us, global, usWeekends, globalWeekends };
}

function BoxOfficeRecords({ st, film }: { st: GameState; film: AnyFilm }) {
  const stored = (film.source as any)?.boxOfficeRecords || [];
  const currentStream = (film.source as any)?.streamingRecord;
  if (!stored.length && !currentStream) return null;
  return <div className="film-section"><div className="card"><h3>🏆 Recordes do filme</h3>
    {stored.slice().sort((a:any,b:any) => a.rank - b.rank).map((r:any, i:number) => <div className="deal-row" key={i}><b>{r.category}</b><span>Top {r.rank} · {r.year}</span></div>)}
    {currentStream && <div className="deal-row"><b>📺 Estreia Top 5 no streaming</b><span>Top {currentStream.rank} · {currentStream.year} · {currentStream.platform}</span></div>}
  </div></div>;
}
export function PersonFilmographyScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const personId = st.viewingPerson?.id;
  const person = personId ? getPerson(st, "elenco", personId) : null;
  if (!person) return <div className="card"><button className="ghost" onClick={() => dispatch({ type: "NAV_BACK" })}>← Voltar</button><p>Elenco não encontrado.</p></div>;
  const films = Array.from(new Map([
    ...(st.history || []), ...(st.releasedFilms || []), ...(st.activeReleases || []), ...(st.scheduledReleases || []), ...(st.productions || [])
  ].map((f: any) => [f.id, f])).values()).filter((f: any) => (f.castIds || f.cast || []).some((c: any) => (c.id || c) === person.id));
  const roleLabel = (f: any) => {
    const slot = (f.castIds || f.cast || []).find((c: any) => (c.id || c) === person.id);
    const role = slot?.role;
    return role === "protagonista" ? "Protagonista" : role === "coadjuvante" ? "Coadjuvante" : "Apoio";
  };
  return <div className="card">
    <button className="ghost" onClick={() => dispatch({ type: "NAV_BACK" })}>← Voltar</button>
    <div className="studio-head" style={{ marginTop: 12 }}>
      <div className="studio-logo">🎭</div><div><h2>{person.nome}</h2><div style={{color:"var(--sub)",fontSize:".75rem"}}>Filmografia · {person.id}</div></div>
    </div>
    <div className="franchise-stats" style={{marginTop:14}}><Stat v={String(films.length)} l="Filmes" /><Stat v={String(person.id ? person.id.length : 0)} l="ID de elenco" /></div>
    {st.managingProduction && st.productions.find((p) => p.id === st.managingProduction)?.stage === "cast" && (
      <div className="tierbox" style={{ marginTop: 14 }}>
        <b>Adicionar a uma produção em andamento</b>
        <p style={{ color: "var(--sub)", fontSize: ".78rem" }}>Escolha o papel para trazer {person.nome} diretamente para o elenco do filme atual.</p>
        <div className="grid" style={{ marginTop: 8 }}>
          <button className="ghost" onClick={() => dispatch({ type: "USE_PERSON_IN_PRODUCTION", id: person.id, role: "protagonista" })}>⭐ Protagonista</button>
          <button className="ghost" onClick={() => dispatch({ type: "USE_PERSON_IN_PRODUCTION", id: person.id, role: "coadjuvante" })}>🎭 Coadjuvante</button>
          <button className="ghost" onClick={() => dispatch({ type: "USE_PERSON_IN_PRODUCTION", id: person.id, role: "apoio" })}>🎬 Apoio</button>
        </div>
      </div>
    )}
    <h3 style={{marginTop:18}}>🎬 Filmes realizados</h3>
    {films.length === 0 ? <p style={{color:"var(--sub)"}}>Nenhum filme registrado ainda.</p> : films.sort((a:any,b:any)=>((b.releaseYear||b.ano||0)*52+(b.releaseWeek||b.week||0))-((a.releaseYear||a.ano||0)*52+(a.releaseWeek||a.week||0))).map((f:any)=><div key={f.id} className="deal-row clickable" onClick={()=>dispatch({type:"VIEW_FILM",id:f.id})}>
      <span><b>{f.titulo || f.title}</b><small style={{display:"block",color:"var(--sub)"}}>{f.releaseYear || f.ano || "—"} · {f.studioNome || st.studio} · {roleLabel(f)}</small></span>
      <span>{f.status === "hit" ? "🏆 Sucesso" : f.stage === "scheduled" ? "📅 Agendado" : f.stage === "cinema" ? "🎬 Cinema" : "🎞️ Filme"}</span>
    </div>)}
  </div>;
}

export function FilmDetailScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const [sequelRating, setSequelRating] = useState("PG-13");
  const [sequelDuration, setSequelDuration] = useState("120");
  const [sequelTitle, setSequelTitle] = useState("");
  const [showSequelModal, setShowSequelModal] = useState(false);
  const film = st.viewingFilm ? findAnyFilm(st, st.viewingFilm) : null;
  if (!film) {
    return (
      <div className="card">
        <button className="ghost" onClick={() => dispatch({ type: "NAV_BACK" })}>
          ← Voltar
        </button>
        <p>Filme não encontrado.</p>
      </div>
    );
  }
  const active = film.kind === "active" ? (film.source as ActiveRelease) : null;
  const weeksLeft = weeksUntilRelease(st, film.releaseYear, film.releaseWeek);
  const upcoming = film.kind === "scheduled" || film.stage === "upcoming" || (film.kind === "production" && film.stage === "ready");
  const streamingTotal = (film.streamHistory || []).reduce((a, d) => a + d.bid, 0);
  const releaseWeeks = film.releaseYear != null && film.releaseWeek != null ? weeksUntilRelease(st, film.releaseYear, film.releaseWeek) : Infinity;
  const hasReleaseDate = film.releaseYear != null && film.releaseWeek != null && (film.kind !== "production" || !!(film.source as any)?.releaseDateSelected);
  const criticsAvailable = hasReleaseDate && film.critics != null && releaseWeeks <= 2;
  const audienceAvailable = hasReleaseDate && film.audience != null && (film.kind === "active" || film.kind === "history" || (film.kind !== "scheduled" && releaseWeeks <= 0));
  const firstPlace = firstPlaceWeekends(st, film);
  const rereleaseHistory = Array.isArray((film.source as any)?.rereleaseHistory) ? ((film.source as any).rereleaseHistory as any[]) : [];
  const originalUS = Array.isArray(film.weeklyUS) ? film.weeklyUS : [];
  const originalIntl = Array.isArray(film.weeklyIntl) ? film.weeklyIntl : [];
  const originalGlobal = Array.isArray(film.weeklyGlobal) ? film.weeklyGlobal : [];
  const originalWeekendCount = rereleaseHistory.length > 0 ? Math.max(12, originalGlobal.length, originalUS.length, originalIntl.length) : Math.max(originalGlobal.length, originalUS.length, originalIntl.length);
  const weekendRows: Array<{ number: number; us: number; intl: number; global: number; rerelease: boolean; note?: string }> = [];
  for (let i = 0; i < originalWeekendCount; i++) {
    weekendRows.push({
      number: i + 1,
      us: Number(originalUS[i] || 0),
      intl: Number(originalIntl[i] || 0),
      global: Number(originalGlobal[i] || 0),
      rerelease: false,
    });
  }
  let nextWeekend = originalWeekendCount + 1;
  rereleaseHistory.forEach((rr: any, rrIndex: number) => {
    const usSeries = Array.isArray(rr.weeklyUS) ? rr.weeklyUS : [];
    const intlSeries = Array.isArray(rr.weeklyIntl) ? rr.weeklyIntl : [];
    const globalSeries = Array.isArray(rr.weeklyGlobal) ? rr.weeklyGlobal : [];
    const count = Math.max(usSeries.length, intlSeries.length, globalSeries.length);
    for (let i = 0; i < count; i++) {
      weekendRows.push({
        number: nextWeekend++,
        us: Number(usSeries[i] || 0),
        intl: Number(intlSeries[i] || 0),
        global: Number(globalSeries[i] || (Number(usSeries[i] || 0) + Number(intlSeries[i] || 0))),
        rerelease: true,
        note: `Relançamento ${rrIndex + 1} · ${i + 1}º fim de semana`,
      });
    }
  });
  let cumulativeGlobal = 0;
  weekendRows.forEach((row) => { cumulativeGlobal += row.global; (row as any).cumulativeGlobal = cumulativeGlobal; });

  return (
    <div className="card">
      <button className="ghost" onClick={() => dispatch({ type: "NAV_BACK" })}>
        ← Voltar
      </button>
      <div className="filmhero" style={{ marginTop: 12 }}>
        <div className="filmhero-main">
          <div className="filmhero-title">{film.title}</div>
          <div style={{ color: "var(--sub)", fontSize: ".8rem" }}>
            {(G.find((g) => g.id === film.genreId)?.icone || "") + " " + film.genre} · {film.duration} · {film.rating}
            {film.modo === "streaming" ? " · 📺 Streaming" : " · 🎬 Cinema"}
          </div>
          <div className="meta-grid">
            <div className="meta">
              <b>Direção</b>
              <span>{film.dirNome}</span>
            </div>
            <div className="meta">
              <b>Roteiro</b>
              <span>{film.writerNome}</span>
            </div>
            <div className="meta">
              <b>Franquia</b>
              <span className="franchise-link" onClick={() => dispatch({ type: "VIEW_FRANCHISE", name: film.franchise })}>
                {film.franchise}
              </span>
            </div>
            <div className="meta">
              <b>Estúdio</b>
              <span className="franchise-link" onClick={() => dispatch({ type: "VIEW_STUDIO", name: film.studioNome })}>
                {film.studioNome}
              </span>
            </div>
            <div className="meta">
              <b>Classificação</b>
              <span>{film.rating}</span>
            </div>
            <div className="meta">
              <b>Duração</b>
              <span>{durationLabel(film.duration)}</span>
            </div>
            <div className="meta">
              <b>Lançamento</b>
              <span>{gameDateLabel(film.releaseYear, film.releaseWeek)}</span>
            </div>
            {(film.weeklyUS?.length || 0) > 0 && (
              <>
                <div className="meta">
                  <b>🥇 1º lugar EUA</b>
                  <span>{firstPlace.us} {firstPlace.us === 1 ? "fim de semana" : "fins de semana"}{firstPlace.usWeekends.length ? ` · ${firstPlace.usWeekends.map(n => `${n}º`).join(", ")} fim de semana` : ""}</span>
                </div>
                <div className="meta">
                  <b>🌎🥇 1º lugar no mundo</b>
                  <span>{firstPlace.global} {firstPlace.global === 1 ? "fim de semana" : "fins de semana"}{firstPlace.globalWeekends.length ? ` · ${firstPlace.globalWeekends.map(n => `${n}º`).join(", ")} fim de semana` : ""}</span>
                </div>
              </>
            )}
            {upcoming && (
              <div className="meta">
                <b>Faltam</b>
                <span>
                  {weeksLeft <= 0 ? "Esta semana" : weeksLeft + " semana" + (weeksLeft === 1 ? "" : "s")}
                </span>
              </div>
            )}
          </div>
          {film.castNames.length > 0 && (
            <div style={{ marginTop: 12, color: "var(--sub)", fontSize: ".72rem" }}>🌟 {film.castNames.map((name, i) => { const slot = film.castIds?.[i]; return <span key={(slot?.id || name) + i} className="franchise-link" style={{marginRight: 8}} onClick={() => slot?.id && dispatch({ type: "VIEW_PERSON", id: slot.id })}>{name}{i < film.castNames.length - 1 ? " ·" : ""}</span>; })}</div>
          )}
        </div>
        <div>
          <div className="score-pill">
            {film.kind === "production"
              ? "🎬 Em produção"
              : film.kind === "scheduled" || film.stage === "upcoming"
                ? "📅 Agendado"
                : film.won
                  ? "🏆 Premiado"
                  : active
                    ? stageLabel(active)
                    : "🎞️ Catálogo"}
          </div>
          <div style={{ marginTop: 10 }}><Ratings film={film} criticsAvailable={criticsAvailable} audienceAvailable={audienceAvailable} /></div>
        </div>
      </div>

      {hasReleaseDate && (
        <div className="film-section">
          <div className="bars">
            {criticsAvailable ? (
              <>
                <Bar label="Tomatômetro" pct={film.critics || 0} />
                <div style={{ marginTop: -6, fontSize: ".75rem", color: "var(--sub)" }}>
                  {Math.round(film.critics || 0)}% · {(film.critics || 0) >= 60 ? "🍅 Fresh" : "🍅 Verde podre"}
                </div>
              </>
            ) : (
              <div style={{ color: "var(--sub)", fontSize: ".78rem" }}>🍅 Críticas: disponíveis duas semanas antes da estreia.</div>
            )}
            {audienceAvailable ? (
              <>
                <Bar label={CROWD_NAME} pct={film.audience || 0} />
                <div style={{ marginTop: -6, fontSize: ".75rem", color: "var(--sub)" }}>
                  {film.cinemaScore || cinemaLetter(film.audience || 0)} · {(film.audience || 0) > 60 ? "🍿" : "🪣🍿"}
                </div>
              </>
            ) : (
              <div style={{ color: "var(--sub)", fontSize: ".78rem", marginTop: 10 }}>🎟️ CinemaTrend e nota do público: disponíveis na sexta-feira, após a pré-estreia de quinta.</div>
            )}
          </div>
        </div>
      )}

      {film.kind === "scheduled" && (film.source as any)?.modo === "cinema" && (film.source as any)?.stage === "scheduled" && (film.source as any)?.releaseDateSelected && (film.source as any)?.releaseYear != null && (film.source as any)?.releaseWeek != null && (film.source as any)?.releaseYear >= st.ano && ((film.source as any)?.releaseYear > st.ano || (film.source as any)?.releaseWeek > st.week) && (
        <div className="film-section">
          <div className="card">
            <h3>📣 Marketing antes da estreia</h3>
            <p style={{ color: "var(--sub)", fontSize: ".78rem", marginTop: 0 }}>
              O filme já está agendado, mas você pode reforçar ou ajustar a campanha a qualquer momento antes da quinta-feira de estreia.
            </p>
            <div className="marketing-grid">
              {MARKETING_OPTIONS.map((m) => {
                const selected = ((film.source as any).marketingSelections || []).includes(m.id);
                return (
                  <div
                    key={m.id}
                    className={"marketing-card " + (selected ? "selected" : "")}
                    onClick={() => dispatch({ type: "TOGGLE_MARKETING", id: m.id })}
                  >
                    <div className="marketing-icon">{m.icone}</div>
                    <div className="marketing-name">{m.nome}</div>
                    <b>{fmt(m.valor)}</b>
                    <small>{selected ? "✓ Ativo" : "Adicionar"} · Impacto +{m.impacto}</small>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {film.kind === "scheduled" && (film.source as any)?.stage === "scheduled" && (film.source as any)?.modo === "cinema" && (
        <div className="film-section"><div className="card"><h3>📅 Alterar data de lançamento</h3><p style={{color:"var(--sub)",fontSize:".78rem"}}>Você pode adiar ou remarcar o filme enquanto ele ainda não estreou.</p>
          <select value={`${film.releaseYear}-${film.releaseWeek}`} onChange={(e) => { const [year,week]=e.target.value.split("-").map(Number); dispatch({type:"CHANGE_RELEASE_DATE",id:film.id,year,week}); }}>
            {futureReleaseOptions(st).map((o:any)=><option key={`${o.year}-${o.week}`} value={`${o.year}-${o.week}`}>{o.label}</option>)}
          </select>
        </div></div>
      )}

      <div className="filmhero-main film-section">
        <h3>💰 Desempenho</h3>
        <div className="meta-grid">
          <div className="meta">
            <b>{fmt(film.filmBudget)}</b>
            <span>Orçamento de produção</span>
          </div>
          <div className="meta">
            <b>{fmt(film.marketing)}</b>
            <span>Marketing</span>
          </div>
          <div className="meta">
            <b>{fmt(film.cost)}</b>
            <span>Orçamento final (produção + marketing)</span>
          </div>
          <div className="meta">
            <b>{fmt(film.theatricalUS)}</b>
            <span>Bilheteria EUA</span>
          </div>
          <div className="meta">
            <b>{fmt(film.theatricalIntl)}</b>
            <span>Bilheteria internacional</span>
          </div>
          <div className="meta">
            <b>{fmt(film.theatrical)}</b>
            <span>Bilheteria global</span>
          </div>
          {(() => {
            const rereleases = ((film.source as any)?.rereleaseHistory || []) as any[];
            const rrUS = rereleases.reduce((a, r) => a + Number(r.us || 0), 0);
            const rrGlobal = rereleases.reduce((a, r) => a + Number(r.global || 0), 0);
            return rereleases.length > 0 ? <>
              <div className="meta"><b>{fmt(rrUS)}</b><span>Total de relançamentos · EUA</span></div>
              <div className="meta"><b>{fmt(rrGlobal)}</b><span>Total de relançamentos · Global</span></div>
            </> : null;
          })()}
          <div className="meta">
            <b>{fmt((film as any).previewUS || 0)}</b>
            <span>Pré-estreia EUA · quinta-feira</span>
          </div>
          <div className="meta">
            <b>{fmt((film as any).previewGlobal || 0)}</b>
            <span>Pré-estreia global · quinta-feira</span>
          </div>
          <div className="meta">
            <b>{fmt(film.vodRevenue)}</b>
            <span>Receita VOD</span>
          </div>
          <div className="meta">
            <b>{fmt(film.blurayRevenue)}</b>
            <span>Blu-ray / DVD</span>
          </div>
          <div className="meta">
            <b>{fmt(streamingTotal)}</b>
            <span>Streaming</span>
          </div>
          <div className="meta">
            <b>{fmt(film.lifetimeGross)}</b>
            <span>Receita bruta (60% EUA + 50% INT. + 65% VOD + 80% DVD + 85% streaming)</span>
          </div>
          <div className="meta">
            <b className={film.profit >= 0 ? "profit pos" : "profit neg"}>{fmt(film.profit)}</b>
            <span>Lucro do estúdio</span>
          </div>
        </div>
      </div>

      {film.weeklyGlobal && film.weeklyGlobal.length > 0 && (
        <div className="card" style={{ marginTop: 14 }}>
          <h3>📊 Arrecadação por fim de semana</h3>
          <WeekBars weeks={film.weeklyUS || film.weeklyGlobal} />
          <div className="scrolltable">
            <table>
              <tbody>
                <tr>
                  <th>Fim de semana</th>
                  <th>EUA</th>
                  <th>Internacional</th>
                  <th>Global</th><th>Queda vs. anterior</th><th>Total global acumulado</th>
                </tr>
                {weekendRows.map((row, i) => {
                  const prevGlobal = i > 0 ? weekendRows[i - 1].global : 0;
                  const newRun = row.rerelease && (i === 0 || !weekendRows[i - 1].rerelease);
                  const drop = !newRun && i > 0 && prevGlobal ? ((row.global - prevGlobal) / prevGlobal) * 100 : null;
                  return <tr key={`w-${i}-${row.rerelease ? "rr" : "orig"}`}>
                    <td>
                      <b>{row.rerelease ? "🔁 " : ""}{row.number}º fim de semana{row.rerelease ? " · relançamento" : i === 0 ? " · pré-estreia + estreia" : ""}</b>
                      {row.note && <small style={{display:"block",color:"var(--sub)"}}>{row.note}</small>}
                    </td>
                    <td>{fmt(row.us)}</td>
                    <td>{fmt(row.intl)}</td>
                    <td>{fmt(row.global)}</td>
                    <td>{i > 0 && drop != null ? (drop <= 0 ? "−" + Math.abs(drop).toFixed(1) + "%" : "+" + drop.toFixed(1) + "%") : "—"}</td>
                    <td><b>{fmt((row as any).cumulativeGlobal)}</b></td>
                  </tr>;
                })}
                <tr><th>Total acumulado — lançamento + relançamentos</th><th>{fmt(film.theatricalUS || 0)}</th><th>{fmt(film.theatricalIntl || 0)}</th><th>{fmt(film.theatrical || film.theatricalGlobal || 0)}</th><th>—</th><th>{fmt(cumulativeGlobal)}</th></tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {active && active.stage === "cinema" && (active.extWeeks || 0) < 3 && (active.cinemaWeeksTotal || 12) < 12 && film.isPlayer && (
        <div className="tierbox" style={{ marginTop: 12 }}>
          <div>Estender exibição nos cinemas. A próxima semana extra custa {fmt(5e6 + (active.extWeeks || 0) * 1e6)} (máximo de 12 fins de semana).</div>
          <button className="launch" onClick={() => dispatch({ type: "EXTEND_RELEASE" })}>
            🎬 Estender +1 Semana em Cartaz
          </button>
        </div>
      )}

      {active && active.stage === "negotiate" && (
        <div className="film-section">
          <h3>🤝 Ofertas de streaming</h3>
          <p style={{ color: "var(--sub)", fontSize: ".8rem" }}>
            Cada contrato de streaming dura 8 semanas. O filme pode ter até 2 contratos, totalizando 16 semanas de streaming. Aceite
            uma oferta para colocar o filme na plataforma.
          </p>
          {(active.offers || []).length === 0 && (
            <p style={{ color: "var(--sub)" }}>Nenhuma oferta no momento — avance uma semana para renovar a mesa.</p>
          )}
          {(active.offers || []).map((o, i) => (
            <div key={o.platform} className="deal-row">
              <span>
                📺 <b>{o.platform}</b>
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <b style={{ color: "var(--gold)" }}>{fmt(o.bid)}</b>
                {film.isPlayer && (
                  <button className="ghost" onClick={() => dispatch({ type: "ACCEPT_DEAL", idx: i })}>
                    Aceitar
                  </button>
                )}
              </span>
            </div>
          ))}
        </div>
      )}

      {active && active.stage === "streaming" && active.currentDeal && (
        <div className="tierbox" style={{ marginTop: 12 }}>
          Em {active.currentDeal.platform} · semana {active.currentDeal.weekInDeal || 0}/{active.currentDeal.weeks} deste
          contrato · {active.streamingWeeksDone}/{active.streamingWeeksNeeded} semanas totais
        </div>
      )}

      {(film.streamHistory || []).length > 0 && (
        <div className="film-section">
          <h3>📺 Histórico de streaming</h3>
          {(film.streamHistory || []).map((d, i) => (
            <div key={i} className="costlist">
              <div>
                <span>
                  {d.platform} ({d.weeks} sem.)
                </span>
                <span>{fmt(d.bid)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {film.isPlayer && (film.kind === "history" || film.kind === "active") && (film.franchise !== "Sem franquia" || film.kind === "history") && (
        <div className="tierbox" style={{ marginTop: 14 }}>
          <b>🎬 Próximo capítulo</b>
          <p style={{ color: "var(--sub)", fontSize: ".8rem" }}>Crie uma sequência usando gênero, franquia, duração e, quando houver contrato disponível, o mesmo diretor, roteirista e elenco.</p>
          <div className="tierbox" style={{ marginTop: 12 }}>
            <b>🎬 Nova sequência</b>
            <p style={{ color: "var(--sub)", fontSize: ".78rem" }}>Escolha o título, duração e classificação antes de criar.</p>
            <button className="launch" onClick={() => { setSequelTitle(`${film.title} ${((st.history.filter(x => x.franchise === film.franchise).length) + 1)}`); setShowSequelModal(true); }}>Criar sequência</button>
          </div>
          {showSequelModal && (
            <div className="modalwrap" onClick={(e) => { if (e.currentTarget === e.target) setShowSequelModal(false); }}>
              <div className="modalcard" style={{ maxWidth: 560 }}>
                <h3>🎬 Configurar sequência</h3>
                <label>Título do filme</label>
                <input type="text" value={sequelTitle} onChange={e => setSequelTitle(e.target.value)} placeholder="Ex.: Homem de Ferro 2" autoFocus />
                <div className="grid" style={{ marginTop: 8 }}>
                  <div><label>Classificação</label><select value={sequelRating} onChange={e => setSequelRating(e.target.value)}><option>G</option><option>PG</option><option>PG-13</option><option>R</option></select></div>
                  <div><label>Duração</label><select value={sequelDuration} onChange={e => setSequelDuration(e.target.value)}>{["60","75","90","105","120","135","150","165","180","195","200"].map(x => <option key={x}>{x}</option>)}</select></div>
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                  <button className="ghost" style={{ flex: 1 }} onClick={() => setShowSequelModal(false)}>Cancelar</button>
                  <button className="launch" style={{ flex: 1, margin: 0 }} disabled={!sequelTitle.trim()} onClick={() => { dispatch({ type: "CREATE_SEQUEL", id: film.id, title: sequelTitle.trim(), rating: sequelRating, duration: sequelDuration }); setShowSequelModal(false); }}>Criar sequência</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <BoxOfficeRecords st={st} film={film} />
      {((film.source as any).rereleaseHistory || []).length > 0 && (
        <div className="card" style={{ marginTop: 14 }}>
          <h3>🔁 Relançamentos e lançamento original</h3>
          {(film.source as any).rereleaseActive && <div className="tierbox" style={{marginBottom:12}}>🔴 <b>Relançamento em andamento</b> · {((film.source as any).rereleaseActive.currentWeekend || 1)}º de {((film.source as any).rereleaseActive.weekends || 1)} fins de semana · já arrecadado EUA {fmt((film.source as any).rereleaseActive.us || 0)} · global {fmt((film.source as any).rereleaseActive.global || 0)}</div>}
          <div className="franchise-stats">
            <Stat v={fmt((film.source as any).originalTheatricalUS || film.theatricalUS || 0)} l="Lançamento original EUA" />
            <Stat v={fmt((film.source as any).originalTheatricalIntl || film.theatricalIntl || 0)} l="Lançamento original internacional" />
            <Stat v={fmt((film.source as any).originalTheatricalGlobal || film.theatrical || 0)} l="Lançamento original global" />
          </div>
          {((film.source as any).rereleaseHistory || []).map((r:any,i:number) => <div key={i} style={{marginTop:10}}>
            <div className="deal-row"><span><b>🔁 Relançamento {i + 1}</b> · {r.year} · {r.weekends} fim de semana(s)</span><span>EUA {fmt(r.us)} · Mundo {fmt(r.global)}</span></div>
            {(Array.isArray(r.weeklyGlobal) ? r.weeklyGlobal : []).map((g:number,j:number) => <div className="deal-row" key={j} style={{paddingLeft:16}}><span>{j + 1}º fim de semana do relançamento</span><span>EUA {fmt(r.weeklyUS?.[j] || 0)} · Mundo {fmt(g)}</span></div>)}
          </div>)}
        </div>
      )}

      <div className="card" style={{ marginTop: 14 }}>
        <h3>🏅 Prêmios e reconhecimento</h3>
        {(() => {
          const wins = Array.from(new Set([...(film.awards || []), ...(film.won ? ["Melhor Filme"] : [])]));
          const nominations = Array.from(new Set(film.nominations || []));
          return (
            <div className="awards-summary">
              <div className="award-summary-card">
                <div className="award-summary-head">
                  <span className="award-summary-icon">🏆</span>
                  <div>
                    <strong>{wins.length} {wins.length === 1 ? "vitória" : "vitórias"}</strong>
                    <span>Prêmios conquistados</span>
                  </div>
                </div>
                {wins.length > 0 ? (
                  <ul className="award-list">
                    {wins.map((name) => <li key={`win-${name}`}><span>🏆</span>{name}</li>)}
                  </ul>
                ) : (
                  <p className="award-empty">Nenhuma vitória até o momento.</p>
                )}
              </div>

              <div className="award-summary-card">
                <div className="award-summary-head">
                  <span className="award-summary-icon">🎖️</span>
                  <div>
                    <strong>{nominations.length} {nominations.length === 1 ? "indicação" : "indicações"}</strong>
                    <span>Categorias indicadas</span>
                  </div>
                </div>
                {nominations.length > 0 ? (
                  <ul className="award-list">
                    {nominations.map((name) => <li key={`nom-${name}`}><span>•</span>{name}</li>)}
                  </ul>
                ) : (
                  <p className="award-empty">Nenhuma indicação até o momento.</p>
                )}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}

export function weeksLeftLabel(st: GameState, p: { stage: string; weekInStage?: number; releaseYear?: number; releaseWeek?: number }) {
  if (p.stage === "writing") return `${Math.max(0, 4 - (p.weekInStage || 0))} semana(s) de roteiro`;
  if (p.stage === "filming") return `${Math.max(0, 10 - (p.weekInStage || 0))} semana(s) de filmagem`;
  if (p.stage === "scheduled") {
    const w = weeksBetween(st.ano, st.week, p.releaseYear || st.ano, p.releaseWeek || st.week);
    return w <= 0 ? "Lança esta semana" : `${w} semana(s) para o lançamento`;
  }
  if (p.stage === "ready") return "Pronto — escolha a data de lançamento";
  return null;
}


