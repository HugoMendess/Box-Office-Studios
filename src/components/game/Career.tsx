import { useState, type Dispatch } from "react";
import {
  CAREER_BANDS,
  CAREER_LEVELS,
  CAREER_TITLES,
  LEVEL_PERKS,
  careerLevelInfo,
  MAX_LEVEL,
  MILESTONES,
  TIER_LABEL,
  TIER_XP,
  careerSummary,
  formatProgress,
  levelReward,
  nextMilestones,
} from "@/game/career";
import { fmt, gameDateLabel } from "@/game/helpers";
import type { GameAction, GameState } from "@/game/types";
import { PageHead, Pager, Segmented, usePaged } from "./bits";

export function LevelRing({ level, pct, size = 96 }: { level: number; pct: number; size?: number }) {
  const r = 42, c = 2 * Math.PI * r;
  return (
    <div className={"level-ring band-" + careerLevelInfo(level).band.id} style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle cx="50" cy="50" r={r} className="track" />
        <circle cx="50" cy="50" r={r} className="fill" strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(1, pct)))} />
      </svg>
      <span><small style={{ fontSize: Math.max(7, size / 11) }}>NÍVEL</small><b style={{ fontSize: size / 3.1 }}>{level}</b></span>
    </div>
  );
}

export function CareerScreen({ st }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const c = careerSummary(st);
  const maxed = c.level >= MAX_LEVEL;
  const cats = Array.from(new Set(MILESTONES.map((m) => m.cat)));
  const [filter, setFilter] = useState<string>("abertos");
  const list = MILESTONES.filter((m) => {
    const done = !!c.done[m.id];
    if (filter === "abertos") return !done;
    if (filter === "concluidos") return done;
    return m.cat === filter;
  }).map((m) => {
    let v = 0;
    try { v = m.metric(st); } catch { v = 0; }
    return { m, v, done: c.done[m.id] };
  }).sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || b.v / b.m.goal - a.v / a.m.goal);
  const pg = usePaged(list, 12, filter, false);
  const nextPerkLevel = Object.keys(LEVEL_PERKS).map(Number).find((l) => l > c.level);
  const xpTotalMilestones = MILESTONES.filter((m) => c.done[m.id]).reduce((a, m) => a + TIER_XP[m.tier], 0);

  return (
    <div className="screen">
      <PageHead kicker="Estúdio" icon="🎖️" title="Carreira" desc="Seus feitos como produtor. Cada marco rende XP conforme a raridade, e cada filme também conta. Subir de nível traz bônus de investidores, reputação e habilidades permanentes." />

      <section className="career-hero">
        <LevelRing level={c.level} pct={maxed ? 1 : c.xp / c.need} size={120} />
        <div className="career-hero-copy">
          <span className="gs-kicker">Título atual</span>
          <h2 className="career-title"><span className={"lvl-medal band-" + careerLevelInfo(c.level).band.id}>{careerLevelInfo(c.level).icone}</span>{c.title}</h2>
          <span className={"lvl-band band-" + careerLevelInfo(c.level).band.id}>{`Faixa ${careerLevelInfo(c.level).band.nome}`}</span>
          {maxed ? <p>Você chegou ao topo da carreira. 👑</p> : (
            <>
              <div className="career-xp"><div className="gs-progress big"><i style={{ width: (c.xp / c.need) * 100 + "%" }} /></div><b>{Math.floor(c.xp)} / {c.need} XP</b></div>
              <p>Próximo: <b>{`Nível ${c.level + 1}`} · {careerLevelInfo(c.level + 1).icone} <span>{CAREER_TITLES[c.level]}</span></b> — recompensa de <b>{fmt(levelReward(c.level + 1).cash)}</b> e +{levelReward(c.level + 1).rep} de reputação{LEVEL_PERKS[c.level + 1] ? <>, além da habilidade <b>{LEVEL_PERKS[c.level + 1].nome}</b></> : null}.</p>
            </>
          )}
        </div>
        <div className="career-stats">
          <div><small>Marcos</small><b>{c.doneCount}/{c.total}</b></div>
          <div><small>XP de marcos</small><b>{xpTotalMilestones.toLocaleString("pt-BR")}</b></div>
          <div><small>FDS em 1º lugar</small><b>{c.stats.no1Weekends}</b></div>
          <div><small>Melhor reinado</small><b>{c.stats.bestNo1Streak} sem.</b></div>
        </div>
      </section>

      <section className="lvl-ladder" aria-label="Trilha de títulos">
        {CAREER_BANDS.map((band, bi) => (
          <div key={band.id} className={"lvl-band-col band-" + band.id}>
            <span className="lvl-band-name">{band.nome}</span>
            {CAREER_LEVELS.slice(bi * 4, bi * 4 + 4).map((lv, j) => {
              const n = bi * 4 + j + 1;
              const state = n < c.level ? "done" : n === c.level ? "now" : "locked";
              return (
                <div key={n} className={"lvl-step " + state} title={`Nível ${n}`}>
                  <span className="lvl-step-i">{state === "locked" ? "🔒" : lv.icone}</span>
                  <span className="lvl-step-t"><small>{`Nível ${n}`}</small><b>{lv.nome}</b></span>
                </div>
              );
            })}
          </div>
        ))}
      </section>

      <section className="perk-track">
        {Object.entries(LEVEL_PERKS).map(([lvl, perk]) => {
          const on = c.level >= Number(lvl);
          return (
            <div key={lvl} className={"perk" + (on ? " on" : "") + (Number(lvl) === nextPerkLevel ? " next" : "")}>
              <span className="perk-lvl">Nv {lvl}</span>
              <b>{on ? "✨" : "🔒"} {perk.nome}</b>
              <small>{perk.desc}</small>
            </div>
          );
        })}
      </section>

      <Segmented
        value={filter}
        options={[{ id: "abertos", label: "Em aberto", count: c.total - c.doneCount }, { id: "concluidos", label: "Concluídos", count: c.doneCount }, ...cats.map((x) => ({ id: x, label: x }))]}
        onChange={setFilter}
      />

      {list.length === 0 ? <div className="empty-state">🏅<b>Nada por aqui ainda.</b></div> : (
        <div className="ms-grid">
          {pg.slice.map(({ m, v, done }) => {
            const pct = Math.max(0, Math.min(1, v / m.goal));
            return (
              <article key={m.id} className={"ms-card tier-" + m.tier + (done ? " done" : "")}>
                <div className="ms-top">
                  <span className="ms-icon">{done ? m.icon : m.icon}</span>
                  <span className={"ms-tier tier-" + m.tier}>{TIER_LABEL[m.tier]} · {TIER_XP[m.tier]} XP</span>
                </div>
                <b className="ms-name">{m.nome}</b>
                <small className="ms-desc">{m.desc}</small>
                {done ? (
                  <span className="ms-done">✓ Conquistado em {gameDateLabel(done.year, done.week)}</span>
                ) : (
                  <div className="ms-progress">
                    <div className="gs-progress"><i style={{ width: pct * 100 + "%" }} /></div>
                    <span>{formatProgress(m, v)} / {formatProgress(m, m.goal)}</span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
      <Pager page={pg.page} pages={pg.pages} onPage={pg.setPage} total={pg.total} />
    </div>
  );
}

/** Painel compacto da Sede: os marcos mais próximos. */
export function NextMilestonesPanel({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const items = nextMilestones(st, 3);
  const c = careerSummary(st);
  return (
    <section className="hq-panel">
      <header><h3>Próximos marcos</h3><button className="link" onClick={() => dispatch({ type: "SET_VIEW", view: "career" })}>Carreira ›</button></header>
      <div className="hq-career">
        <LevelRing level={c.level} pct={c.level >= MAX_LEVEL ? 1 : c.xp / c.need} size={54} />
        <span><b>{c.title}</b><small>{Math.floor(c.xp)} / {c.need} XP</small></span>
      </div>
      <ul className="hq-ms">
        {items.map(({ m, v, pct }) => (
          <li key={m.id}>
            <span className="ms-icon sm">{m.icon}</span>
            <span className="t"><b>{m.nome}</b><small>{formatProgress(m, v)} / {formatProgress(m, m.goal)} · {TIER_XP[m.tier]} XP</small><span className="gs-progress"><i style={{ width: pct * 100 + "%" }} /></span></span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function LevelUpModal({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const up = st.career?.pendingLevelUp;
  if (!up) return null;
  const close = () => dispatch({ type: "CLEAR_LEVELUP" });
  return (
    <div className="modalwrap" id="lvlModal" onClick={(e) => { if ((e.target as HTMLElement).id === "lvlModal") close(); }}>
      <div className="modalcard promo-card levelup-card">
        <div className="promo-burst" aria-hidden />
        <span className="gs-kicker">Subiu de nível!</span>
        <div className="levelup-ring"><LevelRing level={up.level} pct={1} size={110} /></div>
        <h3>Agora você é <em>{`${careerLevelInfo(up.level).icone} ${CAREER_TITLES[up.level - 1]}`}</em></h3>
        <span className={"lvl-band band-" + careerLevelInfo(up.level).band.id}>{`Faixa ${careerLevelInfo(up.level).band.nome}`}</span>
        {up.from != null && up.level - up.from > 1 && <p>Nível {up.from} → {up.level} de uma vez!</p>}
        <ul className="promo-list">{up.rewards.map((r, i) => <li key={i}>{r}</li>)}</ul>
        <div className="promo-actions">
          <button className="ghost" onClick={() => { close(); dispatch({ type: "SET_VIEW", view: "career" }); }}>Ver carreira</button>
          <button className="launch" onClick={close}>Continuar</button>
        </div>
      </div>
    </div>
  );
}
