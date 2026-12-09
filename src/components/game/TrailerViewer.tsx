import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { TRAILER_LABEL } from "@/game/engine";
import { gameDateLabel, hashStr } from "@/game/helpers";
import type { TrailerKind } from "@/game/types";
import { PosterArt, type PosterInfo } from "./PosterArt";

/* ------------------------------------------------------------------ */
/* ReelTube: página de vídeo do trailer (miniatura, play, views, likes) */
/* ------------------------------------------------------------------ */

export type TrailerVideo = {
  filmId: string;
  titulo: string;
  studio: string;
  genreId: string;
  kind: TrailerKind;
  views: number;
  likes: number;
  reception: "love" | "ok" | "hate";
  year: number;
  week: number;
  viral?: boolean;
  /** Views acumuladas (milhões). */
  total?: number;
  poster?: PosterInfo;
};

function compact(n: number) {
  if (n >= 1e9) return (n / 1e9).toFixed(1).replace(".", ",") + " bi";
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(".", ",") + " mi";
  if (n >= 1e3) return Math.round(n / 1e3) + " mil";
  return String(Math.round(n));
}

export function TrailerViewer({ video, onClose, onOpenFilm, nowYear, nowWeek }: { video: TrailerVideo; onClose: () => void; onOpenFilm?: () => void; nowYear: number; nowWeek: number }) {
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const seed = hashStr(video.filmId + video.kind);
  // Duração típica: teaser ~1min, trailer ~2min30.
  const length = video.kind === "teaser" ? 62 + (seed % 30) : 128 + (seed % 40);
  const views = video.views * 1e6;
  // Visualizações acumuladas semana a semana até a estreia; as curtidas contam ~4% do público.
  const ageWeeks = Math.max(0, (nowYear - video.year) * 52 + (nowWeek - video.week));
  const totalViews = Math.max(views, Number(video.total || 0) * 1e6);
  const engaged = totalViews * (0.032 + (seed % 10) / 1000);
  const likeN = engaged * (video.likes / 100);
  const dislikeN = engaged - likeN;
  const comments = engaged * 0.06;
  const subs = 2.1e6 + (hashStr(video.studio) % 380) * 1e5;
  const info = useMemo<PosterInfo>(() => ({ ...(video.poster || {}), title: video.titulo, genreId: video.genreId, studio: video.studio }), [video]);
  const label = TRAILER_LABEL[video.kind] || "Trailer";
  const ago = ageWeeks <= 0 ? "esta semana" : ageWeeks === 1 ? "há 1 semana" : ageWeeks < 9 ? `há ${ageWeeks} semanas` : ageWeeks < 52 ? `há ${Math.round(ageWeeks / 4.3)} meses` : `há ${Math.round(ageWeeks / 52)} ${Math.round(ageWeeks / 52) === 1 ? "ano" : "anos"}`;

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setT((v) => {
      const n = v + 1;
      if (n >= length) { setPlaying(false); return length; }
      return n;
    }), 1000 / 12); // reprodução acelerada (a "prévia" roda em ~12x)
    return () => window.clearInterval(id);
  }, [playing, length]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); if (e.key === " ") { e.preventDefault(); setPlaying((p) => !p); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const toggle = () => { if (t >= length) setT(0); setPlaying((p) => !p); };
  const node = (
    <div className="rt-wrap" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="rt-page" role="dialog" aria-label={`${label} de ${video.titulo}`}>
        <header className="rt-top">
          <span className="rt-logo"><i>▶</i>ReelTube</span>
          <span className="rt-search">{`${video.titulo} trailer`}</span>
          <button type="button" className="rt-x" onClick={onClose} aria-label="Fechar">✕</button>
        </header>
        <div className={"rt-player" + (playing ? " playing" : "") + (t > 0 ? " started" : "")} onClick={toggle}>
          <div className="rt-frame">
            <div className="rt-bg"><PosterArt info={info} detail="art" /></div>
            <div className="rt-art"><PosterArt info={info} detail="art" /></div>
            <div className="rt-shade" />
            <div className="rt-card">
              <small>{video.studio.toUpperCase()}</small>
              <b>{video.titulo}</b>
              <em>{label}</em>
            </div>
          </div>
          {!playing && <button type="button" className="rt-play" aria-label={t > 0 && t < length ? "Continuar" : "Assistir"}><svg viewBox="0 0 68 48" aria-hidden><path d="M66.5 7.7c-.8-2.9-2.5-5.4-5.4-6.2C55.8.1 34 0 34 0S12.2.1 6.9 1.6C4 2.4 2.3 4.8 1.5 7.7.1 13 0 24 0 24s.1 11 1.5 16.3c.8 2.9 2.5 5.4 5.4 6.2C12.2 47.9 34 48 34 48s21.8-.1 27.1-1.6c2.9-.8 4.6-3.2 5.4-6.2C67.9 35 68 24 68 24s-.1-11-1.5-16.3z" /><path d="M45 24 27 14v20" fill="#fff" /></svg></button>}
          <div className="rt-bar" onClick={(e) => e.stopPropagation()}>
            <div className="rt-progress" onClick={(e) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); setT(Math.round(((e.clientX - r.left) / r.width) * length)); }}><i style={{ width: (t / length) * 100 + "%" }} /></div>
            <div className="rt-ctrl">
              <button type="button" onClick={toggle} aria-label={playing ? "Pausar" : "Reproduzir"}>{playing ? "❚❚" : "▶"}</button>
              <span>{`${mmss(t)} / ${mmss(length)}`}</span>
              <span className="rt-hd">HD</span>
            </div>
          </div>
        </div>
        <div className="rt-info">
          <h2>{`${video.titulo} | ${label}${video.kind === "final" ? "" : " (Legendado)"}`}</h2>
          <div className="rt-row">
            <div className="rt-chan">
              <span className="rt-avatar">{video.studio.slice(0, 1)}</span>
              <span><b>{video.studio}</b><small>{`${compact(subs)} de inscritos`}</small></span>
              <button type="button" className="rt-sub">Inscrever-se</button>
            </div>
            <div className="rt-actions">
              <span className={"rt-like " + video.reception}><b>👍 {compact(likeN)}</b><i />👎 {compact(dislikeN)}</span>
              {onOpenFilm && <button type="button" className="rt-film" onClick={onOpenFilm}>🎬 Ver filme</button>}
            </div>
          </div>
          <div className="rt-desc">
            <b>{`${compact(totalViews)} de visualizações · ${ago}`}</b>
            <p>{`${compact(views)} de visualizações nas primeiras 24 horas · ${video.likes}% de aprovação${video.viral ? " · 🔥 viralizou" : ""}`}</p>
            <p>{`${label} de "${video.titulo}", da ${video.studio}. Lançado em ${gameDateLabel(video.year, video.week)}.`}</p>
          </div>
          <div className="rt-comments">{`💬 ${compact(comments)} comentários · ${video.reception === "love" ? "Os fãs estão em êxtase." : video.reception === "ok" ? "Opiniões divididas nos comentários." : "Os comentários estão pegando fogo (e não no bom sentido)."}`}</div>
        </div>
      </div>
    </div>
  );
  return typeof document !== "undefined" ? createPortal(node, document.body) : node;
}
