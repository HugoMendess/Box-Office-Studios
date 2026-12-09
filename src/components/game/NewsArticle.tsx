import { useEffect, useMemo, useRef, useState, type Dispatch } from "react";
import { createPortal } from "react-dom";
import { genreById } from "@/game/helpers";
import { NEWS_CATS } from "@/game/news";
import { buildArticle } from "@/game/newsArticle";
import type { GameAction, GameState, NewsItem } from "@/game/types";
import { Poster } from "./bits";

/** Nome do jornal fictício que assina as matérias. */
const MASTHEAD = "The Marquee";

/**
 * Página de leitura de uma notícia: manchete grande, jornalista, texto com
 * capitular, citação de analista, números do filme e notícias relacionadas.
 */
export function NewsArticleView({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const id = st.viewingNews || "";
  const item = useMemo(() => (st.newsFeed || []).find((n) => n.id === id) || null, [id, st.newsFeed]);
  const art = useMemo(() => (item ? buildArticle(st, item) : null), [item]); // eslint-disable-line react-hooks/exhaustive-deps
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => { scroller.current?.scrollTo({ top: 0 }); }, [id]);
  useEffect(() => {
    if (!id) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") dispatch({ type: "CLOSE_NEWS" }); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [id]);
  if (!item || !art || typeof document === "undefined") return null;
  const f = art.film;
  const mine = item.studio === st.studio;
  const close = () => dispatch({ type: "CLOSE_NEWS" });
  const verify = () => { if (f) { dispatch({ type: "CLOSE_NEWS" }); dispatch({ type: "VIEW_FILM", id: f.id }); } };
  const [first, ...rest] = art.paragraphs;
  const quoteAt = Math.min(2, rest.length);

  return createPortal(
    <div className={"na-overlay tone-" + item.tone + " cat-" + item.cat} role="dialog" aria-modal="true" aria-label={item.headline} onClick={close}>
      <div className="na-sheet" ref={scroller} onClick={(e) => e.stopPropagation()}>
        <header className="na-top">
          <button className="na-back" onClick={close} aria-label="Voltar">‹ <span>Voltar</span></button>
          <div className="na-mast"><b>{MASTHEAD}</b><small>Edição de {art.dateLabel}</small></div>
          <button className="na-x" onClick={close} aria-label="Fechar">×</button>
        </header>

        <section className="na-hero">
          {f && <div className="na-hero-bg" aria-hidden="true"><Poster film={f} genreId={f.genreId} title={f.titulo} studio={f.studioNome} size="lg" /></div>}
          <div className="na-hero-in">
            <div className="na-hero-text">
              <span className="na-kicker"><i>{art.icon}</i>{art.section}{item.cat === "recordes" ? " · Histórico" : mine ? " · Seu estúdio" : ""}</span>
              <h1>{item.headline}</h1>
              <div className="na-byline">
                <span className="na-avatar" aria-hidden="true">{art.author.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
                <span><b>{art.author}</b><small>{art.role} · {art.readMin} min de leitura</small></span>
              </div>
            </div>
            {f && (
              <div className="na-hero-poster">
                <Poster film={f} genreId={f.genreId} title={f.titulo} studio={f.studioNome} size="lg" />
              </div>
            )}
          </div>
        </section>

        {art.stats.length > 0 && (
          <section className="na-stats" aria-label="Em números">
            {art.stats.map((s) => (
              <div key={s.label} className={"na-stat" + (s.tone ? " " + s.tone : "")}><small>{s.label}</small><b>{s.value}</b></div>
            ))}
          </section>
        )}

        <article className="na-body">
          <p className="na-lede">{first}</p>
          {rest.map((p, i) => (
            <div key={i}>
              {i === quoteAt && art.quote && (
                <blockquote className="na-quote"><p>“{art.quote.text}”</p><cite>— {art.quote.who}</cite></blockquote>
              )}
              <p>{p}</p>
            </div>
          ))}
          {rest.length < quoteAt + 1 && art.quote && (
            <blockquote className="na-quote"><p>“{art.quote.text}”</p><cite>— {art.quote.who}</cite></blockquote>
          )}
          <p className="na-end">■</p>
        </article>

        <footer className="na-actions">
          {f ? (
            <button className="na-cta" onClick={verify}>
              <span className="na-cta-ico">{genreById(f.genreId).icone}</span>
              <span><b>Verificar filme</b><small>{f.titulo} · {f.studioNome}</small></span>
              <span className="na-cta-arrow">→</span>
            </button>
          ) : (
            <button className="na-cta ghost" onClick={close}><span className="na-cta-ico">📰</span><span><b>Voltar às notícias</b><small>{item.studio}</small></span><span className="na-cta-arrow">→</span></button>
          )}
        </footer>

        {art.related.length > 0 && (
          <section className="na-related">
            <div className="na-related-h">{f ? "Mais sobre o filme" : "Mais sobre " + item.studio}</div>
            {art.related.map((n) => (
              <button key={n.id} className={"na-rel tone-" + n.tone} onClick={() => dispatch({ type: "VIEW_NEWS", id: n.id })}>
                <small>{NEWS_CATS[n.cat].icon} {NEWS_CATS[n.cat].label}</small>
                <b>{n.headline}</b>
              </button>
            ))}
          </section>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** Aviso de notícia (só do seu filme ou de recordes), no estilo do aviso de tracking. */
export function NewsToast({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const queue = st.newsToasts || [];
  const id = queue[0];
  const item: NewsItem | undefined = useMemo(() => (id ? (st.newsFeed || []).find((n) => n.id === id) : undefined), [id, st.newsFeed]);
  const [paused, setPaused] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const left = useRef(7000);
  useEffect(() => { left.current = 7000; setLeaving(false); }, [id]);
  useEffect(() => {
    if (!id) return;
    if (!item) { dispatch({ type: "CLEAR_NEWS_TOAST", id }); return; }
    if (paused || leaving || st.viewingNews) return;
    const started = Date.now();
    const t = window.setTimeout(() => setLeaving(true), left.current);
    return () => { window.clearTimeout(t); left.current = Math.max(800, left.current - (Date.now() - started)); };
  }, [id, item, paused, leaving, st.viewingNews]);
  useEffect(() => {
    if (!leaving || !id) return;
    const t = window.setTimeout(() => dispatch({ type: "CLEAR_NEWS_TOAST", id }), 260);
    return () => window.clearTimeout(t);
  }, [leaving]);
  if (!item || st.viewingNews) return null;
  const record = item.cat === "recordes";
  const more = queue.length - 1;
  return (
    <div key={id} className={"nw-toast tone-" + item.tone + (record ? " record" : "") + ((st.pendingTracking || []).length ? " stacked" : "") + (leaving ? " out" : "") + (paused ? " paused" : "")} role="status" aria-live="polite"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onClick={() => dispatch({ type: "VIEW_NEWS", id: item.id })}>
      <span className="nw-toast-icon">{NEWS_CATS[item.cat].icon}</span>
      <div className="nw-toast-body">
        <small>{record ? "📜 Recorde quebrado" : "📰 Notícia · " + NEWS_CATS[item.cat].label}{more > 0 ? ` · +${more}` : ""}</small>
        <b>{item.headline}</b>
        <span>Toque para ler a matéria →</span>
      </div>
      <button className="nw-toast-x" aria-label="Fechar" onClick={(e) => { e.stopPropagation(); setLeaving(true); }}>×</button>
      <i className="nw-toast-timer" />
    </div>
  );
}
