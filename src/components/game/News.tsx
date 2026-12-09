import { useMemo, useState, type Dispatch } from "react";
import { fmt, gameDateLabel } from "@/game/helpers";
import { allTimeRecords, NEWS_CATS, newsYears } from "@/game/news";
import { yearBoxOfficeRows } from "@/game/studios";
import type { GameAction, GameState, NewsItem } from "@/game/types";
import { Pager, Poster, usePaged } from "./bits";

function genreOf(st: GameState, id?: string) {
  if (!id) return undefined;
  const f: any = [...st.activeReleases, ...st.history, ...st.marketFilms, ...(st.releasedFilms || []), ...st.scheduledReleases, ...st.productions].find((x: any) => x.id === id);
  return f?.genreId || f?.genre;
}

function Kicker({ n }: { n: NewsItem }) {
  const c = NEWS_CATS[n.cat];
  return <span className={"lg-kicker cat-" + n.cat}>{c.icon} {c.label}</span>;
}

export function NewsScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const years = newsYears(st);
  const [year, setYear] = useState<number>(years[0] || st.ano);
  const [cat, setCat] = useState<"all" | NewsItem["cat"]>("all");
  const [studio, setStudio] = useState<string>("all");
  const [q, setQ] = useState("");
  const feed = st.newsFeed || [];
  // Busca sem acento e sem diferenciar maiúsculas; com busca ativa, procura em todos os anos.
  const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const terms = norm(q.trim()).split(/\s+/).filter(Boolean);
  const list = useMemo(() => feed.filter((n) => {
    if (cat !== "all" && n.cat !== cat) return false;
    if (studio !== "all" && n.studio !== studio) return false;
    if (!terms.length) return n.year === year;
    const hay = norm(`${n.headline} ${n.body} ${n.studio}`);
    return terms.every((t) => hay.includes(t));
  }), [feed, year, cat, studio, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const lead = list.slice().sort((a, b) => b.weight - a.weight || (b.week - a.week))[0];
  const rest = list.filter((n) => n !== lead);
  const secondary = rest.slice().sort((a, b) => b.weight - a.weight || b.week - a.week).slice(0, 2);
  const others = rest.filter((n) => !secondary.includes(n));
  const pg = usePaged(others, 10, `${year}|${cat}|${studio}|${q}`, false);
  const studiosWithNews = Array.from(new Set(feed.filter((n) => n.year === year).map((n) => n.studio))).sort((a, b) => (a === st.studio ? -1 : b === st.studio ? 1 : a.localeCompare(b)));

  const board = useMemo(() => {
    const by = new Map<string, number>();
    yearBoxOfficeRows(st, year).forEach((r) => by.set(r.studioNome, (by.get(r.studioNome) || 0) + Number(r.theatricalGlobal || 0)));
    return [...by.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [st, year]);
  const boardMax = Math.max(1, ...board.map((b) => b[1]));
  const focus = studio === "all" ? st.studio : studio;
  const focusNews = feed.filter((n) => n.year === year && n.studio === focus);
  const good = focusNews.filter((n) => n.tone === "up").length;
  const bad = focusNews.filter((n) => n.tone === "down").length;
  const retro = yearBoxOfficeRows(st, year).filter((r) => r.studioNome === focus && !r.rerelease);
  const retroTotal = retro.reduce((a, r) => a + Number(r.theatricalGlobal || 0), 0);
  const retroBest = retro.slice().sort((a, b) => b.theatricalGlobal - a.theatricalGlobal)[0];
  const open = (n: NewsItem) => dispatch({ type: "VIEW_NEWS", id: n.id });

  const recs = allTimeRecords(st);
  return (
    <div className="ledger">
      <header className="lg-mast">
        <div className="lg-top">
          <span>Edição de {gameDateLabel(st.ano, st.week)}</span>
          <span className="hide-m">Hollywood · Edição digital</span>
          <span>{feed.filter((n) => n.year === st.ano).length} notícias em {st.ano}</span>
        </div>
        <h1 className="lg-title">The Hollywood <em>Ledger</em></h1>
        <div className="lg-sub">O jornal da indústria do cinema · bilheterias, bastidores e Wall Street</div>
        <nav className="lg-cats" aria-label="Editorias">
          <button className={cat === "all" ? "on" : ""} onClick={() => setCat("all")}>Capa</button>
          {(Object.keys(NEWS_CATS) as NewsItem["cat"][]).map((c) => (
            <button key={c} className={cat === c ? "on" : ""} onClick={() => setCat(c)}>{NEWS_CATS[c].icon} {NEWS_CATS[c].label}</button>
          ))}
        </nav>
      </header>

      <div className="lg-filters">
        <label className="lg-search">
          <span aria-hidden>🔎</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar notícias por filme, estúdio, assunto…" aria-label="Buscar notícias" />
          {q && <button type="button" className="lg-search-x" onClick={() => setQ("")} aria-label="Limpar busca">×</button>}
        </label>
        <label>Ano
          <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {(years.length ? years : [st.ano]).map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </label>
        <label>Estúdio
          <select value={studio} onChange={(e) => setStudio(e.target.value)}>
            <option value="all">Todos os estúdios</option>
            {studiosWithNews.map((s) => <option key={s} value={s}>{s === st.studio ? `⭐ ${s}` : s}</option>)}
          </select>
        </label>
        {(cat !== "all" || studio !== "all" || q) && <button className="ghost" onClick={() => { setCat("all"); setStudio("all"); setQ(""); }}>Limpar filtros</button>}
      </div>
      {terms.length > 0 && <p className="lg-search-info">{list.length ? `${list.length} ${list.length === 1 ? "notícia encontrada" : "notícias encontradas"} para “${q.trim()}” em todos os anos` : ""}</p>}

      {!lead && terms.length > 0 ? (
        <div className="empty-state">🔎<b>Nenhuma notícia encontrada para “{q.trim()}”.</b><span>Tente outro nome de filme, estúdio ou palavra.</span></div>
      ) : !lead ? (
        <div className="empty-state">📰<b>A redação ainda está apurando.</b><span>Avance as semanas: estreias, recordes, fracassos e negócios viram manchete aqui.</span></div>
      ) : (
        <div className="lg-grid">
          <main className="lg-main">
            <article className={"lg-lead tone-" + lead.tone + " clickable"} onClick={() => open(lead)}>
              {genreOf(st, lead.filmId) && <Poster genreId={genreOf(st, lead.filmId)} title={lead.headline.match(/"([^"]+)"/)?.[1]} size="lg" studio={lead.studio} />}
              <div className="lg-lead-copy">
                <Kicker n={lead} />
                <h2>{lead.headline}</h2>
                <p>{lead.body}</p>
                <footer><span className={"lg-studio" + (lead.studio === st.studio ? " mine" : "")}>{lead.studio}</span><span>{gameDateLabel(lead.year, lead.week)}</span></footer>
              </div>
            </article>
            {secondary.length > 0 && (
              <div className="lg-second">
                {secondary.map((n) => (
                  <article key={n.id} className={"lg-card tone-" + n.tone + " clickable"} onClick={() => open(n)}>
                    <Kicker n={n} />
                    <h3>{n.headline}</h3>
                    <p>{n.body}</p>
                    <footer><span className={"lg-studio" + (n.studio === st.studio ? " mine" : "")}>{n.studio}</span><span>{gameDateLabel(n.year, n.week)}</span></footer>
                  </article>
                ))}
              </div>
            )}
            {pg.slice.length > 0 && (
              <div className="lg-list">
                <div className="lg-section">Últimas notícias</div>
                {pg.slice.map((n) => (
                  <article key={n.id} className={"lg-row tone-" + n.tone + " clickable"} onClick={() => open(n)}>
                    <span className="lg-row-date">{gameDateLabel(n.year, n.week).replace(/ de \d{4}$/, "")}</span>
                    <div>
                      <Kicker n={n} />
                      <h4>{n.headline}</h4>
                      <p>{n.body}</p>
                      <span className={"lg-studio" + (n.studio === st.studio ? " mine" : "")}>{n.studio}</span>
                    </div>
                  </article>
                ))}
                <Pager page={pg.page} pages={pg.pages} onPage={pg.setPage} total={pg.total} />
              </div>
            )}
          </main>

          <aside className="lg-rail">
            {recs && (
              <section className="lg-box lg-records">
                <div className="lg-section">📜 Recordes de todos os tempos</div>
                {([["openingUS", "Maior estreia · EUA"], ["openingGlobal", "Maior estreia · mundo"], ["totalGlobal", "Maior bilheteria da história"]] as const).map(([k, label]) => {
                  const r = recs[k];
                  if (!r.v) return <div key={k} className="lg-rec empty"><small>{label}</small><b>—</b><span>Nenhuma estreia registrada ainda.</span></div>;
                  return (
                    <button key={k} className={"lg-rec" + (r.studio === st.studio ? " mine" : "")} disabled={!r.filmId} onClick={() => r.filmId && dispatch({ type: "VIEW_FILM", id: r.filmId })}>
                      <small>{label}</small>
                      <b>{fmt(r.v)}</b>
                      <span>"{r.titulo}" · {r.studio} · {r.year}</span>
                    </button>
                  );
                })}
              </section>
            )}
            <section className="lg-box">
              <div className="lg-section">Placar de {year}</div>
              {board.length === 0 ? <p className="footnote">Sem bilheteria registrada.</p> : board.map(([nome, v], i) => (
                <button key={nome} className={"lg-board-row" + (nome === st.studio ? " mine" : "") + (studio === nome ? " on" : "")} onClick={() => setStudio(studio === nome ? "all" : nome)}>
                  <span className="n">{i + 1}</span>
                  <span className="t"><b>{nome}</b><span className="bar"><i style={{ width: (v / boardMax) * 100 + "%" }} /></span></span>
                  <span className="v">{fmt(v)}</span>
                </button>
              ))}
            </section>
            <section className="lg-box">
              <div className="lg-section">{focus === st.studio ? "Seu estúdio" : focus} em {year}</div>
              <div className="lg-retro">
                <div><small>Lançamentos</small><b>{retro.length}</b></div>
                <div><small>Bilheteria</small><b>{fmt(retroTotal)}</b></div>
              </div>
              {retroBest && <p className="lg-best">🏆 Maior sucesso: <b>{retroBest.titulo}</b> · {fmt(retroBest.theatricalGlobal)}</p>}
              <div className="lg-thermo">
                <span>Termômetro da imprensa</span>
                <div className="lg-thermo-bar"><i className="up" style={{ width: (good / Math.max(1, good + bad)) * 100 + "%" }} /><i className="down" style={{ width: (bad / Math.max(1, good + bad)) * 100 + "%" }} /></div>
                <small>{good} positivas · {bad} negativas · {focusNews.length} no total</small>
              </div>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}

/** Painel compacto da Sede com as últimas manchetes. */
export function HeadlinesPanel({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const items = (st.newsFeed || []).slice(0, 4);
  return (
    <section className="hq-panel">
      <header><h3>Manchetes</h3><button className="link" onClick={() => dispatch({ type: "SET_VIEW", view: "news" })}>Jornal ›</button></header>
      {items.length === 0 ? <p className="hq-empty">Avance uma semana para ler as primeiras notícias.</p> : (
        <ul className="hq-news">
          {items.map((n) => (
            <li key={n.id} className={"tone-" + n.tone} onClick={() => dispatch({ type: "SET_VIEW", view: "news" })}>
              <span className="k">{NEWS_CATS[n.cat].icon}</span>
              <span className="t"><b>{n.headline}</b><small>{n.studio} · {gameDateLabel(n.year, n.week).replace(/ de \d{4}$/, "")}</small></span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
