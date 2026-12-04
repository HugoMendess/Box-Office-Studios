import type { Dispatch } from "react";
import { Lock, ScrollText } from "lucide-react";
import { FACILITIES, FACILITY_MAX, STORY_STYLES, facilityBuildWeeks, facilityUpgradeCost, facilityUpkeep } from "@/game/constants";
import { weeklyUpkeep } from "@/game/engine";
import { fmt, genreById } from "@/game/helpers";
import { FACILITY_UNLOCK, RANK_PERKS, STUDIO_RANKS, perks, rankIdx } from "@/game/progression";
import type { GameAction, GameState } from "@/game/types";

function estimateGrade(q: number) {
  return q >= 90 ? "A" : q >= 82 ? "A-" : q >= 74 ? "B+" : q >= 66 ? "B" : q >= 58 ? "B-" : q >= 50 ? "C+" : "C";
}

export function FacilitiesScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const total = FACILITIES.reduce((a, f) => a + Number(st.facilities?.[f.id] || 0), 0);
  const cap = perks(st).facilityCap;
  const myRank = rankIdx(st);
  const job = st.construction || null;
  const jobDef = job ? FACILITIES.find((f) => f.id === job.id) : null;
  const upkeep = weeklyUpkeep(st);
  const rankForLevel = (lvl: number) => RANK_PERKS.findIndex((p) => p.facilityCap >= lvl);
  return (
    <div className="ops">
      <header className="ops-head">
        <span className="gs-kicker">Infraestrutura</span>
        <h2>Instalações do estúdio</h2>
        <p>Investimentos permanentes que melhoram todos os filmes futuros. Cada obra leva semanas para ficar pronta, sua equipe só toca <b>uma obra por vez</b> e toda instalação tem manutenção semanal.</p>
        <div className="ops-meter"><div className="gs-progress big"><i style={{ width: (total / (FACILITIES.length * FACILITY_MAX)) * 100 + "%" }} /></div><b className="gs-num">{total}/{FACILITIES.length * FACILITY_MAX}</b></div>
        <div className="ops-facts">
          <span>🏛️ Rank <b>{STUDIO_RANKS[myRank].icone} {STUDIO_RANKS[myRank].nome}</b> · níveis até <b>{cap}</b></span>
          <span>🧾 Manutenção <b>{fmt(upkeep)}</b>/semana</span>
        </div>
      </header>
      {job && jobDef && (
        <section className="build-banner">
          <div className="build-icon">🏗️</div>
          <div className="build-copy">
            <span className="gs-kicker">Obra em andamento</span>
            <b>{jobDef.icone} {jobDef.nome} → nível {job.toLevel}</b>
            <div className="gs-progress big"><i style={{ width: ((job.total - job.weeksLeft) / job.total) * 100 + "%" }} /></div>
            <small>{job.weeksLeft} {job.weeksLeft === 1 ? "semana restante" : "semanas restantes"} de {job.total} · investimento de {fmt(job.cost)}</small>
          </div>
        </section>
      )}
      <div className="fac-grid">
        {FACILITIES.map((f) => {
          const level = Math.min(FACILITY_MAX, Number(st.facilities?.[f.id] || 0));
          const maxed = level >= FACILITY_MAX;
          const cost = facilityUpgradeCost(f.base, level);
          const afford = st.money >= cost;
          const needRank = FACILITY_UNLOCK[f.id] ?? 0;
          const locked = myRank < needRank;
          const capped = !maxed && !locked && level >= cap;
          const building = job?.id === f.id;
          const crewBusy = !!job && !building;
          const nextRankIdx = rankForLevel(level + 1);
          const blocked = maxed || locked || capped || !!job;
          return (
            <article key={f.id} className={"fac-card" + (maxed ? " maxed" : "") + (locked ? " locked" : "") + (building ? " building" : "")}>
              {locked && <div className="fac-lock"><Lock size={16} /> Libera em <b>{STUDIO_RANKS[needRank].icone} {STUDIO_RANKS[needRank].nome}</b></div>}
              <div className="fac-top">
                <div className="fac-icon">{f.icone}</div>
                <div>
                  <h3>{f.nome}</h3>
                  <p>{f.desc}</p>
                </div>
              </div>
              <div className="fac-levels" aria-label={`Nível ${level} de ${FACILITY_MAX}`}>
                {Array.from({ length: FACILITY_MAX }, (_, i) => <i key={i} className={i < level ? "on" : building && i === level ? "build" : i >= cap ? "capped" : ""} title={i >= cap ? `Requer rank ${STUDIO_RANKS[Math.max(0, rankForLevel(i + 1))].nome}` : undefined} />)}
                <span>Nível {level}</span>
              </div>
              <div className="fac-effect">
                <small>Efeito atual</small>
                <b>{level ? f.efeito(level) : "Nenhum bônus ainda"}</b>
                {!maxed && <><small>Próximo nível</small><b className="next">{f.efeito(level + 1)}</b></>}
              </div>
              {!maxed && !locked && (
                <div className="fac-meta">
                  <span>⏱ {facilityBuildWeeks(level + 1)} semanas de obra</span>
                  <span>🧾 {fmt(facilityUpkeep(f.base, level + 1))}/sem.</span>
                </div>
              )}
              <button className={"fac-buy" + (!blocked && afford ? "" : " poor")} disabled={blocked} onClick={() => dispatch({ type: "UPGRADE_FACILITY", id: f.id })}>
                {maxed ? "Nível máximo"
                  : locked ? <><Lock size={14} /> Bloqueada</>
                  : building ? <>🏗️ Em obras · {job!.weeksLeft} sem.</>
                  : capped ? <><Lock size={14} /> Nível {level + 1} no rank {STUDIO_RANKS[Math.max(0, nextRankIdx)].nome}</>
                  : crewBusy ? <>⏳ Equipe de obras ocupada</>
                  : <>{!afford && <Lock size={14} />} Construir nível {level + 1} · <b className="gs-num">{fmt(cost)}</b></>}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export function ScriptMarketScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const offers = (st.scriptMarket || []).slice().sort((a, b) => b.quality - a.quality);
  return (
    <div className="ops">
      <header className="ops-head">
        <span className="gs-kicker">Desenvolvimento</span>
        <h2>Mercado de roteiros</h2>
        <p>Roteiros prontos, assinados por roteiristas do mercado. No seu rank, os melhores roteiristas aceitam vender textos de qualidade até <b>{perks(st).scriptCap}</b>. Comprar pula as 4 semanas de escrita, e um texto de alta qualidade melhora crítica e público. As ofertas expiram — novas chegam toda semana.</p>
      </header>
      {offers.length === 0 ? (
        <div className="hq-panel"><p className="hq-empty">Nenhum roteiro disponível agora. Avance algumas semanas.</p></div>
      ) : (
        <div className="script-grid">
          {offers.map((s) => {
            const g = genreById(s.genreId);
            const style = STORY_STYLES.find((x) => x.id === s.roteiroEstilo);
            const tier = s.quality >= 85 ? "Obra-prima" : s.quality >= 72 ? "Excelente" : s.quality >= 58 ? "Sólido" : "Promissor";
            const trend = st.genreTrends[s.genreId] || 0;
            return (
              <article key={s.id} className={"script-card q" + (s.quality >= 85 ? "4" : s.quality >= 72 ? "3" : s.quality >= 58 ? "2" : "1")}>
                <div className="script-top">
                  <span className="script-genre">{g.icone} {g.nome}</span>
                  <span className="script-expire">{s.weeksLeft} sem.</span>
                </div>
                <h3><ScrollText size={16} /> {s.titulo}</h3>
                <p className="script-log">“{s.logline}”</p>
                <div className="script-meta">
                  <div><small>Qualidade</small><b>{s.quality}<em> · {tier}</em></b></div>
                  <div><small>Potencial</small><b>{estimateGrade(s.quality)}</b></div>
                  <div><small>Tendência</small><b>{trend.toFixed(0)}%</b></div>
                  <div><small>Estrutura</small><b>{style?.nome || "—"}</b></div>
                </div>
                <div className="script-q"><i style={{ width: s.quality + "%" }} /></div>
                <footer>
                  <span>✍️ {s.writerNome} · {s.rating} · {s.duration} min</span>
                  <button className="launch" disabled={st.money < s.price} onClick={() => dispatch({ type: "BUY_SCRIPT", id: s.id })}>
                    Comprar · <span className="gs-num">{fmt(s.price)}</span>
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
