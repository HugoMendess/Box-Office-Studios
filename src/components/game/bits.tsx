import { useEffect, useRef, useState, type Dispatch, type ReactNode } from "react";
import { CUSTOM_MARKETING_MAX, avatarHue, clamp, customMarketingImpact, fmt, gameDateLabel, PREMIUM_FORMATS, rivalFormats } from "@/game/helpers";
import { MARKETING_OPTIONS } from "@/game/constants";
import { MARKETING_UNLOCK, STUDIO_RANKS } from "@/game/progression";
import type { GameAction, GameState } from "@/game/types";
import { PosterArt, PosterArtSvg, downloadPosterPng, type PosterInfo } from "./PosterArt";
import { createPortal } from "react-dom";

export { Avatar } from "./Avatar";

export function Stat({ v, l }: { v: string; l: string }) {
  return (
    <div className="stat">
      <b>{v}</b>
      {l}
    </div>
  );
}

export function Opt({
  sel,
  locked,
  onClick,
  children,
}: {
  sel?: boolean;
  locked?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <div className={"opt" + (sel ? " sel" : "") + (locked ? " locked" : "")} onClick={locked ? undefined : onClick}>
      {children}
    </div>
  );
}

export function Bar({ label, pct, cls }: { label: string; pct: number; cls?: string }) {
  return (
    <div className={cls || "barrow"}>
      <span>{label}</span>
      <div className={cls === "affinrow" ? "affinbg" : "barbg"}>
        <div className={cls === "affinrow" ? "affinfg" : "barfg"} style={{ width: clamp(pct, 0, 100) + "%" }} />
      </div>
    </div>
  );
}

export function WeekBars({ weeks }: { weeks: number[] }) {
  const arr = weeks.slice(0, 7);
  const max = Math.max(...arr, 1);
  return (
    <div className="week">
      {arr.map((w, i) => (
        <div key={i} style={{ height: Math.max(4, (w / max) * 100) + "%" }}>
          <span>S{i + 1}</span>
        </div>
      ))}
    </div>
  );
}

export function Toasts({ toast, dispatch }: { toast: GameState["toast"]; dispatch: Dispatch<GameAction> }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => dispatch({ type: "CLEAR_TOAST" }), 3600);
    return () => clearTimeout(t);
  }, [toast, dispatch]);
  if (!toast) return null;
  return (
    <div className="toastwrap">
      <div className={"toast" + (toast.kind === "ok" ? " ok" : "")} key={toast.key}>
        {toast.msg}
      </div>
    </div>
  );
}

export function ConfirmModal({
  confirm,
  dispatch,
}: {
  confirm: GameState["confirm"];
  dispatch: Dispatch<GameAction>;
}) {
  if (!confirm) return null;
  return (
    <div
      className="modalwrap"
      onClick={(e) => {
        if ((e.target as HTMLElement).classList.contains("modalwrap")) dispatch({ type: "CANCEL_CONFIRM" });
      }}
    >
      <div className="modalcard" style={{ maxWidth: 380, textAlign: "center" }}>
        <p>{confirm.msg}</p>
        <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
          <button className="ghost" style={{ flex: 1 }} onClick={() => dispatch({ type: "CANCEL_CONFIRM" })}>
            Cancelar
          </button>
          <button className="launch" style={{ flex: 1, margin: 0 }} onClick={() => dispatch({ type: "DO_CONFIRM" })}>
            Confirmar
          </button>
        </div>
      </div>
    </div>
  );
}

export function AchievementsBox({ achievements }: { achievements: GameState["achievements"] }) {
  if (!achievements.length) return null;
  return (
    <div className="card">
      <h3>🏅 Conquistas</h3>
      <div className="ach">
        {achievements.map((a) => (
          <span key={a.id}>{a.txt}</span>
        ))}
      </div>
    </div>
  );
}

export function HistoryTable({ history }: { history: GameState["history"] }) {
  if (!history.length) return null;
  const rows = history.slice().reverse().slice(0, 12);
  return (
    <div className="card">
      <h3>📊 Histórico de Filmes</h3>
      <div className="scroll">
        <table>
          <tbody>
            <tr>
              <th>Filme</th>
              <th>Gênero</th>
              <th>Receita Total</th>
              <th>Lucro</th>
              <th>Status</th>
            </tr>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  {r.titulo}
                  {r.won ? " 🏆" : ""}
                </td>
                <td>{r.genre}</td>
                <td>{fmt(r.lifetimeGross)}</td>
                <td className={"profit " + (r.profit >= 0 ? "pos" : "neg")}>{fmt(r.profit)}</td>
                <td>
                  <span className={"tag " + r.status}>
                    {r.status === "hit" ? "SUCESSO" : r.status === "flop" ? "FRACASSO" : "MEDIANO"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Lista de canais de marketing com bloqueio por rank do estúdio. */
export function CustomMarketing({ value, dispatch }: { value: number; dispatch: Dispatch<GameAction> }) {
  const [m, setM] = useState(Math.round(value / 1e6));
  useEffect(() => { setM(Math.round(value / 1e6)); }, [value]);
  const commit = (mm: number) => {
    const v = Math.max(0, Math.min(CUSTOM_MARKETING_MAX / 1e6, Math.round(mm || 0)));
    setM(v);
    if (v * 1e6 !== value) dispatch({ type: "SET_MARKETING_BUDGET", value: v * 1e6 });
  };
  return (
    <div className="mkt-custom">
      <div className="mkt-custom-head">
        <div><b>🎯 Verba livre de mídia</b><small>Invista quanto quiser, além dos canais abaixo. Retorno decrescente: dobrar a verba não dobra o alcance.</small></div>
        <span className="mkt-custom-impact">+{customMarketingImpact(m * 1e6)}<small>alcance</small></span>
      </div>
      <div className="mkt-custom-row">
        <input type="range" min={0} max={CUSTOM_MARKETING_MAX / 1e6} step={1} value={m} aria-label="Verba livre de mídia em milhões"
          onChange={(e) => setM(Number(e.target.value))} onPointerUp={() => commit(m)} onTouchEnd={() => commit(m)} onKeyUp={() => commit(m)} onBlur={() => commit(m)} />
        <label className="mkt-custom-input"><span>US$</span><input type="number" inputMode="numeric" min={0} max={CUSTOM_MARKETING_MAX / 1e6} value={m}
          onChange={(e) => setM(Number(e.target.value.replace(/\D/g, "")) || 0)} onBlur={() => commit(m)} onKeyDown={(e) => { if (e.key === "Enter") commit(m); }} /><span>M</span></label>
      </div>
      <div className="mkt-chips">
        {[0, 10, 25, 50, 100, 200].map((x) => <button key={x} type="button" className={m === x ? "on" : ""} onClick={() => commit(x)}>{x === 0 ? "Nenhuma" : `US$ ${x}M`}</button>)}
      </div>
    </div>
  );
}

export function MarketingOptions({ selections, rank, dispatch, custom = 0 }: { selections: string[]; rank: number; dispatch: Dispatch<GameAction>; custom?: number }) {
  const opts = MARKETING_OPTIONS.slice().sort((a, b) => (MARKETING_UNLOCK[a.id] ?? 0) - (MARKETING_UNLOCK[b.id] ?? 0));
  return (
    <>
    <CustomMarketing value={custom} dispatch={dispatch} />
    <div className="marketing-list">
      {opts.map((m) => {
        const active = selections.includes(m.id);
        const need = MARKETING_UNLOCK[m.id] ?? 0;
        const locked = !active && rank < need;
        return (
          <button type="button" key={m.id} className={"marketing-option " + (active ? "selected" : "") + (locked ? " locked" : "")} onClick={() => dispatch({ type: "TOGGLE_MARKETING", id: m.id })}>
            <span className="marketing-option-icon">{locked ? "🔒" : m.icone}</span>
            <span className="marketing-option-main"><b>{m.nome}</b><small>{active ? "✓ Contratado" : locked ? `Libera em ${STUDIO_RANKS[need].nome}` : (m as { nota?: string }).nota || "Adicionar"}</small></span>
            <span className="marketing-option-impact"><b>+{m.impacto}</b><small>alcance</small></span>
            <span className="marketing-option-price">{fmt(m.valor)}</span>
          </button>
        );
      })}
    </div>
    </>
  );
}

/** Paginação de listas: devolve a fatia da página atual e o controle. */
export function usePaged<T>(items: T[], pageSize: number, resetKey: unknown = "", scrollTop = true) {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  useEffect(() => { setPage(1); }, [resetKey]);
  const safe = Math.min(page, pages);
  const go = (p: number) => {
    setPage(Math.max(1, Math.min(pages, p)));
    if (scrollTop && typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };
  return { slice: items.slice((safe - 1) * pageSize, safe * pageSize), page: safe, pages, setPage: go, total: items.length, offset: (safe - 1) * pageSize };
}

export function Pager({ page, pages, onPage, total, label }: { page: number; pages: number; onPage: (p: number) => void; total?: number; label?: string }) {
  if (pages <= 1) return null;
  const nums: (number | "…")[] = [];
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i);
    else if (nums[nums.length - 1] !== "…") nums.push("…");
  }
  return (
    <nav className="pager" aria-label={label || "Paginação"}>
      <button className="pager-btn" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Página anterior">‹</button>
      {nums.map((n, i) => n === "…" ? <span key={"e" + i} className="pager-gap">…</span> : (
        <button key={n} className={"pager-btn" + (n === page ? " on" : "")} onClick={() => onPage(n)} aria-current={n === page ? "page" : undefined}>{n}</button>
      ))}
      <button className="pager-btn" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Próxima página">›</button>
      {total != null && <span className="pager-total">{total} itens</span>}
    </nav>
  );
}

/** Cabeçalho padrão das telas do jogo. */
export function PageHead({ kicker, title, desc, icon, children }: { kicker: string; title: string; desc?: ReactNode; icon?: ReactNode; children?: ReactNode }) {
  return (
    <header className="page-head">
      <div className="page-head-copy">
        <span className="gs-kicker">{kicker}</span>
        <h2>{icon ? <span className="page-head-icon">{icon}</span> : null}{title}</h2>
        {desc ? <p>{desc}</p> : null}
      </div>
      {children ? <div className="page-head-side">{children}</div> : null}
    </header>
  );
}

/** Abas segmentadas. */
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: ReactNode; count?: number }[]; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="tablist">
      {options.map((o) => (
        <button key={o.id} role="tab" aria-selected={value === o.id} className={value === o.id ? "on" : ""} onClick={() => onChange(o.id)}>
          {o.label}{o.count != null ? <em>{o.count}</em> : null}
        </button>
      ))}
    </div>
  );
}

const GENRE_ICON: Record<string, string> = {
  acao: "💥", super: "🦸", comedia: "😂", drama: "🎭", terror: "👻", romance: "❤️", ficcao: "🚀", animacao: "🎨", suspense: "🔪", musical: "🎵",
  biografico: "📖", fantasia: "🧙", thriller: "🕶️", slasher: "🩸", crime: "🕵️", horror: "🕯️", monstro: "👹", western: "🤠", holiday: "🎄", aventura: "🗺️",
};

/**
 * Diretores consagrados: quem acumula sucessos ganha o "UM FILME DE ..." nos
 * pôsteres. Recalculado a partir do estado do jogo (ver GameApp).
 */
let AUTEURS = new Set<string>();
let AUTEUR_KEY = "";
const GENERIC_NAME = /^(Elenco|Equipe|Roteiro)\s|^—$/;
export function syncAuteurs(st: GameState | null) {
  if (!st) return;
  const films: any[] = [...(st.history || []), ...(st.releasedFilms || []), ...(st.activeReleases || []), ...(st.marketFilms || [])];
  const key = films.length + "|" + st.ano + "|" + st.week;
  if (key === AUTEUR_KEY) return;
  AUTEUR_KEY = key;
  const by = new Map<string, { hits: number; total: number; best: number; n: number }>();
  const seen = new Set<string>();
  films.forEach((f) => {
    const d = String(f.dirNome || f.dirName || "");
    if (!d || GENERIC_NAME.test(d) || seen.has(f.id)) return;
    seen.add(f.id);
    const g = Number(f.theatricalGlobal || f.theatrical || 0);
    const cur = by.get(d) || { hits: 0, total: 0, best: 0, n: 0 };
    cur.n += 1; cur.total += g; cur.best = Math.max(cur.best, g);
    if (g >= 400e6) cur.hits += 1;
    by.set(d, cur);
  });
  const fame = new Map((st.people?.diretores || []).map((p) => [p.nome, p.fama]));
  AUTEURS = new Set([...by.entries()].filter(([name, x]) =>
    (x.hits >= 2 && x.total >= 1.2e9) || x.best >= 1.5e9 || ((fame.get(name) || 0) >= 90 && x.n >= 2 && x.hits >= 1)).map(([n]) => n));
}

/** Extrai os dados de pôster de qualquer formato de filme do jogo. */
export function posterInfoOf(f: any, fallback: PosterInfo = {}): PosterInfo {
  if (!f) return fallback;
  const cast: string[] = (f.castNames?.length ? f.castNames : f.actorNome ? [f.actorNome] : []).filter((n: any) => typeof n === "string" && !GENERIC_NAME.test(n));
  const dir = f.dirNome || f.dirName || "";
  const director = dir && !GENERIC_NAME.test(dir) ? dir : undefined;
  return {
    title: fallback.title || f.titulo || f.title,
    genreId: fallback.genreId || f.genreId || f.genre,
    studio: fallback.studio || f.studioNome || f.studio,
    cast,
    director,
    auteur: !!director && AUTEURS.has(director),
    rating: f.rating,
    year: f.releaseYear,
    // Dia e mês da estreia no pôster ("18 de março"), quando a data já existe.
    dateLabel: f.releaseYear && f.releaseWeek && f.releaseDateSelected !== false && f.stage !== "setup"
      ? gameDateLabel(Number(f.releaseYear), Number(f.releaseWeek)).replace(/\s+de\s+\d{4}$/, "")
      : undefined,
    formats: Array.isArray(f.formats) ? f.formats : Array.isArray(f.marketingSelections) ? f.marketingSelections.filter((x: string) => PREMIUM_FORMATS.includes(x)) : f.isPlayer ? undefined : rivalFormats(f),
    leads: ((Array.isArray(f.castIds) && f.castIds.length ? f.castIds : Array.isArray(f.cast) ? f.cast : []) as any[]).filter((c) => c && c.role === "protagonista").length || undefined,
  };
}

export function Poster({ genreId, title, size = "md", studio, film }: { genreId?: string; title?: string; size?: "sm" | "md" | "lg"; studio?: string; film?: any }) {
  const info = posterInfoOf(film, { title, genreId, studio });
  const hasTitle = !!(info.title && info.title.trim());
  const [open, setOpen] = useState(false);
  return (
    <>
      <div
        className={"poster has-art poster-" + size}
        data-genre={info.genreId || ""}
        role="button"
        tabIndex={0}
        title="Ver pôster"
        onClick={(e) => { e.stopPropagation(); e.preventDefault(); setOpen(true); }}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.stopPropagation(); e.preventDefault(); setOpen(true); } }}
      >
        <PosterArt info={info} detail={size === "sm" || !hasTitle ? "art" : size === "md" ? "title" : "full"} live={size === "lg"} />
      </div>
      {open && <PosterModal info={info} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Pôster em tela cheia; fecha ao clicar fora, no ✕ ou com Esc. */
function PosterModal({ info, onClose }: { info: PosterInfo; onClose: () => void }) {
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      className="poster-modal"
      role="dialog"
      aria-modal="true"
      aria-label={info.title || "Pôster"}
      onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onClose(); }}
    >
      <button className="poster-modal-x" aria-label="Fechar" onClick={(e) => { e.stopPropagation(); onClose(); }}>×</button>
      <div className="poster-modal-body" onClick={(e) => e.stopPropagation()}>
        <div className="poster-modal-frame" ref={frame}>
          <PosterArtSvg info={info} detail="full" />
        </div>
        <div className="poster-modal-bar">
          <b>{info.title}</b>
          <button
            className="ghost"
            onClick={() => {
              const svg = frame.current?.querySelector("svg.poster-art") as SVGSVGElement | null;
              if (svg) void downloadPosterPng(svg, `Pôster - ${info.title || "filme"}`);
            }}
          >
            🖼️ Baixar pôster
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function gradeTone(grade: string) {
  if (!grade) return "c";
  if (grade.startsWith("A")) return "a";
  if (grade.startsWith("B")) return "b";
  if (grade.startsWith("C")) return "c";
  return "d";
}

export type DeviceKind = "mobile" | "desktop";

/** Celular = tela estreita, ou toque com até 1024px (inclui celular deitado). */
export function detectDevice(): DeviceKind {
  if (typeof window === "undefined") return "desktop";
  const w = window.innerWidth;
  const coarse = !!window.matchMedia?.("(pointer: coarse)").matches;
  return w <= 760 || (coarse && w <= 1024) ? "mobile" : "desktop";
}

export function useDevice(): DeviceKind {
  const [d, setD] = useState<DeviceKind>("desktop");
  useEffect(() => {
    const up = () => setD(detectDevice());
    up();
    window.addEventListener("resize", up);
    window.addEventListener("orientationchange", up);
    return () => { window.removeEventListener("resize", up); window.removeEventListener("orientationchange", up); };
  }, []);
  return d;
}

export function MenuShell({ children }: { children: ReactNode }) {
  return (
    <div className="menu-stage">
      <div className="menu-beams" aria-hidden><i /><i /></div>
      <div className="wrap menu-wrap">
        <div className="menu-logo">
          <div className="menu-marquee">
            <div className="menu-bulbs" aria-hidden>{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 6) * 0.18}s` }} />)}</div>
            <span className="menu-eyebrow">Now showing</span>
            <h1 className="menu-title">Box Office <span>Studios</span></h1>
            <div className="menu-bulbs" aria-hidden>{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 6) * 0.18}s` }} />)}</div>
          </div>
          <div className="menu-subtitle">Construa o próximo grande império de Hollywood</div>
        </div>
        {children}
        <div className="menu-credits">Simulador de estúdio · v2 “Premiere”</div>
      </div>
    </div>
  );
}

/**
 * Subtelas do menu (Fundar estúdio, Configurações, Sobre, Sair) no mesmo
 * padrão do menu inicial: no desktop, letreiro + conteúdo de apoio à esquerda
 * e painel à direita; no mobile, cabeçalho compacto, conteúdo rolável e ação
 * principal fixa no rodapé.
 */
export function MenuPage({
  kicker, title, subtitle, icon, side, children, action, onBack, backLabel = "Voltar ao menu",
}: {
  kicker: string;
  title: string;
  subtitle?: string;
  icon?: string;
  /** Conteúdo extra do lado esquerdo no desktop (no mobile vai para o topo do conteúdo). */
  side?: ReactNode;
  children: ReactNode;
  /** Botão(ões) de ação principal — rodapé do painel / barra fixa no mobile. */
  action?: ReactNode;
  onBack: () => void;
  backLabel?: string;
}) {
  const device = useDevice();
  const head = (
    <div className="mp-head">
      {icon && <span className="mp-icon" aria-hidden>{icon}</span>}
      <div>
        <span className="mp-kicker">{kicker}</span>
        <h2 className="mp-title">{title}</h2>
        {subtitle && <p className="mp-sub">{subtitle}</p>}
      </div>
    </div>
  );
  if (device === "mobile") {
    return (
      <div className="mm mp mp-mobile">
        <div className="menu-beams" aria-hidden><i /><i /></div>
        <header className="mp-m-bar">
          <button className="mp-back" onClick={onBack} aria-label={backLabel}>‹</button>
          <span className="mp-m-brand">{title}</span>
          <span className="mp-back-spacer" aria-hidden />
        </header>
        <main className="mp-m-body">
          {head}
          {side && <div className="mp-m-side">{side}</div>}
          {children}
        </main>
        {action && <footer className="mp-m-action">{action}</footer>}
      </div>
    );
  }
  return (
    <div className="mm mp mp-desktop">
      <div className="menu-beams" aria-hidden><i /><i /></div>
      <div className="mp-wrap">
        <div className="mp-top">
          <button className="mp-back-d" onClick={onBack}>‹ {backLabel}</button>
        </div>
        {head}
        <div className={"mp-grid" + (side ? " has-side" : "")}>
          {side && <aside className="mp-aside">{side}</aside>}
          <section className="mp-panel" aria-label={title}>
            <div className="mp-body">{children}</div>
            {action && <div className="mp-foot">{action}</div>}
          </section>
        </div>
      </div>
    </div>
  );
}
