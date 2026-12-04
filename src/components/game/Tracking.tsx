import { useEffect, useMemo, useRef, useState, type Dispatch } from "react";
import { projectOpening, projectionCalendar } from "@/game/engine";
import { fmt, gameDateLabel, genreById, marketingImpact } from "@/game/helpers";
import type { GameAction, GameState, Production, TrackingReport } from "@/game/types";
import { Poster } from "./bits";

const shortDate = (year: number, week: number) => {
  const d = gameDateLabel(year, week);
  const m = d.match(/^(\d+) de (\w{3})/i);
  return m ? `${m[1]} ${m[2]}` : d;
};

/**
 * Painel de projeção de estreia: faixa provável, carreira projetada, fatores,
 * disputa do fim de semana e comparação com as datas vizinhas.
 */
export function TrackingPanel({ st, p, year, week, compact, onPickDate }: {
  st: GameState; p: Production; year: number; week: number; dispatch?: Dispatch<GameAction>; compact?: boolean;
  onPickDate?: (year: number, week: number) => void;
}) {
  const key = `${p.id}|${year}|${week}|${(p.marketingSelections || []).join(",")}|${p.customMarketing || 0}|${st.ano}-${st.week}`;
  const proj = useMemo(() => projectOpening(st, p, year, week), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const cal = useMemo(() => projectionCalendar(st, p, year, week), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const best = cal.reduce((a, c) => (c.mid > (a?.mid || 0) ? c : a), cal[0]);
  const calMax = Math.max(1, ...cal.map((c) => c.mid));
  const fight = [
    { key: "me", titulo: "Seu filme", sub: "estreia provável", value: proj.mid.us, mine: true, hold: false },
    ...proj.competitors.filter((c) => !c.mine).map((c) => ({ key: c.id, titulo: c.titulo, sub: `${c.studioNome} · estreia`, value: c.openingUS, mine: false, hold: false })),
    ...proj.holdovers.filter((c) => !c.mine).map((c) => ({ key: c.id + "-h", titulo: c.titulo, sub: `${c.studioNome} · 2º fim de semana`, value: c.openingUS, mine: false, hold: true })),
  ];
  const fightMax = Math.max(1, ...fight.map((f) => f.value));
  const rangeMax = proj.high.us * 1.12;
  const pos = (v: number) => Math.max(0, Math.min(100, (v / rangeMax) * 100));
  const tone = proj.pressure === "alta" ? "danger" : proj.pressure === "média" ? "alert" : "live";
  const pressureLabel = proj.pressure === "livre" ? "Fim de semana livre" : `Concorrência ${proj.pressure}`;

  return (
    <section className={"trk" + (compact ? " compact" : "")}>
      <div className="trk-hero">
        <div className="trk-head">
          <span className="gs-kicker">📈 Projeção de estreia · tracking</span>
          <span className="trk-date">{gameDateLabel(year, week)}</span>
        </div>
        <div className="trk-main">
          <div className="trk-big">
            <small>Estreia provável · EUA</small>
            <b>{fmt(proj.mid.us)}</b>
            <em>{fmt(proj.mid.global)} no mundo no 1º fim de semana</em>
          </div>
          <div className="trk-total">
            <small>Carreira projetada</small>
            <b>{fmt(proj.totalGlobal)}</b>
            <em>{fmt(proj.totalUS)} nos EUA</em>
          </div>
        </div>
        <div className="trk-range" aria-label="Faixa de projeção">
          <div className="trk-range-bar">
            <i className="band" style={{ left: pos(proj.low.us) + "%", width: Math.max(2, pos(proj.high.us) - pos(proj.low.us)) + "%" }} />
            <i className="dot" style={{ left: pos(proj.mid.us) + "%" }} />
          </div>
          <div className="trk-range-labels">
            <span><small>Pessimista</small>{fmt(proj.low.us)}</span>
            <span><small>Otimista</small>{fmt(proj.high.us)}</span>
          </div>
        </div>
        <div className="trk-factors">
          <span className={"trk-chip " + (proj.inSeason ? "good" : "warn")}>{proj.inSeason ? "✅ Na temporada do gênero" : `📆 Fora da temporada · melhor de ${proj.bestMonths}`}</span>
          <span className={"trk-chip " + (proj.dragPct > 0 ? "good" : proj.dragPct <= -10 ? "bad" : proj.dragPct < 0 ? "warn" : "")}>{proj.dragPct > 0 ? `🎯 Fim de semana livre +${proj.dragPct}%` : proj.dragPct < 0 ? `⚔️ Concorrência ${proj.dragPct}%` : "⚔️ Concorrência neutra"}</span>
          <span className="trk-chip">🌍 Alcance {proj.reachPct}% das salas</span>
          <span className="trk-chip">📣 Marketing +{marketingImpact(p)}</span>
        </div>
      </div>

      <div className="trk-side">
        <div className="trk-block">
          <div className="trk-block-head"><b>Disputa do fim de semana</b><span className={"gs-pill " + tone}>{pressureLabel}</span></div>
          {fight.length === 1 && <p className="footnote" style={{ margin: "4px 0 8px" }}>Nenhum rival estreia nesta data nem está no 2º fim de semana. 🎯</p>}
          <div className="trk-fight">
            {fight.slice(0, 6).map((f) => (
              <div key={f.key} className={"trk-fight-row" + (f.mine ? " mine" : "") + (f.hold ? " hold" : "")}>
                <span className="t"><b>{f.titulo}</b><small>{f.sub}</small></span>
                <span className="bar"><i style={{ width: Math.max(3, (f.value / fightMax) * 100) + "%" }} /></span>
                <span className="v">{f.value > 0 ? fmt(f.value) : "—"}</span>
              </div>
            ))}
          </div>
        </div>
        {cal.length > 1 && (
          <div className="trk-block">
            <div className="trk-block-head"><b>Comparar datas</b>{best && !best.selected && <span className="gs-pill live">⭐ Melhor: {shortDate(best.year, best.week)}</span>}</div>
            <div className="trk-cal">
              {cal.map((c) => (
                <button key={c.year + "-" + c.week} type="button" className={"trk-cal-col" + (c.selected ? " on" : "") + (c === best ? " best" : "")} onClick={() => !c.selected && onPickDate?.(c.year, c.week)} disabled={!onPickDate || c.selected} title={`${gameDateLabel(c.year, c.week)} · ${fmt(c.mid)} · ${c.rivals} rival(is)`}>
                  <span className="v">{fmt(c.mid).replace("US$ ", "")}</span>
                  <span className="bar"><i style={{ height: Math.max(8, (c.mid / calMax) * 100) + "%" }} /></span>
                  <span className="d">{shortDate(c.year, c.week)}</span>
                  <span className="m">{c.inSeason ? "✅" : "📆"}{c.rivals ? ` ⚔️${c.rivals}` : ""}</span>
                </button>
              ))}
            </div>
            {onPickDate && <p className="footnote" style={{ margin: "6px 0 0" }}>Toque numa coluna para mudar a data de estreia.</p>}
          </div>
        )}
      </div>
    </section>
  );
}

/** Modal com o relatório de tracking a 6, 4, 2 e 1 semana da estreia. */
export function TrackingReportModal({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const r: TrackingReport | undefined = st.pendingTracking?.[0];
  if (!r) return null;
  const close = () => dispatch({ type: "CLEAR_TRACKING" });
  const trend = r.prevMid ? r.mid / r.prevMid - 1 : null;
  const prod = st.scheduledReleases.find((p) => p.id === r.filmId);
  const history = prod?.trackingHistory || [];
  const steps = [6, 4, 2, 1];
  const verdict = trend == null
    ? (r.pressure === "alta" ? "Primeira leitura do mercado: a data é disputada, a campanha vai precisar brigar por atenção." : r.inSeason ? "Primeira leitura do mercado: data favorável e público atento ao gênero." : "Primeira leitura do mercado: o gênero está fora da sua melhor época, mas há espaço para crescer.")
    : trend >= 0.06 ? "O burburinho está crescendo: trailers e campanha estão funcionando."
    : trend <= -0.06 ? "O interesse esfriou desde o último relatório. Reforçar o marketing ou mudar a data pode ajudar."
    : "Tracking estável em relação ao último relatório.";
  const fightMax = Math.max(1, r.mid, ...r.competitors.map((c) => c.openingUS));
  return (
    <div className="modalwrap" id="trkModal" onClick={(e) => { if ((e.target as HTMLElement).id === "trkModal") close(); }}>
      <div className="modalcard trk-report">
        <div className="trk-report-head" data-genre={r.genreId}>
          <Poster genreId={r.genreId} title={r.titulo} size="md" />
          <div>
            <span className="gs-kicker">Relatório de tracking · {r.weeksLeft === 1 ? "falta 1 semana" : `faltam ${r.weeksLeft} semanas`}</span>
            <h3>{r.titulo}</h3>
            <small>{genreById(r.genreId).icone} {genreById(r.genreId).nome} · estreia em {gameDateLabel(r.releaseYear, r.releaseWeek)}</small>
            <div className="trk-steps">
              {steps.map((s) => {
                const done = history.some((h) => h.weeksLeft <= s && h.weeksLeft > (steps[steps.indexOf(s) + 1] ?? 0)) || r.weeksLeft <= s;
                return <span key={s} className={(r.weeksLeft <= s && r.weeksLeft > (steps[steps.indexOf(s) + 1] ?? 0) ? "now " : "") + (done ? "done" : "")}>{s} sem.</span>;
              })}
            </div>
          </div>
        </div>
        <div className="trk-report-body">
          <div className="trk-report-main">
            <div>
              <small>Estreia projetada · EUA</small>
              <b>{fmt(r.mid)}</b>
              {trend != null && <em className={trend >= 0 ? "pos" : "neg"}>{trend >= 0 ? "▲" : "▼"} {Math.abs(trend * 100).toFixed(0)}% vs. relatório anterior</em>}
            </div>
            <div>
              <small>Faixa</small>
              <b className="sm">{fmt(r.low)} – {fmt(r.high)}</b>
              <em>{fmt(r.global)} no mundo · carreira ~{fmt(r.total)}</em>
            </div>
          </div>
          {history.length > 1 && (
            <div className="trk-spark">
              {history.map((h, i) => {
                const maxH = Math.max(...history.map((x) => x.mid));
                return <span key={i} title={`${h.weeksLeft} sem.: ${fmt(h.mid)}`}><i style={{ height: Math.max(10, (h.mid / maxH) * 100) + "%" }} /><small>{h.weeksLeft}s</small></span>;
              })}
            </div>
          )}
          <p className="trk-verdict">{verdict}{r.critics != null ? ` As primeiras críticas saíram: ${Math.round(r.critics)}% de aprovação.` : ""}</p>
          <div className="trk-factors">
            <span className={"trk-chip " + (r.inSeason ? "good" : "warn")}>{r.inSeason ? "✅ Na temporada" : `📆 Melhor de ${r.bestMonths}`}</span>
            <span className={"trk-chip " + (r.pressure === "alta" ? "bad" : r.pressure === "livre" ? "good" : "warn")}>{r.pressure === "livre" ? "🎯 Fim de semana livre" : `⚔️ Concorrência ${r.pressure}`}</span>
          </div>
          {r.competitors.length > 0 && (
            <div className="trk-fight">
              <div className="trk-fight-row mine"><span className="t"><b>{r.titulo}</b><small>seu filme</small></span><span className="bar"><i style={{ width: Math.max(3, (r.mid / fightMax) * 100) + "%" }} /></span><span className="v">{fmt(r.mid)}</span></div>
              {r.competitors.map((c) => (
                <div key={c.titulo} className="trk-fight-row"><span className="t"><b>{c.titulo}</b><small>{c.studioNome}</small></span><span className="bar"><i style={{ width: Math.max(3, (c.openingUS / fightMax) * 100) + "%" }} /></span><span className="v">{fmt(c.openingUS)}</span></div>
              ))}
            </div>
          )}
          <div className="trk-report-actions">
            <button className="ghost" onClick={() => { close(); dispatch({ type: "VIEW_FILM", id: r.filmId }); }}>Ajustar campanha / data</button>
            <button className="launch" onClick={close}>Continuar</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Aviso discreto (canto superior direito) com a projeção atualizada; some sozinho. */
export function TrackingToast({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const r: TrackingReport | undefined = st.pendingTracking?.[0];
  const [paused, setPaused] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const left = useRef(7000);
  const key = r ? r.filmId + "-" + r.weeksLeft + "-" + r.year + "-" + r.week : "";
  useEffect(() => { left.current = 7000; setLeaving(false); }, [key]);
  useEffect(() => {
    if (!r || paused || leaving) return;
    const started = Date.now();
    const t = window.setTimeout(() => setLeaving(true), left.current);
    return () => { window.clearTimeout(t); left.current = Math.max(800, left.current - (Date.now() - started)); };
  }, [key, paused, leaving]);
  useEffect(() => {
    if (!leaving) return;
    const t = window.setTimeout(() => dispatch({ type: "CLEAR_TRACKING" }), 260);
    return () => window.clearTimeout(t);
  }, [leaving]);
  if (!r) return null;
  const trend = r.prevMid ? r.mid / r.prevMid - 1 : null;
  const queued = (st.pendingTracking || []).length - 1;
  return (
    <div key={key} className={"trk-toast" + (leaving ? " out" : "") + (paused ? " paused" : "")} role="status" aria-live="polite"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onClick={() => { dispatch({ type: "VIEW_FILM", id: r.filmId }); setLeaving(true); }}>
      <span className="trk-toast-icon">{genreById(r.genreId).icone}</span>
      <div className="trk-toast-body">
        <small>📈 Tracking · {r.weeksLeft === 1 ? "falta 1 sem." : `faltam ${r.weeksLeft} sem.`}{queued > 0 ? ` · +${queued}` : ""}</small>
        <b className="t">{r.titulo}</b>
        <div className="trk-toast-num">
          <b>{fmt(r.mid)}</b>
          {trend != null && Math.abs(trend) >= 0.005 && <em className={trend >= 0 ? "pos" : "neg"}>{trend >= 0 ? "▲" : "▼"} {Math.abs(trend * 100).toFixed(0)}%</em>}
          {trend == null && <em>1ª leitura</em>}
        </div>
        <span className="trk-toast-sub">{fmt(r.low)} – {fmt(r.high)} · EUA{r.pressure === "alta" ? " · ⚔️ data disputada" : ""}</span>
      </div>
      <button className="trk-toast-x" aria-label="Fechar" onClick={(e) => { e.stopPropagation(); setLeaving(true); }}>×</button>
      <i className="trk-toast-timer" />
    </div>
  );
}
