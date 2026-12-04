import type { Dispatch, ReactNode } from "react";
import { fameStars, predictFilm, suggestions, topGenre, type Scored } from "@/game/casting";
import { fmt, genreById, getPerson } from "@/game/helpers";
import { STUDIO_RANKS, famousRankNeeded } from "@/game/progression";
import type { CastRole, GameAction, GameState, Person, Production, RoleKey } from "@/game/types";
import { Avatar } from "./bits";
import { fameTier } from "./PersonDossier";

/* ------------------------------------------------------------------ */
/* Peças visuais da escalação: card de talento, quadro da equipe e      */
/* sugestões rápidas na tela de produção.                               */
/* ------------------------------------------------------------------ */

export const CAST_ROLE_TXT: Record<CastRole, { icon: string; label: string; hint: string }> = {
  protagonista: { icon: "⭐", label: "Protagonista", hint: "Puxa a bilheteria e pesa o dobro na nota" },
  coadjuvante: { icon: "🎭", label: "Coadjuvante", hint: "Segundo nome do pôster" },
  apoio: { icon: "🎬", label: "Apoio", hint: "Participação menor, cachê cheio" },
};

export function roleWord(role: RoleKey, p: Person) {
  if (role === "elenco") return p.genero === "F" ? "Atriz" : "Ator";
  if (role === "diretores") return p.genero === "F" ? "Diretora" : "Diretor";
  return "Roteirista";
}

export function Stars({ fama }: { fama: number }) {
  const n = fameStars(fama);
  return (
    <span className="tc-stars" title={`Fama ${fama}`}>
      {"★".repeat(n)}
      <i>{"★".repeat(5 - n)}</i>
    </span>
  );
}

export function criticsTone(v: number) {
  return v >= 75 ? "great" : v >= 60 ? "good" : v >= 45 ? "ok" : "bad";
}

function availText(s: Scored) {
  if (s.avail === "onfilm") return "✓ Já está no filme";
  if (s.avail === "busy") return "🎥 Filmando outro projeto";
  if (s.avail === "locked") return `🔒 Exige ${STUDIO_RANKS[famousRankNeeded(s.person.fama)].nome}`;
  if (s.avail === "broke") return "💸 Caixa insuficiente";
  return "● Disponível";
}

/** Card de talento usado no seletor (grade). */
export function TalentCard({ s, role, rank, genreId, showGain, onOpen, onHire, hireLabel }: {
  s: Scored; role: RoleKey; rank?: number; genreId?: string | null; showGain?: boolean;
  onOpen: () => void; onHire?: () => void; hireLabel?: string;
}) {
  const p = s.person;
  const g = genreId ? genreById(genreId) : null;
  const top = topGenre(p);
  const topG = top ? genreById(top[0]) : null;
  const blocked = s.avail !== "ok";
  return (
    <div className={`tcard role-${role} fit-${s.fit.tone}${blocked ? " blocked" : ""}`} onClick={onOpen} role="button" tabIndex={0}
      onKeyDown={(e) => { if (e.key === "Enter") onOpen(); }}>
      <div className="tc-head">
        {rank != null && <span className="tc-rank">#{rank}</span>}
        <span className={`tc-avail ${s.avail}`}>{availText(s)}</span>
      </div>
      <div className="tc-portrait">
        <Avatar p={p} size={78} />
        <span className="tc-fame">⭐ {p.fama}</span>
      </div>
      <div className="tc-name">{p.nome}</div>
      <div className="tc-sub">{`${roleWord(role, p)} · ${p.idade} anos`}</div>
      <div className="tc-tier"><Stars fama={p.fama} /><span>{fameTier(p.fama)}</span></div>
      <div className="tc-fit">
        <div className="tc-fit-top">
          <span>{g ? `${g.icone} ${g.nome}` : "Média geral"}</span>
          <b>{s.fit.label} · {s.fit.score}</b>
        </div>
        <div className="tc-bar"><i style={{ width: Math.max(4, s.fit.score) + "%" }} /></div>
      </div>
      <div className="tc-tags">
        {topG && top && (!g || topG.id !== g.id) && <span>{`${topG.icone} Brilha em ${topG.nome}`}</span>}
        {s.worked && <span className="w">🤝 Já trabalhou com você</span>}
      </div>
      <div className="tc-foot">
        <div><small>Cachê</small><b>{fmt(s.cost)}</b></div>
        <div className={`tc-pred ${criticsTone(s.score)}`} title={`Crítica ${s.critics}% · Público ${s.audience}%`}>
          <small>Nota do filme</small>
          <b>{`🎬 ${s.score}`}{showGain && s.gain !== 0 && <em className={s.gain > 0 ? "up" : "down"}>{s.gain > 0 ? `+${s.gain}` : s.gain}</em>}</b>
        </div>
      </div>
      <div className="tc-actions">
        <button className="ghost" onClick={(e) => { e.stopPropagation(); onOpen(); }}>Ver perfil</button>
        {onHire && (
          <button className="tc-hire" disabled={blocked} onClick={(e) => { e.stopPropagation(); onHire(); }}>
            {hireLabel || "Contratar"}
          </button>
        )}
      </div>
    </div>
  );
}

/* --------------------------- Quadro da equipe ---------------------------- */

type SlotState = "filled" | "open" | "locked" | "working";

function Slot({ state, title, icon, person, sub, cost, action, onClick, onRemove, highlight }: {
  state: SlotState; title: string; icon: string; person?: Person | null; sub?: ReactNode; cost?: number;
  action?: string; onClick?: () => void; onRemove?: () => void; highlight?: boolean;
}) {
  const clickable = !!onClick && state === "open";
  return (
    <div className={`tb-slot ${state}${highlight ? " hl" : ""}${clickable ? " click" : ""}`} onClick={clickable ? onClick : undefined}
      role={clickable ? "button" : undefined}>
      <span className="tb-role">{icon} {title}</span>
      {person ? (
        <>
          <Avatar p={person} size={58} />
          <b className="tb-name">{person.nome}</b>
          <small className="tb-sub">{sub}</small>
          {cost != null && <span className="tb-cost">{fmt(cost)}</span>}
          {onRemove && <button className="tb-x" title="Remover do elenco" onClick={(e) => { e.stopPropagation(); onRemove(); }}>✕</button>}
        </>
      ) : (
        <>
          <span className="tb-empty">{state === "locked" ? "🔒" : "＋"}</span>
          <b className="tb-name">{state === "locked" ? "Bloqueado" : "Vaga aberta"}</b>
          <small className="tb-sub">{action}</small>
        </>
      )}
    </div>
  );
}

export function CriticsGauge({ value, label = "Nota prevista do filme", note, detail }: { value: number; label?: string; note?: string; detail?: string }) {
  const tone = criticsTone(value);
  const deg = Math.round((value / 100) * 360);
  return (
    <div className={`tb-gauge ${tone}`}>
      <div className="tb-ring" style={{ background: `conic-gradient(var(--g-c) ${deg}deg, rgba(255,255,255,.08) 0)` }}>
        <span>{value}%</span>
      </div>
      <div>
        <small>{label}</small>
        <b>{value >= 75 ? "Aclamado" : value >= 60 ? "Bem avaliado" : value >= 45 ? "Misto" : "Arriscado"}</b>
        {detail && <span className="tb-detail">{detail}</span>}
        {note && <em>{note}</em>}
      </div>
    </div>
  );
}

export function TeamBoard({ st, dispatch, p }: { st: GameState; dispatch: Dispatch<GameAction>; p: Production }) {
  const writer = p.writer ? getPerson(st, "roteiristas", p.writer.id) : null;
  const dir = p.dir ? getPerson(st, "diretores", p.dir.id) : null;
  const castOpen = p.stage === "cast" || (p.sequel && ["writer", "writing", "director"].includes(p.stage));
  const hasProt = p.cast.some((c) => c.role === "protagonista");
  const hasCoad = p.cast.some((c) => c.role === "coadjuvante");
  const pred = predictFilm(st, p);
  const fit = (x?: Person | null) => (x ? `afinidade ${Math.round(x.affin[p.genre] ?? 50)} · ⭐ ${x.fama}` : "");
  const open = (role: RoleKey, castRole?: CastRole) => dispatch({ type: "OPEN_PICKER", role, castRole });
  const missingNote = !writer ? "Sem roteirista, a previsão usa um nome mediano." : !dir ? "Sem direção, a previsão usa um nome mediano." : p.cast.length < 2 ? "Complete o elenco para afinar a previsão." : "Estimativa com a equipe atual.";
  return (
    <section className="team-board">
      <div className="tb-head">
        <div>
          <span className="section-kicker">EQUIPE DO FILME</span>
          <h3>Monte seu time</h3>
          <p>Roteiro e direção pesam mais na crítica; fama do elenco e tendência do gênero puxam o público. Quanto maior a nota, mais forte a bilheteria. Afinidade com o gênero faz diferença.</p>
        </div>
        <CriticsGauge value={pred.score} detail={`🍅 Crítica ${pred.critics}% · 🍿 Público ${pred.audience}%`} note={missingNote} />
      </div>
      <div className="tb-slots">
        <Slot
          state={writer ? (p.stage === "writing" ? "working" : "filled") : p.stage === "writer" ? "open" : "locked"}
          title="Roteiro" icon="✍️" person={writer} cost={p.writer?.cache}
          sub={p.stage === "writing" ? `Escrevendo · semana ${p.weekInStage || 0}/4` : fit(writer)}
          action="Escolha quem escreve" onClick={() => open("roteiristas")} highlight={p.stage === "writer"}
        />
        <Slot
          state={dir ? "filled" : p.stage === "director" ? "open" : "locked"}
          title="Direção" icon="🎬" person={dir} cost={p.dir?.cache} sub={fit(dir)}
          action={p.stage === "director" ? "Escolha quem dirige" : "Libera com o roteiro pronto"}
          onClick={() => open("diretores")} highlight={p.stage === "director"}
        />
        {p.cast.map((c, i) => {
          const person = getPerson(st, "elenco", c.id);
          if (!person) return null;
          const r = CAST_ROLE_TXT[c.role];
          return (
            <Slot key={c.id + i} state="filled" title={r.label} icon={r.icon} person={person} cost={c.cache} sub={fit(person)}
              onRemove={castOpen ? () => dispatch({ type: "REMOVE_CAST", idx: i }) : undefined} />
          );
        })}
        {!hasProt && (
          <Slot state={castOpen ? "open" : "locked"} title="Protagonista" icon="⭐" action={castOpen ? "Obrigatório · clique para escolher" : "Libera com a direção"}
            onClick={() => open("elenco", "protagonista")} highlight={castOpen} />
        )}
        {!hasCoad && (
          <Slot state={castOpen ? "open" : "locked"} title="Coadjuvante" icon="🎭" action={castOpen ? "Obrigatório · clique para escolher" : "Libera com a direção"}
            onClick={() => open("elenco", "coadjuvante")} highlight={castOpen && hasProt} />
        )}
        {castOpen && hasProt && hasCoad && p.cast.length < 10 && (
          <Slot state="open" title="Reforço" icon="➕" action={`Opcional · ${p.cast.length}/10 no elenco`} onClick={() => open("elenco")} />
        )}
      </div>
    </section>
  );
}

/** Três atalhos de contratação para a vaga aberta. */
export function SuggestionStrip({ st, dispatch, p, role, castRole, title }: {
  st: GameState; dispatch: Dispatch<GameAction>; p: Production; role: RoleKey; castRole?: CastRole; title: string;
}) {
  const list = suggestions(st, p, role, castRole);
  const all = (st.people[role] || []).filter((x) => x.status === "ativo").length;
  return (
    <section className="sugg">
      <div className="sugg-head">
        <div>
          <span className="section-kicker">SUGESTÕES PARA ESTE FILME</span>
          <h3>{title}</h3>
        </div>
        <button className="ghost" onClick={() => dispatch({ type: "OPEN_PICKER", role, castRole })}>{`Ver todos (${all}) →`}</button>
      </div>
      {list.length ? (
        <div className="sugg-grid">
          {list.map((s) => (
            <div key={s.person.id} className="sugg-card" onClick={() => dispatch({ type: "OPEN_PICKER", role, castRole })}>
              <span className="sugg-why">{s.icon} {s.why}</span>
              <div className="sugg-body">
                <Avatar p={s.person} size={54} />
                <div>
                  <b>{s.person.nome}</b>
                  <small>{roleWord(role, s.person)} · ⭐ {s.person.fama} · {s.fit.label} ({s.fit.score})</small>
                  <div className="sugg-nums">
                    <span>{fmt(s.cost)}</span>
                    <span className={`tc-pred-inline ${criticsTone(s.score)}`}>{`🎬 nota ${s.score}`}</span>
                  </div>
                </div>
              </div>
              <button className="tc-hire" onClick={(e) => { e.stopPropagation(); dispatch({ type: "QUICK_HIRE", role, id: s.person.id, castRole }); }}>
                {role === "elenco" && castRole ? `Contratar como ${CAST_ROLE_TXT[castRole].label.toLowerCase()}` : "Contratar"}
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="footnote">Ninguém disponível dentro do seu caixa e do seu rank agora. Veja a lista completa para outras opções.</p>
      )}
    </section>
  );
}
