import { useMemo, useState, type Dispatch } from "react";
import { G } from "@/game/constants";
import { fmt, gameDateLabel, genreById } from "@/game/helpers";
import { allRatedFilms, type AnyFilm } from "@/game/lookup";
import type { GameAction, GameState } from "@/game/types";
import { PageHead, Pager, Poster, Segmented, gradeTone, useDevice, usePaged } from "./bits";

/* ------------------------------------------------------------------ */
/* Meus Filmes: filmografia do estúdio, do maior ao menor em bilheteria. */
/* ------------------------------------------------------------------ */

type Row = {
  f: AnyFilm;
  global: number;
  us: number;
  intl: number;
  opening: number;
  cost: number;
  profit: number;
  roi: number;
  inTheaters: boolean;
  streaming: boolean;
  status: "hit" | "ok" | "flop" | "running";
  awards: number;
  noms: number;
};

const sumArr = (a?: number[]) => (Array.isArray(a) ? a.reduce((x, y) => x + Number(y || 0), 0) : 0);

function buildRows(st: GameState): Row[] {
  return allRatedFilms(st)
    .filter((f) => f.isPlayer && (f.kind === "history" || f.kind === "active"))
    .map((f) => {
      const src: any = f.source;
      const rerelease = (src.rereleaseHistory || []).reduce((a: number, r: any) => a + Number(r.global || 0), 0) + Number(src.rereleaseActive?.global || 0);
      const us = Number(f.theatricalUS || sumArr(f.weeklyUS));
      const intl = Number(f.theatricalIntl || sumArr(f.weeklyIntl));
      const global = (sumArr(f.weeklyGlobal) || us + intl || Number(f.theatrical || 0)) + rerelease;
      const cost = Number(f.cost || 0);
      const profit = Number(f.profit || 0);
      const inTheaters = f.kind === "active";
      const streaming = f.modo === "streaming" || src.tier === "streaming";
      const status = inTheaters ? "running" : (src.status as Row["status"]) || (profit > 0 ? "hit" : "flop");
      return {
        f, global, us, intl, opening: Number(f.openingUS || 0), cost, profit,
        roi: cost > 0 ? profit / cost : 0, inTheaters, streaming, status,
        awards: (f.awards || []).length, noms: (f.nominations || []).length,
      };
    });
}

type SortKey = "global" | "us" | "opening" | "profit" | "roi" | "critics" | "recent";
const SORTS: { id: SortKey; label: string }[] = [
  { id: "global", label: "🌍 Mundial" },
  { id: "us", label: "🗽 EUA" },
  { id: "opening", label: "🎟️ Estreia" },
  { id: "profit", label: "💰 Lucro" },
  { id: "roi", label: "📈 Retorno" },
  { id: "critics", label: "🍅 Crítica" },
  { id: "recent", label: "🗓️ Recentes" },
];

const STATUS_TXT: Record<Row["status"], string> = { hit: "Sucesso", ok: "Mediano", flop: "Fracasso", running: "Em cartaz" };

function sortRows(rows: Row[], key: SortKey) {
  const val = (r: Row) =>
    key === "global" ? r.global : key === "us" ? r.us : key === "opening" ? r.opening : key === "profit" ? r.profit
      : key === "roi" ? r.roi : key === "critics" ? Number(r.f.critics ?? -1) : r.f.releaseYear * 100 + r.f.releaseWeek;
  return rows.slice().sort((a, b) => val(b) - val(a) || b.global - a.global);
}

function pct(n: number) {
  return `${n >= 0 ? "+" : ""}${Math.round(n * 100)}%`;
}

export function MyFilmsScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const device = useDevice();
  const [sort, setSort] = useState<SortKey>("global");
  const [genre, setGenre] = useState("todos");
  const [status, setStatus] = useState<"todos" | Row["status"]>("todos");
  const [q, setQ] = useState("");
  const [view, setView] = useState<"lista" | "posteres">("lista");

  const all = useMemo(() => buildRows(st), [st.history, st.activeReleases, st.ano, st.week]);
  const byGross = useMemo(() => sortRows(all, "global"), [all]);
  const grossRank = useMemo(() => new Map(byGross.map((r, i) => [r.f.id, i + 1])), [byGross]);

  let rows = all;
  if (genre !== "todos") rows = rows.filter((r) => r.f.genreId === genre);
  if (status !== "todos") rows = rows.filter((r) => r.status === status);
  if (q.trim()) rows = rows.filter((r) => r.f.titulo.toLowerCase().includes(q.trim().toLowerCase()) || (r.f.franchise || "").toLowerCase().includes(q.trim().toLowerCase()));
  rows = sortRows(rows, sort);
  const pg = usePaged(rows, view === "posteres" ? 15 : 12, `${sort}|${genre}|${status}|${q}|${view}`, false);

  // ---- números do estúdio ----
  const done = all.filter((r) => !r.inTheaters);
  const total = all.reduce((a, r) => a + r.global, 0);
  const totalUS = all.reduce((a, r) => a + r.us, 0);
  const totalProfit = done.reduce((a, r) => a + r.profit, 0);
  const hits = done.filter((r) => r.status === "hit").length;
  const flops = done.filter((r) => r.status === "flop").length;
  const crit = all.filter((r) => r.f.critics != null);
  const critAvg = crit.length ? Math.round(crit.reduce((a, r) => a + Number(r.f.critics), 0) / crit.length) : null;
  const billions = all.filter((r) => r.global >= 1e9).length;
  const awards = all.reduce((a, r) => a + r.awards, 0);
  const noms = all.reduce((a, r) => a + r.noms, 0);
  const bestOpening = all.slice().sort((a, b) => b.opening - a.opening)[0];

  // por gênero / ano / franquia
  const groupBy = (keyOf: (r: Row) => string | null) => {
    const m = new Map<string, { n: number; gross: number; profit: number }>();
    all.forEach((r) => {
      const k = keyOf(r);
      if (!k) return;
      const g = m.get(k) || { n: 0, gross: 0, profit: 0 };
      g.n++; g.gross += r.global; g.profit += r.profit;
      m.set(k, g);
    });
    return Array.from(m.entries()).map(([k, v]) => ({ k, ...v }));
  };
  const genres = groupBy((r) => r.f.genreId).sort((a, b) => b.gross - a.gross);
  const years = groupBy((r) => String(r.f.releaseYear)).sort((a, b) => Number(a.k) - Number(b.k));
  const franchises = groupBy((r) => (r.f.franchise && !["Sem franquia", "Nova franquia"].includes(r.f.franchise) ? r.f.franchise : null)).sort((a, b) => b.gross - a.gross).slice(0, 6);
  const maxGenre = Math.max(1, ...genres.map((g) => g.gross));
  const maxYear = Math.max(1, ...years.map((g) => g.gross));
  const maxFr = Math.max(1, ...franchises.map((g) => g.gross));

  const head = (
    <PageHead kicker="Estúdio" icon="🎞️" title="Meus Filmes" desc={`Todos os filmes lançados pela ${st.studio}, do maior ao menor em bilheteria, com os números do estúdio.`} />
  );

  if (!all.length) {
    return (
      <>
        {head}
        <div className="card mf-empty">
          <span>🎬</span>
          <b>Nenhum filme lançado ainda</b>
          <p>Quando seu primeiro filme estrear, ele aparece aqui com bilheteria, lucro e recepção.</p>
          <button className="launch" onClick={() => dispatch({ type: "SET_VIEW", view: "form" })}>Produzir um filme</button>
        </div>
      </>
    );
  }

  const top3 = byGross.slice(0, 3);

  return (
    <>
      {head}

      <section className="mf-stats">
        <div className="mf-stat big"><small>Bilheteria mundial</small><b>{fmt(total)}</b><span>{`${fmt(totalUS)} nos EUA`}</span></div>
        <div className="mf-stat"><small>Filmes lançados</small><b>{all.length}</b><span>{all.some((r) => r.inTheaters) ? `${all.filter((r) => r.inTheaters).length} em cartaz` : "nenhum em cartaz"}</span></div>
        <div className="mf-stat"><small>Média por filme</small><b>{fmt(total / all.length)}</b><span>bilheteria mundial</span></div>
        <div className={`mf-stat ${totalProfit >= 0 ? "pos" : "neg"}`}><small>Lucro acumulado</small><b>{fmt(totalProfit)}</b><span>filmes que já saíram de cartaz</span></div>
        <div className="mf-stat"><small>Taxa de sucesso</small><b>{done.length ? `${Math.round((hits / done.length) * 100)}%` : "—"}</b><span>{`${hits} sucesso(s) · ${flops} fracasso(s)`}</span></div>
        <div className="mf-stat"><small>Crítica média</small><b>{critAvg != null ? `🍅 ${critAvg}%` : "—"}</b><span>Golden Tomatoes</span></div>
        <div className="mf-stat"><small>Clube do bilhão</small><b>{billions}</b><span>filmes acima de US$ 1B</span></div>
        <div className="mf-stat"><small>Prêmios</small><b>{`🏆 ${awards}`}</b><span>{`${noms} indicação(ões)`}</span></div>
      </section>

      <section className="mf-podium">
        {top3.map((r, i) => (
          <button key={r.f.id} className={`mf-pod p${i + 1}`} onClick={() => dispatch({ type: "VIEW_FILM", id: r.f.id })}>
            <span className="mf-medal">{["🥇", "🥈", "🥉"][i]}</span>
            <Poster genreId={r.f.genreId} title={r.f.titulo} size="sm" film={{ ...(r.f.source as any), ...r.f }} />
            <span className="mf-pod-txt">
              <b>{r.f.titulo}</b>
              <small>{`${genreById(r.f.genreId).nome} · ${r.f.releaseYear}`}</small>
              <strong>{fmt(r.global)}</strong>
            </span>
          </button>
        ))}
        {bestOpening && (
          <div className="mf-pod note">
            <span className="mf-medal">🎟️</span>
            <span className="mf-pod-txt">
              <small>Maior estreia nos EUA</small>
              <b>{bestOpening.f.titulo}</b>
              <strong>{fmt(bestOpening.opening)}</strong>
            </span>
          </div>
        )}
      </section>

      <section className="mf-breakdown">
        <div className="card mf-box">
          <h3>🎭 Por gênero</h3>
          {genres.map((g) => {
            const gg = genreById(g.k);
            return (
              <button key={g.k} className={`mf-bar${genre === g.k ? " on" : ""}`} onClick={() => setGenre(genre === g.k ? "todos" : g.k)}>
                <span className="lbl">{gg.icone} {gg.nome} <em>{`${g.n} filme(s)`}</em></span>
                <span className="track"><i style={{ width: (g.gross / maxGenre) * 100 + "%" }} /></span>
                <b>{fmt(g.gross)}</b>
              </button>
            );
          })}
        </div>
        <div className="card mf-box">
          <h3>📅 Por ano</h3>
          <div className="mf-years">
            {years.map((y) => (
              <div key={y.k} className="mf-year" title={`${y.n} filme(s) · ${fmt(y.gross)}`}>
                <b>{fmt(y.gross)}</b>
                <span className="col"><i style={{ height: Math.max(4, (y.gross / maxYear) * 100) + "%" }} /></span>
                <small>{y.k}</small>
              </div>
            ))}
          </div>
        </div>
        <div className="card mf-box">
          <h3>🧩 Franquias</h3>
          {franchises.length ? franchises.map((g) => (
            <button key={g.k} className="mf-bar" onClick={() => dispatch({ type: "VIEW_FRANCHISE", name: g.k })}>
              <span className="lbl">{g.k} <em>{`${g.n} filme(s)`}</em></span>
              <span className="track"><i style={{ width: (g.gross / maxFr) * 100 + "%" }} /></span>
              <b>{fmt(g.gross)}</b>
            </button>
          )) : <p className="footnote">Nenhuma franquia ainda. Faça uma sequência de um sucesso para começar uma.</p>}
        </div>
      </section>

      <div className="card mf-list">
        <div className="mf-toolbar">
          <Segmented value={sort} options={SORTS} onChange={(v) => setSort(v)} />
          <div className="mf-filters">
            <input type="text" placeholder="🔎 Buscar filme ou franquia..." value={q} onChange={(e) => setQ(e.target.value)} />
            <select value={genre} onChange={(e) => setGenre(e.target.value)}>
              <option value="todos">Todos os gêneros</option>
              {G.filter((g) => all.some((r) => r.f.genreId === g.id)).map((g) => <option key={g.id} value={g.id}>{g.icone} {g.nome}</option>)}
            </select>
            <select value={status} onChange={(e) => setStatus(e.target.value as any)}>
              <option value="todos">Todos os resultados</option>
              <option value="hit">Sucessos</option>
              <option value="ok">Medianos</option>
              <option value="flop">Fracassos</option>
              <option value="running">Em cartaz</option>
            </select>
          </div>
        </div>
        <div className="mf-viewbar">
          <p className="mf-count">{`${rows.length} filme(s)`}</p>
          <div className="mf-view" role="tablist" aria-label="Modo de exibição">
            <button className={view === "lista" ? "on" : ""} onClick={() => setView("lista")} aria-pressed={view === "lista"}>☰ Lista</button>
            <button className={view === "posteres" ? "on" : ""} onClick={() => setView("posteres")} aria-pressed={view === "posteres"}>🖼️ Pôsteres</button>
          </div>
        </div>

        {view === "posteres" && (
          <div className="mf-gallery">
            {pg.slice.map((r) => (
              <button key={r.f.id} className={`mf-pcard st-${r.status}`} onClick={() => dispatch({ type: "VIEW_FILM", id: r.f.id })}>
                <span className="mf-pcard-rank">{`#${grossRank.get(r.f.id)}`}</span>
                <Poster genreId={r.f.genreId} title={r.f.titulo} size="lg" film={{ ...(r.f.source as any), ...r.f }} />
                <span className="mf-pcard-info">
                  <b>{r.f.titulo}</b>
                  <small>{r.streaming ? "📺 Streaming" : `🌍 ${fmt(r.global)}`}</small>
                </span>
              </button>
            ))}
          </div>
        )}

        {view === "lista" && device !== "mobile" && (
          <div className="mf-row mf-head">
            <span>#</span><span>Filme</span><span>Estreia EUA</span><span>EUA</span><span>Mundial</span><span>Custo</span><span>Lucro</span><span>Recepção</span><span>Resultado</span>
          </div>
        )}
        {view === "lista" && pg.slice.map((r) => {
          const f = r.f;
          const g = genreById(f.genreId);
          const share = byGross[0]?.global ? r.global / byGross[0].global : 0;
          return (
            <div key={f.id} className={`mf-row st-${r.status}`} onClick={() => dispatch({ type: "VIEW_FILM", id: f.id })} role="button">
              <span className="mf-rank">{grossRank.get(f.id)}</span>
              <span className="mf-film">
                <Poster genreId={f.genreId} title={f.titulo} size="sm" film={{ ...(f.source as any), ...f }} />
                <span>
                  <b>{f.titulo}</b>
                  <small>{`${g.icone} ${g.nome} · ${gameDateLabel(f.releaseYear, f.releaseWeek)}`}</small>
                  {f.franchise && !["Sem franquia", "Nova franquia"].includes(f.franchise) && <small className="mf-fr">{`🧩 ${f.franchise}`}</small>}
                  <span className="mf-share"><i style={{ width: Math.max(2, share * 100) + "%" }} /></span>
                </span>
              </span>
              <span className="mf-num" data-l="Estreia EUA">{r.streaming ? "—" : fmt(r.opening)}</span>
              <span className="mf-num" data-l="EUA">{r.streaming ? "—" : fmt(r.us)}</span>
              <span className="mf-num strong" data-l="Mundial">{r.streaming ? "📺 Streaming" : fmt(r.global)}</span>
              <span className="mf-num" data-l="Custo">{fmt(r.cost)}</span>
              <span className={`mf-num ${r.inTheaters ? "" : r.profit >= 0 ? "pos" : "neg"}`} data-l="Lucro">
                {r.inTheaters ? "em andamento" : fmt(r.profit)}
                {!r.inTheaters && r.cost > 0 && <em>{pct(r.roi)}</em>}
              </span>
              <span className="mf-rec" data-l="Recepção">
                <span>{f.critics != null ? `🍅 ${f.critics}%` : "🍅 —"}</span>
                {f.cinemaScore ? <span className={`grade g-${gradeTone(f.cinemaScore)}`}>{f.cinemaScore}</span> : null}
                {r.awards > 0 && <span title={`${r.awards} prêmio(s)`}>{`🏆${r.awards}`}</span>}
              </span>
              <span className={`mf-status ${r.status}`}>{STATUS_TXT[r.status]}</span>
            </div>
          );
        })}
        {!rows.length && <p className="footnote">Nenhum filme com esses filtros.</p>}
        <Pager page={pg.page} pages={pg.pages} onPage={pg.setPage} />
      </div>
    </>
  );
}
