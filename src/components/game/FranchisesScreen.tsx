import { useMemo, useState, type Dispatch } from "react";
import { STORY_STYLES } from "@/game/constants";
import { crossoverTeam, playerFranchiseFilms, reunionTeam } from "@/game/engine";
import { durationLabel, filmTitle, fmt, genreById } from "@/game/helpers";
import type { GameAction, GameState } from "@/game/types";
import { Avatar, PageHead, Poster, Segmented } from "./bits";

/* ------------------------------------------------------------------ */
/* Franquias: as séries do estúdio e o filme-reunião de cada uma.      */
/* ------------------------------------------------------------------ */

const valid = (x?: string) => !!x && x !== "Sem franquia" && x !== "Nova franquia";

type Card = { name: string; films: any[]; gross: number; best: any; critics: number | null; lastYear: number; genreId: string; inProgress: number; reunionBusy: boolean; reunionDone: boolean };

export function myFranchises(st: GameState): Card[] {
  const names = new Set<string>();
  ([...st.history, ...st.activeReleases] as any[]).forEach((f) => { if (f.isPlayer !== false && valid(f.franchise)) names.add(f.franchise); });
  return [...names].map((name) => {
    const films = playerFranchiseFilms(st, name);
    const g = (f: any) => Number(f.theatricalGlobal || f.theatrical || f.lifetimeGross || 0);
    const best = films.reduce((a, b) => (g(b) > g(a) ? b : a), films[0]);
    const rated = films.filter((f) => typeof f.critics === "number");
    const last = films[films.length - 1];
    const pending = ([...st.productions, ...st.scheduledReleases] as any[]).filter((p) => p.franchise === name);
    return {
      name, films, best, gross: films.reduce((a, f) => a + g(f), 0),
      critics: rated.length ? Math.round(rated.reduce((a, f) => a + f.critics, 0) / rated.length) : null,
      lastYear: Number(last?.releaseYear || last?.ano || 0), genreId: last?.genreId || "",
      inProgress: pending.length, reunionBusy: pending.some((p) => p.reunion === name),
      reunionDone: films.some((f) => f.reunion === name),
    };
  }).sort((a, b) => b.gross - a.gross);
}

export function FranchisesScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const list = useMemo(() => myFranchises(st), [st.history, st.activeReleases, st.productions, st.scheduledReleases]); // eslint-disable-line react-hooks/exhaustive-deps
  const [reunion, setReunion] = useState<string | null>(null);
  const [cross, setCross] = useState(false);
  return (
    <div className="screen frs-screen">
      <PageHead kicker="Estúdio" icon="🧩" title="Franquias" desc="Suas séries de filmes. Quando uma franquia tiver vários capítulos, reúna os protagonistas de todos eles num grande filme-evento." />
      {!list.length && (
        <div className="card mf-empty">
          <span>🧩</span>
          <b>Nenhuma franquia ainda</b>
          <p>Faça a sequência de um sucesso (ou crie uma nova franquia ao produzir) para começar sua primeira série.</p>
          <button className="launch" onClick={() => dispatch({ type: "SET_VIEW", view: "form" })}>Produzir um filme</button>
        </div>
      )}
      {list.length >= 2 && (
        <div className="card frs-cross">
          <span className="frs-cross-ico">⚡</span>
          <div>
            <b>Crossover de franquias</b>
            <small>Junte os heróis de duas ou mais séries suas num só filme. Os gêneros precisam conversar entre si e cada série precisa ter público.</small>
          </div>
          <button className="launch" onClick={() => setCross(true)}>Planejar crossover</button>
        </div>
      )}
      <div className="frs-grid">
        {list.map((c) => {
          const g = c.genreId ? genreById(c.genreId) : null;
          const canReunion = c.films.length >= 2 && !c.reunionBusy;
          return (
            <section key={c.name} className="card frs-card">
              <header className="frs-head">
                <span className="frs-ico">{g?.icone || "🧩"}</span>
                <div>
                  <h3>{c.name}</h3>
                  <small>{`${c.films.length} ${c.films.length === 1 ? "filme" : "filmes"}${c.inProgress ? ` · ${c.inProgress} em produção` : ""}${c.lastYear ? ` · último em ${c.lastYear}` : ""}`}</small>
                </div>
                {c.reunionDone && <span className="gs-pill live">🤝 Reunião feita</span>}
              </header>
              <div className="frs-posters">
                {c.films.slice(-5).map((f) => (
                  <div key={f.id} className="frs-poster">
                    <Poster genreId={f.genreId} title={filmTitle(f)} size="sm" film={f} />
                    <button type="button" onClick={() => dispatch({ type: "VIEW_FILM", id: f.id })}>{filmTitle(f)}</button>
                  </div>
                ))}
              </div>
              <div className="frs-stats">
                <div><small>Bilheteria</small><b>{fmt(c.gross)}</b></div>
                <div><small>Maior sucesso</small><b>{c.best ? filmTitle(c.best) : "—"}</b></div>
                <div><small>Crítica média</small><b>{c.critics != null ? `🍅 ${c.critics}%` : "—"}</b></div>
              </div>
              <div className="frs-actions">
                <button className="ghost" onClick={() => dispatch({ type: "VIEW_FRANCHISE", name: c.name })}>Ver franquia</button>
                <button className="launch" disabled={!canReunion} onClick={() => setReunion(c.name)}>
                  {c.reunionBusy ? "Reunião em produção" : c.films.length < 2 ? "Reunião: 2+ filmes" : "🤝 Criar Reunião"}
                </button>
              </div>
            </section>
          );
        })}
      </div>
      {cross && <CrossoverModal st={st} options={list.map((c) => c.name)} dispatch={dispatch} onClose={() => setCross(false)} />}
      {reunion && <ReunionModal st={st} franchise={reunion} dispatch={dispatch} onClose={() => setReunion(null)} />}
    </div>
  );
}

const ROLE_LABEL: Record<string, string> = { roteiro: "Roteiro", direcao: "Direção", protagonista: "Protagonista", coadjuvante: "Coadjuvante", apoio: "Apoio" };

/** Planejar o filme-reunião: nome, duração e classificação; o time vem pronto da franquia. */
export function ReunionModal({ st, franchise, dispatch, onClose, replaceId }: { st: GameState; franchise: string; dispatch: Dispatch<GameAction>; onClose: () => void; replaceId?: string }) {
  const team = useMemo(() => reunionTeam(st, franchise), [franchise]); // eslint-disable-line react-hooks/exhaustive-deps
  const last: any = team?.last || {};
  const longest = Math.max(120, ...(team?.films || []).map((f: any) => Number(f.duration) || 0));
  const [title, setTitle] = useState(`${franchise}: A Reunião`);
  const [duration, setDuration] = useState(String(Math.min(300, longest + 20)));
  const [rating, setRating] = useState<string>(last.rating || "PG-13");
  const [style, setStyle] = useState("rags-to-riches");
  const [keep, setKeep] = useState<Set<string>>(() => new Set((team?.members || []).filter((m) => m.available).map((m) => m.key)));
  if (!team) return null;
  const chosen = team.members.filter((m) => m.available && keep.has(m.key));
  const cost = chosen.reduce((a, m) => a + m.fee, 0);
  const dur = Number(duration);
  const durOk = Number.isFinite(dur) && dur >= 40 && dur <= 300;
  const leads = chosen.filter((m) => m.role === "protagonista").length;
  const toggle = (key: string) => setKeep((prev) => { const n = new Set(prev); if (n.has(key)) n.delete(key); else n.add(key); return n; });
  const groups: [string, typeof team.members][] = [
    ["Comando · melhor roteiro e direção da série", team.members.filter((m) => m.kind !== "cast")],
    ["Protagonistas · todos os heróis da franquia", team.members.filter((m) => m.role === "protagonista")],
    ["Coadjuvantes · até 2 de cada filme", team.members.filter((m) => m.role === "coadjuvante")],
  ];
  const g = genreById(team.genre);
  return (
    <div className="modalwrap" onClick={(e) => { if (e.currentTarget === e.target) onClose(); }}>
      <div className="modalcard sequel-modal reunion-modal">
        <div className="sequel-head">
          <Poster genreId={team.genre} title={title || franchise} size="md" />
          <div>
            <span className="gs-kicker">{`Capítulo ${team.chapter} · ${franchise} · ${g.icone} ${g.nome}`}</span>
            <h3>Filme-reunião</h3>
            <span className="gs-pill live">{`🔥 ${team.films.length} filmes, ${leads} ${leads === 1 ? "protagonista" : "protagonistas"}: o maior evento da franquia`}</span>
          </div>
        </div>
        <div className="sequel-body">
          <label>Título</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Liga Suprema" autoFocus />
          <div className="sequel-row">
            <div>
              <label>Duração (minutos)</label>
              <div className="dur-input">
                <input type="number" inputMode="numeric" min={40} max={300} value={duration} onChange={(e) => setDuration(e.target.value.replace(/\D/g, "").slice(0, 3))} />
                <span>{durOk ? durationLabel(duration) : "40 a 300"}</span>
              </div>
              <div className="dur-chips">{[130, 150, 170, 180, 200].map((d) => <button key={d} type="button" className={Number(duration) === d ? "on" : ""} onClick={() => setDuration(String(d))}>{d}</button>)}</div>
            </div>
            <div>
              <label>Classificação</label>
              <Segmented value={rating} options={["G", "PG", "PG-13", "R"].map((r) => ({ id: r, label: r }))} onChange={setRating} />
              <label>Estrutura do roteiro</label>
              <select value={style} onChange={(e) => setStyle(e.target.value)}>
                {STORY_STYLES.slice().sort((a, b) => b.tendencia - a.tendencia).map((x) => <option key={x.id} value={x.id}>{x.nome} · {x.tendencia}% tendência</option>)}
              </select>
            </div>
          </div>
          {groups.map(([label, ms]) => ms.length ? (
            <div key={label}>
              <label>{label} <small>· toque para incluir ou remover</small></label>
              <div className="team-list">
                {ms.map((m) => {
                  const on = m.available && keep.has(m.key);
                  return (
                    <button key={m.key} type="button" className={"team-row" + (on ? " on" : "") + (!m.available ? " off" : "")} disabled={!m.available} onClick={() => toggle(m.key)}>
                      <span className="team-check">{on ? "✓" : ""}</span>
                      <Avatar p={m.person} size={36} />
                      <span className="team-copy"><b>{m.person.nome}</b><small>{`${ROLE_LABEL[String(m.role)] || m.role} · ${m.from} · ⭐ ${m.person.fama}${m.reason ? ` · ${m.reason}` : ""}`}</small></span>
                      <span className="team-fee">{m.available ? fmt(m.fee) : "—"}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null)}
          {!leads && <p className="footnote">Nenhum protagonista disponível: escolha os heróis na produção.</p>}
          <p className="footnote">🎯 A reunião chega com a expectativa de todos os capítulos somados. Com qualidade à altura e uma campanha maior que a dos filmes anteriores, tende a superar o maior sucesso da franquia.</p>
          <div className="sequel-summary">
            <div><small>Cachês do elenco</small><b>{fmt(cost)}</b></div>
            <div><small>Caixa depois</small><b className={st.money - cost >= 0 ? "" : "neg"}>{fmt(st.money - cost)}</b></div>
            <div><small>Maior da franquia</small><b>{fmt(team.best)}</b></div>
          </div>
          <div className="sequel-actions">
            <button className="ghost" onClick={onClose}>Cancelar</button>
            <button className="launch" disabled={!title.trim() || !durOk || st.money < cost || team.inProgress} onClick={() => { dispatch({ type: "CREATE_REUNION", franchise, title: title.trim(), rating, duration: dur, style, keep: chosen.map((m) => m.key), replaceId }); onClose(); }}>
              {team.inProgress ? "Reunião já em produção" : `Iniciar reunião · ${fmt(cost)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Crossover: escolher as franquias, ver se há público e montar o elenco. */
function CrossoverModal({ st, options, dispatch, onClose }: { st: GameState; options: string[]; dispatch: Dispatch<GameAction>; onClose: () => void }) {
  const [names, setNames] = useState<string[]>(options.slice(0, 2));
  const team = useMemo(() => crossoverTeam(st, names), [names]); // eslint-disable-line react-hooks/exhaustive-deps
  const autoTitle = names.join(" × ");
  const [title, setTitle] = useState("");
  const [duration, setDuration] = useState("160");
  const [rating, setRating] = useState<string>("PG-13");
  const [drop, setDrop] = useState<Set<string>>(() => new Set());
  const pickName = (n: string) => setNames((prev) => (prev.includes(n) ? prev.filter((x) => x !== n) : prev.length >= 3 ? [...prev.slice(1), n] : [...prev, n]));
  const chosen = (team?.members || []).filter((m) => m.available && !drop.has(m.key));
  const cost = chosen.reduce((a, m) => a + m.fee, 0);
  const dur = Number(duration);
  const durOk = Number.isFinite(dur) && dur >= 40 && dur <= 300;
  const check = team?.check;
  const leads = chosen.filter((m) => m.role === "protagonista").length;
  const toggle = (key: string) => setDrop((prev) => { const n = new Set(prev); if (n.has(key)) n.delete(key); else n.add(key); return n; });
  const hype = check ? Math.round(check.hype * 100) : 0;
  const finalTitle = (title || autoTitle).trim();
  return (
    <div className="modalwrap" onClick={(e) => { if (e.currentTarget === e.target) onClose(); }}>
      <div className="modalcard sequel-modal reunion-modal">
        <div className="sequel-head">
          <Poster genreId={team?.genre || "acao"} title={finalTitle || "Crossover"} size="md" />
          <div>
            <span className="gs-kicker">⚡ Crossover</span>
            <h3>Junte suas franquias</h3>
            {check && <span className={"gs-pill " + (check.ok ? "live" : "")}>{check.ok ? `🔥 Interesse do público: ${hype}%` : "⚠️ Ainda não dá"}</span>}
          </div>
        </div>
        <div className="sequel-body">
          <label>Franquias <small>· escolha 2 ou 3</small></label>
          <div className="dur-chips cross-chips">
            {options.map((n) => <button key={n} type="button" className={names.includes(n) ? "on" : ""} onClick={() => pickName(n)}>{n}</button>)}
          </div>
          {check && !check.ok && <ul className="cross-problems">{check.problems.map((p) => <li key={p}>{p}</li>)}</ul>}
          <label>Título</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={autoTitle || "Ex.: Choque de Mundos"} />
          <div className="sequel-row">
            <div>
              <label>Duração (minutos)</label>
              <div className="dur-input">
                <input type="number" inputMode="numeric" min={40} max={300} value={duration} onChange={(e) => setDuration(e.target.value.replace(/\D/g, "").slice(0, 3))} />
                <span>{durOk ? durationLabel(duration) : "40 a 300"}</span>
              </div>
            </div>
            <div>
              <label>Classificação</label>
              <Segmented value={rating} options={["G", "PG", "PG-13", "R"].map((r) => ({ id: r, label: r }))} onChange={setRating} />
            </div>
          </div>
          {team && check?.ok && (
            <div>
              <label>Elenco e equipe <small>· toque para incluir ou remover</small></label>
              <div className="team-list">
                {team.members.filter((m) => m.role !== "coadjuvante").map((m) => {
                  const on = m.available && !drop.has(m.key);
                  return (
                    <button key={m.key} type="button" className={"team-row" + (on ? " on" : "") + (!m.available ? " off" : "")} disabled={!m.available} onClick={() => toggle(m.key)}>
                      <span className="team-check">{on ? "✓" : ""}</span>
                      <Avatar p={m.person} size={36} />
                      <span className="team-copy"><b>{m.person.nome}</b><small>{`${ROLE_LABEL[String(m.role)] || m.role} · ${m.from} · ⭐ ${m.person.fama}${m.reason ? ` · ${m.reason}` : ""}`}</small></span>
                      <span className="team-fee">{m.available ? fmt(m.fee) : "—"}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <p className="footnote">🎯 O crossover soma os fãs das séries (com sobreposição). Gêneros parecidos e séries amadas rendem mais; uma campanha tímida desperdiça o evento.</p>
          <div className="sequel-summary">
            <div><small>Cachês</small><b>{fmt(cost)}</b></div>
            <div><small>Caixa depois</small><b className={st.money - cost >= 0 ? "" : "neg"}>{fmt(st.money - cost)}</b></div>
            <div><small>Protagonistas</small><b>{leads}</b></div>
          </div>
          <div className="sequel-actions">
            <button className="ghost" onClick={onClose}>Cancelar</button>
            <button className="launch" disabled={!team || !check?.ok || !finalTitle || !durOk || st.money < cost} onClick={() => {
              dispatch({ type: "CREATE_CROSSOVER", names, title: finalTitle, rating, duration: dur, keep: chosen.map((m) => m.key) });
              onClose();
            }}>{`Iniciar crossover · ${fmt(cost)}`}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
