import type { Dispatch } from "react";
import { CROWD_NAME, FILM_TYPES, G, MARKETING_OPTIONS, RATINGS, STORY_STYLES, TIERS } from "@/game/constants";
import { PLATFORMS } from "@/game/market";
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
import { weeksUntilRelease } from "@/game/lookup"
import { Avatar, Opt } from "./bits";
import type { GameAction, GameState, Production } from "@/game/types";

function previewProductionBudget(p: Production) {
  const fees = feeTotal(p);
  return fees + belowTheLine(fees);
}

function PersonLine({ st, roleKey, obj }: { st: GameState; roleKey: "roteiristas" | "diretores"; obj: Production["writer"] }) {
  if (!obj) return null;
  const p = getPerson(st, roleKey, obj.id);
  if (!p) return null;
  const lbl = roleKey === "roteiristas" ? "✍️ Roteirista" : "🎬 Diretor(a)";
  return (
    <div className="picked">
      <Avatar p={p} size={44} />
      <div>
        <b>
          {lbl}: {p.nome}
        </b>
        <div style={{ fontSize: ".72rem", color: "var(--sub)" }}>
          {p.idade}a · fama {p.fama} · cachê {fmt(obj.cache)}
        </div>
      </div>
    </div>
  );
}

function CastStage({ st, dispatch, p }: { st: GameState; dispatch: Dispatch<GameAction>; p: Production }) {
  const hasProt = p.cast.some((c) => c.role === "protagonista");
  const hasCoad = p.cast.some((c) => c.role === "coadjuvante");
  return (
    <>
      <PersonLine st={st} roleKey="roteiristas" obj={p.writer} />
      <PersonLine st={st} roleKey="diretores" obj={p.dir} />
      <h3 style={{ marginTop: 14 }}>🌟 Elenco ({p.cast.length}/10) — mínimo 1 protagonista + 1 coadjuvante</h3>
      {p.cast.length
        ? p.cast.map((c, i) => {
            const person = getPerson(st, "elenco", c.id);
            if (!person) return null;
            const roleLbl = c.role === "protagonista" ? "⭐ Protagonista" : c.role === "coadjuvante" ? "🎭 Coadjuvante" : "🎬 Apoio";
            return (
              <div key={i} className="picked" style={{ justifyContent: "space-between" }}>
                <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Avatar p={person} size={28} />
                  {person.nome} — {roleLbl} · {fmt(c.cache)}
                </span>
                <button className="ghost" onClick={() => dispatch({ type: "REMOVE_CAST", idx: i })}>
                  Remover
                </button>
              </div>
            );
          })
        : <p style={{ color: "var(--sub)" }}>Nenhum ator/atriz adicionado ainda.</p>}
      <button className="ghost" style={{ marginTop: 8 }} disabled={p.cast.length >= 10} onClick={() => dispatch({ type: "OPEN_PICKER", role: "elenco" })}>
        + Adicionar ao Elenco
      </button>
      <div className="marketing-panel">
        <div className="marketing-panel-head">
          <div><span className="section-kicker">ALCANCE DO FILME</span><h3 style={{margin:"2px 0 3px"}}>📣 Campanha de Marketing</h3><small>Escolha os canais que realmente serão usados. Quanto maior o investimento e o impacto, maior o alcance inicial e a sustentação da bilheteria.</small></div>
          <div className="marketing-summary"><b>{fmt(marketingTotal(p))}</b><span>investido</span><strong>+{marketingImpact(p)}</strong><span>impacto</span></div>
        </div>
        <div className="marketing-list">
          {MARKETING_OPTIONS.map((m) => {
            const active = (p.marketingSelections || []).includes(m.id);
            return <button type="button" key={m.id} className={"marketing-option " + (active ? "selected" : "")} onClick={() => dispatch({ type: "TOGGLE_MARKETING", id: m.id })}>
              <span className="marketing-option-icon">{m.icone}</span>
              <span className="marketing-option-main"><b>{m.nome}</b><small>{active ? "✓ Campanha contratada" : "Clique para adicionar"}</small></span>
              <span className="marketing-option-impact"><b>+{m.impacto}</b><small>alcance</small></span>
              <span className="marketing-option-price">{fmt(m.valor)}</span>
            </button>;
          })}
        </div>
      </div>
      <div className="budgethero">
        <span>ORÇAMENTO DE PRODUÇÃO</span>
        <b>{fmt(previewProductionBudget(p))}</b>
        <small>Cachês: {fmt(feeTotal(p))} · Produção física/equipe: {fmt(belowTheLine(feeTotal(p)))}</small>
        <span style={{marginTop:8}}>MARKETING</span>
        <b>{fmt(marketingTotal(p))}</b>
        <span style={{marginTop:8}}>ORÇAMENTO FINAL</span>
        <b>{fmt(previewProductionBudget(p) + marketingTotal(p))}</b>
        <span style={{marginTop:8}}>CAIXA JÁ COMPROMETIDO</span>
        <b>{fmt(p.cashSpent || 0)}</b>
        <small>O valor sai do caixa conforme você contrata profissionais e adiciona marketing. Ao iniciar a filmagem, o restante da produção é reservado.</small>
      </div>
      <button className="launch" disabled={!hasProt || !hasCoad} onClick={() => dispatch({ type: "FINISH_CAST" })}>
        {!hasProt || !hasCoad ? "Falta protagonista e/ou coadjuvante" : "🎥 Fechar Elenco e Iniciar Filmagem (10 semanas)"}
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
  const criticsUnlocked = !!p.reviews && reviewDelta <= 2;
  const audienceUnlocked = !!p.reviews && reviewDelta < 0;
  return (
    <>
      <div className="tierbox">
        🎬 Filmagem concluída! <b style={{ color: "var(--gold)" }}>{info.nome}</b> · produção líquida {fmt(p.producao)} após
        cachês · crítica estimada {p.reviews ? p.reviews.critics : "—"}%.
      </div>
      <div className="ratingbox">
        <div><b>{criticsUnlocked ? p.reviews!.critics + "%" : "—"}</b><small>Crítica</small></div>
        <div><b>{audienceUnlocked ? p.reviews!.audience + "%" : "—"}</b><small>Público</small></div>
        <div><b>{audienceUnlocked ? p.reviews!.cinema : "—"}</b><small>{CROWD_NAME}</small></div>
      </div>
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
      <button className="launch" onClick={() => dispatch({ type: "SCHEDULE_RELEASE" })}>
        📅 Agendar e Lançar na Data Escolhida
      </button>
    </>
  );
}

export function ProductionScreen({ st, dispatch, p }: { st: GameState; dispatch: Dispatch<GameAction>; p: Production }) {
  const genre = p.genre ? genreById(p.genre) : null;
  let body = null;
  if (p.stage === "setup") {
    body = (
      <>
        <label>Nome do filme</label>
        <input type="text" value={p.title} onChange={(e) => dispatch({ type: "SET_PROD_TEXT", field: "title", value: e.target.value })} placeholder="Ex.: O Último Horizonte" />
        <div className="grid">
          <div>
            <label>Duração (minutos)</label>
            <input
              className="mobile-number-input"
              type="number"
              inputMode="numeric"
              pattern="[0-9]*"
              min={60}
              max={200}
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
                const safe = Number.isFinite(n) ? Math.max(60, Math.min(200, n || 60)) : 120;
                dispatch({ type: "SET_PROD_TEXT", field: "duration", value: String(safe) });
              }}
              placeholder="120"
              aria-label="Duração do filme em minutos"
            />
            <small style={{ color: "var(--sub)" }}>60 a 200 minutos · será exibido como {durationLabel(p.duration || "120")}</small>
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
        <label>Franquia</label>
        <select value={p.franchise === "Nova franquia" ? "__new__" : p.franchise} onChange={(e) => dispatch({ type: "SET_PROD_FRANCHISE", value: e.target.value === "__new__" ? "Nova franquia" : e.target.value })}>
          <option value="Sem franquia">Sem franquia — filme único</option>
          {Array.from(new Set([
            ...st.history.map((f) => f.franchise || ""),
            ...st.activeReleases.map((f) => f.franchise || ""),
            ...st.scheduledReleases.map((f) => f.franchise || ""),
            ...st.productions.map((f) => f.franchise || ""),
          ])).filter((x) => x && x !== "Sem franquia" && x !== "Nova franquia").sort().map((name) => <option key={name} value={name}>{name}</option>)}
          <option value="__new__">＋ Criar nova franquia</option>
        </select>
        {p.franchise === "Nova franquia" && (
          <input type="text" value={p.customFranchise || ""} onChange={(e) => dispatch({ type: "SET_PROD_CUSTOM_FRANCHISE", value: e.target.value })} placeholder="Nome da nova franquia" style={{ marginTop: 8 }} />
        )}
        <button className="launch" disabled={!p.title.trim() || !p.tipoFilme || !p.genre || !p.roteiroEstilo || !/^\d+$/.test(p.duration) || Number(p.duration) < 60 || Number(p.duration) > 200 || (p.franchise === "Nova franquia" && !p.customFranchise.trim())} onClick={() => dispatch({ type: "FINISH_SETUP" })}>
          Continuar para escolher o roteirista
        </button>
      </>
    );
  } else if (p.stage === "writer") {
    body = (
      <>
        <h3>✍️ Escolha o Roteirista</h3>
        <p style={{ color: "var(--sub)", fontSize: ".8rem" }}>
          Elenco e direção ficam bloqueados até o roteiro ficar pronto. O roteiro avança sozinho conforme você avança as semanas.
        </p>
        <button className="launch" onClick={() => dispatch({ type: "OPEN_PICKER", role: "roteiristas" })}>
          Escolher roteirista
        </button>
      </>
    );
  } else if (p.stage === "writing" && p.writer) {
    const writer = getPerson(st, "roteiristas", p.writer.id);
    body = (
      <div className="tierbox">
        ✍️ Roteiro em produção por <b>{writer?.nome}</b>.
        <div className="progressbg">
          <div className="progressfg" style={{ width: Math.min(100, ((p.weekInStage || 0) / 4) * 100) + "%" }} />
        </div>
        <div style={{ fontSize: ".72rem", color: "var(--sub)", marginTop: 4 }}>
          Semana {p.weekInStage || 0} de 4 — {weeksLeftLabel(st, p)}
        </div>
      </div>
    );
  } else if (p.stage === "director") {
    body = (
      <>
        <PersonLine st={st} roleKey="roteiristas" obj={p.writer} />
        <h3 style={{ marginTop: 14 }}>🎬 Escolha o Diretor(a)</h3>
        <button className="launch" onClick={() => dispatch({ type: "OPEN_PICKER", role: "diretores" })}>
          Escolher diretor(a)
        </button>
      </>
    );
  } else if (p.stage === "cast") body = <CastStage st={st} dispatch={dispatch} p={p} />;
  else if (p.stage === "filming") {
    body = (
      <div className="tierbox">
        🎥 Filmagem em andamento.
        <div className="progressbg">
          <div className="progressfg" style={{ width: Math.min(100, ((p.weekInStage || 0) / 10) * 100) + "%" }} />
        </div>
        <div style={{ fontSize: ".72rem", color: "var(--sub)", marginTop: 4 }}>
          Semana {p.weekInStage || 0} de 10 — {weeksLeftLabel(st, p)}
        </div>
      </div>
    );
  } else if (p.stage === "ready") body = <ReadyStage st={st} dispatch={dispatch} p={p} />;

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
      </p>
      {body}
    </div>
  );
}

function prodStageInfo(p: Production) {
  if (p.stage === "writer") return { label: "✍️ Aguardando escolha de roteirista", pct: null as number | null };
  if (p.stage === "writing") return { label: "✍️ Roteiro em andamento — semana " + (p.weekInStage || 0) + "/4", pct: Math.min(100, ((p.weekInStage || 0) / 4) * 100) };
  if (p.stage === "director") return { label: "🎬 Aguardando escolha de diretor(a)", pct: null };
  if (p.stage === "cast") return { label: "🌟 Montando elenco (" + p.cast.length + "/10)", pct: null };
  if (p.stage === "filming") return { label: "🎥 Filmagem em andamento — semana " + (p.weekInStage || 0) + "/10", pct: Math.min(100, ((p.weekInStage || 0) / 10) * 100) };
  if (p.stage === "scheduled") return { label: "📅 Lançamento agendado", pct: null };
  return { label: "✅ Pronto para lançar!", pct: null };
}

export function ProductionsListScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const items: Production[] = [...st.productions, ...st.scheduledReleases];
  if (!items.length) return null;
  return (
    <div className="card">
      <h3>🎬 Filmes em Produção ({items.length})</h3>
      <div className="prodlist">
        {items.map((p) => {
          const genre = p.genre ? genreById(p.genre) : null;
          const info = prodStageInfo(p);
          const ready = p.stage === "ready";
          const scheduled = p.stage === "scheduled";
          const left = weeksLeftLabel(st, p);
          return (
            <div key={p.id} className="prodcard clickable" onClick={() => dispatch({ type: "VIEW_FILM", id: p.id })}>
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
                  {scheduled ? "Ver ficha" : ready ? "🚀 Lançar" : "Gerenciar"}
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
    </div>
  );
}

export function NoProductionScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const np = st.newProd;
  return (
    <div className="card">
      <h3>🎬 Criar Novo Filme</h3>
      <div className="modebtns">
        <button className={np.modo === "cinema" ? "on" : ""} onClick={() => dispatch({ type: "SET_NEWPROD_MODE", modo: "cinema" })}>
          🎬 Cinema
        </button>
        <button className={np.modo === "streaming" ? "on" : ""} onClick={() => dispatch({ type: "SET_NEWPROD_MODE", modo: "streaming" })}>
          📺 Direto Streaming
        </button>
      </div>
      <h3>🎞️ Tipo de Filme</h3>
      <div className="opts">
        {FILM_TYPES.map((t) => (
          <Opt key={t.id} sel={np.tipoFilme === t.id} onClick={() => dispatch({ type: "SET_NEWPROD_FIELD", field: "tipoFilme", value: t.id })}>
            {t.nome}
          </Opt>
        ))}
      </div>
      {np.tipoFilme && (
        <>
          <h3 style={{ marginTop: 14 }}>🎭 Gênero</h3>
          <p style={{ color: "var(--sub)", fontSize: ".76rem" }}>Ordenados da maior para a menor tendência.</p>
          <div className="opts">
            {G.slice().sort((a,b) => (st.genreTrends[b.id] || 0) - (st.genreTrends[a.id] || 0)).map((g) => (
              <Opt key={g.id} sel={np.genre === g.id} onClick={() => dispatch({ type: "SET_NEWPROD_GENRE", genre: g.id })}>
                {g.icone} {g.nome}
                <small>{(st.genreTrends[g.id] || 0).toFixed(0)}% tendência</small>
              </Opt>
            ))}
          </div>
          <h3 style={{ marginTop: 14 }}>✍️ Estilo do roteiro</h3>
          <div className="opts">
            {STORY_STYLES.slice().sort((a,b) => b.tendencia-a.tendencia).map((style) => (
              <Opt key={style.id} sel={np.roteiroEstilo === style.id} onClick={() => dispatch({ type: "SET_NEWPROD_FIELD", field: "roteiroEstilo", value: style.id })}>
                {style.nome}<small>{style.tendencia}% de tendência</small>
              </Opt>
            ))}
          </div>
        </>
      )}
      <button className="launch" disabled={!np.tipoFilme || !np.genre || !np.roteiroEstilo} onClick={() => dispatch({ type: "START_PROD" })}>
        Iniciar Pré-produção
      </button>
    </div>
  );
}

export function ActiveReleasesBox({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  if (!st.activeReleases.length) return null;
  return (
    <div className="card">
      <h3>🎞️ Filmes em Circulação</h3>
      {st.activeReleases.map((r) => (
        <div
          key={r.id}
          className="picked clickable"
          style={{ justifyContent: "space-between", flexWrap: "wrap" }}
          onClick={() => dispatch({ type: "VIEW_FILM", id: r.id })}
        >
          <span>
            {r.titulo} — {r.genreNome} · {r.stage === "negotiate" ? "🤝 Negociando streaming" : r.stage === "cinema" ? "🎬 Em cartaz" : r.stage}
            {r.stage === "negotiate" ? " ⚠️ precisa de decisão" : ""}
          </span>
          <button
            className="ghost"
            onClick={(e) => {
              e.stopPropagation();
              dispatch({ type: "VIEW_FILM", id: r.id });
            }}
          >
            Ver Filme
          </button>
        </div>
      ))}
    </div>
  );
}

export function MovieScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const managed = st.productions.find((x) => x.id === st.managingProduction);
  if (managed) {
    return (
      <>
        <ActiveReleasesBox st={st} dispatch={dispatch} />
        <ProductionScreen st={st} dispatch={dispatch} p={managed} />
      </>
    );
  }
  return (
    <>
      <ActiveReleasesBox st={st} dispatch={dispatch} />
      <ProductionsListScreen st={st} dispatch={dispatch} />
      <NoProductionScreen st={st} dispatch={dispatch} />
    </>
  );
}
