import { useState, type Dispatch } from "react";
import { Coins, PiggyBank } from "lucide-react";
import { STUDIOS } from "@/game/constants";
import { fmt, gameDateLabel } from "@/game/helpers";
import {
  buybackCooldown,
  buybackPreview,
  fairMarketCap,
  issueCooldown,
  issuePreview,
  marketCap,
  ownerPct,
  stockChange,
  stockRisk,
  BANKRUPT_LINE,
  BANKRUPT_WEEKS,
  IDLE_GRACE_WEEKS,
} from "@/game/stocks";
import type { GameAction, GameState } from "@/game/types";
import { Sparkline } from "./Dashboard";
import { PageHead, Segmented } from "./bits";

const usd = (n: number) => "US$ " + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pctLabel = (p: number) => `${p >= 0 ? "+" : "−"}${Math.abs(p * 100).toFixed(1)}%`;

export function StockChart({ values }: { values: number[] }) {
  const pts = values.length > 1 ? values : [values[0] || 0, values[0] || 0];
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min || 1;
  const W = 600, H = 220, pad = 12;
  const xy = pts.map((v, i) => [(i / (pts.length - 1)) * W, pad + (1 - (v - min) / span) * (H - pad * 2)]);
  const line = xy.map(([x, y], i) => (i ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1)).join(" ");
  const up = pts[pts.length - 1] >= pts[0];
  const last = xy[xy.length - 1];
  return (
    <div className={"stock-chart " + (up ? "up" : "down")}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id="stock-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity=".28" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((g) => <line key={g} x1="0" x2={W} y1={H * g} y2={H * g} className="grid" />)}
        <path d={`${line} L${W},${H} L0,${H} Z`} fill="url(#stock-area)" />
        <path d={line} className="line" />
        <circle cx={last[0]} cy={last[1]} r="5" className="dot" />
      </svg>
      <span className="stock-axis top">{usd(max)}</span>
      <span className="stock-axis bottom">{usd(min)}</span>
    </div>
  );
}

export function StocksScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const [range, setRange] = useState<"13" | "52" | "all">("52");
  const s = st.stock;
  if (!s) return <div className="empty-state">📈<b>A ação do estúdio ainda não foi listada.</b><span>Avance uma semana.</span></div>;
  const hist = s.history || [s.price];
  const shown = range === "all" ? hist : hist.slice(-Number(range) - 1);
  const cap = marketCap(s);
  const own = ownerPct(s);
  const fairPrice = fairMarketCap(st) / Math.max(1, s.shares);
  const gap = s.price / fairPrice - 1;
  const wk = stockChange(hist, 1);
  const y1 = stockChange(hist, 52);
  const sinceIpo = s.price / s.ipoPrice - 1;
  const issueWait = issueCooldown(st);
  const buyWait = buybackCooldown(st);

  const board = [
    { nome: st.studio, ticker: s.ticker, price: s.price, cap, hist, mine: true },
    ...STUDIOS.map((x) => {
      const r = st.stockMarket?.[x.nome];
      return r ? { nome: x.nome, ticker: r.ticker, price: r.price, cap: marketCap(r), hist: r.history || [r.price], mine: false } : null;
    }).filter(Boolean) as { nome: string; ticker: string; price: number; cap: number; hist: number[]; mine: boolean }[],
  ].sort((a, b) => b.cap - a.cap);
  const myPos = board.findIndex((b) => b.mine) + 1;

  return (
    <div className="screen">
      <PageHead kicker="Mercado" icon="📈" title="Bolsa de Hollywood" desc="Seu estúdio é uma empresa de capital aberto. Estreias, fracassos, prêmios e promoções movem a cotação — e você pode captar recursos ou recomprar ações.">
        <div className="head-stat"><span>Valor de mercado</span><b>{fmt(cap)}</b></div>
        <div className="head-stat"><span>Sua participação</span><b>{(own * 100).toFixed(1)}%</b></div>
        <div className="head-stat"><span>Seu patrimônio</span><b>{fmt(cap * own)}</b></div>
      </PageHead>

      <RiskPanel st={st} />
      <p className="stock-explain">💡 <b>Ação caindo não tira dinheiro do seu caixa.</b> O caixa só muda quando você emite ações (entra dinheiro) ou recompra (sai dinheiro). A cotação mexe no seu patrimônio e na confiança do mercado — e se cair abaixo da linha de falência por 12 semanas seguidas, o estúdio quebra.</p>

      <section className="stock-hero">
        <div className="stock-quote">
          <div className="stock-id">
            <span className="stock-ticker">{s.ticker}</span>
            <span><b>{st.studio}</b><small>Bolsa de Hollywood · #{myPos} em valor de mercado</small></span>
          </div>
          <div className="stock-price">
            <b>{usd(s.price)}</b>
            <span className={"stock-chg " + (wk >= 0 ? "up" : "down")}>{pctLabel(wk)} na semana</span>
          </div>
          <div className="stock-mini">
            <div><small>52 semanas</small><b className={y1 >= 0 ? "pos" : "neg"}>{pctLabel(y1)}</b></div>
            <div><small>Desde o IPO</small><b className={sinceIpo >= 0 ? "pos" : "neg"}>{pctLabel(sinceIpo)}</b></div>
            <div><small>Preço justo estimado</small><b>{usd(fairPrice)}</b></div>
            <div><small>{gap >= 0 ? "Prêmio" : "Desconto"} sobre o justo</small><b className={gap >= 0 ? "pos" : "neg"}>{pctLabel(gap)}</b></div>
          </div>
        </div>
        <div className="stock-chart-wrap">
          <div className="stock-chart-head">
            <span className="gs-kicker">Cotação semanal</span>
            <Segmented value={range} options={[{ id: "13", label: "3 meses" }, { id: "52", label: "1 ano" }, { id: "all", label: "Tudo" }]} onChange={setRange} />
          </div>
          <StockChart values={shown} />
        </div>
      </section>

      <div className="stock-grid">
        <section className="film-panel">
          <header><h3>O que moveu a ação</h3><span className="sub">{s.events.length} eventos</span></header>
          <ul className="stock-events">
            {s.events.slice(0, 10).map((e, i) => (
              <li key={i}>
                <span className={"stock-pill " + (e.pct > 0.001 ? "up" : e.pct < -0.001 ? "down" : "flat")}>{Math.abs(e.pct) < 0.001 ? "—" : pctLabel(e.pct)}</span>
                <span className="t"><b>{e.text}</b><small>{gameDateLabel(e.year, e.week)}</small></span>
              </li>
            ))}
          </ul>
        </section>

        <div className="stock-actions">
          <section className="film-panel stock-action">
            <header><h3><Coins size={17} /> Captar recursos</h3>{issueWait > 0 && <span className="gs-pill calm">em {issueWait} sem.</span>}</header>
            <p className="footnote" style={{ marginTop: 0 }}>Emita novas ações para levantar caixa. Dilui sua participação e pressiona o preço. Melhor quando a ação está <b>acima</b> do preço justo.</p>
            <div className="stock-options">
              {[0.05, 0.1].map((pct) => {
                const p = issuePreview(st, pct);
                return (
                  <button key={pct} className="stock-option" disabled={issueWait > 0 || !p.allowed} onClick={() => dispatch({ type: "ASK_CONFIRM", msg: `Emitir ${(pct * 100).toFixed(0)}% em novas ações e captar ${fmt(p.raised)}? Sua participação cairá para ${(p.ownerAfter * 100).toFixed(1)}%.`, action: { type: "ISSUE_SHARES", pct } })}>
                    <span>Emitir {(pct * 100).toFixed(0)}%</span>
                    <b>+{fmt(p.raised)}</b>
                    <small>{p.allowed ? `Você fica com ${(p.ownerAfter * 100).toFixed(1)}%` : "Perderia o controle (mín. 51%)"}</small>
                  </button>
                );
              })}
            </div>
          </section>
          <section className="film-panel stock-action">
            <header><h3><PiggyBank size={17} /> Recomprar ações</h3>{buyWait > 0 && <span className="gs-pill calm">em {buyWait} sem.</span>}</header>
            <p className="footnote" style={{ marginTop: 0 }}>Use o caixa para comprar ações do mercado. Aumenta sua participação e anima os investidores. Melhor quando a ação está <b>abaixo</b> do preço justo.</p>
            <div className="stock-options">
              {[0.05, 0.1].map((pct) => {
                const p = buybackPreview(st, pct);
                return (
                  <button key={pct} className="stock-option" disabled={buyWait > 0 || st.money < p.cost || p.shares <= 0} onClick={() => dispatch({ type: "ASK_CONFIRM", msg: `Recomprar ${(pct * 100).toFixed(0)}% das ações em circulação por ${fmt(p.cost)}? Sua participação subirá para ${(p.ownerAfter * 100).toFixed(1)}%.`, action: { type: "BUYBACK_SHARES", pct } })}>
                    <span>Recomprar {(pct * 100).toFixed(0)}%</span>
                    <b>−{fmt(p.cost)}</b>
                    <small>Você fica com {(p.ownerAfter * 100).toFixed(1)}%</small>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      <section className="film-panel">
        <header><h3>Estúdios listados</h3><span className="sub">Ordenados por valor de mercado</span></header>
        <div className="ticker-table">
          <div className="ticker-row head"><span>#</span><span>Empresa</span><span>Preço</span><span>Semana</span><span>52 sem.</span><span className="hide-m">Tendência</span><span className="hide-m">Valor de mercado</span></div>
          {board.map((b, i) => {
            const w = stockChange(b.hist, 1);
            const y = stockChange(b.hist, 52);
            return (
              <button key={b.nome} className={"ticker-row" + (b.mine ? " mine" : "")} onClick={() => dispatch({ type: "VIEW_STUDIO", name: b.nome })}>
                <span className="gs-rank-num">{i + 1}</span>
                <span className="ticker-name"><b>{b.ticker}</b><small>{b.nome}</small></span>
                <span className="gs-num">{usd(b.price)}</span>
                <span className={w >= 0 ? "pos" : "neg"}>{pctLabel(w)}</span>
                <span className={y >= 0 ? "pos" : "neg"}>{pctLabel(y)}</span>
                <span className="hide-m"><Sparkline values={b.hist.slice(-52)} height={30} /></span>
                <span className="hide-m gs-num">{fmt(b.cap)}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

/** Saúde do estúdio na bolsa: inatividade e contagem para a falência. */
export function RiskPanel({ st }: { st: GameState }) {
  const r = stockRisk(st);
  if (!st.stock) return null;
  const pctOfPeak = Math.round(r.ratio * 100);
  const idlePct = Math.min(100, (r.idle / IDLE_GRACE_WEEKS) * 100);
  const lineLeft = BANKRUPT_LINE * 100;
  return (
    <section className={"risk-panel " + r.level}>
      <div className="risk-head">
        <span className="risk-icon">{r.level === "danger" ? "🚨" : r.level === "warning" ? "⚠️" : r.level === "idle" ? "📉" : "🟢"}</span>
        <div>
          <b>
            {r.level === "danger" ? "Risco de falência" : r.level === "warning" ? "Ação perto da linha de falência" : r.level === "idle" ? "Investidores cobrando lançamentos" : "Saúde financeira estável"}
          </b>
          <small>
            {r.level === "danger"
              ? `Faltam ${r.weeksLeft} semanas para a falência se a ação não se recuperar. Lance um filme!`
              : r.level === "warning"
              ? `Abaixo de ${lineLeft}% da máxima, começa a contagem de ${BANKRUPT_WEEKS} semanas para a falência.`
              : r.level === "idle"
              ? "Sem estreias, a ação perde valor toda semana. Um lançamento zera essa pressão."
              : r.graceLeft > 0 ? `Lance algo nas próximas ${r.graceLeft} semanas para manter os investidores tranquilos.` : "Seus lançamentos mantêm os investidores confiantes."}
          </small>
        </div>
      </div>
      <div className="risk-meters">
        <div>
          <small>Semanas sem lançar</small>
          <b>{r.idle}</b>
          <span className="risk-bar"><i style={{ width: idlePct + "%" }} className={r.idle > IDLE_GRACE_WEEKS ? "bad" : ""} /></span>
          <em>tolerância: {IDLE_GRACE_WEEKS} semanas</em>
        </div>
        <div>
          <small>Ação vs. máxima</small>
          <b>{pctOfPeak}%</b>
          <span className="risk-bar line"><i style={{ width: Math.min(100, pctOfPeak) + "%" }} className={r.ratio <= BANKRUPT_LINE ? "bad" : r.ratio <= BANKRUPT_LINE * 1.6 ? "warn" : ""} /><u style={{ left: lineLeft + "%" }} /></span>
          <em>linha de falência: {lineLeft}%</em>
        </div>
        {r.distress > 0 && (
          <div>
            <small>Contagem para falência</small>
            <b className="neg">{r.weeksLeft} sem.</b>
            <span className="risk-bar"><i className="bad" style={{ width: (r.distress / BANKRUPT_WEEKS) * 100 + "%" }} /></span>
            <em>{r.distress} de {BANKRUPT_WEEKS} semanas na zona crítica</em>
          </div>
        )}
      </div>
    </section>
  );
}
