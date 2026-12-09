import { useEffect, type Dispatch } from "react";
import { createPortal } from "react-dom";
import { cinemaLetter, durationLabel, fmt, gameDateLabel, hashStr, seededRand } from "@/game/helpers";
import { CRITICS_NAME } from "@/game/constants";
import { findAnyFilm, weeksUntilRelease } from "@/game/lookup";
import { synopsisOf } from "@/game/synopsis";
import type { GameAction, GameState } from "@/game/types";
import { Poster } from "./bits";

/* ------------------------------------------------------------------ */
/* Página de um filme no agregador de críticas (estilo "Tomatometer"):  */
/* nota da crítica e do público, contagem de críticas, consenso e       */
/* trechos de resenhas. Tudo gerado de forma determinística por filme.   */
/* ------------------------------------------------------------------ */

const OUTLETS = ["The Marquee", "Cine Gazette", "Reel Review", "Lente Crítica", "Plano Geral", "Sessão das Dez", "Frame Weekly", "Corte Final", "Screen Ledger", "Primeira Fila", "Cinemascope Hoje", "Rolo de Filme"];
const FIRST = ["Ana", "Bruno", "Carla", "Diego", "Elisa", "Fábio", "Helena", "Igor", "Júlia", "Marcos", "Nina", "Otávio", "Paula", "Rafael", "Sofia", "Tiago", "Vera", "Lucas"];
const LAST = ["Andrade", "Barros", "Cardoso", "Duarte", "Esteves", "Falcão", "Guedes", "Lima", "Macedo", "Nogueira", "Prado", "Queiroz", "Rangel", "Siqueira", "Teles", "Valente"];

const QUOTES = {
  great: [
    "Um daqueles filmes que lembram por que ainda vamos ao cinema.",
    "Ambicioso, emocionante e tecnicamente impecável. Um triunfo.",
    "A direção encontra o tom perfeito entre espetáculo e coração.",
    "O elenco está em estado de graça; impossível desviar os olhos da tela.",
    "Saí da sessão querendo ver de novo. Raro e precioso.",
  ],
  good: [
    "Divertido e bem amarrado, mesmo quando joga no seguro.",
    "Tem seus tropeços, mas o carisma do elenco carrega tudo.",
    "Entrega exatamente o que promete — e um pouco mais.",
    "Um bom programa para o fim de semana, com momentos inspirados.",
    "Sólido, competente e com um terceiro ato que compensa.",
  ],
  mixed: [
    "Boas ideias que nunca chegam a se encaixar de verdade.",
    "Visualmente caprichado, mas o roteiro anda em círculos.",
    "Funciona aos trancos: brilha em cenas soltas, cansa no conjunto.",
    "O elenco se esforça, mas o material não ajuda.",
  ],
  bad: [
    "Longo, confuso e estranhamente sem vida.",
    "Um desperdício de talento e de orçamento.",
    "Nem o carisma do elenco salva um roteiro tão preguiçoso.",
    "Difícil entender quem achou que isso era uma boa ideia.",
    "Barulhento, previsível e esquecível já na saída da sala.",
  ],
};

function consensus(c: number, genre: string) {
  const g = genre.toLowerCase();
  if (c >= 90) return `Arrebatador e conduzido com maestria, este filme de ${g} é um dos grandes acontecimentos do ano — cinema para ver na maior tela possível.`;
  if (c >= 75) return `Com um elenco afiado e direção segura, o filme eleva as convenções do gênero e entrega uma experiência marcante.`;
  if (c >= 60) return `Nem sempre ousado, mas divertido e bem executado, o filme deve agradar a quem procura um bom filme de ${g}.`;
  if (c >= 40) return `Algumas ideias promissoras e boas atuações não bastam para compensar um roteiro irregular.`;
  return `Sem foco e sem fôlego, o filme desperdiça seu potencial e raramente encontra o tom certo.`;
}

export function TomatoPage({ st, id, onClose, dispatch }: { st: GameState; id: string; onClose: () => void; dispatch: Dispatch<GameAction> }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const film = findAnyFilm(st, id);
  if (!film || typeof document === "undefined") return null;
  const source = film.source as any;
  const rng = seededRand(hashStr("tomato|" + film.id));
  const c = Math.round(film.critics || 0);
  const released = weeksUntilRelease(st, film.releaseYear, film.releaseWeek) < 0;
  const aud = released && film.audience != null ? Math.round(film.audience) : null;
  // Quantidade de críticas: filmes maiores atraem mais imprensa.
  const budget = Number(film.filmBudget || 0);
  const reviews = Math.round(Math.min(520, 70 + budget / 1e6 * 1.3 + rng() * 90));
  const freshN = Math.round(reviews * c / 100);
  const topN = Math.max(12, Math.round(reviews * (0.13 + rng() * 0.05)));
  const topFresh = Math.round(topN * Math.min(1, Math.max(0, c / 100 + (rng() - 0.5) * 0.12)));
  const us = Number(film.theatricalUS || 0);
  const ratings = released ? Math.max(250, Math.round(us / 1e6 * 220 + rng() * 800)) : 0;
  const ratingsLabel = ratings >= 1000 ? `${Math.floor(ratings / 1000).toLocaleString("pt-BR")}.000+` : `${ratings}+`;
  const tone = c >= 75 ? "gold" : c >= 60 ? "fresh" : "rotten";
  const audTone = aud == null ? "none" : aud >= 60 ? "hot" : "spilled";
  const grade = film.cinemaScore || (film.audience != null ? cinemaLetter(film.audience) : "—");
  const meta = [film.rating, gameDateLabel(film.releaseYear, film.releaseWeek), film.duration ? durationLabel(film.duration) : "", film.genre].filter(Boolean).join(" · ");
  const synopsis = synopsisOf(st, { ...(source || {}), id: film.id, titulo: film.title, genreId: film.genreId, franchise: film.franchise, releaseYear: film.releaseYear, releaseWeek: film.releaseWeek });
  // Trechos: a proporção de positivas acompanha a nota.
  const pickQ = (arr: string[]) => arr[Math.floor(rng() * arr.length)];
  const usedQ = new Set<string>();
  const quotes = Array.from({ length: 4 }, (_, i) => {
    const fresh = rng() * 100 < c || (i === 0 && c >= 50);
    const pool = fresh ? (c >= 80 ? QUOTES.great : QUOTES.good) : (c >= 45 ? QUOTES.mixed : QUOTES.bad);
    let q = pickQ(pool); for (let k = 0; k < 4 && usedQ.has(q); k++) q = pickQ(pool);
    usedQ.add(q);
    return { fresh, q, who: `${FIRST[Math.floor(rng() * FIRST.length)]} ${LAST[Math.floor(rng() * LAST.length)]}`, outlet: OUTLETS[Math.floor(rng() * OUTLETS.length)], top: i < 2 };
  });
  const openFilm = () => { onClose(); dispatch({ type: "VIEW_FILM", id: film.id }); };

  return createPortal(
    <div className="tp-overlay" role="dialog" aria-modal="true" aria-label={film.title} onClick={onClose}>
      <div className="tp-sheet" onClick={(e) => e.stopPropagation()}>
        <header className="tp-top">
          <button className="tp-back" onClick={onClose} aria-label="Voltar">‹ <span>Voltar</span></button>
          <b className="tp-brand">🍅 {CRITICS_NAME}</b>
          <button className="tp-x" onClick={onClose} aria-label="Fechar">×</button>
        </header>
        <section className="tp-hero">
          <div className="tp-hero-bg" aria-hidden="true"><Poster film={film} genreId={film.genreId} title={film.title} studio={film.studioNome} size="lg" /></div>
          <div className="tp-hero-in">
            <h1>{film.title}</h1>
            <p>{meta}</p>
            <small>{film.studioNome}{film.dirNome && !/^Equipe\s/.test(film.dirNome) ? ` · Direção de ${film.dirNome}` : ""}</small>
          </div>
        </section>
        <section className="tp-main">
          <div className="tp-poster"><Poster film={film} genreId={film.genreId} title={film.title} studio={film.studioNome} size="lg" /></div>
          <div className="tp-scores">
            <div className="tp-score-row">
              <div className={"tp-score " + tone}>
                <span className="tp-badge" aria-hidden>{tone === "rotten" ? "🥀" : "🍅"}{tone === "gold" && <i>★</i>}</span>
                <span>
                  <b>{c}%</b>
                  <em>Tomatômetro</em>
                  <small>{reviews} críticas</small>
                </span>
              </div>
              <div className={"tp-score " + audTone}>
                <span className="tp-badge" aria-hidden>🍿</span>
                <span>
                  <b>{aud != null ? `${aud}%` : "—"}</b>
                  <em>Pipocômetro</em>
                  <small>{aud != null ? `${ratingsLabel} avaliações verificadas` : "Abre após a estreia"}</small>
                </span>
              </div>
            </div>
            <p className="tp-synopsis">{synopsis}</p>
          </div>
        </section>
        <section className="tp-block">
          <h3>Consenso da crítica</h3>
          <p className="tp-consensus">{consensus(c, film.genre || "filme")}</p>
          <div className="tp-dist">
            <div className="tp-dist-bar"><i style={{ width: c + "%" }} /></div>
            <div className="tp-dist-legend">
              <span><b className="fresh">🍅 {freshN}</b> positivas</span>
              <span><b className="rotten">🥀 {reviews - freshN}</b> negativas</span>
              <span>Críticos de destaque: <b>{Math.round(topFresh / topN * 100)}%</b> ({topN})</span>
            </div>
          </div>
        </section>
        <section className="tp-block">
          <h3>Críticas em destaque</h3>
          <div className="tp-quotes">
            {quotes.map((q, i) => (
              <figure key={i} className={"tp-quote " + (q.fresh ? "fresh" : "rotten")}>
                <span className="tp-q-ico" aria-hidden>{q.fresh ? "🍅" : "🥀"}</span>
                <blockquote>“{q.q}”</blockquote>
                <figcaption><b>{q.who}</b><small>{q.outlet}{q.top ? " · Crítico de destaque" : ""}</small></figcaption>
              </figure>
            ))}
          </div>
        </section>
        {released && (
          <section className="tp-block tp-facts">
            <div><small>Nota do público</small><b>{grade}</b></div>
            <div><small>Bilheteria global</small><b>{fmt(Number(film.theatrical || 0))}</b></div>
            <div><small>Estreia EUA</small><b>{fmt(Number(film.openingUS || 0))}</b></div>
          </section>
        )}
        <div className="tp-actions"><button className="launch" onClick={openFilm}>🎬 Ver ficha completa do filme</button></div>
      </div>
    </div>,
    document.body,
  );
}
