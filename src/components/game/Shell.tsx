import { Fragment, useEffect, useState, type Dispatch, type ReactNode } from "react";
import {
  Building2,
  CalendarDays,
  ChartCandlestick,
  ChartColumnBig,
  Cherry,
  Clapperboard,
  Factory,
  FastForward,
  Film,
  Flag,
  House,
  Landmark,
  Medal,
  Newspaper,
  Menu,
  Play,
  Popcorn,
  Repeat2,
  RotateCcw,
  ScrollText,
  SkipForward,
  Ticket,
  Tickets,
  TrendingDown,
  TrendingUp,
  Trophy,
  Tv,
  Video, Layers,
  X,
} from "lucide-react";
import { G } from "@/game/constants";
import { CAREER_TITLES, careerLevelInfo, xpToNext } from "@/game/career";
import { RANK_PERKS, STUDIO_RANKS, studioProgress, unlocksAt } from "@/game/progression";
import { fmt, gameDateLabel, genreById, seasonGenres, zoneOf } from "@/game/helpers";
import type { GameAction, GameState } from "@/game/types";

type NavItem = { view: string; label: string; icon: ReactNode; badge?: number };

/* ------------------------------------------------------------------ */
/* Rank de carreira                                                    */
/* ------------------------------------------------------------------ */

export function studioRank(st: GameState) {
  return studioProgress(st);
}

/* ------------------------------------------------------------------ */
/* Navegação                                                           */
/* ------------------------------------------------------------------ */

function navGroups(st: GameState): { title: string; items: NavItem[] }[] {
  const decisions = st.activeReleases.filter((r) => r.stage === "negotiate").length;
  const ready = st.productions.filter((p) => p.stage === "ready").length;
  return [
    {
      title: "Estúdio",
      items: [
        { view: "hq", label: "Sede", icon: <Building2 size={18} />, badge: decisions || undefined },
        { view: "form", label: "Produzir", icon: <Clapperboard size={18} />, badge: ready || undefined },
        { view: "myfilms", label: "Meus Filmes", icon: <Film size={18} /> },
        { view: "franchises", label: "Franquias", icon: <Layers size={18} /> },
        { view: "scripts", label: "Roteiros", icon: <ScrollText size={18} /> },
        { view: "facilities", label: "Instalações", icon: <Factory size={18} /> },
        { view: "career", label: "Carreira", icon: <Medal size={18} />, badge: st.career?.pendingLevelUp ? 1 : undefined },
        { view: "rerelease", label: "Relançar", icon: <Repeat2 size={18} /> },
      ],
    },
    {
      title: "Mercado",
      items: [
        { view: "news", label: "Notícias", icon: <Newspaper size={18} /> },
        { view: "nowplaying", label: "Em Cartaz", icon: <Ticket size={18} /> },
        { view: "trailers", label: "Trailers", icon: <Video size={18} /> },
        { view: "presale", label: "Pré-venda", icon: <Tickets size={18} /> },
        { view: "boxoffice", label: "Bilheteria", icon: <ChartColumnBig size={18} /> },
        { view: "stocks", label: "Bolsa", icon: <ChartCandlestick size={18} /> },
        { view: "studios", label: "Estúdios & Leilões", icon: <Landmark size={18} /> },
        { view: "charts", label: "Paradas", icon: <Tv size={18} /> },
      ],
    },
    {
      title: "Prestígio",
      items: [
        { view: "tomatoes", label: "Golden Tomatoes", icon: <Cherry size={18} /> },
        { view: "crowdgrade", label: "CinemaTrend", icon: <Popcorn size={18} /> },
        { view: "awards", label: "Premiações", icon: <Trophy size={18} /> },
      ],
    },
  ];
}

const MOBILE_PRIMARY = ["hq", "form", "nowplaying", "boxoffice"];

/** A seção continua marcada mesmo dentro de fichas abertas a partir dela. */
function isActive(st: GameState, view: string) {
  if (view === "awards") return st.view === "awards" || st.showAwards;
  if (view === "form" && st.picker) return true;
  return st.view === view;
}

export function Sidebar({ st, dispatch, onMenu, open, onClose }: { st: GameState; dispatch: Dispatch<GameAction>; onMenu: () => void; open: boolean; onClose: () => void }) {
  const rank = studioRank(st);
  const go = (view: string) => {
    dispatch({ type: "SET_VIEW", view });
    onClose();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  return (
    <>
      <div className={"gs-scrim" + (open ? " show" : "")} onClick={onClose} />
      <aside className={"gs-sidebar" + (open ? " open" : "")} aria-label="Navegação do jogo">
        <div className="gs-brand">
          <div className="gs-brand-mark">{st.icon || "🎬"}</div>
          <div className="gs-brand-copy">
            <b title={st.studio}>{st.studio}</b>
            <span>{rank.icone} {rank.nome}</span>
          </div>
          <button className="gs-icon-btn gs-only-mobile" onClick={onClose} aria-label="Fechar menu"><X size={18} /></button>
        </div>
        {st.career && (
          <button className={"gs-level band-" + careerLevelInfo(st.career.level).band.id} onClick={() => go("career")} title="Carreira do produtor">
            <span className="gs-level-medal">
              <span className="gs-level-icon">{careerLevelInfo(st.career.level).icone}</span>
              <span className="gs-level-num">{st.career.level}</span>
            </span>
            <span className="gs-level-copy">
              <small>{`Nível ${st.career.level} · ${careerLevelInfo(st.career.level).band.nome}`}</small>
              <b>{CAREER_TITLES[st.career.level - 1]}</b>
              <span className="gs-level-bar"><i style={{ width: (st.career.level >= CAREER_TITLES.length ? 100 : (st.career.xp / xpToNext(st.career.level)) * 100) + "%" }} /></span>
            </span>
          </button>
        )}
        <div className="gs-rank">
          {rank.next ? (
            <>
              <div className="gs-rank-row"><span>Bilheteria</span><b>{fmt(rank.gross)} / {fmt(rank.next.min)}</b></div>
              <div className="gs-rank-bar"><i style={{ width: rank.grossPct + "%" }} /></div>
              <div className="gs-rank-row"><span>Lucro</span><b>{fmt(Math.max(0, rank.profit))} / {fmt(rank.next.minProfit)}</b></div>
              <div className="gs-rank-bar profit"><i style={{ width: rank.profitPct + "%" }} /></div>
              <small>Próximo rank: <b>{rank.next.icone} {rank.next.nome}</b></small>
            </>
          ) : <small>👑 Rank máximo alcançado</small>}
        </div>
        <nav className="gs-nav">
          {navGroups(st).map((g) => (
            <div className="gs-nav-group" key={g.title}>
              <div className="gs-nav-title">{g.title}</div>
              {g.items.map((it) => (
                <button key={it.view} className={"gs-nav-item" + (isActive(st, it.view) ? " active" : "")} onClick={() => go(it.view)}>
                  <span className="gs-nav-icon">{it.icon}</span>
                  <span className="gs-nav-label">{it.label}</span>
                  {it.badge ? <span className="gs-badge">{it.badge}</span> : null}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="gs-nav-foot">
          <button className="gs-nav-item subtle gs-mobile-item" onClick={() => { onClose(); dispatch({ type: "TOGGLE_CAL", open: true }); }}><span className="gs-nav-icon"><CalendarDays size={17} /></span><span className="gs-nav-label">Calendário</span></button>
          <button className="gs-nav-item subtle" onClick={() => { onClose(); onMenu(); }}><span className="gs-nav-icon"><House size={17} /></span><span className="gs-nav-label">Menu principal</span></button>
          <button className="gs-nav-item subtle" onClick={() => go("retire")}><span className="gs-nav-icon"><Flag size={17} /></span><span className="gs-nav-label">Encerrar carreira</span></button>
          <button
            className="gs-nav-item subtle danger"
            onClick={() => { onClose(); dispatch({ type: "ASK_CONFIRM", msg: "Isso vai apagar seu progresso atual. Continuar?", action: { type: "RESET" } }); }}
          >
            <span className="gs-nav-icon"><RotateCcw size={17} /></span><span className="gs-nav-label">Zerar jogo</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export function MobileTabBar({ st, dispatch, onMore }: { st: GameState; dispatch: Dispatch<GameAction>; onMore: () => void }) {
  const all = navGroups(st).flatMap((g) => g.items);
  const items = MOBILE_PRIMARY.map((v) => all.find((x) => x.view === v)!).filter(Boolean);
  return (
    <nav className="gs-tabbar" aria-label="Navegação rápida">
      {items.map((it, i) => (
        <Fragment key={it.view}>
          {i === 2 && (
            <button className="gs-tab-play" onClick={() => dispatch({ type: "ADV_WEEK", n: 1 })} aria-label="Avançar para a próxima semana">
              <span className="gs-tab-play-btn"><Play size={20} fill="currentColor" /></span>
              <span>Sem. {st.week}</span>
            </button>
          )}
          <button className={isActive(st, it.view) ? "active" : ""} onClick={() => { dispatch({ type: "SET_VIEW", view: it.view }); window.scrollTo({ top: 0 }); }}>
            {it.icon}
            <span>{it.label}</span>
            {it.badge ? <i className="gs-dot" /> : null}
          </button>
        </Fragment>
      ))}
      <button onClick={onMore}><Menu size={18} /><span>Mais</span></button>
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/* HUD                                                                 */
/* ------------------------------------------------------------------ */

function AnimatedMoney({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (shown === value) return;
    const from = shown;
    const start = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / 650);
      const e = 1 - Math.pow(1 - k, 3);
      setShown(from + (value - from) * e);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return <>{fmt(shown)}</>;
}

export function Hud({ st, dispatch, onOpenNav }: { st: GameState; dispatch: Dispatch<GameAction>; onOpenNav: () => void }) {
  const zone = zoneOf(st.week);
  const hist = st.cashHistory || [];
  const prev = hist.length > 1 ? hist[hist.length - 2] : st.money;
  const delta = st.money - prev;
  const rep = Math.round(st.rep);
  return (
    <>
    <header className="gs-hud">
      <button className="gs-icon-btn gs-only-mobile" onClick={onOpenNav} aria-label="Abrir menu"><Menu size={20} /></button>
      <div className="gs-hud-stats">
        <div className="gs-stat money">
          <span className="gs-stat-label">Caixa</span>
          <b className="gs-num"><AnimatedMoney value={st.money} /></b>
          {Math.abs(delta) >= 1e5 && (
            <span className={"gs-delta " + (delta >= 0 ? "up" : "down")}>
              {delta >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              {(delta >= 0 ? "+" : "") + fmt(delta).replace("US$ ", "")}
            </span>
          )}
        </div>
        <div className="gs-stat rep">
          <div className="gs-ring" style={{ ["--p" as string]: rep }}><span>{rep}</span></div>
          <div>
            <span className="gs-stat-label">Reputação</span>
            <b>{rep >= 80 ? "Lendária" : rep >= 60 ? "Prestigiada" : rep >= 35 ? "Respeitada" : rep >= 15 ? "Em ascensão" : "Desconhecida"}</b>
          </div>
        </div>
        <div className="gs-stat date">
          <span className="gs-stat-label">{zone.icone} {zone.nome}</span>
          <b>{gameDateLabel(st.ano, st.week)}</b>
          <span className="gs-week-chip">Semana {st.week}/52</span>
        </div>
      </div>
      <div className="gs-timedock">
        <button className="gs-cal" onClick={() => dispatch({ type: "TOGGLE_CAL", open: true })} title="Calendário" aria-label="Calendário"><CalendarDays size={18} /></button>
        <button className="gs-skip" onClick={() => dispatch({ type: "ADV_WEEK", n: 4 })} title="Avançar 4 semanas"><FastForward size={16} /><span>4</span></button>
        <button className="gs-skip" onClick={() => dispatch({ type: "ADV_WEEK", n: 10 })} title="Avançar 10 semanas"><SkipForward size={16} /><span>10</span></button>
        <button className="gs-play" onClick={() => dispatch({ type: "ADV_WEEK", n: 1 })}>
          <Play size={18} fill="currentColor" />
          <span><b>Próxima semana</b><small>Avançar o calendário</small></span>
        </button>
      </div>
    </header>
    {/* Celular: faixa com a data atual (o bloco de data do HUD não cabe na linha). */}
    <button className="gs-mdate" onClick={() => dispatch({ type: "TOGGLE_CAL", open: true })} aria-label="Abrir calendário">
      <CalendarDays size={14} />
      <b>{gameDateLabel(st.ano, st.week)}</b>
      <span className="gs-mdate-week">Semana {st.week}/52</span>
      <span className="gs-mdate-zone">{zone.icone} {zone.nome}</span>
    </button>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Ticker                                                              */
/* ------------------------------------------------------------------ */

export function Ticker({ st }: { st: GameState }) {
  const zone = zoneOf(st.week);
  const trends = Object.entries(st.genreTrends).sort((a, b) => b[1] - a[1]);
  const top = trends.slice(0, 3).map(([id, v]) => `${genreById(id).icone} ${genreById(id).nome} ${v.toFixed(0)}%`);
  const events: Record<string, string> = {
    normal: "Mercado estável nesta semana.",
    greve: "✊ Greve no setor: equipes caras rendem menos.",
    viral: "📱 Um trailer viralizou — marketing 30% mais barato.",
    economia: "📉 Retração econômica reduz o público nos cinemas.",
    feriado: "🎉 Feriado prolongado lota as salas no mundo todo.",
  };
  const leader = st.lastWeekend?.rows?.[0];
  const stk = st.stock;
  const stkChg = stk && stk.history.length > 1 ? stk.price / stk.history[stk.history.length - 2] - 1 : 0;
  const headline = st.newsFeed?.[0];
  const items = [
    ...(headline ? [`📰 ${headline.headline}`] : []),
    ...(stk ? [`${stkChg >= 0 ? "📈" : "📉"} ${stk.ticker} US$ ${stk.price.toFixed(2)} (${stkChg >= 0 ? "+" : "−"}${Math.abs(stkChg * 100).toFixed(1)}%)`] : []),
    `📈 Em alta: ${top.join(" · ")}`,
    `${zone.icone} Em temporada agora: ${seasonGenres(st.week, st.ano).sort((a, b) => (st.genreTrends[b] || 0) - (st.genreTrends[a] || 0)).slice(0, 6).map((id) => G.find((g) => g.id === id)?.nome || id).join(", ")}`,
    `📰 ${events[st.event] || events.normal}`,
    leader ? `🏆 Nº 1 do último fim de semana: ${leader.titulo} (${leader.studioNome}) com ${fmt(leader.us)} nos EUA` : "🎟️ A temporada está começando — prepare seu primeiro lançamento",
  ];
  return (
    <div className="gs-ticker" aria-label="Notícias do mercado">
      <span className="gs-ticker-tag">AO VIVO</span>
      <div className="gs-ticker-track">
        <div className="gs-ticker-inner">
          {[...items, ...items].map((t, i) => <span key={i}>{t}</span>)}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Relatório do fim de semana                                          */
/* ------------------------------------------------------------------ */

function weekendLine(m: NonNullable<NonNullable<GameState["lastWeekend"]>["mine"]>[number]): { tone: "gold" | "up" | "down" | "out"; text: string } {
  const plural = (n: number, a: string, b: string) => `${n} ${n === 1 ? a : b}`;
  if (m.rank == null) return { tone: "out", text: `Saiu dos cinemas com ${fmt(m.totalGlobal)} no mundo` };
  if (m.rank === 1) {
    if (m.weeksAtTop >= 2) return { tone: "gold", text: `${plural(m.weeksAtTop, "fim de semana", "fins de semana")} no topo da bilheteria nos EUA` };
    return { tone: "gold", text: m.isNew ? "Estreou em 1º lugar nos EUA!" : "Assumiu o 1º lugar nas bilheterias dos EUA!" };
  }
  if (m.rank <= 10) {
    if (m.isNew) return { tone: "up", text: `Estreou em ${m.rank}º lugar nos EUA` };
    const streak = m.weeksInTop10 >= 3 ? ` · ${m.weeksInTop10} semanas no top 10` : "";
    if (m.prevRank != null && m.prevRank !== m.rank) return { tone: m.rank < m.prevRank ? "up" : "down", text: `${m.rank < m.prevRank ? "Subiu" : "Caiu"} de ${m.prevRank}º para ${m.rank}º${streak}` };
    return { tone: "up", text: `Segue em ${m.rank}º lugar${streak}` };
  }
  if (m.prevRank != null && m.prevRank <= 10) return { tone: "down", text: m.weeksInTop10 > 0 ? `Caiu do top 10 após ${plural(m.weeksInTop10, "semana", "semanas")}` : "Caiu do top 10" };
  return { tone: "out", text: m.isNew ? `Estreou fora do top 10 (${m.rank}º)` : `Fora do top 10 (${m.rank}º lugar)` };
}

export function WeekendModal({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const wk = st.lastWeekend;
  const reports = st.boxOfficeModal || [];
  if (!reports.length) return null;
  const total = reports.reduce((a, r) => a + r.global, 0);
  const mine = wk?.mine || [];
  const close = () => dispatch({ type: "CLEAR_BOXMODAL" });
  return (
    <div className="modalwrap" id="bomModal" onClick={(e) => { if ((e.target as HTMLElement).id === "bomModal") close(); }}>
      <div className="modalcard gs-weekend wk-lite">
        <button className="modal-x" onClick={close} aria-label="Fechar">✕</button>
        <div className="wk-head">
          <span className="gs-kicker">Fim de semana · {wk ? gameDateLabel(wk.year, wk.week) : "Bilheteria"}</span>
          <b className="gs-num">{fmt(total)}</b>
          <small>{reports.length > 1 ? `faturados em ${reports.length} semanas` : "faturados pelos seus filmes"}</small>
        </div>
        <div className="wk-list">
          {mine.length === 0 && <p className="wk-empty">Nenhum filme seu em cartaz nos cinemas agora.</p>}
          {mine.map((m) => {
            const l = weekendLine(m);
            return (
              <button key={m.id} className={"wk-film " + l.tone} onClick={() => { close(); dispatch({ type: "VIEW_FILM", id: m.id }); }}>
                <span className="wk-rank">{m.rank != null && m.rank <= 10 ? <>#{m.rank}</> : m.rank == null ? "🎬" : "—"}</span>
                <span className="wk-info">
                  <b>{m.titulo}</b>
                  <small>{l.tone === "gold" ? "🏆 " : l.tone === "down" ? "📉 " : l.tone === "up" ? "📈 " : ""}{l.text}</small>
                </span>
                {m.rank != null && <span className="wk-money"><b className="gs-num">{fmt(m.us)}</b><small>EUA · {fmt(m.global)} mundo</small></span>}
              </button>
            );
          })}
        </div>
        <button className="launch" onClick={close}>Continuar</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Promoção de rank                                                    */
/* ------------------------------------------------------------------ */

export function PromotionModal({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const idx = st.pendingPromotion;
  if (idx == null) return null;
  const r = STUDIO_RANKS[idx];
  const next = STUDIO_RANKS[idx + 1];
  const close = () => dispatch({ type: "CLEAR_PROMOTION" });
  return (
    <div className="modalwrap" id="promoModal" onClick={(e) => { if ((e.target as HTMLElement).id === "promoModal") close(); }}>
      <div className="modalcard promo-card">
        <div className="promo-burst" aria-hidden />
        <span className="gs-kicker">Promoção de estúdio</span>
        <div className="promo-icon">{r.icone}</div>
        <h3>{st.studio} agora é <em>{r.nome}</em></h3>
        <p>Seu crescimento em bilheteria e lucro abriu novas portas em Hollywood.</p>
        <ul className="promo-list">
          {unlocksAt(idx).map((u) => <li key={u}>{u}</li>)}
        </ul>
        {next && <small className="promo-next">Próxima meta: <b>{next.nome}</b> — {fmt(next.min)} em bilheteria e {fmt(next.minProfit)} de lucro acumulado.</small>}
        <div className="promo-actions">
          <button className="ghost" onClick={() => { close(); dispatch({ type: "SET_VIEW", view: "facilities" }); }}>Ver instalações</button>
          <button className="launch" onClick={close}>Continuar</button>
        </div>
      </div>
    </div>
  );
}

/** Painel compacto: o que o próximo rank libera. */
export function NextUnlocks({ st }: { st: GameState }) {
  const p = studioProgress(st);
  if (!p.next) return null;
  const perks = RANK_PERKS[p.idx];
  return (
    <div className="next-unlocks">
      <div className="next-unlocks-head">
        <span className="gs-kicker">Próximo rank · {p.next.icone} {p.next.nome}</span>
        <small>Hoje: instalações até nível {perks.facilityCap} · talentos até fama {perks.maxFame > 100 ? "máxima" : perks.maxFame}</small>
      </div>
      <ul>{unlocksAt(p.idx + 1).map((u) => <li key={u}>{u}</li>)}</ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shell                                                               */
/* ------------------------------------------------------------------ */

/** Botão flutuante de avançar semana (celulares). */
export function PlayFab({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  return (
    <button className="gs-fab" onClick={() => dispatch({ type: "ADV_WEEK", n: 1 })} aria-label="Avançar para a próxima semana">
      <Play size={22} fill="currentColor" />
      <span>Sem. {st.week}</span>
    </button>
  );
}

export function GameShell({ st, dispatch, onMenu, children }: { st: GameState; dispatch: Dispatch<GameAction>; onMenu: () => void; children: ReactNode }) {
  const [navOpen, setNavOpen] = useState(false);
  return (
    <div className="gs-app">
      <Sidebar st={st} dispatch={dispatch} onMenu={onMenu} open={navOpen} onClose={() => setNavOpen(false)} />
      <div className="gs-main">
        <Hud st={st} dispatch={dispatch} onOpenNav={() => setNavOpen(true)} />
        <Ticker st={st} />
        <main className="gs-content">{children}</main>
      </div>
      <MobileTabBar st={st} dispatch={dispatch} onMore={() => setNavOpen(true)} />
    </div>
  );
}
