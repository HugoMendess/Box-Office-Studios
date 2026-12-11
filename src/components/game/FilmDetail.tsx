import { downloadPosterPng } from "./PosterArt";
import { useMemo, useState, type Dispatch } from "react";
import { CRITICS_NAME, CROWD_NAME, G, STORY_STYLES } from "@/game/constants";
import { contractCost, extendedCutOffer, isBigTrailerFilm, isDuoTrailerFilm, isSmallTrailerFilm, projectOpening, sequelTeam, stageLabel, talentLocked, trailerPlan, TRAILER_LABEL } from "@/game/engine";
import { cinemaLetter, durationLabel, fmt, gameDateLabel, premiumFormatGross, genreById, weeksBetween, futureReleaseOptions, getPerson, isPersonBusy } from "@/game/helpers";
import { criticsVisibleAt, findAnyFilm, weeksUntilRelease, type AnyFilm } from "@/game/lookup";
import type { ActiveRelease, GameAction, GameState, Production, TrailerDrop, TrailerKind } from "@/game/types";
import { Avatar, MarketingOptions, Poster, Segmented, Stat, gradeTone, posterInfoOf } from "./bits";
import { TrailerViewer, type TrailerVideo } from "./TrailerViewer";
import { synopsisOf } from "@/game/synopsis";
import { AWARDS_CAMPAIGNS } from "@/game/awards";
import { TrackingPanel } from "./Tracking";
import { STUDIO_RANKS, famousRankNeeded, rankIdx } from "@/game/progression";

/** Trailers do filme: calendário previsto e resultado de cada um (continuam na página depois da estreia). */
function TrailerPanel({ st, p, film, weeksLeft, released }: { st: GameState; p: any; film: AnyFilm; weeksLeft: number; released: boolean }) {
  const [open, setOpen] = useState<TrailerVideo | null>(null);
  if (!p && !film) return null;
  const src: any = p || {};
  let drops: TrailerDrop[] = [...(src.trailer ? [{ ...src.trailer, kind: "oficial" }] : []), ...(src.trailers || [])];
  // Saves antigos: recupera do histórico de trailers (pelo id ou pelo título do seu filme).
  if (!drops.length) {
    const log = (st.trailerLog || []).filter((e) => e.filmId === film.id || (film.isPlayer && e.player && e.titulo === film.title));
    drops = log.map((e) => ({ kind: e.kind, views: e.views, total: e.total, likes: e.likes, reception: e.reception, boost: 0, weeksLeft: Math.max(0, weeksBetween(e.year, e.week, film.releaseYear, film.releaseWeek)), year: e.year, week: e.week } as TrailerDrop));
  }
  const budget = Number(src.producao || src.filmBudget || 0);
  const genre = String(src.genre || src.genreId || film.genreId || "");
  const plan: { kind: TrailerKind; at: number }[] = released ? [] : src.trailerPlan || trailerPlan(isSmallTrailerFilm(genre, budget), Math.max(0, weeksLeft), isBigTrailerFilm(genre, budget), isDuoTrailerFilm(genre), src.modo === "streaming");
  const pending = plan.filter((s) => !drops.some((d) => d.kind === s.kind));
  if (!drops.length && !pending.length) return null;
  const total = drops.reduce((a, d) => a + Number(d.boost || 0), 0);
  const fmtViews = (v: number) => `${v >= 10 ? Math.round(v) : v.toFixed(1)}M`;
  const verdict = (r: string) => (r === "love" ? "🔥 Os fãs amaram" : r === "ok" ? "🙂 Recepção morna" : "💀 A internet detonou");
  const video = (d: TrailerDrop): TrailerVideo => ({ filmId: film.id, titulo: film.title, studio: film.studioNome, genreId: film.genreId, kind: d.kind, views: d.views, likes: d.likes, reception: d.reception, year: d.year, week: d.week, viral: !!src.trailerViral, total: d.total, poster: posterInfoOf({ ...src, ...film }) });
  return (
    <section className="film-panel trailer-panel">
      <header><h3>🎬 Trailers</h3><span className="sub">{drops.length ? (total ? `efeito na estreia: ${total >= 0 ? "+" : ""}${(total * 100).toFixed(1)}% · toque para assistir` : "toque para assistir") : "lançados automaticamente"}</span></header>
      <div className="trailer-list">
        {drops.map((d, i) => (
          <div key={i} className={`trailer-item clickable ${d.reception}`} role="button" tabIndex={0} onClick={() => setOpen(video(d))} onKeyDown={(e) => { if (e.key === "Enter") setOpen(video(d)); }}>
            <div className="trailer-item-head"><b><span className="tw-play">▶</span>{TRAILER_LABEL[d.kind] || "Trailer"}</b><small>{`${d.weeksLeft} ${d.weeksLeft === 1 ? "semana" : "semanas"} antes · ${verdict(d.reception)}`}</small></div>
            <div className="trailer-stats">
              <div><small>Views 24h</small><b>{fmtViews(d.views)}</b></div>
              <div><small>Views totais</small><b>{fmtViews(Math.max(d.views, d.total || 0))}</b></div>
              <div><small>Curtidas</small><b>{d.likes}%</b></div>
              <div><small>Estreia</small><b className={d.boost >= 0 ? "pos" : "neg"}>{`${d.boost >= 0 ? "+" : ""}${(d.boost * 100).toFixed(1)}%`}</b></div>
            </div>
          </div>
        ))}
        {pending.map((s) => (
          <div key={s.kind} className="trailer-item pending">
            <div className="trailer-item-head"><b>{TRAILER_LABEL[s.kind]}</b><small>{weeksLeft > s.at ? `sai faltando ${s.at} ${s.at === 1 ? "semana" : "semanas"} · em ${weeksLeft - s.at} ${weeksLeft - s.at === 1 ? "semana" : "semanas"}` : "sai nesta semana"}</small></div>
          </div>
        ))}
      </div>
      {open && <TrailerViewer video={open} nowYear={st.ano} nowWeek={st.week} onClose={() => setOpen(null)} />}
    </section>
  );
}

function Ratings({ film, criticsAvailable, audienceAvailable }: { film: AnyFilm; criticsAvailable: boolean; audienceAvailable: boolean }) {
  const critics = film.critics;
  const audience = film.audience;
  return (
    <div className="ratingbox">
      <div>
        <b>{criticsAvailable && critics != null ? Math.round(critics) + "%" : "—"}</b>
        <small>Crítica · {CRITICS_NAME}</small>
      </div>
      <div>
        <b>{audienceAvailable && audience != null ? Math.round(audience) + "%" : "—"}</b>
        <small>Público · {CROWD_NAME}</small>
      </div>
      <div>
        <b>{audienceAvailable ? (film.cinemaScore || (audience != null ? cinemaLetter(audience) : "—")) : "—"}</b>
        <small>{CROWD_NAME}</small>
      </div>
    </div>
  );
}

function weekendNumberFor(f: any, targetAbs: number, startYear: number) {
  const year = Number(f.releaseYear || f.ano || 0);
  const week = Number(f.releaseWeek || f.week || 0);
  if (!year || !week) return -1;
  const startAbs = (year - startYear) * 52 + (week - 1);
  return targetAbs - startAbs;
}

function firstPlaceWeekends(st: GameState, film: AnyFilm) {
  const all = [
    ...(st.history || []),
    ...(st.releasedFilms || []),
    ...(st.activeReleases || []),
    ...(st.marketFilms || []).filter((f: any) => f.stage !== "upcoming"),
  ];
  const unique = Array.from(new Map(all.map((f: any) => [f.id, f])).values());
  if (!film.weeklyUS?.length) return { us: 0, global: 0 };
  const startAbs = (Number(film.releaseYear || 0) - st.startYear) * 52 + (Number(film.releaseWeek || 0) - 1);
  let us = 0, global = 0;
  const usWeekends: number[] = [], globalWeekends: number[] = [];
  film.weeklyUS.forEach((filmUS, i) => {
    const targetAbs = startAbs + i;
    const filmGlobal = Number(film.weeklyGlobal?.[i] || 0);
    let usRank = 1, globalRank = 1;
    unique.forEach((other: any) => {
      if (other.id === film.id) return;
      const j = weekendNumberFor(other, targetAbs, st.startYear);
      if (j < 0) return;
      const otherUS = Number(other.weeklyUS?.[j] || 0);
      const otherGlobal = Number(other.weeklyGlobal?.[j] || 0);
      if (otherUS > filmUS) usRank++;
      if (otherGlobal > filmGlobal) globalRank++;
    });
    if (usRank === 1) { us++; usWeekends.push(i + 1); }
    if (globalRank === 1) { global++; globalWeekends.push(i + 1); }
  });
  return { us, global, usWeekends, globalWeekends };
}

function BoxOfficeRecords({ st, film }: { st: GameState; film: AnyFilm }) {
  const stored = (film.source as any)?.boxOfficeRecords || [];
  const currentStream = (film.source as any)?.streamingRecord;
  if (!stored.length && !currentStream) return null;
  return <div><section className="film-panel"><header><h3>🏆 Recordes</h3></header>
    {stored.slice().sort((a:any,b:any) => a.rank - b.rank).map((r:any, i:number) => <div className="deal-row" key={i}><b>{r.category}</b><span>Top {r.rank} · {r.year}</span></div>)}
    {currentStream && <div className="deal-row"><b>📺 Estreia Top 5 no streaming</b><span>Top {currentStream.rank} · {currentStream.year} · {currentStream.platform}</span></div>}
  </section></div>;
}
const CAST_ROLES: { id: "protagonista" | "coadjuvante" | "apoio"; label: string; icon: string; hint: string }[] = [
  { id: "protagonista", label: "Protagonista", icon: "⭐", hint: "peso máximo na bilheteria" },
  { id: "coadjuvante", label: "Coadjuvante", icon: "🎭", hint: "apoio forte ao elenco" },
  { id: "apoio", label: "Apoio", icon: "🎬", hint: "participação menor" },
];

function AddToFilmModal({ st, dispatch, person, onClose }: { st: GameState; dispatch: Dispatch<GameAction>; person: any; onClose: () => void }) {
  const open = st.productions.filter((p) => p.stage === "cast" || (p.sequel && ["writer", "writing", "director"].includes(p.stage)));
  const cost = contractCost(st, person);
  const busy = isPersonBusy(st, person.id);
  const locked = talentLocked(st, person.fama);
  const poor = st.money < cost;
  const blocker = busy ? `${person.nome} está filmando outro projeto no momento.`
    : locked ? `${person.nome} só trabalha com estúdios de rank ${STUDIO_RANKS[famousRankNeeded(person.fama)].nome} ou maior.`
    : poor ? `Caixa insuficiente: o cachê é ${fmt(cost)}.` : null;
  return (
    <div className="modalwrap" id="addCastModal" onClick={(e) => { if ((e.target as HTMLElement).id === "addCastModal") onClose(); }}>
      <div className="modalcard cast-add">
        <header className="cast-add-head">
          <Avatar p={person} size={56} />
          <div>
            <span className="gs-kicker">Escalar para um filme</span>
            <h3>{person.nome}</h3>
            <small>⭐ Fama {Math.round(person.fama)} · cachê estimado <b>{fmt(cost)}</b></small>
          </div>
          <button className="trk-toast-x" aria-label="Fechar" onClick={onClose}>×</button>
        </header>
        {blocker && <div className="cast-add-warn">⚠️ {blocker}</div>}
        {open.length === 0 ? (
          <div className="empty-state">🎬<b>Nenhum filme com seleção de elenco aberta.</b><span>Crie uma produção e avance até a etapa de elenco para escalar {person.nome}.</span>
            <button className="ghost" onClick={() => { onClose(); dispatch({ type: "SET_VIEW", view: "form" }); }}>Ir para Produzir</button>
          </div>
        ) : (
          <div className="cast-add-list">
            {open.map((p) => {
              const g = genreById(p.genre);
              const aff = Math.round(person.affin?.[p.genre] || 0);
              const inCast = p.cast.some((c) => c.id === person.id);
              const count = (r: string) => p.cast.filter((c) => (c.role || "coadjuvante") === r).length;
              return (
                <div key={p.id} className="cast-add-film">
                  <div className="cast-add-film-head">
                    <Poster genreId={p.genre} title={p.titulo || "Sem título"} size="sm" />
                    <div>
                      <b>{p.titulo || "Sem título"}</b>
                      <small>{g.icone} {g.nome} · {p.cast.length} no elenco</small>
                      <span className={"cast-aff " + (aff >= 70 ? "good" : aff >= 45 ? "mid" : "bad")}>Afinidade com {g.nome.toLowerCase()}: {aff}</span>
                    </div>
                  </div>
                  {inCast ? <div className="cast-add-in">✅ Já faz parte do elenco</div> : (
                    <div className="cast-add-roles">
                      {CAST_ROLES.map((r) => (
                        <button key={r.id} disabled={!!blocker} onClick={() => { dispatch({ type: "USE_PERSON_IN_PRODUCTION", id: person.id, role: r.id, prodId: p.id }); onClose(); }}>
                          <span className="i">{r.icon}</span>
                          <b>{r.label}</b>
                          <small>{count(r.id) ? `${count(r.id)} no papel` : r.hint}</small>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function PersonFilmographyScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const personId = st.viewingPerson?.id;
  const person = personId ? getPerson(st, "elenco", personId) : null;
  const [adding, setAdding] = useState(false);
  const [allAff, setAllAff] = useState(false);
  if (!person) return <div className="card"><button className="ghost" onClick={() => dispatch({ type: "NAV_BACK" })}>← Voltar</button><p>Elenco não encontrado.</p></div>;

  const raw = Array.from(new Map([
    ...(st.history || []), ...(st.releasedFilms || []), ...(st.activeReleases || []), ...(st.scheduledReleases || []), ...(st.productions || []),
  ].map((f: any) => [f.id, f])).values()).filter((f: any) => (f.castIds || f.cast || []).some((c: any) => (c.id || c) === person.id));
  const films = raw.map((f: any) => {
    const slot = (f.castIds || f.cast || []).find((c: any) => (c.id || c) === person.id);
    const role: "protagonista" | "coadjuvante" | "apoio" = slot?.role || "apoio";
    const any = findAnyFilm(st, f.id);
    const gross = Number(any?.theatrical || 0);
    const awards: string[] = any?.awards || f.awards || [];
    const noms: string[] = any?.nominations || f.nominations || [];
    const lead = person.genero === "F" ? "Melhor Atriz" : "Melhor Ator";
    const supp = lead + " Coadjuvante";
    const actingCat = role === "protagonista" ? lead : role === "coadjuvante" ? supp : null;
    const status = f.stage === "cast" || f.stage === "setup" || f.stage === "writing" || f.stage === "directing" || f.stage === "filming" || f.stage === "post"
      ? "producao" : f.stage === "scheduled" || any?.kind === "scheduled" ? "agendado" : any?.kind === "active" ? "cartaz" : "lancado";
    return {
      id: f.id, titulo: any?.titulo || f.titulo || "Sem título", genreId: any?.genreId || f.genre, role, gross,
      year: any?.releaseYear || f.releaseYear || f.ano || st.ano, week: any?.releaseWeek || f.releaseWeek || 1,
      critics: any?.critics ?? null, studio: any?.studioNome || st.studio, status,
      won: !!actingCat && awards.includes(actingCat), nominated: !!actingCat && (noms.includes(actingCat) || awards.includes(actingCat)),
    };
  }).sort((a, b) => (b.year * 52 + b.week) - (a.year * 52 + a.week));

  const released = films.filter((f) => f.status === "lancado" || f.status === "cartaz");
  const total = released.reduce((a, f) => a + f.gross, 0);
  const best = released.slice().sort((a, b) => b.gross - a.gross)[0];
  const leads = films.filter((f) => f.role === "protagonista").length;
  const wins = films.filter((f) => f.won).length;
  const noms = films.filter((f) => f.nominated).length;
  const critAvg = released.filter((f) => f.critics != null).reduce((a, f, _i, arr) => a + Number(f.critics) / arr.length, 0);
  const affin = G.map((g) => ({ g, v: Math.round(person.affin?.[g.id] || 0) })).sort((a, b) => b.v - a.v);
  const top = affin[0]?.g;
  const fame = Math.round(person.fama);
  const tier = fame >= 85 ? "Superestrela" : fame >= 70 ? "Estrela de primeira linha" : fame >= 50 ? "Nome em ascensão" : fame >= 30 ? "Ator de carreira" : "Revelação";
  const busy = isPersonBusy(st, person.id);
  const locked = talentLocked(st, person.fama);
  const cost = contractCost(st, person);
  const avail = person.status !== "ativo" ? { t: "Aposentado(a)", c: "off" } : busy ? { t: "Filmando outro projeto", c: "busy" } : locked ? { t: `Exige rank ${STUDIO_RANKS[famousRankNeeded(person.fama)].nome}`, c: "lock" } : { t: "Disponível para contratar", c: "ok" };
  const roleTxt = { protagonista: "⭐ Protagonista", coadjuvante: "🎭 Coadjuvante", apoio: "🎬 Apoio" } as const;
  const statusTxt: Record<string, string> = { producao: "🎥 Em produção", agendado: "📅 Agendado", cartaz: "🍿 Em cartaz", lancado: "" };
  const R = 52, C = 2 * Math.PI * R;

  return (
    <div className="pp">
      <button className="ghost pp-back" onClick={() => dispatch({ type: "NAV_BACK" })}>← Voltar</button>

      <section className="pp-hero" data-genre={top?.id}>
        <div className="pp-hero-bg" aria-hidden="true"><span>{top?.icone}</span></div>
        <div className="pp-portrait">
          <svg viewBox="0 0 120 120" className="pp-ring" aria-hidden="true">
            <circle cx="60" cy="60" r={R} className="trk" />
            <circle cx="60" cy="60" r={R} className="val" strokeDasharray={C} strokeDashoffset={C * (1 - fame / 100)} />
          </svg>
          <Avatar p={person} size={112} />
          <span className="pp-fame">⭐ {fame}</span>
        </div>
        <div className="pp-id">
          <span className="gs-kicker">{person.genero === "F" ? "Atriz" : "Ator"} · {tier}</span>
          <h1>{person.nome}</h1>
          <div className="pp-tags">
            <span>{person.idade} anos</span>
            <span className={"pp-avail " + avail.c}><i />{avail.t}</span>
            {top && <span>{top.icone} Especialista em {top.nome.toLowerCase()}</span>}
          </div>
          {person.status === "ativo" && (
            <div className="pp-cta">
              <button className="launch" onClick={() => setAdding(true)}>＋ Adicionar a um filme</button>
              <span>Cachê estimado <b>{fmt(cost)}</b></span>
            </div>
          )}
        </div>
      </section>
      {adding && <AddToFilmModal st={st} dispatch={dispatch} person={person} onClose={() => setAdding(false)} />}

      <section className="pp-stats">
        <div><small>Filmes</small><b>{films.length}</b><em>{leads} como protagonista</em></div>
        <div><small>Bilheteria da carreira</small><b className="gold">{fmt(total)}</b><em>{released.length === 1 ? "1 lançado" : `${released.length} lançados`}</em></div>
        <div><small>Maior sucesso</small><b className="sm">{best ? best.titulo : "—"}</b><em>{best ? fmt(best.gross) : "ainda sem estreias"}</em></div>
        <div><small>Prêmios de atuação</small><b>🏆 {wins}</b><em>{noms === 1 ? "1 indicação" : `${noms} indicações`}</em></div>
        <div><small>Crítica média</small><b>{critAvg ? Math.round(critAvg) + "%" : "—"}</b><em>nos filmes lançados</em></div>
      </section>

      <div className="pp-grid">
        <section className="pp-box">
          <header><h3>🎯 Afinidade por gênero</h3><small>Quanto maior, melhor a atuação e a bilheteria no gênero</small></header>
          <div className="pp-aff">
            {(allAff ? affin : affin.slice(0, 6)).map(({ g, v }, i) => (
              <div key={g.id} className={"pp-aff-row" + (i < 3 ? " fav" : "") + (v >= 70 ? " hi" : v >= 45 ? " mid" : " lo")}>
                <span className="n">{g.icone} {g.nome}</span>
                <span className="bar"><i style={{ width: v + "%" }} /></span>
                <b>{v}</b>
              </div>
            ))}
          </div>
          {affin.length > 6 && <button className="ghost pp-more" onClick={() => setAllAff(!allAff)}>{allAff ? "Mostrar menos" : `Ver todos os ${affin.length} gêneros`}</button>}
        </section>

        <section className="pp-box">
          <header><h3>🎬 Filmografia</h3><small>{films.length ? "Toque num filme para ver os detalhes" : ""}</small></header>
          {films.length === 0 ? (
            <div className="empty-state">🎞️<b>Ainda sem filmes com o seu estúdio.</b><span>Escale {person.nome} e comece essa história.</span></div>
          ) : (
            <div className="pp-films">
              {films.map((f) => (
                <button key={f.id} className={"pp-film" + (f.role === "protagonista" ? " lead" : "")} onClick={() => dispatch({ type: "VIEW_FILM", id: f.id })}>
                  <Poster genreId={f.genreId} title={f.titulo} size="sm" film={f} />
                  <span className="pp-film-info">
                    <b>{f.titulo}</b>
                    <small>{f.year} · {genreById(f.genreId).nome}</small>
                    <span className="pp-film-tags">
                      <span className={"pp-role " + f.role}>{roleTxt[f.role]}</span>
                      {f.won ? <span className="pp-award">🏆 Venceu</span> : f.nominated ? <span className="pp-award nom">🎖️ Indicado</span> : null}
                      {statusTxt[f.status] && <span className="pp-st">{statusTxt[f.status]}</span>}
                    </span>
                  </span>
                  <span className="pp-film-gross">{f.gross > 0 ? fmt(f.gross) : <small className="pp-soon">{f.status === "agendado" ? "estreia em " + f.year : "em breve"}</small>}{f.critics != null && f.gross > 0 && <small>🍅 {Math.round(Number(f.critics))}%</small>}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/** Versão do diretor / edição estendida para o home video. */
function ExtendedCutCard({ r, dispatch }: { r: ActiveRelease; dispatch: Dispatch<GameAction> }) {
  if (r.extendedCut) {
    return (
      <div className="fest-card done good" style={{ margin: "12px 0" }}>
        <div className="test-screen-head"><span>🎞️</span><div><b>Versão do diretor encomendada</b><small>{`Cenas inéditas e extras: VOD +${Math.round(r.extendedCut.boost * 50)}% e Blu-ray +${Math.round(r.extendedCut.boost * 100)}%.`}</small></div></div>
      </div>
    );
  }
  const offer = extendedCutOffer(r as any);
  if (!offer) return null;
  const good = offer.gain > offer.cost * 1.2;
  return (
    <div className="fest-card" style={{ margin: "12px 0" }}>
      <div className="test-screen-head"><span>🎞️</span><div><b>Versão do diretor / edição estendida</b><small>Cenas cortadas, final alternativo e making of para o VOD e o Blu-ray. Rende mais em filmes amados pelo público e em gêneros de fãs (ação, super-herói, fantasia, ficção, terror, animação).</small></div></div>
      <div className="fest-opts two">
        <button className="reshoot-opt" onClick={() => dispatch({ type: "EXTENDED_CUT", releaseId: r.id })}>
          <b>🎬 Lançar versão do diretor</b>
          <span>{`Custo ${fmt(offer.cost)}`}</span>
          <small>{`Retorno estimado: ~${fmt(offer.gain)}${good ? "" : " (o público não pediu: arriscado)"}`}</small>
        </button>
      </div>
    </div>
  );
}

/** Campanha de premiação do ano: verba para conquistar os votantes antes da cerimônia. */
function AwardsCampaignCard({ st, filmId, critics, dispatch }: { st: GameState; filmId: string; critics: number; dispatch: Dispatch<GameAction> }) {
  const tier = st.awardsCampaigns?.[filmId] || 0;
  const current = AWARDS_CAMPAIGNS.find((c) => c.tier === tier);
  const paid = current?.cost || 0;
  return (
    <div className={"fest-card" + (tier ? " done good" : "")} style={{ margin: "12px 0" }}>
      <div className="test-screen-head"><span>🏆</span><div>
        <b>{current ? `${current.name} em andamento` : "Campanha de premiação"}</b>
        <small>{current
          ? `Os votantes estão sendo cortejados até a cerimônia do fim de ${st.ano}.${critics < 65 ? " Com crítica abaixo de 65%, o efeito é bem menor." : ""}`
          : `Invista para colocar o filme na conversa dos prêmios de ${st.ano}. Ajuda a conseguir indicações e vitórias, mas não faz milagre com filme mal avaliado.`}</small>
      </div></div>
      {tier < 2 && (
        <div className="fest-opts two">
          {AWARDS_CAMPAIGNS.filter((c) => c.tier > tier).map((c) => (
            <button key={c.tier} className="reshoot-opt" onClick={() => dispatch({ type: "AWARDS_CAMPAIGN", filmId, tier: c.tier })}>
              <b>{c.tier === 1 ? "🎞️ " : "📣 "}{c.name}</b>
              <span>{fmt(c.cost - paid)}</span>
              <small>{c.desc}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function FilmDetailScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const [showSequelModal, setShowSequelModal] = useState(false);
  const film = st.viewingFilm ? findAnyFilm(st, st.viewingFilm) : null;
  if (!film) {
    return (
      <div className="card">
        <button className="ghost" onClick={() => dispatch({ type: "NAV_BACK" })}>
          ← Voltar
        </button>
        <p>Filme não encontrado.</p>
      </div>
    );
  }
  const active = film.kind === "active" ? (film.source as ActiveRelease) : null;
  const weeksLeft = weeksUntilRelease(st, film.releaseYear, film.releaseWeek);
  const upcoming = film.kind === "scheduled" || film.stage === "upcoming" || (film.kind === "production" && film.stage === "ready");
  const streamingTotal = (film.streamHistory || []).reduce((a, d) => a + d.bid, 0);
  const releaseWeeks = film.releaseYear != null && film.releaseWeek != null ? weeksUntilRelease(st, film.releaseYear, film.releaseWeek) : Infinity;
  const hasReleaseDate = film.releaseYear != null && film.releaseWeek != null && (film.kind !== "production" || !!(film.source as any)?.releaseDateSelected);
  const criticsAvailable = hasReleaseDate && criticsVisibleAt(film.critics, releaseWeeks);
  const audienceAvailable = hasReleaseDate && film.audience != null && (film.kind === "active" || film.kind === "history" || (film.kind !== "scheduled" && releaseWeeks <= 0));
  const firstPlace = firstPlaceWeekends(st, film);
  const rereleaseHistory = Array.isArray((film.source as any)?.rereleaseHistory) ? ((film.source as any).rereleaseHistory as any[]) : [];
  const originalUS = Array.isArray(film.weeklyUS) ? film.weeklyUS : [];
  const originalIntl = Array.isArray(film.weeklyIntl) ? film.weeklyIntl : [];
  const originalGlobal = Array.isArray(film.weeklyGlobal) ? film.weeklyGlobal : [];
  const originalWeekendCount = rereleaseHistory.length > 0 ? Math.max(12, originalGlobal.length, originalUS.length, originalIntl.length) : Math.max(originalGlobal.length, originalUS.length, originalIntl.length);
  const weekendRows: Array<{ number: number; us: number; intl: number; global: number; rerelease: boolean; note?: string }> = [];
  for (let i = 0; i < originalWeekendCount; i++) {
    weekendRows.push({
      number: i + 1,
      us: Number(originalUS[i] || 0),
      intl: Number(originalIntl[i] || 0),
      global: Number(originalGlobal[i] || 0),
      rerelease: false,
    });
  }
  let nextWeekend = originalWeekendCount + 1;
  rereleaseHistory.forEach((rr: any, rrIndex: number) => {
    const usSeries = Array.isArray(rr.weeklyUS) ? rr.weeklyUS : [];
    const intlSeries = Array.isArray(rr.weeklyIntl) ? rr.weeklyIntl : [];
    const globalSeries = Array.isArray(rr.weeklyGlobal) ? rr.weeklyGlobal : [];
    const count = Math.max(usSeries.length, intlSeries.length, globalSeries.length);
    for (let i = 0; i < count; i++) {
      weekendRows.push({
        number: nextWeekend++,
        us: Number(usSeries[i] || 0),
        intl: Number(intlSeries[i] || 0),
        global: Number(globalSeries[i] || (Number(usSeries[i] || 0) + Number(intlSeries[i] || 0))),
        rerelease: true,
        note: `Relançamento ${rrIndex + 1} · ${i + 1}º fim de semana`,
      });
    }
  });
  let cumulativeGlobal = 0;
  weekendRows.forEach((row) => { cumulativeGlobal += row.global; (row as any).cumulativeGlobal = cumulativeGlobal; });

  const source = film.source as any;
  const grade = film.cinemaScore || (film.audience != null ? cinemaLetter(film.audience) : "—");
  const theatrical = Number(film.theatrical || 0);
  const intlPct = theatrical ? Math.round((Number(film.theatricalIntl || 0) / theatrical) * 100) : 0;
  const released = theatrical > 0 || film.kind === "history" || film.kind === "active";
  const roi = film.cost ? film.profit / film.cost : 0;
  const scheduledPlayer = film.isPlayer && (film.kind === "scheduled" || (film.kind === "production" && source?.releaseDateSelected)) && source?.modo !== "streaming";
  const status = film.kind === "production"
    ? { label: "🎬 Em produção", tone: "calm" }
    : film.kind === "scheduled" || film.stage === "upcoming"
      ? { label: weeksLeft <= 0 ? "📅 Estreia esta semana" : `📅 Estreia em ${weeksLeft} ${weeksLeft === 1 ? "semana" : "semanas"}`, tone: "alert" }
      : active
        ? active.stage === "cinema"
          ? { label: `Em cartaz · ${active.weeklyUS.length}º de ${active.cinemaWeeksTotal} FDS`, tone: "live" }
          : { label: stageLabel(active), tone: "calm" }
        : film.stage === "cinema"
          ? { label: `Em cartaz · ${(film.weeklyUS || []).length}º FDS`, tone: "live" }
          : film.won ? { label: "🏆 Premiado", tone: "alert" } : { label: "🎞️ Catálogo", tone: "calm" };
  const revenue = [
    { label: "Bilheteria EUA", v: Number(film.theatricalUS || 0), cls: "us" },
    { label: "Bilheteria internacional", v: Number(film.theatricalIntl || 0), cls: "intl" },
    { label: "VOD", v: Number(film.vodRevenue || 0), cls: "vod" },
    { label: "Blu-ray / DVD", v: Number(film.blurayRevenue || 0), cls: "disc" },
    { label: "Streaming", v: streamingTotal, cls: "stream" },
  ];
  const revMax = Math.max(1, ...revenue.map((r) => r.v));
  const wins = Array.from(new Set([...(film.awards || []), ...(film.won ? ["Melhor Filme"] : [])]));
  const nominations = Array.from(new Set(film.nominations || []));

  return (
    <div className="film-page">
      <button className="ghost back-btn" onClick={() => dispatch({ type: "NAV_BACK" })}>← Voltar</button>

      <section className="film-hero" data-genre={film.genreId}>
        <div className="film-poster-col">
          <Poster genreId={film.genreId} title={film.title} size="lg" studio={film.studioNome} film={film} />
          <button
            className="ghost film-poster-dl"
            onClick={(e) => {
              const svg = (e.currentTarget.parentElement as HTMLElement).querySelector("svg.poster-art") as SVGSVGElement | null;
              if (svg) void downloadPosterPng(svg, `Pôster - ${film.title || film.titulo || "filme"}`);
            }}
          >
            🖼️ Baixar pôster
          </button>
        </div>
        <div className="film-hero-info">
          <div className="film-hero-pills">
            <span className={"gs-pill " + status.tone}>{status.label}</span>
            {film.isPlayer && <span className="gs-pill alert">👑 Seu filme</span>}
            {film.franchise && film.franchise !== "Sem franquia" && <button className="gs-pill calm" onClick={() => dispatch({ type: "VIEW_FRANCHISE", name: film.franchise })}>🎬 {film.franchise}</button>}
          </div>
          <h1>{film.title}</h1>
          <div className="film-hero-meta">
            <span>{(G.find((g) => g.id === film.genreId)?.icone || "🎬")} {film.genre}</span>
            <span>⏱ {durationLabel(film.duration)}</span>
            <span className="rating-box">{film.rating}</span>
            <span>{film.modo === "streaming" ? "📺 Streaming" : "🎬 Cinema"}</span>
            {hasReleaseDate && <span>📅 {gameDateLabel(film.releaseYear, film.releaseWeek)}</span>}
          </div>
          <div className="film-credits">
            <div><small>Direção</small><b>{film.dirNome}</b></div>
            <div><small>Roteiro</small><b>{film.writerNome}</b></div>
            <div><small>Estúdio</small><button className="link" onClick={() => dispatch({ type: "VIEW_STUDIO", name: film.studioNome })}>{film.studioNome}</button></div>
          </div>
          <p className="film-synopsis"><b>Sinopse</b>{synopsisOf(st, { ...(source || {}), id: film.id, titulo: film.title, genreId: film.genreId, franchise: film.franchise, releaseYear: film.releaseYear, releaseWeek: film.releaseWeek })}</p>
          {film.castNames.length > 0 && (
            <div className="film-cast">
              {film.castNames.map((name, i) => {
                const slot = film.castIds?.[i];
                return <button key={(slot?.id || name) + i} className="cast-chip" onClick={() => slot?.id && dispatch({ type: "VIEW_PERSON", id: slot.id })}>{name}</button>;
              })}
            </div>
          )}
        </div>
        <div className="film-scores">
          <ScoreRing value={criticsAvailable ? Math.round(film.critics || 0) : null} label={CRITICS_NAME} tone={(film.critics || 0) >= 75 ? "gold" : (film.critics || 0) >= 60 ? "good" : "bad"} hint={criticsAvailable ? ((film.critics || 0) >= 75 ? "Tomate Dourado" : (film.critics || 0) >= 60 ? "Maduro" : "Verde") : "2 sem. antes da estreia"} />
          <ScoreRing value={audienceAvailable ? Math.round(film.audience || 0) : null} label="Público" tone={(film.audience || 0) >= 80 ? "good" : (film.audience || 0) >= 65 ? "gold" : "bad"} hint={audienceAvailable ? "aprovação" : "após a estreia"} />
          <div className="grade-cell">
            <span className={"grade-badge big g-" + (audienceAvailable ? gradeTone(grade) : "c")}>{audienceAvailable ? grade : "?"}</span>
            <small>{CROWD_NAME}</small>
          </div>
        </div>
      </section>

      {film.isPlayer && active && <ExtendedCutCard r={active} dispatch={dispatch} />}

      {film.isPlayer && released && film.releaseYear === st.ano && (film.kind === "active" || film.kind === "history") && (film.critics || 0) >= 40 && (
        <AwardsCampaignCard st={st} filmId={film.id} critics={Number(film.critics || 0)} dispatch={dispatch} />
      )}

      {released ? (
        <section className="film-kpis">
          <div className="film-kpi wide">
            <small>Bilheteria global</small>
            <b>{fmt(theatrical)}</b>
            <span className="split-bar"><i style={{ width: 100 - intlPct + "%" }} /></span>
            <em>EUA {fmt(film.theatricalUS)} · Internacional {fmt(film.theatricalIntl)} ({intlPct}%)</em>
          </div>
          <div className="film-kpi"><small>Estreia EUA</small><b>{fmt(film.openingUS || film.weeklyUS?.[0] || 0)}</b><em>{film.openingUS ? `${(Number(film.theatricalUS || 0) / film.openingUS).toFixed(2)}x de multiplicador` : "—"}</em></div>
          <div className="film-kpi"><small>Custo total</small><b>{fmt(film.cost)}</b><em>Produção {fmt(film.filmBudget)} · Mkt {fmt(film.marketing)}</em></div>
          <div className="film-kpi"><small>Lucro do estúdio</small><b className={film.profit >= 0 ? "pos" : "neg"}>{fmt(film.profit)}</b><em>ROI {(roi * 100).toFixed(0)}%</em></div>
          {(() => {
            const pf = premiumFormatGross({ ...(source || {}), ...film, id: film.id });
            const cell = (label: string, cls: string, g: NonNullable<typeof pf.imax>) => (
              <div className={"film-kpi fmt-kpi " + cls}>
                <small>{label}</small>
                <b>{fmt(g.global)}</b>
                <em>EUA {fmt(g.us)} ({Math.round(g.shareUS * 100)}%) · Mundo {fmt(g.intl)} ({Math.round(g.shareIntl * 100)}%)</em>
              </div>
            );
            return <>{pf.imax && cell("🎟️ Ingressos IMAX", "imax", pf.imax)}{pf.d3 && cell("🕶️ Ingressos 3D", "d3", pf.d3)}{pf.plf && cell("🎦 Ingressos PLF", "plf", pf.plf)}{pf.d4x && cell("💺 Ingressos 4DX", "d4x", pf.d4x)}</>;
          })()}
          {(film.weeklyUS?.length || 0) > 0 && <div className="film-kpi"><small>1º lugar</small><b>{firstPlace.us} {firstPlace.us === 1 ? "FDS" : "FDS"}</b><em>nos EUA · {firstPlace.global} no mundo</em></div>}
        </section>
      ) : (
        <section className="film-kpis">
          <div className="film-kpi"><small>Orçamento de produção</small><b>{fmt(film.filmBudget)}</b><em>cachês + produção física</em></div>
          <div className="film-kpi"><small>Marketing</small><b>{fmt(film.marketing)}</b><em>{(source?.marketingSelections || []).length} canais contratados</em></div>
          <div className="film-kpi"><small>Custo total</small><b>{fmt(film.cost)}</b><em>investido até agora</em></div>
          {upcoming && <div className="film-kpi"><small>Contagem regressiva</small><b>{weeksLeft <= 0 ? "Esta semana" : `${weeksLeft} sem.`}</b><em>estreia na quinta-feira</em></div>}
        </section>
      )}

      {scheduledPlayer && hasReleaseDate && <TrackingPanel st={st} p={source} year={film.releaseYear} week={film.releaseWeek} dispatch={dispatch} onPickDate={film.kind === "scheduled" ? (year, week) => dispatch({ type: "CHANGE_RELEASE_DATE", id: film.id, year, week }) : undefined} />}

      <div className="film-grid">
        <div className="film-col">
          {film.weeklyGlobal && film.weeklyGlobal.length > 0 && (
            <section className="film-panel">
              <header><h3>Bilheteria por fim de semana</h3><span className="legend"><i className="us" /> EUA <i className="intl" /> Internacional</span></header>
              <WeekendChart rows={weekendRows} />
              <details className="film-table">
                <summary>Ver tabela completa</summary>
                <div className="scrolltable">
                  <table>
                    <tbody>
                      <tr><th>Fim de semana</th><th>EUA</th><th>Internacional</th><th>Global</th><th>Variação</th><th>Acumulado</th></tr>
                      {weekendRows.map((row, i) => {
                        const prevGlobal = i > 0 ? weekendRows[i - 1].global : 0;
                        const newRun = row.rerelease && (i === 0 || !weekendRows[i - 1].rerelease);
                        const drop = !newRun && i > 0 && prevGlobal ? ((row.global - prevGlobal) / prevGlobal) * 100 : null;
                        return <tr key={`w-${i}-${row.rerelease ? "rr" : "orig"}`}>
                          <td><b>{row.rerelease ? "🔁 " : ""}{row.number}º{i === 0 && !row.rerelease ? " · estreia" : ""}</b>{row.note && <small style={{ display: "block", color: "var(--sub)" }}>{row.note}</small>}</td>
                          <td>{fmt(row.us)}</td>
                          <td>{fmt(row.intl)}</td>
                          <td>{fmt(row.global)}</td>
                          <td className={drop == null ? "" : drop < 0 ? "neg" : "pos"}>{drop == null ? "—" : (drop <= 0 ? "−" : "+") + Math.abs(drop).toFixed(1) + "%"}</td>
                          <td><b>{fmt((row as any).cumulativeGlobal)}</b></td>
                        </tr>;
                      })}
                    </tbody>
                  </table>
                </div>
              </details>
            </section>
          )}

          {released && (
            <section className="film-panel">
              <header><h3>Composição da receita</h3><span className="sub">Receita bruta registrada: <b>{fmt(film.lifetimeGross)}</b></span></header>
              <div className="rev-bars">
                {revenue.map((r) => (
                  <div key={r.label} className="rev-row">
                    <span>{r.label}</span>
                    <span className="rev-track"><i className={r.cls} style={{ width: (r.v / revMax) * 100 + "%" }} /></span>
                    <b>{fmt(r.v)}</b>
                  </div>
                ))}
              </div>
              <p className="footnote">O estúdio fica com 60% dos EUA, 50% do internacional, 70% do VOD, 80% do Blu-ray e 100% do streaming.</p>
            </section>
          )}

          {film.kind === "scheduled" && source?.modo === "cinema" && source?.stage === "scheduled" && source?.releaseDateSelected && weeksLeft > 0 && (
            <section className="film-panel">
              <header><h3>📣 Campanha antes da estreia</h3><span className="sub">Ajuste até a quinta-feira de estreia</span></header>
              <MarketingOptions selections={source.marketingSelections || []} custom={source.customMarketing || 0} rank={rankIdx(st)} dispatch={dispatch} />
            </section>
          )}

          <TrailerPanel st={st} p={source} film={film} weeksLeft={weeksLeft} released={released} />

          {source?.streamRun && (() => {
            const run = source.streamRun;
            const roy = run.royalties.reduce((a: number, b: number) => a + b, 0);
            const views = run.views.reduce((a: number, b: number) => a + b, 0);
            const maxV = Math.max(1, ...run.views);
            return (
              <section className="film-panel">
                <header><h3>📺 Original de streaming</h3><span className="sub">{run.done ? `janela encerrada · ${run.platform}` : `semana ${run.week} de ${run.weeks} · ${run.platform}`}</span></header>
                <div className="trailer-stats">
                  <div><small>Adiantamento</small><b>{fmt(run.upfront)}</b></div>
                  <div><small>Royalties</small><b className="pos">{fmt(roy)}</b></div>
                  <div><small>Visualizações</small><b>{`${views >= 10 ? Math.round(views) : views.toFixed(1)} mi`}</b></div>
                </div>
                {run.views.length > 0 && (
                  <div className="wk-chart" role="img" aria-label="Visualizações por semana">
                    {run.views.map((v: number, i: number) => (
                      <div key={i} className="wk-col" title={`Semana ${i + 1}: ${v.toFixed(1)} mi de views · ${fmt(run.royalties[i])}`}>
                        <span className="wk-val">{v >= 10 ? Math.round(v) : v.toFixed(1)}</span>
                        <span className="wk-bar"><i className="us" style={{ height: (v / maxV) * 100 + "%" }} /></span>
                        <span className="wk-n">{i + 1}</span>
                      </div>
                    ))}
                  </div>
                )}
                <p className="footnote">{`O estúdio fica com 100%: adiantamento na estreia e royalties de US$ ${run.rate.toFixed(2).replace(".", ",")} por visualização durante ${run.weeks} semanas.`}</p>
              </section>
            );
          })()}

          {rereleaseHistory.length > 0 && (
            <section className="film-panel">
              <header><h3>🔁 Relançamentos</h3></header>
              {source.rereleaseActive && <div className="tierbox">🔴 <b>Relançamento em andamento</b> · {source.rereleaseActive.currentWeekend || 1}º de {source.rereleaseActive.weekends || 1} FDS · global {fmt(source.rereleaseActive.global || 0)}</div>}
              <div className="deal-row"><span>Lançamento original</span><span>EUA {fmt(source.originalTheatricalUS || film.theatricalUS || 0)} · Mundo {fmt(source.originalTheatricalGlobal || film.theatrical || 0)}</span></div>
              {rereleaseHistory.map((r: any, i: number) => <div className="deal-row" key={i}><span>🔁 Relançamento {i + 1} · {r.year} · {r.weekends} FDS</span><span>EUA {fmt(r.us)} · Mundo {fmt(r.global)}</span></div>)}
            </section>
          )}
        </div>

        <aside className="film-col side">
          {film.kind === "scheduled" && source?.stage === "scheduled" && source?.modo === "cinema" && (
            <section className="film-panel">
              <header><h3>📅 Data de estreia</h3></header>
              <select value={`${film.releaseYear}-${film.releaseWeek}`} onChange={(e) => { const [year, week] = e.target.value.split("-").map(Number); dispatch({ type: "CHANGE_RELEASE_DATE", id: film.id, year, week }); }}>
                {futureReleaseOptions(st).map((o: any) => <option key={`${o.year}-${o.week}`} value={`${o.year}-${o.week}`}>{o.label}</option>)}
              </select>
              <p className="footnote">Remarque enquanto o filme não estreou. Fuja de semanas com blockbusters rivais.</p>
            </section>
          )}

          {active && active.stage === "cinema" && film.isPlayer && (
            <section className="film-panel">
              <header><h3>🎬 Janela de cinema</h3></header>
              <div className="run-meter"><div className="gs-progress big"><i style={{ width: (active.weeklyUS.length / active.cinemaWeeksTotal) * 100 + "%" }} /></div><span>{active.weeklyUS.length} de {active.cinemaWeeksTotal} fins de semana</span></div>
              <p className="footnote">Depois do cinema: 4 semanas de VOD, 4 de Blu-ray/DVD e 16 de streaming.</p>
            </section>
          )}

          {(film.isPlayer || (film.streamHistory || []).length > 0) && film.modo !== "streaming" && (
            <section className="film-panel">
              <header><h3>📺 Streaming</h3>{film.isPlayer && <span className="gs-pill calm">Automático</span>}</header>
              {active?.stage === "streaming" && active.currentDeal ? (
                <div className="deal-now">
                  <span className="gs-kicker">No ar agora</span>
                  <b>{active.currentDeal.platform}</b>
                  <small>Semana {active.currentDeal.weekInDeal || 0} de {active.currentDeal.weeks} · {active.streamingWeeksDone}/{active.streamingWeeksNeeded} semanas no total</small>
                  <div className="gs-progress"><i style={{ width: (active.streamingWeeksDone / Math.max(1, active.streamingWeeksNeeded)) * 100 + "%" }} /></div>
                </div>
              ) : film.isPlayer && !(film.streamHistory || []).length ? (
                <p className="footnote" style={{ marginTop: 0 }}>Ao fim do Blu-ray, o estúdio recebe propostas das plataformas e fecha automaticamente com a maior oferta (2 contratos de 8 semanas).</p>
              ) : null}
              {(film.streamHistory || []).map((d, i) => (
                <div key={i} className="deal-row"><span>{i === 0 ? "1º contrato" : "Renovação"} · {d.platform} · {d.weeks} sem.</span><b className="gold">{fmt(d.bid)}</b></div>
              ))}
            </section>
          )}

          <BoxOfficeRecords st={st} film={film} />

          <section className="film-panel">
            <header><h3>🏅 Prêmios</h3></header>
            <div className="award-mini">
              <div><b>{wins.length}</b><small>{wins.length === 1 ? "vitória" : "vitórias"}</small></div>
              <div><b>{nominations.length}</b><small>{nominations.length === 1 ? "indicação" : "indicações"}</small></div>
            </div>
            {wins.map((w) => <div key={"w" + w} className="award-line win">🏆 {w}</div>)}
            {nominations.filter((n) => !wins.includes(n)).map((n) => <div key={"n" + n} className="award-line">🎖️ {n}</div>)}
            {!wins.length && !nominations.length && <p className="footnote" style={{ marginTop: 4 }}>As indicações saem na cerimônia de fim de ano.</p>}
          </section>

          {film.isPlayer && (film.kind === "history" || film.kind === "active") && (() => {
            const team = sequelTeam(st, film.id);
            if (!team) return null;
            const avail = team.members.filter((m) => m.available).length;
            return (
              <section className="film-panel sequel-panel">
                <header><h3>🎬 Próximo capítulo</h3><span className={"gs-pill " + (team.demand >= 1.1 ? "live" : team.demand < 0.9 ? "danger" : "calm")}>{team.demand >= 1.18 ? "Público pede mais" : team.demand >= 1.04 ? "Boa expectativa" : team.demand < 0.9 ? "Expectativa baixa" : "Expectativa neutra"}</span></header>
                <p className="footnote" style={{ marginTop: 0 }}>Capítulo {team.chapter} de <b>{team.franchise}</b>. {avail} de {team.members.length} integrantes da equipe original podem voltar e já entram contratados.</p>
                <button className="launch" onClick={() => setShowSequelModal(true)}>Planejar sequência</button>
                {showSequelModal && <SequelModal st={st} filmId={film.id} dispatch={dispatch} onClose={() => setShowSequelModal(false)} />}
              </section>
            );
          })()}
        </aside>
      </div>
    </div>
  );
}

function SequelModal({ st, filmId, dispatch, onClose }: { st: GameState; filmId: string; dispatch: Dispatch<GameAction>; onClose: () => void }) {
  const team = useMemo(() => sequelTeam(st, filmId), [filmId]); // eslint-disable-line react-hooks/exhaustive-deps
  const src: any = team?.source || {};
  const [title, setTitle] = useState(team ? `${src.titulo || src.title} ${team.chapter}` : "");
  const [duration, setDuration] = useState(String(src.duration || 120));
  const [rating, setRating] = useState<string>(src.rating || "PG-13");
  const [style, setStyle] = useState("rags-to-riches");
  const [keep, setKeep] = useState<Set<string>>(() => new Set((team?.members || []).filter((m) => m.available).map((m) => m.key)));
  if (!team) return null;
  const chosen = team.members.filter((m) => m.available && keep.has(m.key));
  const cost = chosen.reduce((a, m) => a + m.fee, 0);
  const dur = Number(duration);
  const durOk = Number.isFinite(dur) && dur >= 40 && dur <= 300;
  const hasLead = chosen.some((m) => m.role === "protagonista");
  const toggle = (key: string) => setKeep((prev) => { const n = new Set(prev); if (n.has(key)) n.delete(key); else n.add(key); return n; });
  const roleLabel: Record<string, string> = { roteiro: "Roteiro", direcao: "Direção", protagonista: "Protagonista", coadjuvante: "Coadjuvante", apoio: "Apoio" };
  return (
    <div className="modalwrap" onClick={(e) => { if (e.currentTarget === e.target) onClose(); }}>
      <div className="modalcard sequel-modal">
        <div className="sequel-head">
          <Poster genreId={src.genreId} title={title || src.titulo} size="md" />
          <div>
            <span className="gs-kicker">Capítulo {team.chapter} · {team.franchise}</span>
            <h3>Planejar sequência</h3>
            <span className={"gs-pill " + (team.demand >= 1.1 ? "live" : team.demand < 0.9 ? "danger" : "calm")}>
              {team.demand >= 1.18 ? "🔥 O público pede mais — estreia turbinada" : team.demand >= 1.04 ? "👍 Boa expectativa para a sequência" : team.demand < 0.9 ? "⚠️ O original decepcionou — a sequência abre menor" : "Expectativa neutra"}
            </span>
          </div>
        </div>
        <div className="sequel-body">
          <label>Título</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: O Retorno" autoFocus />
          <div className="sequel-row">
            <div>
              <label>Duração (minutos)</label>
              <div className="dur-input">
                <input type="number" inputMode="numeric" min={40} max={300} value={duration} onChange={(e) => setDuration(e.target.value.replace(/\D/g, "").slice(0, 3))} />
                <span>{durOk ? durationLabel(duration) : "40 a 300"}</span>
              </div>
              <div className="dur-chips">{[90, 110, 130, 150, 180].map((d) => <button key={d} type="button" className={Number(duration) === d ? "on" : ""} onClick={() => setDuration(String(d))}>{d}</button>)}</div>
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
          <label>Equipe original <small>· toque para incluir ou remover</small></label>
          <div className="team-list">
            {team.members.map((m) => {
              const on = m.available && keep.has(m.key);
              return (
                <button key={m.key} type="button" className={"team-row" + (on ? " on" : "") + (!m.available ? " off" : "")} disabled={!m.available} onClick={() => toggle(m.key)}>
                  <span className="team-check">{on ? "✓" : ""}</span>
                  <Avatar p={m.person} size={36} />
                  <span className="team-copy"><b>{m.person.nome}</b><small>{roleLabel[String(m.role)] || m.role} · ⭐ {m.person.fama}{m.reason ? ` · ${m.reason}` : ""}</small></span>
                  <span className="team-fee">{m.available ? fmt(m.fee) : "—"}</span>
                </button>
              );
            })}
            {!team.members.length && <p className="footnote">Nenhum registro da equipe original. Você escolherá tudo do zero.</p>}
          </div>
          {!hasLead && <p className="footnote">Sem protagonista do original: escolha um novo na produção.</p>}
          <p className="footnote">➕ Quer mais gente no elenco? Logo após iniciar, a produção abre com a opção <b>Adicionar ao Elenco</b> — escale novos atores já durante o roteiro.</p>
          <div className="sequel-summary">
            <div><small>Cachês da equipe</small><b>{fmt(cost)}</b></div>
            <div><small>Caixa depois</small><b className={st.money - cost >= 0 ? "" : "neg"}>{fmt(st.money - cost)}</b></div>
            <div><small>Próximo passo</small><b>{chosen.some((m) => m.kind === "writer") ? "Roteiro (4 sem.)" : "Escolher roteirista"}</b></div>
          </div>
          <div className="sequel-actions">
            <button className="ghost" onClick={onClose}>Cancelar</button>
            <button className="launch" disabled={!title.trim() || !durOk || st.money < cost} onClick={() => { dispatch({ type: "CREATE_SEQUEL", id: filmId, title: title.trim(), rating, duration: dur, style, keep: chosen.map((m) => m.key) }); onClose(); }}>
              Iniciar produção · {fmt(cost)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ScoreRing({ value, label, tone, hint }: { value: number | null; label: string; tone: string; hint: string }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  const pct = value == null ? 0 : Math.max(0, Math.min(100, value));
  return (
    <div className={"score-ring " + tone}>
      <svg viewBox="0 0 72 72" aria-hidden>
        <circle cx="36" cy="36" r={r} className="track" />
        <circle cx="36" cy="36" r={r} className="fill" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
      </svg>
      <b>{value == null ? "—" : value + "%"}</b>
      <small>{label}</small>
      <em>{hint}</em>
    </div>
  );
}

function WeekendChart({ rows }: { rows: { number: number; us: number; intl: number; global: number; rerelease: boolean }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.us + r.intl));
  return (
    <div className="wk-chart" role="img" aria-label="Bilheteria por fim de semana">
      {rows.map((r, i) => (
        <div key={i} className={"wk-col" + (r.rerelease ? " rr" : "")} title={`${r.number}º FDS — EUA ${fmt(r.us)} · Internacional ${fmt(r.intl)}`}>
          <span className="wk-val">{fmt(r.global).replace("US$ ", "")}</span>
          <span className="wk-bar">
            <i className="intl" style={{ height: (r.intl / max) * 100 + "%" }} />
            <i className="us" style={{ height: (r.us / max) * 100 + "%" }} />
          </span>
          <span className="wk-n">{r.rerelease ? "🔁" : ""}{r.number}</span>
        </div>
      ))}
    </div>
  );
}


export function weeksLeftLabel(st: GameState, p: { stage: string; weekInStage?: number; releaseYear?: number; releaseWeek?: number; reshoot?: { weeks: number; done?: boolean } }) {
  if (p.stage === "writing") return `${Math.max(0, 4 - (p.weekInStage || 0))} semana(s) de roteiro`;
  if (p.stage === "filming") {
    const re = p.reshoot && !p.reshoot.done;
    return `${Math.max(0, (re ? p.reshoot!.weeks : 6) - (p.weekInStage || 0))} semana(s) de ${re ? "refilmagens" : "filmagem"}`;
  }
  if (p.stage === "scheduled") {
    const w = weeksBetween(st.ano, st.week, p.releaseYear || st.ano, p.releaseWeek || st.week);
    return w <= 0 ? "Lança esta semana" : `${w} semana(s) para o lançamento`;
  }
  if (p.stage === "ready") return "Pronto — escolha a data de lançamento";
  return null;
}


