import { ReunionModal, myFranchises } from "./FranchisesScreen";
import { useEffect, useRef, useState, type Dispatch } from "react";
import { CROWD_NAME, FILM_TYPES, G, MARKETING_OPTIONS, RATINGS, STORY_STYLES, TIERS } from "@/game/constants";
import { PLATFORMS } from "@/game/market";
import { pickGenreTitle } from "@/game/titles";
import {
  feeTotal,
  filmTitle,
  fmt,
  futureReleaseOptions,
  gameDateLabel,
  genreById,
  durationLabel,
  filmBudgetTotal,
  getPerson,
  marketingTotal,
  marketingImpact,
  belowTheLine,
} from "@/game/helpers";
import { weeksLeftLabel } from "./FilmDetail";
import { franchiseAnchor, franchiseNameForSource, productionChapter, productionCostFactor, reshootCost, reshootWeeksRange, filmingWeeksOf, testScreeningCost, FESTIVALS, merchOffers } from "@/game/engine";
import { predictFilm } from "@/game/casting";
import { TrackingPanel } from "./Tracking";
import { SuggestionStrip, TeamBoard } from "./Casting";
import { isInSeason } from "@/game/helpers";
import { criticsVisibleAt, weeksUntilRelease } from "@/game/lookup"
import { Avatar, MarketingOptions, Opt, PageHead, Pager, useDevice, usePaged } from "./bits";
import { perks, rankIdx } from "@/game/progression";
import type { GameAction, GameState, Production } from "@/game/types";

function previewProductionBudget(p: Production) {
  const fees = feeTotal(p);
  return fees + belowTheLine(fees, p.genre);
}

function CastStage({ st, dispatch, p }: { st: GameState; dispatch: Dispatch<GameAction>; p: Production }) {
  const hasProt = p.cast.some((c) => c.role === "protagonista");
  const hasCoad = p.cast.some((c) => c.role === "coadjuvante");
  // No celular: depois de fechar os papéis principais, os cards de sugestão
  // ficam recolhidos atrás de um botão, e a tela desce até o próximo passo.
  const mobile = useDevice() !== "desktop";
  const [moreOpen, setMoreOpen] = useState(false);
  const nextRef = useRef<HTMLDivElement>(null);
  const prevLen = useRef(p.cast.length);
  useEffect(() => {
    const grew = p.cast.length > prevLen.current;
    prevLen.current = p.cast.length;
    if (!mobile || !grew) return;
    const t = window.setTimeout(() => nextRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
    return () => window.clearTimeout(t);
  }, [p.cast.length, mobile]);
  const collapsed = mobile && hasProt && hasCoad && !moreOpen;
  return (
    <>
      {p.sequel && <div className="sequel-banner">🎬 <b>Sequência</b> — a equipe original que aceitou voltar já está contratada. Revise o elenco, monte a campanha e inicie a filmagem.</div>}
      <TeamBoard st={st} dispatch={dispatch} p={p} />
      <div ref={nextRef} className="cast-next-anchor" />
      {collapsed ? (
        p.cast.length < 10 && (
          <button className="cast-more-btn" onClick={() => { setMoreOpen(true); window.setTimeout(() => nextRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); }}>
            <span>＋</span><b>Adicionar mais atores</b><small>Opcional · reforce o elenco</small>
          </button>
        )
      ) : !hasProt ? (
        <SuggestionStrip st={st} dispatch={dispatch} p={p} role="elenco" castRole="protagonista" title="⭐ Quem será o protagonista?" />
      ) : !hasCoad ? (
        <SuggestionStrip st={st} dispatch={dispatch} p={p} role="elenco" castRole="coadjuvante" title="🎭 Escolha o coadjuvante" />
      ) : p.cast.length < 10 ? (
        <SuggestionStrip st={st} dispatch={dispatch} p={p} role="elenco" castRole="apoio" title="➕ Quer reforçar o elenco? (opcional)" />
      ) : null}
      <div className="marketing-panel">
        <div className="marketing-panel-head">
          <div><span className="section-kicker">ALCANCE DO FILME</span><h3 style={{margin:"2px 0 3px"}}>📣 Campanha de Marketing</h3><small>Escolha os canais que realmente serão usados. Quanto maior o investimento e o impacto, maior o alcance inicial e a sustentação da bilheteria.</small></div>
          <div className="marketing-summary"><b>{fmt(marketingTotal(p))}</b><span>investido</span><strong>+{marketingImpact(p)}</strong><span>impacto</span></div>
        </div>
        <MarketingOptions selections={p.marketingSelections || []} custom={p.customMarketing || 0} rank={rankIdx(st)} dispatch={dispatch} />
      </div>
      <div className="budgethero">
        <span>ORÇAMENTO DE PRODUÇÃO</span>
        <b>{fmt(previewProductionBudget(p))}</b>
        <small>Cachês: {fmt(feeTotal(p))} · Produção física/equipe: {fmt(belowTheLine(feeTotal(p), p.genre))}</small>
        <span style={{marginTop:8}}>MARKETING</span>
        <b>{fmt(marketingTotal(p))}</b>
        <span style={{marginTop:8}}>ORÇAMENTO FINAL</span>
        <b>{fmt(previewProductionBudget(p) + marketingTotal(p))}</b>
        <span style={{marginTop:8}}>CAIXA JÁ COMPROMETIDO</span>
        <b>{fmt(p.cashSpent || 0)}</b>
        <small>O valor sai do caixa conforme você contrata profissionais e adiciona marketing. Ao iniciar a filmagem, o restante da produção é reservado.</small>
      </div>
      <button className="launch" disabled={!hasProt || !hasCoad} onClick={() => dispatch({ type: "FINISH_CAST" })}>
        {!hasProt && !hasCoad ? "Falta escolher protagonista e coadjuvante" : !hasProt ? "Falta escolher o protagonista" : !hasCoad ? "Falta escolher o coadjuvante" : "🎥 Fechar Elenco e Iniciar Filmagem (6 semanas)"}
      </button>
    </>
  );
}

function ReadyStage({ st, dispatch, p }: { st: GameState; dispatch: Dispatch<GameAction>; p: Production }) {
  const tier = p.producao > 150e6 ? "block" : p.producao >= 20e6 ? "medio" : "indie";
  const info = TIERS[tier];
  const options = futureReleaseOptions(st);
  const selectedYear = p.releaseYear || st.ano;
  const selectedWeek = p.releaseWeek || options[0]?.week;
  const reviewDelta = p.releaseDateSelected ? weeksUntilRelease(st, p.releaseYear, p.releaseWeek) : Infinity;
  const criticsUnlocked = !!p.reviews && (!!p.festival || criticsVisibleAt(p.reviews.critics, reviewDelta));
  const audienceUnlocked = !!p.reviews && reviewDelta < 0;
  const acq = !!p.acquiredReady;
  const acqCost = Number(p.acquisitionProdCost || 0);
  const acqBid = Number(p.acquisitionCost || 0);
  return (
    <>
      {acq ? (
        <>
          <div className="auc-cost acq">
            <div><small>Custo de produção{p.acquiredFrom ? ` · ${p.acquiredFrom}` : ""}</small><b>{fmt(acqCost)}</b></div>
            <i>+</i>
            <div><small>Compra no leilão</small><b>{fmt(acqBid)}</b></div>
            <i>=</i>
            <div className="tot"><small>Orçamento do filme</small><b>{fmt(acqCost + acqBid)}</b></div>
          </div>
          <p className="footnote">🎟️ Filme comprado pronto: não há equipe para contratar. Monte a campanha de marketing e escolha a data de estreia. Crítica do festival: {p.reviews ? p.reviews.critics + "%" : "—"}.</p>
          <div className="marketing-panel">
            <div className="marketing-panel-head">
              <div><span className="section-kicker">ALCANCE DO FILME</span><h3 style={{margin:"2px 0 3px"}}>📣 Campanha de Marketing</h3><small>O lançamento depende da campanha: filmes comprados não têm estrelas para puxar a estreia.</small></div>
              <div className="marketing-summary"><b>{fmt(marketingTotal(p))}</b><span>investido</span><strong>+{marketingImpact(p)}</strong><span>impacto</span></div>
            </div>
            <MarketingOptions selections={p.marketingSelections || []} custom={p.customMarketing || 0} rank={rankIdx(st)} dispatch={dispatch} />
          </div>
        </>
      ) : (
      <div className="tierbox">
        🎬 Filmagem concluída! <b style={{ color: "var(--gold)" }}>{info.nome}</b> · produção líquida {fmt(p.producao)} após
        cachês. A crítica fica sob embargo até perto da estreia.
      </div>
      )}
      <div className="ratingbox">
        <div><b>{criticsUnlocked ? p.reviews!.critics + "%" : "—"}</b><small>Crítica</small></div>
        <div><b>{audienceUnlocked ? p.reviews!.audience + "%" : "—"}</b><small>Público</small></div>
        <div><b>{audienceUnlocked ? p.reviews!.cinema : "—"}</b><small>{CROWD_NAME}</small></div>
      </div>
      {!acq && <TestScreening st={st} p={p} dispatch={dispatch} />}
      {!acq && <FestivalCard st={st} p={p} dispatch={dispatch} />}
      <MerchCard p={p} dispatch={dispatch} />
      {p.modo !== "streaming" && <LimitedCard p={p} dispatch={dispatch} />}
      {p.modo === "streaming" && (
        <>
          <label>Plataforma de streaming</label>
          <div className="opts">
            {PLATFORMS.map((pl) => (
              <Opt key={pl.nome} sel={p.platform === pl.nome} onClick={() => dispatch({ type: "SET_PLATFORM", name: pl.nome })}>
                {pl.nome}
                <small>demanda {(pl.mult * 100).toFixed(0)}%</small>
              </Opt>
            ))}
          </div>
        </>
      )}
      <label>Data de lançamento — obrigatoriamente futura</label>
      <select
        value={selectedYear + "-" + selectedWeek}
        onChange={(e) => {
          const [y, w] = e.target.value.split("-").map(Number);
          dispatch({ type: "SET_RELEASE", year: y, week: w });
        }}
      >
        {options.map((o) => (
          <option key={o.year + "-" + o.week} value={o.year + "-" + o.week}>
            {o.label}
          </option>
        ))}
      </select>
      {p.modo !== "streaming" && p.releaseDateSelected && (
        <TrackingPanel st={st} p={p} year={selectedYear} week={selectedWeek} dispatch={dispatch} compact onPickDate={(year, week) => dispatch({ type: "SET_RELEASE", year, week })} />
      )}
      {p.modo !== "streaming" && !p.releaseDateSelected && <p className="footnote">Escolha uma data para ver a projeção de estreia e os concorrentes daquela semana.</p>}
      <button className="launch" onClick={() => dispatch({ type: "SCHEDULE_RELEASE" })}>
        📅 Agendar e Lançar na Data Escolhida
      </button>
    </>
  );
}

/** Lançamento limitado: poucas salas na estreia, expansão se o boca a boca for bom. */
function LimitedCard({ p, dispatch }: { p: Production; dispatch: Dispatch<GameAction> }) {
  const on = !!p.limitedRelease;
  return (
    <div className={"fest-card" + (on ? " done good" : "")}>
      <div className="test-screen-head"><span>🎟️</span><div><b>{on ? "Lançamento limitado ativado" : "Lançamento limitado"}</b><small>Estreia em poucas salas (~20% da estreia ampla) e expande nas semanas seguintes. Se o público amar (nota alta) ou a crítica aclamar, o filme cresce por 3 semanas e fica meses em cartaz; se não, some rápido. Ajuda filmes de prestígio na temporada de prêmios.</small></div></div>
      <div className="fest-opts two">
        <button className="reshoot-opt" onClick={() => dispatch({ type: "TOGGLE_LIMITED" })}>
          <b>{on ? "↩️ Voltar ao lançamento amplo" : "🎟️ Lançar em circuito limitado"}</b>
          <small>{on ? "Estreia em milhares de salas de uma vez." : "Ideal para dramas, terror elevado e filmes com crítica forte."}</small>
        </button>
      </div>
    </div>
  );
}

/** Licenciamento: adiantamento agora, royalties sobre a bilheteria e campanha conjunta. */
function MerchCard({ p, dispatch }: { p: Production; dispatch: Dispatch<GameAction> }) {
  const m = p.merch;
  if (m) {
    return (
      <div className="fest-card done good">
        <div className="test-screen-head"><span>🧸</span><div><b>{m.partner}</b><small>{m.tier === "global" ? "Parceria global: brinquedos, games e lanches temáticos" : "Linha de produtos licenciados"}</small></div></div>
        <div className="test-screen-grid">
          <div><small>Adiantamento recebido</small><b>{fmt(m.advance)}</b></div>
          <div><small>Royalties</small><b>{`${(m.rate * 100).toFixed(1).replace(".0", "")}%${m.promo ? ` · estreia +${Math.round(m.promo * 100)}%` : ""}`}</b></div>
        </div>
        <small className="test-screen-note">Os royalties entram toda semana em cartaz, depois que a bilheteria cobrir o adiantamento.</small>
      </div>
    );
  }
  const offers = merchOffers(p);
  const appeal = offers[0].appeal;
  const label = appeal >= 1.2 ? "Altíssimo" : appeal >= 0.8 ? "Alto" : appeal >= 0.45 ? "Médio" : appeal >= 0.2 ? "Baixo" : "Quase nulo";
  return (
    <div className="fest-card">
      <div className="test-screen-head"><span>🧸</span><div><b>{`Licenciamento · apelo ${label}`}</b><small>Venda os direitos de produtos do filme. O parceiro paga um adiantamento agora e royalties sobre a bilheteria depois que ele se paga. Animação, super-herói e fantasia vendem muito; drama quase nada.</small></div></div>
      <div className="fest-opts two">
        {offers.map((o) => (
          <button key={o.tier} className="reshoot-opt" onClick={() => dispatch({ type: "MERCH_DEAL", tier: o.tier })}>
            <b>{o.tier === "global" ? "🌍 Parceria global" : "🏪 Linha regional"}</b>
            <span>{`+${fmt(o.advance)} agora · ${(o.rate * 100).toFixed(1).replace(".0", "")}%`}</span>
            <small>{o.tier === "global" ? `${o.partner}. Campanha conjunta: estreia +${Math.round(o.promo * 100)}%.` : "Camisetas, pôsteres e itens de colecionador."}</small>
          </button>
        ))}
        {offers.length < 2 && <div className="fest-locked"><small>🔒 Parceria global só para filmes com apelo de produto médio ou maior.</small></div>}
      </div>
    </div>
  );
}

/** Estreia mundial em festival: revela a crítica e gera buzz para a estreia e os prêmios. */
function FestivalCard({ st, p, dispatch }: { st: GameState; p: Production; dispatch: Dispatch<GameAction> }) {
  const f = p.festival;
  if (f) {
    const fest = FESTIVALS.find((x) => x.id === f.id);
    const pct = Math.round((f.buzz - 1) * 100);
    const tone = f.buzz >= 1.04 ? "good" : f.buzz < 0.98 ? "bad" : "";
    return (
      <div className={`fest-card done ${tone}`}>
        <div className="test-screen-head"><span>{fest?.icon || "🎞️"}</span><div><b>{f.prize ? `🏆 ${f.prize}` : f.name}</b><small>{f.reaction}</small></div></div>
        <div className="test-screen-grid">
          <div><small>Crítica do festival</small><b>{`${p.reviews?.critics ?? "—"}%`}</b></div>
          <div><small>Efeito na estreia</small><b>{pct === 0 ? "neutro" : `${pct > 0 ? "+" : ""}${pct}%`}</b></div>
        </div>
        {f.prize && <small className="test-screen-note">O prêmio pesa a favor do filme na temporada de premiações.</small>}
      </div>
    );
  }
  return (
    <div className="fest-card">
      <div className="test-screen-head"><span>🎞️</span><div><b>Estreia em festival</b><small>Faça a estreia mundial num grande festival antes do lançamento. A crítica é revelada na hora: ovação dá impulso à estreia e aos prêmios, mas uma vaia pesa contra. Só dá para ir a um.</small></div></div>
      <div className="fest-opts">
        {FESTIVALS.map((x) => (
          <button key={x.id} className="reshoot-opt" disabled={st.money < x.cost} onClick={() => dispatch({ type: "FESTIVAL_PREMIERE", festival: x.id })}>
            <b>{`${x.icon} ${x.name.replace(/^Festival (de |da |dos |do )?/, "")}`}</b>
            <span>{fmt(x.cost)}</span>
            <small>{x.blurb}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Refilmagens depois da sessão-teste: gastar mais para melhorar a recepção. */
function Reshoots({ st, p, dispatch }: { st: GameState; p: Production; dispatch: Dispatch<GameAction> }) {
  const rs = p.reshoot;
  if (rs) {
    const sign = (v: number) => (v >= 0 ? `+${v}` : `${v}`);
    if (!rs.done) return <div className="reshoot-done"><b>🎬 Refilmagens em andamento</b><small>{`${rs.weeks} semana(s) de set · +${fmt(rs.cost)} no orçamento`}</small></div>;
    return (
      <div className={`reshoot-done${rs.trouble ? " bad" : ""}`}>
        <b>{rs.trouble ? "🎬 Refilmagens conturbadas" : rs.kind === "grande" ? "🎬 Refilmagem grande concluída" : "🎬 Ajustes pontuais concluídos"}</b>
        <small>{`Plateia ${sign(rs.dAud)} · Crítica ${sign(rs.dCrit)} · +${fmt(rs.cost)} no orçamento · ${rs.weeks} semana(s) de set`}</small>
      </div>
    );
  }
  const opts = (["pontual", "grande"] as const).map((kind) => {
    const [lo, hi] = reshootWeeksRange(kind);
    return { kind, cost: reshootCost(p.producao, kind), weeks: `${lo}–${hi} semanas`, label: kind === "grande" ? "🎬 Refilmagem grande" : "✂️ Ajustes pontuais", note: kind === "grande" ? "Melhora bastante · risco de caos no set" : "Melhora um pouco · baixo risco" };
  });
  return (
    <div className="reshoot">
      <small>Não gostou da reação? Volte ao set antes da estreia. O filme sai de "pronto", volta para a filmagem e o custo entra no orçamento. Quanto pior a sessão, mais dá para melhorar.</small>
      <div className="reshoot-btns">
        {opts.map((o) => (
          <button key={o.kind} className="reshoot-opt" disabled={st.money < o.cost} onClick={() => dispatch({ type: "RESHOOT", kind: o.kind })}>
            <b>{o.label}</b>
            <span>{`+${fmt(o.cost)} · ${o.weeks}`}</span>
            <small>{o.note}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Sessão-teste: paga para ter uma faixa aproximada da recepção, sem quebrar o embargo. */
function TestScreening({ st, p, dispatch }: { st: GameState; p: Production; dispatch: Dispatch<GameAction> }) {
  const t = p.testScreening;
  if (t) {
    const mid = (t.audLo + t.audHi) / 2;
    const mood = mid >= 85 ? "A plateia aplaudiu de pé." : mid >= 70 ? "A plateia saiu satisfeita." : mid >= 55 ? "Reações divididas na saída da sala." : "Muita gente saiu antes do fim.";
    return (
      <div className="test-screen done">
        <div className="test-screen-head"><span>🎟️</span><div><b>Sessão-teste</b><small>{mood}</small></div></div>
        <div className="test-screen-grid">
          <div><small>Plateia</small><b>{`${t.audLo}–${t.audHi}%`}</b></div>
          <div><small>Críticos convidados</small><b>{`${t.critLo}–${t.critHi}%`}</b></div>
        </div>
        <small className="test-screen-note">Faixas aproximadas. A nota oficial da crítica só sai quando o embargo cair.</small>
        <Reshoots st={st} p={p} dispatch={dispatch} />
      </div>
    );
  }
  const cost = testScreeningCost(p.producao);
  return (
    <div className="test-screen">
      <div className="test-screen-head"><span>🎟️</span><div><b>Sessão-teste</b><small>Exiba o filme para uma plateia selecionada e alguns críticos de confiança. Você recebe uma faixa aproximada da recepção — útil para decidir data e marketing.</small></div></div>
      <button className="ghost" disabled={st.money < cost} onClick={() => dispatch({ type: "TEST_SCREENING" })}>{`Fazer sessão-teste · ${fmt(cost)}`}</button>
    </div>
  );
}

/** Termômetro da franquia: o que esperar do próximo capítulo. */
function FranchiseMeter({ st, p }: { st: GameState; p: Production }) {
  const pred = p.reviews ? { critics: p.reviews.critics, audience: p.reviews.audience } : (p.writer || p.dir || p.cast.length ? predictFilm(st, p) : null);
  const a = franchiseAnchor(st, p, 0, pred);
  if (!a.prevOpening) return null;
  const lovePct = Math.round(a.love * 100);
  const capRatio = a.cap / a.prevOpening;
  const tone = capRatio >= 1.15 ? "up" : capRatio >= 0.95 ? "flat" : "down";
  const mktRatio = a.mPrev > 0 ? a.mNew / a.mPrev : 1;
  return (
    <section className={`fr-meter ${tone}`}>
      <div className="fr-head">
        <span className="section-kicker">TERMÔMETRO DA FRANQUIA</span>
        <h3>{`🧩 ${p.franchise === "Nova franquia" ? p.customFranchise : p.franchise} · capítulo ${a.chapter}`}</h3>
        <p>O público mede cada capítulo pelo anterior. O teto realista de estreia depende de quanto os fãs gostaram do último filme, da qualidade do novo, do marketing e do desgaste da série.</p>
      </div>
      <div className="fr-grid">
        <div><small>Filme anterior</small><b>{a.prevTitle}</b><span>{`estreia ${fmt(a.prevOpening)} · total ${fmt(a.prevGlobal)}`}</span></div>
        <div><small>Carinho dos fãs</small><b>{lovePct >= 70 ? "💖 Muito alto" : lovePct >= 40 ? "🙂 Bom" : lovePct > 0 ? "😐 Morno" : "🥶 Frio"}</b><span className="fr-bar"><i style={{ width: Math.max(4, lovePct) + "%" }} /></span></div>
        <div><small>Desgaste da série</small><b>{a.fatigue >= 1 ? "Nenhum ainda" : a.fatigue >= 0.95 ? "Leve" : a.fatigue >= 0.88 ? "Moderado" : "Alto"}</b><span>{a.chapter >= 4 ? "Filmes longos de franquia cansam o público." : "A série ainda tem novidade."}</span></div>
        <div><small>Marketing vs. anterior</small><b>{a.mPrev > 0 ? `${Math.round(mktRatio * 100)}%` : "—"}</b><span>{mktRatio < 0.8 ? "Campanha menor: o teto cai." : mktRatio > 1.2 ? "Campanha maior: o teto sobe um pouco." : "Campanha parecida."}</span></div>
        <div className="cap"><small>Teto realista de estreia (EUA)</small><b>{`até ~${fmt(a.cap)}`}</b><span>{`${capRatio >= 1 ? "+" : ""}${Math.round((capRatio - 1) * 100)}% vs. a estreia anterior${pred ? "" : " · monte a equipe para refinar"}`}</span></div>
      </div>
    </section>
  );
}

type FranchiseCard = { name: string; films: number; inProgress: number; gross: number; lastTitle: string; genreId: string; lastYear: number };

function playerFranchises(st: GameState, currentId?: string): FranchiseCard[] {
  const map = new Map<string, FranchiseCard>();
  const valid = (x?: string) => !!x && x !== "Sem franquia" && x !== "Nova franquia";
  const at = (name: string) => {
    let c = map.get(name);
    if (!c) { c = { name, films: 0, inProgress: 0, gross: 0, lastTitle: "", genreId: "", lastYear: 0 }; map.set(name, c); }
    return c;
  };
  const released = [...st.history, ...st.activeReleases] as any[];
  released.forEach((f) => {
    if (!valid(f.franchise)) return;
    const c = at(f.franchise);
    c.films++;
    c.gross += Number(f.theatricalGlobal || f.theatrical || 0);
    const y = Number(f.releaseYear || f.ano || 0);
    if (y >= c.lastYear) { c.lastYear = y; c.lastTitle = filmTitle(f); c.genreId = f.genreId || c.genreId; }
  });
  ([...st.scheduledReleases, ...st.productions] as any[]).forEach((f) => {
    if (!valid(f.franchise) || f.id === currentId) return;
    const c = at(f.franchise);
    c.inProgress++;
    if (!c.genreId) c.genreId = f.genreId || f.genre || "";
  });
  return [...map.values()].sort((x, y) => y.gross - x.gross || y.films - x.films);
}

/** Escolha da franquia: abas simples e uma lista compacta (com busca) só do modo escolhido. */
function FranchisePicker({ st, p, dispatch }: { st: GameState; p: Production; dispatch: Dispatch<GameAction> }) {
  const list = playerFranchises(st, p.id);
  const set = (value: string) => dispatch({ type: "SET_PROD_FRANCHISE", value });
  const isNew = p.franchise === "Nova franquia";
  const isNone = !p.franchise || p.franchise === "Sem franquia";
  // Filmes seus lançados como história original, que podem ganhar sequência.
  const originals = ([...st.history, ...st.activeReleases] as any[])
    .filter((f) => !f.franchise || f.franchise === "Sem franquia")
    .filter((f, i, arr) => arr.findIndex((x) => x.id === f.id) === i)
    .sort((a, b) => Number(b.theatricalGlobal || b.theatrical || 0) - Number(a.theatricalGlobal || a.theatrical || 0));
  type Mode = "none" | "fr" | "new" | "orig" | "team";
  const [mode, setMode] = useState<Mode>("none");
  const [reunionOf, setReunionOf] = useState<string | null>(null);
  const derived: Mode = mode === "team" ? "team" : isNew ? "new" : p.sequelOfId ? "orig" : isNone ? "none" : "fr";
  const [q, setQ] = useState("");
  const shown: Mode = derived !== "none" ? derived : mode;
  const pick = (m: Mode) => {
    setMode(m); setQ("");
    if (m === "none") set("Sem franquia");
    else if (m === "new") { if (p.crossover?.length) dispatch({ type: "SET_PROD_CROSSOVER", names: [] }); set("Nova franquia"); }
    else if (m === "team") { if (derived !== "none") set("Sem franquia"); }
    else if (derived !== "none" && derived !== m) set("Sem franquia");
  };
  const qn = q.trim().toLowerCase();
  const reunions = myFranchises(st).filter((f) => f.films.length >= 2);
  const frList = list.filter((f) => !qn || f.name.toLowerCase().includes(qn) || f.lastTitle.toLowerCase().includes(qn));
  const origList = originals.filter((f) => !qn || filmTitle(f).toLowerCase().includes(qn));
  const tabs: [Mode, string, string, number | null][] = [
    ["none", "🎬", "Original", null],
    ["fr", "🧩", "Sequência", list.length],
    ["new", "＋", "Nova", null],
    ["orig", "↪", "Continuar", originals.length],
    ["team", "🤝", "Reunião", reunions.length],
  ];
  const selected = shown === "fr" ? list.find((f) => f.name === p.franchise) : null;
  return (
    <div className="frp frp2">
      <div className="frp-head"><label>Franquia</label><small>{selected ? `Capítulo ${selected.films + selected.inProgress + 1} de "${selected.name}"` : shown === "orig" && p.sequelOfId ? `Capítulo 2 de "${p.franchise}"` : ""}</small></div>
      <div className="frp-tabs" role="tablist">
        {tabs.map(([m, ico, label, n]) => (
          <button key={m} type="button" role="tab" aria-selected={shown === m} className={shown === m ? "on" : ""} disabled={n === 0} onClick={() => pick(m)}>
            <span>{ico}</span><b>{label}</b>{n ? <em>{n}</em> : null}
          </button>
        ))}
      </div>
      {shown === "none" && <p className="frp-note">História nova, sem ligação com outros filmes. Se fizer sucesso, pode virar franquia depois.</p>}
      {shown === "new" && (
        <div className="frp-newbox">
          <input type="text" autoFocus value={p.customFranchise || ""} onChange={(e) => dispatch({ type: "SET_PROD_CUSTOM_FRANCHISE", value: e.target.value })} placeholder="Nome da nova franquia" />
          <small>Este filme abre a série como capítulo 1.</small>
        </div>
      )}
      {shown === "team" && (
        <div className="frp-newbox">
          <small>🤝 Reúna os protagonistas de todos os filmes de uma franquia sua num grande filme-evento. O roteirista e o diretor mais bem avaliados da série assumem o comando.</small>
          <div className="frp-list" role="group">
            {reunions.map((f) => {
              const g = f.genreId ? genreById(f.genreId) : null;
              return (
                <button key={f.name} type="button" className="frp-row" disabled={f.reunionBusy} onClick={() => setReunionOf(f.name)}>
                  <span className="frp-ico">{g?.icone || "🧩"}</span>
                  <span className="frp-txt"><b>{f.name}</b><small>{[`${f.films.length} filmes`, f.gross > 0 ? fmt(f.gross) : "", f.reunionBusy ? "reunião em produção" : ""].filter(Boolean).join(" · ")}</small></span>
                  <em className="frp-cap">{f.reunionBusy ? "—" : "Reunir →"}</em>
                </button>
              );
            })}
          </div>
          {reunionOf && <ReunionModal st={st} franchise={reunionOf} dispatch={dispatch} onClose={() => setReunionOf(null)} replaceId={p.id} />}
        </div>
      )}
      {(shown === "fr" || shown === "orig") && (
        <>
          {(shown === "fr" ? list.length : originals.length) > 5 && (
            <input className="frp-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={shown === "fr" ? "Buscar franquia…" : "Buscar filme…"} />
          )}
          <div className="frp-list" role="radiogroup">
            {shown === "fr" && frList.map((f) => {
              const on = p.franchise === f.name;
              const g = f.genreId ? genreById(f.genreId) : null;
              return (
                <button key={f.name} type="button" role="radio" aria-checked={on} className={"frp-row" + (on ? " on" : "")} onClick={() => set(f.name)}>
                  <span className="frp-ico">{g?.icone || "🧩"}</span>
                  <span className="frp-txt"><b>{f.name}</b><small>{[`${f.films} ${f.films === 1 ? "filme" : "filmes"}`, f.gross > 0 ? fmt(f.gross) : "", f.inProgress ? `${f.inProgress} em produção` : ""].filter(Boolean).join(" · ")}</small></span>
                  <em className="frp-cap">{`Cap. ${f.films + f.inProgress + 1}`}</em>
                </button>
              );
            })}
            {shown === "orig" && origList.map((f) => {
              const on = p.sequelOfId === f.id;
              const g = f.genreId ? genreById(f.genreId) : null;
              const gross = Number(f.theatricalGlobal || f.theatrical || 0);
              return (
                <button key={f.id} type="button" role="radio" aria-checked={on} className={"frp-row" + (on ? " on" : "")} onClick={() => dispatch({ type: "SET_PROD_SEQUEL_OF", id: f.id })}>
                  <span className="frp-ico">{g?.icone || "🎬"}</span>
                  <span className="frp-txt"><b>{filmTitle(f)}</b><small>{[gross > 0 ? fmt(gross) : "", f.cinemaScore ? `${CROWD_NAME} ${f.cinemaScore}` : "", on ? `vira "${p.franchise}"` : ""].filter(Boolean).join(" · ")}</small></span>
                  <em className="frp-cap">Cap. 2</em>
                </button>
              );
            })}
            {(shown === "fr" ? frList : origList).length === 0 && <p className="frp-note">Nada encontrado.</p>}
          </div>
        </>
      )}
    </div>
  );
}

const STEPS: { label: string; stages: Production["stage"][] }[] = [
  { label: "Conceito", stages: ["setup"] },
  { label: "Roteiro", stages: ["writer", "writing"] },
  { label: "Direção", stages: ["director"] },
  { label: "Elenco", stages: ["cast"] },
  { label: "Filmagem", stages: ["filming"] },
  { label: "Estreia", stages: ["ready", "scheduled"] },
];

function ProdStepper({ p }: { p: Production }) {
  const current = Math.max(0, STEPS.findIndex((s) => s.stages.includes(p.stage)));
  return (
    <ol className="prod-stepper">
      {STEPS.map((s, i) => (
        <li key={s.label} className={i < current ? "done" : i === current ? "now" : ""}>
          <span>{i < current ? "✓" : i + 1}</span>
          <b>{s.label}</b>
        </li>
      ))}
    </ol>
  );
}

export function ProductionScreen({ st, dispatch, p }: { st: GameState; dispatch: Dispatch<GameAction>; p: Production }) {
  const genre = p.genre ? genreById(p.genre) : null;
  let body = null;
  if (p.stage === "setup") {
    body = (
      <>
        <label>Nome do filme</label>
        <div className="nf-title-row">
          <input type="text" value={p.title} onChange={(e) => dispatch({ type: "SET_PROD_TEXT", field: "title", value: e.target.value })} placeholder="Ex.: O Último Horizonte" />
          <button type="button" className="ghost nf-dice" title="Sugerir um título" onClick={() => dispatch({ type: "SET_PROD_TEXT", field: "title", value: pickGenreTitle(p.genre || "drama", Math.random, (t) => t === p.title) })}>🎲 Sugerir</button>
        </div>
        <small className="nf-tip">Dica: use “:” ou “-” para ter subtítulo no pôster (ex.: “Égide: O Juramento”).</small>
        <div className="grid">
          <div>
            <label>Duração (minutos)</label>
            <input
              className="mobile-number-input"
              type="number"
              inputMode="numeric"
              pattern="[0-9]*"
              min={40}
              max={300}
              step={1}
              enterKeyHint="done"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              value={p.duration}
              onKeyDown={(e) => {
                if (e.ctrlKey || e.metaKey || e.altKey) return;
                if (["Backspace", "Delete", "Tab", "Enter", "ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
                if (!/^[0-9]$/.test(e.key)) e.preventDefault();
              }}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "").slice(0, 3);
                dispatch({ type: "SET_PROD_TEXT", field: "duration", value: digits });
              }}
              onBlur={() => {
                const n = Number(p.duration);
                const safe = Number.isFinite(n) ? Math.max(40, Math.min(300, n || 40)) : 120;
                dispatch({ type: "SET_PROD_TEXT", field: "duration", value: String(safe) });
              }}
              placeholder="120"
              aria-label="Duração do filme em minutos"
            />
            <small style={{ color: "var(--sub)" }}>40 a 300 minutos · será exibido como {durationLabel(p.duration || "120")}</small>
          </div>
          <div>
            <label>Classificação indicativa</label>
            <div className="opts">
              {RATINGS.map((x) => (
                <Opt key={x} sel={p.rating === x} onClick={() => dispatch({ type: "SET_PROD_TEXT", field: "rating", value: x })}>
                  {x}
                </Opt>
              ))}
            </div>
          </div>
        </div>
        <FranchisePicker st={st} p={p} dispatch={dispatch} />
        <button className="launch" disabled={!p.title.trim() || !p.tipoFilme || !p.genre || !p.roteiroEstilo || !/^\d+$/.test(p.duration) || Number(p.duration) < 40 || Number(p.duration) > 300 || (p.franchise === "Nova franquia" && !p.customFranchise.trim())} onClick={() => dispatch({ type: "FINISH_SETUP" })}>
          Continuar para escolher o roteirista
        </button>
      </>
    );
  } else if (p.stage === "writer") {
    body = (
      <>
        <TeamBoard st={st} dispatch={dispatch} p={p} />
        <SuggestionStrip st={st} dispatch={dispatch} p={p} role="roteiristas" title="✍️ Escolha quem vai escrever o roteiro" />
        <p className="footnote">Direção e elenco liberam quando o roteiro ficar pronto (4 semanas). O roteiro avança sozinho conforme você avança as semanas.</p>
      </>
    );
  } else if (p.stage === "writing" && p.writer) {
    const writer = getPerson(st, "roteiristas", p.writer.id);
    body = (
      <>
        <TeamBoard st={st} dispatch={dispatch} p={p} />
        <div className="tierbox">
          ✍️ Roteiro em produção por <b>{writer?.nome}</b>.
          <div className="progressbg">
            <div className="progressfg" style={{ width: Math.min(100, ((p.weekInStage || 0) / 4) * 100) + "%" }} />
          </div>
          <div style={{ fontSize: ".72rem", color: "var(--sub)", marginTop: 4 }}>
            Semana {p.weekInStage || 0} de 4 — {weeksLeftLabel(st, p)}
          </div>
        </div>
      </>
    );
  } else if (p.stage === "director") {
    body = (
      <>
        <TeamBoard st={st} dispatch={dispatch} p={p} />
        <SuggestionStrip st={st} dispatch={dispatch} p={p} role="diretores" title="🎬 Escolha quem vai dirigir" />
      </>
    );
  } else if (p.stage === "cast") body = <CastStage st={st} dispatch={dispatch} p={p} />;
  else if (p.stage === "filming") {
    body = (
      <div className="tierbox">
        {p.reshoot && !p.reshoot.done ? `🎬 ${p.reshoot.kind === "grande" ? "Refilmagens" : "Ajustes pontuais"} em andamento (+${fmt(p.reshoot.cost)} no orçamento).` : "🎥 Filmagem em andamento."}
        <div className="progressbg">
          <div className="progressfg" style={{ width: Math.min(100, ((p.weekInStage || 0) / filmingWeeksOf(p)) * 100) + "%" }} />
        </div>
        <div style={{ fontSize: ".72rem", color: "var(--sub)", marginTop: 4 }}>
          Semana {p.weekInStage || 0} de {filmingWeeksOf(p)} — {weeksLeftLabel(st, p)}
        </div>
      </div>
    );
  } else if (p.stage === "ready") body = <ReadyStage st={st} dispatch={dispatch} p={p} />;
  if (p.sequel && ["writer", "writing", "director"].includes(p.stage)) {
    body = (
      <>
        {body}
        <div className="sequel-banner" style={{ marginTop: 16 }}>🎬 <b>Sequência</b> — o elenco que voltou já está garantido. Quer reforçar? Clique em uma vaga do quadro acima; você ainda pode mexer na etapa de elenco, antes da filmagem.</div>
      </>
    );
  }

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <button className="ghost" onClick={() => dispatch({ type: "CLOSE_PRODUCTION_MANAGE" })}>
          ← Voltar à lista
        </button>
        <button
          className="ghost"
          onClick={() =>
            dispatch({ type: "ASK_CONFIRM", msg: "Cancelar esta produção? O progresso será perdido.", action: { type: "CANCEL_PROD" } })
          }
        >
          Cancelar Produção
        </button>
      </div>
      <h2 className="prod-film-title">{filmTitle(p)}</h2>
      <p className="prod-film-kicker">
        {genre ? `${genre.icone} ${genre.nome} · ` : ""}{p.modo === "streaming" ? "📺 Streaming" : "🎬 Cinema"}
        {p.scriptQuality != null ? ` · 📜 Roteiro comprado (qualidade ${p.scriptQuality})` : ""}
      </p>
      {!p.acquiredReady && <ProdStepper p={p} />}
      {!p.acquiredReady && productionCostFactor(st, p) < 1 && (
        <div className="genre-cost-note">
          <span>{["terror", "horror", "slasher"].includes(String(p.genre)) ? "🩸" : "💰"}</span>
          <span>
            <b>{`Gênero barato: cachês a ${Math.max(1, Math.round(productionCostFactor(st, p) * 100))}% do preço normal`}</b>
            <small>{productionChapter(st, p) > 1 ? `Capítulo ${productionChapter(st, p)} da franquia. O elenco fica mais caro a cada sequência.` : "Filme original: diretor, roteiro e elenco saem por menos de US$ 1M. Nas sequências, os cachês sobem."}</small>
          </span>
        </div>
      )}
      {!p.acquiredReady && p.stage !== "setup" && <FranchiseMeter st={st} p={p} />}
      {body}
    </div>
  );
}

function prodStageInfo(p: Production) {
  if (p.stage === "setup") return { label: "📝 Definindo o conceito", pct: null as number | null };
  if (p.stage === "writer") return { label: "✍️ Aguardando escolha de roteirista", pct: null as number | null };
  if (p.stage === "writing") return { label: "✍️ Roteiro em andamento — semana " + (p.weekInStage || 0) + "/4", pct: Math.min(100, ((p.weekInStage || 0) / 4) * 100) };
  if (p.stage === "director") return { label: "🎬 Aguardando escolha de diretor(a)", pct: null };
  if (p.stage === "cast") return { label: "🌟 Montando elenco (" + p.cast.length + "/10)", pct: null };
  if (p.stage === "filming") return { label: (p.reshoot && !p.reshoot.done ? "🎬 Refilmagens — semana " : "🎥 Filmagem em andamento — semana ") + (p.weekInStage || 0) + "/" + filmingWeeksOf(p), pct: Math.min(100, ((p.weekInStage || 0) / filmingWeeksOf(p)) * 100) };
  if (p.stage === "scheduled") return { label: "📅 Lançamento agendado", pct: null };
  return { label: "✅ Pronto para lançar!", pct: null };
}

/**
 * Semanas até o lançamento. Agendados: conta exata. Sem data: estimativa de
 * quanto falta para o filme ficar pronto (roteiro 4 sem. + filmagem 6 sem.).
 */
function releaseEta(st: GameState, p: Production): { weeks: number; exact: boolean } {
  if (p.stage === "scheduled") return { weeks: Math.max(0, weeksUntilRelease(st, p.releaseYear, p.releaseWeek)), exact: true };
  const w = p.weekInStage || 0;
  if (p.stage === "ready") return { weeks: 0, exact: false };
  if (p.stage === "filming") return { weeks: Math.max(0, filmingWeeksOf(p) - w), exact: false };
  if (p.stage === "cast" || p.stage === "director") return { weeks: 6, exact: false };
  if (p.stage === "writing") return { weeks: Math.max(0, 4 - w) + 6, exact: false };
  return { weeks: 10, exact: false };
}

/** Ordem: agendados (o mais próximo primeiro), prontos sem data, depois os mais adiantados. */
function releaseOrder(st: GameState, p: Production) {
  const eta = releaseEta(st, p);
  if (p.stage === "scheduled") return eta.weeks;
  if (p.stage === "ready") return 1000;
  return 2000 + eta.weeks;
}

const NEXT_LABEL: Record<string, string> = {
  setup: "📝 Concluir conceito", writer: "✍️ Escolher roteirista", director: "🎬 Escolher direção", cast: "🌟 Montar elenco",
  writing: "Acompanhar", filming: "Acompanhar",
};

export function ProductionsListScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const items: Production[] = [...st.productions, ...st.scheduledReleases]
    .sort((a, b) => releaseOrder(st, a) - releaseOrder(st, b));
  const pg = usePaged(items, 6, "", false);
  if (!items.length) return null;
  return (
    <div className="card">
      <h3>🎬 Filmes em Produção ({items.length})</h3>
      <p className="footnote" style={{ marginTop: -4 }}>Ordenados pelo lançamento: agendados mais próximos primeiro, depois os prontos sem data e os que ainda estão sendo feitos.</p>
      <div className="prodlist">
        {pg.slice.map((p) => {
          const genre = p.genre ? genreById(p.genre) : null;
          const info = prodStageInfo(p);
          const ready = p.stage === "ready";
          const scheduled = p.stage === "scheduled";
          const left = weeksLeftLabel(st, p);
          const eta = releaseEta(st, p);
          const etaTone = scheduled ? (eta.weeks <= 2 ? "soon" : "sched") : ready ? "ready" : "prod";
          return (
            <div key={p.id} className={"prodcard clickable" + (NEEDS_ACTION.includes(p.stage) ? " act" : "")} onClick={() => dispatch({ type: "VIEW_FILM", id: p.id })}>
              <div className={`prod-eta ${etaTone}`}>
                <b>{scheduled ? (eta.weeks <= 0 ? "Esta semana" : eta.weeks === 1 ? "1 semana" : `${eta.weeks} semanas`) : ready ? "Sem data" : `~${eta.weeks} semanas`}</b>
                <span>{scheduled ? "para a estreia" : ready ? "escolha a estreia" : "até ficar pronto"}</span>
              </div>
              <div className="pctop">
                <div className="prodcard-title">{filmTitle(p)}</div>
                <button
                  className="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (scheduled) dispatch({ type: "VIEW_FILM", id: p.id });
                    else dispatch({ type: "MANAGE_PRODUCTION", id: p.id });
                  }}
                >
                  {scheduled ? "Ver ficha" : ready ? "🚀 Definir estreia" : NEXT_LABEL[p.stage] || "Acompanhar"}
                </button>
              </div>
              <div style={{ color: "var(--sub)", fontSize: ".74rem", marginTop: 2 }}>
                {genre ? `${genre.icone} ${genre.nome} · ` : ""}{p.modo === "streaming" ? "📺 Streaming" : "🎬 Cinema"}
              </div>
              <div className={"pcstage" + (ready ? " needsaction" : "")}>{info.label}</div>
              {scheduled && (
                <div className="weeks-left">
                  📅 {gameDateLabel(p.releaseYear, p.releaseWeek)} · {left}
                </div>
              )}
              <div className="prod-budget">💰 Orçamento final: <b>{fmt(filmBudgetTotal(p) + marketingTotal(p))}</b></div>
              {!scheduled && left && <div className="weeks-left">{left}</div>}
              {info.pct !== null && (
                <div className="progressbg">
                  <div className="progressfg" style={{ width: info.pct + "%" }} />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <Pager page={pg.page} pages={pg.pages} onPage={pg.setPage} />
    </div>
  );
}

/** Tipo de filme (categoria ampla) a partir do gênero escolhido. */
const TYPE_OF_GENRE: Record<string, string> = {
  acao: "acao", super: "acao", aventura: "acao", ficcao: "acao", monstro: "acao", western: "acao", crime: "acao", thriller: "acao", fantasia: "acao",
  comedia: "comedia", holiday: "comedia", romance: "romance", musical: "romance", animacao: "animacao",
  terror: "terror", horror: "terror", slasher: "terror", suspense: "terror", documentario: "documentario",
};
const typeOfGenre = (g: string) => TYPE_OF_GENRE[g] || "drama";

const STYLE_HINT: Record<string, string> = {
  "rags-to-riches": "Da pobreza à glória",
  "riches-to-rags": "A queda de quem tinha tudo",
  "man-in-a-hole": "Cai no buraco e dá a volta por cima",
  icarus: "Sobe alto demais e despenca",
  cinderela: "Sonho, tropeço e final feliz",
  oedipus: "Tragédia sem saída",
};

/** Melhor aposta agora: gênero em alta (de preferência na temporada) + estilo mais em alta. */
function ideaOfTheMoment(st: GameState) {
  const ranked = G.slice().sort((a, b) => {
    const sa = (st.genreTrends[a.id] || 0) + (isInSeason(a.id, st.week, st.ano) ? 12 : 0);
    const sb = (st.genreTrends[b.id] || 0) + (isInSeason(b.id, st.week, st.ano) ? 12 : 0);
    return sb - sa;
  });
  const genre = ranked[0];
  const style = STORY_STYLES.slice().sort((a, b) => b.tendencia - a.tendencia)[0];
  return { genre, style, season: isInSeason(genre.id, st.week, st.ano), trend: st.genreTrends[genre.id] || 0 };
}

export function NoProductionScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const np = st.newProd;
  const idea = ideaOfTheMoment(st);
  const pickGenre = (id: string) => {
    dispatch({ type: "SET_NEWPROD_GENRE", genre: id });
    dispatch({ type: "SET_NEWPROD_FIELD", field: "tipoFilme", value: typeOfGenre(id) });
  };
  const useIdea = () => {
    pickGenre(idea.genre.id);
    dispatch({ type: "SET_NEWPROD_FIELD", field: "roteiroEstilo", value: idea.style.id });
    dispatch({ type: "START_PROD" });
  };
  const g = np.genre ? genreById(np.genre) : null;
  const style = STORY_STYLES.find((x) => x.id === np.roteiroEstilo);
  const ready = !!np.genre && !!np.roteiroEstilo;
  const step = !np.genre ? 2 : !np.roteiroEstilo ? 3 : 4;
  return (
    <div className="card nf">
      <div className="nf-head">
        <div>
          <span className="gs-kicker">Novo filme</span>
          <h3>Do conceito à estreia</h3>
        </div>
        <ol className="nf-steps">
          {["Formato", "Gênero", "Roteiro"].map((l, i) => (
            <li key={l} className={i + 1 < step ? "done" : i + 1 === step ? "now" : ""}><span>{i + 1 < step ? "✓" : i + 1}</span>{l}</li>
          ))}
        </ol>
      </div>

      <button type="button" className="nf-idea" onClick={useIdea}>
        <span className="nf-idea-ico">{idea.genre.icone}</span>
        <span className="nf-idea-copy">
          <small>⚡ Ideia do momento · 1 toque</small>
          <b>{idea.genre.nome} · {idea.style.nome}</b>
          <em>{idea.season ? "Na temporada do gênero" : `Tendência ${idea.trend.toFixed(0)}%`} · roteiro com {idea.style.tendencia}% de apelo</em>
        </span>
        <span className="nf-idea-go">Começar →</span>
      </button>

      <div className="nf-sec">
        <div className="nf-sec-h"><span className="nf-n">1</span><b>Onde estreia?</b></div>
        <div className="nf-mode">
          <button className={np.modo === "cinema" ? "on" : ""} onClick={() => dispatch({ type: "SET_NEWPROD_MODE", modo: "cinema" })}>
            <span>🎬</span><b>Cinema</b><small>Bilheteria, recordes e janela de streaming depois</small>
          </button>
          <button className={np.modo === "streaming" ? "on" : ""} onClick={() => dispatch({ type: "SET_NEWPROD_MODE", modo: "streaming" })}>
            <span>📺</span><b>Direto no streaming</b><small>Royalties semanais por visualização, sem risco de fracasso</small>
          </button>
        </div>
      </div>

      <div className="nf-sec">
        <div className="nf-sec-h"><span className="nf-n">2</span><b>Gênero</b><small>do mais em alta ao menos</small></div>
        <div className="genre-grid nf-genres">
          {G.slice().sort((a, b) => (st.genreTrends[b.id] || 0) - (st.genreTrends[a.id] || 0)).map((x) => {
            const trend = st.genreTrends[x.id] || 0;
            const inSeason = isInSeason(x.id, st.week, st.ano);
            return (
              <button type="button" key={x.id} className={"genre-card" + (np.genre === x.id ? " sel" : "")} onClick={() => pickGenre(x.id)}>
                <span className="genre-card-icon">{x.icone}</span>
                <span className="genre-card-name">{x.nome}</span>
                <span className="gs-progress"><i style={{ width: trend + "%" }} /></span>
                <span className="genre-card-foot"><b>{trend.toFixed(0)}%</b>{inSeason ? <em>temporada</em> : trend >= 95 ? <em>em alta</em> : null}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className={"nf-sec" + (np.genre ? "" : " dim")}>
        <div className="nf-sec-h"><span className="nf-n">3</span><b>Arco do roteiro</b><small>quanto mais em alta, mais o público gosta</small></div>
        <div className="nf-styles">
          {STORY_STYLES.slice().sort((a, b) => b.tendencia - a.tendencia).map((x) => (
            <button type="button" key={x.id} className={"nf-style" + (np.roteiroEstilo === x.id ? " sel" : "")} onClick={() => dispatch({ type: "SET_NEWPROD_FIELD", field: "roteiroEstilo", value: x.id })}>
              <b>{x.nome}</b>
              <small>{STYLE_HINT[x.id] || ""}</small>
              <span className="gs-progress"><i style={{ width: x.tendencia + "%" }} /></span>
              <em>{x.tendencia}%</em>
            </button>
          ))}
        </div>
      </div>

      <div className="nf-bar">
        <div className="nf-bar-sum">
          <span>{np.modo === "streaming" ? "📺" : "🎬"}</span>
          <span>{g ? `${g.icone} ${g.nome}` : "Escolha o gênero"}</span>
          {style && <span>✍️ {style.nome}</span>}
        </div>
        <button className="launch" disabled={!ready} onClick={() => { if (!np.tipoFilme && np.genre) dispatch({ type: "SET_NEWPROD_FIELD", field: "tipoFilme", value: typeOfGenre(np.genre) }); dispatch({ type: "START_PROD" }); }}>
          {ready ? "Iniciar pré-produção →" : step === 2 ? "Escolha um gênero" : "Escolha o arco do roteiro"}
        </button>
      </div>

      <div className="nf-alt">
        <button type="button" className="prod-shortcut" onClick={() => dispatch({ type: "SET_VIEW", view: "scripts" })}>
          <span>📜</span>
          <span><b>Comprar um roteiro pronto</b><small>{(st.scriptMarket || []).length} à venda · pula as 4 semanas de escrita</small></span>
          <span>→</span>
        </button>
        <button type="button" className="prod-shortcut" onClick={() => { dispatch({ type: "SET_STUDIO_TAB", tab: "leiloes" }); dispatch({ type: "SET_VIEW", view: "studios" }); }}>
          <span>🎟️</span>
          <span><b>Filme pronto em leilão</b><small>{(st.auctions || []).length} à venda · só distribuir</small></span>
          <span>→</span>
        </button>
      </div>
    </div>
  );
}

/** Seus filmes lançados: nos cinemas em destaque; VOD, Blu-ray e streaming numa divisão à parte. */
export function ActiveReleasesBox({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const inCinema = st.activeReleases.filter((r) => r.stage === "cinema");
  const after = st.activeReleases.filter((r) => r.stage !== "cinema");
  const [tab, setTab] = useState<"cinema" | "after">("cinema");
  const current = tab === "cinema" || !after.length ? (inCinema.length ? "cinema" : "after") : "after";
  const list = current === "cinema" ? inCinema : after;
  const pg = usePaged(list, 5, current, false);
  if (!st.activeReleases.length) return null;
  const stageLabel = (r: any) => r.stage === "cinema" ? `🎬 ${r.weeklyUS.length}º de ${r.cinemaWeeksTotal} fins de semana`
    : r.stage === "vod" ? "💳 VOD" : r.stage === "bluray" ? "📀 Blu-ray / DVD" : r.stage === "negotiate" ? "🤝 Negociando streaming" : `📺 ${r.currentDeal?.platform || "Streaming"}`;
  return (
    <section className="card rel-box">
      <div className="rel-box-head">
        <h3>🎞️ Seus lançamentos</h3>
        <div className="rel-tabs" role="tablist">
          <button className={current === "cinema" ? "on" : ""} disabled={!inCinema.length} onClick={() => setTab("cinema")}>{`🎬 Nos cinemas · ${inCinema.length}`}</button>
          <button className={current === "after" ? "on" : ""} disabled={!after.length} onClick={() => setTab("after")}>{`📀 Pós-cinema · ${after.length}`}</button>
        </div>
      </div>
      <div className="rel-list">
        {pg.slice.map((r) => (
          <button key={r.id} className={"rel-row " + r.stage} onClick={() => dispatch({ type: "VIEW_FILM", id: r.id })}>
            <span className="rel-copy"><b>{r.titulo}</b><small>{stageLabel(r)}</small></span>
            <span className="rel-gross"><small>Global</small><b>{fmt(r.theatricalGlobal)}</b></span>
          </button>
        ))}
      </div>
      <Pager page={pg.page} pages={pg.pages} onPage={pg.setPage} />
    </section>
  );
}

const NEEDS_ACTION = ["setup", "writer", "director", "cast", "ready"];

export function MovieScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const managed = st.productions.find((x) => x.id === st.managingProduction);
  const inProd = st.productions.length + st.scheduledReleases.length;
  const pending = st.productions.filter((p) => NEEDS_ACTION.includes(p.stage)).length;
  const [tab, setTab] = useState<"new" | "prod" | "rel">(pending > 0 ? "prod" : "new");
  if (managed) {
    return (
      <ProductionScreen st={st} dispatch={dispatch} p={managed} />
    );
  }
  const cur = tab === "prod" && !inProd ? "new" : tab === "rel" && !st.activeReleases.length ? "new" : tab;
  return (
    <div className="screen">
      <PageHead kicker="Estúdio" icon="🎬" title="Produzir" desc="Crie filmes, acompanhe a linha de produção e lance seus projetos prontos.">
        <div className="head-stat"><span>Em produção</span><b>{st.productions.length}</b></div>
        <div className="head-stat"><span>Agendados</span><b>{st.scheduledReleases.length}</b></div>
      </PageHead>
      <div className="nf-tabs" role="tablist">
        <button className={cur === "new" ? "on" : ""} onClick={() => setTab("new")}>✨ Novo filme</button>
        <button className={cur === "prod" ? "on" : ""} disabled={!inProd} onClick={() => setTab("prod")}>
          🎬 Em produção <i>{inProd}</i>{pending > 0 && <em title="Precisam da sua decisão">{pending}</em>}
        </button>
        <button className={cur === "rel" ? "on" : ""} disabled={!st.activeReleases.length} onClick={() => setTab("rel")}>🎞️ Lançados <i>{st.activeReleases.length}</i></button>
      </div>
      {cur === "new" && <NoProductionScreen st={st} dispatch={dispatch} />}
      {cur === "prod" && <ProductionsListScreen st={st} dispatch={dispatch} />}
      {cur === "rel" && <ActiveReleasesBox st={st} dispatch={dispatch} />}
    </div>
  );
}
