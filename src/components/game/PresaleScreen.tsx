import { useState, type Dispatch } from "react";
import type { GameAction, GameState, PresaleEntry } from "@/game/types";
import { filmTitle, fmt, gameDateLabel, weeksBetween } from "@/game/helpers";
import { findAnyFilm } from "@/game/lookup";
import { PageHead, Segmented } from "./bits";

/* ------------------------------------------------------------------ */
/* Pré-venda: ingressos antecipados dos próximos lançamentos e o        */
/* ranking das maiores pré-vendas da história.                          */
/* ------------------------------------------------------------------ */

type Live = { id: string; titulo: string; studio: string; open?: number; final?: number; acc: number; global: number; weeks: number; window: number; left: number; release: string; player: boolean };

/** Filmes com pré-venda aberta (ou fechada) que ainda não estrearam. */
function livePresales(st: GameState): Live[] {
  const out: Live[] = [];
  const add = (f: any, player: boolean, studio: string) => {
    const ps = f.presale;
    if (!ps || (!ps.acc && !ps.open && !ps.final)) return;
    const left = weeksBetween(st.ano, st.week, f.releaseYear, f.releaseWeek);
    if (left < 0) return;
    const acc = Number(ps.final || ps.acc || ps.open || 0);
    out.push({ id: String(f.id), titulo: filmTitle(f), studio, open: ps.open, final: ps.final, acc, global: acc * Number(ps.gmult || 1.8), weeks: Math.max(1, Number(ps.weeks || 1)), window: Number(ps.window || ps.weeks || 1), left, release: gameDateLabel(f.releaseYear, f.releaseWeek), player });
  };
  st.scheduledReleases.forEach((p) => add(p, true, st.studio));
  st.marketFilms.forEach((f) => { if (f.stage === "upcoming") add(f, false, f.studioNome); });
  return out.sort((a, b) => b.acc - a.acc);
}

/** Histórico: o registro salvo + pré-vendas ainda presentes nos filmes (saves antigos). */
function presaleHistory(st: GameState): PresaleEntry[] {
  const out: PresaleEntry[] = [...(st.presaleLog || [])];
  const seen = new Set(out.map((e) => e.filmId));
  const add = (f: any, player: boolean, studio: string) => {
    if (!f?.presale?.final || seen.has(String(f.id))) return;
    seen.add(String(f.id));
    out.push({ filmId: String(f.id), titulo: filmTitle(f), studio, genre: f.genreId || f.genre || "", value: f.presale.final, global: f.presale.final * Number(f.presale.gmult || 1.8), open: f.presale.open, projected: 0, year: Number(f.releaseYear || f.ano || st.ano), week: Number(f.releaseWeek || 1), player });
  };
  ([...st.history, ...st.activeReleases, ...st.scheduledReleases] as any[]).forEach((f) => add(f, true, st.studio));
  ([...st.marketFilms, ...(st.releasedFilms || [])] as any[]).forEach((f) => add(f, !!f.isPlayer, f.studioNome || "—"));
  return out;
}

export function PresaleScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const [scope, setScope] = useState<"all" | "year">("all");
  const live = livePresales(st);
  const hist = presaleHistory(st);
  const pool = scope === "year" ? hist.filter((e) => e.year === st.ano) : hist;
  const top = pool.slice().sort((a, b) => b.value - a.value).slice(0, 10);
  const record = hist.slice().sort((a, b) => b.value - a.value)[0];
  const yearBest = st.presaleBest && st.presaleBest.year === st.ano ? st.presaleBest : null;
  const open = (id: string) => dispatch({ type: "VIEW_FILM", id });
  const opening = (id: string) => {
    const f: any = findAnyFilm(st, id);
    const src = f?.source || f;
    const v = Number(src?.openingUS || src?.weeklyUS?.[0] || 0);
    return v > 0 ? v : 0;
  };
  return (
    <div className="screen trl-screen">
      <PageHead kicker="Mercado" icon="🎟️" title="Pré-venda" desc="Ingressos vendidos antes da estreia: o termômetro mais confiável do fim de semana de abertura." />
      <div className="trl-kpis">
        <div className="trl-kpi gold"><small>Recorde histórico</small><b>{record ? fmt(record.value) : "—"}</b>{record && <em className="ps-kglobal">{`${fmt(Number(record.global || record.value * 1.8))} global`}</em>}<span>{record ? `"${record.titulo}" · ${record.studio} · ${record.year}` : "Nenhuma pré-venda registrada"}</span></div>
        <div className="trl-kpi"><small>{`Maior de ${st.ano}`}</small><b>{yearBest ? fmt(yearBest.value) : "—"}</b><span>{yearBest ? `"${yearBest.titulo}" · ${yearBest.studio}` : "Ainda sem balanço este ano"}</span></div>
        <div className="trl-kpi"><small>Em andamento</small><b>{live.length}</b><span>filmes vendendo ingressos</span></div>
      </div>
      <section className="card trl-card">
        <h3 className="trl-h">🎫 Pré-vendas abertas</h3>
        {live.length === 0 && <p className="trl-empty">Nenhuma pré-venda aberta agora. A venda abre antes da estreia conforme o orçamento: até US$ 49M, 1 semana · US$ 50–99M, 2 · US$ 100–149M, 3 · US$ 150–199M, 4 · US$ 200–250M, 6 · acima de US$ 250M, 8 semanas.</p>}
        <div className="trl-list">
          {live.map((l) => (
            <button key={l.id} type="button" className={"trl-row" + (l.player ? " mine" : "")} onClick={() => open(l.id)}>
              <span className={"trl-when" + (l.left <= 1 ? " now" : "")}><b>{l.left}</b><small>{l.left === 1 ? "sem. p/ estreia" : "sem. p/ estreia"}</small></span>
              <span className="trl-copy"><b>{l.titulo}</b><small>{`${l.studio} · estreia ${l.release}`}</small></span>
              <span className="trl-num ps-num">
                <span className="ps-pair"><em>EUA</em><b>{fmt(l.acc)}</b></span>
                <span className="ps-pair global"><em>Global</em><b>{fmt(l.global)}</b></span>
                <small>{`${l.weeks} ${l.weeks === 1 ? "semana" : "semanas"}${l.final ? " · balanço final" : ` de ${l.window}`}`}</small>
              </span>
            </button>
          ))}
        </div>
      </section>
      <Segmented value={scope} onChange={setScope} options={[{ id: "all", label: "Todos os tempos" }, { id: "year", label: `Só ${st.ano}` }]} />
      <section className="card trl-card">
        <h3 className="trl-h">🏆 Top 10 maiores pré-vendas</h3>
        {top.length === 0 && <p className="trl-empty">Ainda não há balanços de pré-venda nesse período.</p>}
        <div className="trl-list">
          {top.map((e, i) => {
            const op = opening(e.filmId);
            return (
              <button key={e.filmId} type="button" className={"trl-row" + (e.player ? " mine" : "")} onClick={() => open(e.filmId)}>
                <span className={"trl-rank" + (i < 3 ? " podium" : "")}>{i + 1}</span>
                <span className="trl-copy"><b>{e.titulo}</b><small>{`${e.studio} · ${gameDateLabel(e.year, e.week)}${op ? ` · estreou com ${fmt(op)}` : ""}`}</small></span>
                <span className="trl-num ps-num">
                  <span className="ps-pair"><em>EUA</em><b>{fmt(e.value)}</b></span>
                  <span className="ps-pair global"><em>Global</em><b>{fmt(Number(e.global || e.value * 1.8))}</b></span>
                  <small>{e.open ? `1º dia: ${fmt(e.open)}` : "pré-venda"}</small>
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
