import type { Dispatch } from "react";
import { ArrowUpRight, Clapperboard, Factory, ScrollText, Sparkles } from "lucide-react";
import { G } from "@/game/constants";
import { filmTitle, fmt, gameDateLabel, genreById, isInSeason, weeksBetween, zoneOf } from "@/game/helpers";
import type { ActiveRelease, GameAction, GameState, Production } from "@/game/types";
import { NextUnlocks, studioRank } from "./Shell";
import { NextMilestonesPanel } from "./Career";
import { HeadlinesPanel } from "./News";
import { Pager, usePaged } from "./bits";
import { perks } from "@/game/progression";

export function Sparkline({ values, height = 44, className = "" }: { values: number[]; height?: number; className?: string }) {
  const pts = values.length > 1 ? values : [values[0] || 0, values[0] || 0];
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min || 1;
  const w = 200;
  const d = pts.map((v, i) => `${(i / (pts.length - 1)) * w},${height - 4 - ((v - min) / span) * (height - 8)}`).join(" L");
  const up = pts[pts.length - 1] >= pts[0];
  return (
    <svg className={"gs-spark " + (up ? "up " : "down ") + className} viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" aria-hidden>
      <path className="area" d={`M0,${height} L${d} L${w},${height} Z`} />
      <path className="line" d={`M${d}`} />
    </svg>
  );
}

export function MiniBars({ values, max }: { values: number[]; max?: number }) {
  const top = max ?? Math.max(1, ...values);
  const cells = Array.from({ length: 12 }, (_, i) => values[i]);
  return (
    <div className="gs-minibars" aria-hidden>
      {cells.map((v, i) => (
        <i key={i} className={v == null ? "empty" : i === values.length - 1 ? "last" : ""} style={{ height: v == null ? "8%" : Math.max(6, (v / top) * 100) + "%" }} />
      ))}
    </div>
  );
}

const STAGE_ORDER: Production["stage"][] = ["setup", "writer", "writing", "director", "cast", "filming", "ready", "scheduled"];
const STAGE_LABEL: Record<string, string> = {
  setup: "Pré-produção", writer: "Contratar roteiro", writing: "Escrevendo roteiro", director: "Contratar direção",
  cast: "Escalando elenco", filming: "Filmando", ready: "Pronto para lançar", scheduled: "Lançamento agendado",
};

function stageProgress(p: Production) {
  const base = STAGE_ORDER.indexOf(p.stage);
  const within = p.stage === "writing" ? (p.weekInStage || 0) / 4 : p.stage === "filming" ? (p.weekInStage || 0) / (p.reshoot && !p.reshoot.done ? p.reshoot.weeks : 6) : 0;
  return Math.min(100, ((Math.max(0, base) + within) / (STAGE_ORDER.length - 1)) * 100);
}

function releaseStatus(r: ActiveRelease) {
  if (r.stage === "cinema") return { label: `${r.weeklyUS.length}º fim de semana`, tone: "live" };
  if (r.stage === "negotiate") return { label: "Decisão de streaming pendente", tone: "alert" };
  if (r.stage === "vod") return { label: "Em VOD", tone: "calm" };
  if (r.stage === "bluray") return { label: "Blu-ray / DVD", tone: "calm" };
  return { label: `Streaming · ${r.currentDeal?.platform || ""}`, tone: "calm" };
}

export function Dashboard({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const rank = studioRank(st);
  const books = st.studioBooks?.[st.studio];
  const cash = st.cashHistory && st.cashHistory.length > 1 ? st.cashHistory : [st.startBudget, st.money];
  const yearGross = Number(books?.yearGlobal || 0);
  const hits = st.history.filter((h) => h.status === "hit").length;
  const releases = st.activeReleases.slice().sort((a, b) => (a.stage === "cinema" ? -1 : 1) - (b.stage === "cinema" ? -1 : 1));
  const pipeline = [...st.productions, ...st.scheduledReleases];
  const zone = zoneOf(st.week);
  const trends = G.slice().sort((a, b) => (st.genreTrends[b.id] || 0) - (st.genreTrends[a.id] || 0)).slice(0, 6);
  const upcoming = [
    ...st.marketFilms.filter((f) => f.stage === "upcoming").map((f) => ({ id: f.id, titulo: f.titulo, studio: f.studioNome, genre: f.genreId, y: f.releaseYear, w: f.releaseWeek, mine: false, power: Number(f.openingUS || 0) })),
    ...st.scheduledReleases.map((p) => ({ id: p.id, titulo: filmTitle(p), studio: st.studio, genre: p.genre, y: p.releaseYear, w: p.releaseWeek, mine: true, power: 0 })),
  ]
    .filter((f) => weeksBetween(st.ano, st.week, f.y, f.w) > 0)
    .sort((a, b) => a.y * 100 + a.w - (b.y * 100 + b.w))
    .slice(0, 6);
  const weekend = st.lastWeekend?.rows?.slice(0, 5) || [];
  const decisions = st.activeReleases.filter((r) => r.stage === "negotiate");
  const readyProds = st.productions.filter((p) => p.stage === "ready");
  const firstTime = !st.history.length && !st.activeReleases.length && !pipeline.length;
  const relPage = usePaged(releases, 4, "", false);
  const pipePage = usePaged(pipeline, 5, "", false);

  return (
    <div className="hq">
      <section className="hq-hero">
        <div className="hq-hero-copy">
          <span className="gs-kicker">Sede do estúdio · {st.ano}</span>
          <h1>{st.icon} {st.studio}</h1>
          <p>
            {rank.icone} <b>{rank.nome}</b>
            {rank.next ? <> — para virar <b>{rank.next.nome}</b>: <b>{fmt(Math.max(0, rank.next.min - rank.gross))}</b> em bilheteria e <b>{fmt(Math.max(0, rank.next.minProfit - rank.profit))}</b> de lucro ainda faltam.</> : " — o topo de Hollywood é seu."}
          </p>
          <div className="hq-rankbar"><i style={{ width: rank.pct + "%" }} /></div>
        </div>
        <div className="hq-actions">
          <button className="hq-action primary" onClick={() => dispatch({ type: "SET_VIEW", view: "form" })}>
            <Clapperboard size={20} /><span><b>Novo filme</b><small>Do roteiro à estreia</small></span>
          </button>
          <button className="hq-action" onClick={() => dispatch({ type: "SET_VIEW", view: "scripts" })}>
            <ScrollText size={20} /><span><b>Comprar roteiro</b><small>{(st.scriptMarket || []).length} à venda</small></span>
          </button>
          <button className="hq-action" onClick={() => dispatch({ type: "SET_VIEW", view: "facilities" })}>
            <Factory size={20} /><span><b>Instalações</b><small>Evolua o estúdio</small></span>
          </button>
        </div>
      </section>

      {(decisions.length > 0 || readyProds.length > 0) && (
        <section className="hq-alerts">
          {decisions.map((r) => (
            <button key={r.id} className="hq-alert" onClick={() => dispatch({ type: "VIEW_FILM", id: r.id })}>
              <Sparkles size={16} /> <b>{r.titulo}</b> recebeu ofertas de streaming — escolha a plataforma <ArrowUpRight size={15} />
            </button>
          ))}
          {readyProds.map((p) => (
            <button key={p.id} className="hq-alert gold" onClick={() => { dispatch({ type: "SET_VIEW", view: "form" }); dispatch({ type: "MANAGE_PRODUCTION", id: p.id }); }}>
              <Clapperboard size={16} /> <b>{filmTitle(p)}</b> terminou as filmagens — defina a data de estreia <ArrowUpRight size={15} />
            </button>
          ))}
        </section>
      )}

      <section className="hq-kpis">
        <div className="hq-kpi">
          <span>Caixa</span>
          <b className="gs-num">{fmt(st.money)}</b>
          <Sparkline values={cash} />
        </div>
        <div className="hq-kpi">
          <span>Bilheteria global · {st.ano}</span>
          <b className="gs-num">{fmt(yearGross)}</b>
          <small>Carreira: {fmt(rank.gross)}</small>
        </div>
        <div className="hq-kpi">
          <span>Filmes lançados</span>
          <b className="gs-num">{st.history.length + st.activeReleases.length}</b>
          <small>{hits} sucesso{hits === 1 ? "" : "s"} · {st.achievements.length} conquista{st.achievements.length === 1 ? "" : "s"}</small>
        </div>
        {st.stock ? (
          <button className="hq-kpi hq-kpi-btn" onClick={() => dispatch({ type: "SET_VIEW", view: "stocks" })}>
            <span>Ação {st.stock.ticker}</span>
            <b className="gs-num">US$ {st.stock.price.toFixed(2)}</b>
            <Sparkline values={st.stock.history.slice(-26)} />
          </button>
        ) : (
          <div className="hq-kpi"><span>Instalações</span><b className="gs-num">{Object.values(st.facilities || {}).reduce((a, b) => a + Number(b || 0), 0)}<em>/25</em></b></div>
        )}
      </section>

      <NextUnlocks st={st} />

      {firstTime && (
        <section className="hq-onboard">
          <h3>Como funciona</h3>
          <ol>
            <li><b>Desenvolva</b> — crie um filme ou compre um roteiro pronto no mercado.</li>
            <li><b>Contrate</b> — direção e elenco com afinidade pelo gênero elevam crítica e público.</li>
            <li><b>Lance</b> — escolha a data (fuja de blockbusters rivais) e monte a campanha de marketing.</li>
            <li><b>Lucre</b> — acompanhe os fins de semana, negocie o streaming e reinvista nas instalações.</li>
          </ol>
        </section>
      )}

      <div className="hq-grid">
        <section className="hq-panel span2">
          <header><h3>Seus filmes em circulação</h3><button className="link" onClick={() => dispatch({ type: "SET_VIEW", view: "nowplaying" })}>Ver mercado <ArrowUpRight size={14} /></button></header>
          {releases.length === 0 ? (
            <p className="hq-empty">Nenhum filme em circulação. Quando você lançar, a performance de cada fim de semana aparece aqui.</p>
          ) : (
            <div className="hq-releases">
              {relPage.slice.map((r) => {
                const s = releaseStatus(r);
                const last = r.weeklyGlobal[r.weeklyGlobal.length - 1] || 0;
                const prev = r.weeklyGlobal[r.weeklyGlobal.length - 2] || 0;
                const chg = prev ? last / prev - 1 : null;
                const profitish = r.studioRevenueTotal - r.cost;
                return (
                  <button key={r.id} className="hq-release" onClick={() => dispatch({ type: "VIEW_FILM", id: r.id })}>
                    <div className="hq-release-poster" data-genre={r.genreId}><span>{genreById(r.genreId).icone}</span></div>
                    <div className="hq-release-main">
                      <div className="hq-release-top">
                        <b>{r.titulo}</b>
                        <span className={"gs-pill " + s.tone}>{s.label}</span>
                      </div>
                      <div className="hq-release-nums">
                        <div><small>Último FDS · global</small><b className="gs-num">{r.stage === "cinema" ? fmt(last) : "—"}</b>{r.stage === "cinema" && chg != null && <em className={chg >= 0 ? "pos" : "neg"}>{chg >= 0 ? "+" : "−"}{Math.abs(chg * 100).toFixed(0)}%</em>}</div>
                        <div><small>Global</small><b className="gs-num">{fmt(r.theatricalGlobal)}</b></div>
                        <div><small>Retorno ao estúdio</small><b className={"gs-num " + (profitish >= 0 ? "pos" : "neg")}>{fmt(profitish)}</b></div>
                        <div><small>{r.cinemaScore}</small><b className="gs-num">{r.critics}%</b></div>
                      </div>
                      <MiniBars values={r.weeklyGlobal} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
          <Pager page={relPage.page} pages={relPage.pages} onPage={relPage.setPage} />
        </section>

        <section className="hq-panel">
          <header><h3>Top 5 do fim de semana</h3><button className="link" onClick={() => dispatch({ type: "SET_VIEW", view: "boxoffice" })}>Ranking <ArrowUpRight size={14} /></button></header>
          {weekend.length === 0 ? <p className="hq-empty">Avance a semana para ver o ranking das bilheterias.</p> : (
            <ol className="hq-top5">
              {weekend.map((r, i) => (
                <li key={r.id} className={r.isPlayer ? "mine" : ""} onClick={() => dispatch({ type: "VIEW_FILM", id: r.id })}>
                  <span className="gs-rank-num">{i + 1}</span>
                  <span className="t"><b>{r.titulo}</b><small>{r.studioNome}</small></span>
                  <span className="gs-num">{fmt(r.us)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="hq-panel">
          <header><h3>Linha de produção <em className="slots">{pipeline.length}</em></h3><button className="link" onClick={() => dispatch({ type: "SET_VIEW", view: "form" })}>Produzir <ArrowUpRight size={14} /></button></header>
          {pipeline.length === 0 ? <p className="hq-empty">Nenhum projeto em andamento. Comece um filme ou compre um roteiro.</p> : (
            <div className="hq-pipeline">
              {pipePage.slice.map((p) => (
                <button key={p.id} className="hq-pipe" onClick={() => { if (p.stage === "scheduled") dispatch({ type: "VIEW_FILM", id: p.id }); else { dispatch({ type: "SET_VIEW", view: "form" }); dispatch({ type: "MANAGE_PRODUCTION", id: p.id }); } }}>
                  <div className="hq-pipe-top"><b>{filmTitle(p)}</b><span>{p.genre ? genreById(p.genre).icone : "🎬"}</span></div>
                  <small className={p.stage === "ready" ? "gold" : ""}>{STAGE_LABEL[p.stage] || p.stage}{p.stage === "scheduled" ? ` · ${gameDateLabel(p.releaseYear, p.releaseWeek)}` : ""}</small>
                  <div className="gs-progress"><i style={{ width: stageProgress(p) + "%" }} /></div>
                </button>
              ))}
            </div>
          )}
          <Pager page={pipePage.page} pages={pipePage.pages} onPage={pipePage.setPage} />
        </section>

        <NextMilestonesPanel st={st} dispatch={dispatch} />

        <HeadlinesPanel st={st} dispatch={dispatch} />

        <section className="hq-panel">
          <header><h3>Tendências do público</h3><span className="gs-pill calm">{zone.icone} {zone.nome}</span></header>
          <div className="hq-trends">
            {trends.map((g) => {
              const v = st.genreTrends[g.id] || 0;
              const fav = isInSeason(g.id, st.week, st.ano);
              return (
                <div key={g.id} className="hq-trend">
                  <span>{g.icone} {g.nome}{fav && <em>na temporada</em>}</span>
                  <div className="gs-progress"><i style={{ width: v + "%" }} /></div>
                  <b className="gs-num">{v.toFixed(0)}%</b>
                </div>
              );
            })}
          </div>
        </section>

        <section className="hq-panel">
          <header><h3>Próximas estreias</h3><button className="link" onClick={() => dispatch({ type: "TOGGLE_CAL", open: true })}>Calendário <ArrowUpRight size={14} /></button></header>
          {upcoming.length === 0 ? <p className="hq-empty">Nenhuma estreia anunciada.</p> : (
            <ul className="hq-upcoming">
              {upcoming.map((f) => {
                const weeks = weeksBetween(st.ano, st.week, f.y, f.w);
                const threat = !f.mine && f.power >= 90e6 ? "Blockbuster" : !f.mine && f.power >= 40e6 ? "Forte" : null;
                return (
                  <li key={f.id} className={f.mine ? "mine" : ""} onClick={() => dispatch({ type: "VIEW_FILM", id: f.id })}>
                    <span className="when"><b>{weeks}</b><small>sem.</small></span>
                    <span className="t"><b>{f.titulo}</b><small>{genreById(f.genre).icone} {f.mine ? "Seu lançamento" : f.studio}</small></span>
                    {threat && <span className={"gs-pill " + (threat === "Blockbuster" ? "alert" : "calm")}>{threat}</span>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
