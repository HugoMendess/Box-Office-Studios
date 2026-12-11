import { ReunionModal } from "./FranchisesScreen";
import { reunionTeam } from "@/game/engine";
import { auctionCost, auctionMinIncrement, auctionTotal, PLAYER_BIDDER } from "@/game/auctions";
import { memo, useEffect, useRef, useState, type Dispatch } from "react";
import { PosterArt } from "./PosterArt";
import {
  AUTHOR,
  BUDGET_TIERS,
  CRITICS_NAME,
  CROWD_NAME,
  GENRE_SEASON_HINTS,
  G,
  MESES,
  MONTH_WEEK_RANGES,
  STUDIOS,
  STUDIO_ICONS,
  TIERS,
} from "@/game/constants";
import { contractCost, rereleaseCost, stageLabel, talentLocked } from "@/game/engine";
import {
  cinemaLetter,
  clamp,
  filmTitle,
  fmt,
  franchiseName,
  gameDateLabel,
  monthOfWeek,
  genreById,
  getPerson,
  isPersonBusy,
  seasonGenres,
  futureReleaseOptions,
  zoneOf,
  weeksBetween,
  premiumFormatGross,
} from "@/game/helpers";
import { allAwardedFilms } from "@/game/awards";
import { allRatedFilms, criticsVisibleAt, weeksUntilRelease } from "@/game/lookup";
import { PLATFORMS } from "@/game/market";
import { studioFilms, yearBoxOfficeRows } from "@/game/studios";
import { exportSaveFile, isValidSave, readSaveFile } from "@/game/txtdb";
import { loadUISettings, localeForLanguage, t, type Language, type UISettings } from "@/game/ui";
import type { GameAction, GameState, Person } from "@/game/types";
import { STUDIO_RANKS as STUDIO_RANKS_P, famousRankNeeded, perks, rankIdx } from "@/game/progression";
import { AchievementsBox, Avatar, HistoryTable, MenuPage, Opt, PageHead, Pager, Poster, Segmented, Stat, WeekBars, gradeTone, useDevice, usePaged } from "./bits";
import { PersonDossier, PersonHeader } from "./PersonDossier";
import { TomatoPage } from "./TomatoPage";
import { CAST_ROLE_TXT, TalentCard } from "./Casting";
import { genreFit, predictFilm, scoreCandidates, sortCandidates } from "@/game/casting";

/** Pôsteres do jogo deslizando ao fundo do menu, como o saguão de um cinema. */
const WALL_FILMS: [string, string][] = [
  ["Égide: Sob Céu de Ferro", "super"], ["Leviatã", "monstro"], ["Meridiano: Êxodo Solar", "ficcao"], ["O Reino Vazio", "fantasia"],
  ["Lua Vermelha", "terror"], ["Destino em Lisboa", "romance"], ["Protocolo Noturno", "acao"], ["Turma do Sótão", "animacao"],
  ["Ilha Primordial", "aventura"], ["Porto Negro", "thriller"], ["Férias Explosivas", "comedia"], ["A Equação de Helena", "biografico"],
];
const MenuWall = memo(function MenuWall({ rows }: { rows: number }) {
  // Desenha depois que o menu já respondeu (não pesa na abertura do jogo).
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) { const id = w.requestIdleCallback(() => setReady(true), { timeout: 900 }); return () => (window as any).cancelIdleCallback?.(id); }
    const t = window.setTimeout(() => setReady(true), 300);
    return () => window.clearTimeout(t);
  }, []);
  if (!ready) return null;
  return (
    <div className="mm-wall-clip" aria-hidden>
    <div className="mm-wall">
      {Array.from({ length: rows }, (_, r) => {
        const list = WALL_FILMS.slice(r * 4).concat(WALL_FILMS.slice(0, r * 4)).slice(0, 6);
        return (
          <div key={r} className={"mm-wall-row" + (r % 2 ? " rev" : "")}>
            {[...list, ...list].map(([title, genreId], i) => (
              <div key={i} className="mm-wall-p"><PosterArt info={{ title, genreId, studio: "Box Office Studios", year: 2027 }} detail="title" /></div>
            ))}
          </div>
        );
      })}
    </div>
    </div>
  );
});

/** Marca do estúdio: monograma "B" em ouro dentro de um anel, com brilho no topo (igual ao ícone do app). */
function BrandMark({ size = 96 }: { size?: number }) {
  const cx = 60, cy = 64, R = 44, gap = 0.36;
  const a0 = -Math.PI / 2 + gap, a1 = -Math.PI / 2 - gap + Math.PI * 2;
  const p = (a: number) => `${(cx + Math.cos(a) * R).toFixed(1)} ${(cy + Math.sin(a) * R).toFixed(1)}`;
  const sp = (r: number) => `M${cx} ${cy - R - r} C${cx + r * 0.12} ${cy - R - r * 0.12} ${cx + r * 0.12} ${cy - R - r * 0.12} ${cx + r} ${cy - R} C${cx + r * 0.12} ${cy - R + r * 0.12} ${cx + r * 0.12} ${cy - R + r * 0.12} ${cx} ${cy - R + r} C${cx - r * 0.12} ${cy - R + r * 0.12} ${cx - r * 0.12} ${cy - R + r * 0.12} ${cx - r} ${cy - R} C${cx - r * 0.12} ${cy - R - r * 0.12} ${cx - r * 0.12} ${cy - R - r * 0.12} ${cx} ${cy - R - r} Z`;
  return (
    <svg className="lux-mark" width={size} height={size} viewBox="0 0 120 120" aria-hidden>
      <defs>
        <linearGradient id="lux-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6d9" /><stop offset=".38" stopColor="#f1cf82" /><stop offset=".55" stopColor="#c8913a" /><stop offset=".78" stopColor="#e9bd68" /><stop offset="1" stopColor="#9c6720" /></linearGradient>
        <linearGradient id="lux-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff1c8" /><stop offset=".45" stopColor="#d8a44c" /><stop offset="1" stopColor="#7c5316" /></linearGradient>
        <filter id="lux-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2" /></filter>
      </defs>
      <path d={`M${p(a0)} A${R} ${R} 0 1 1 ${p(a1)}`} fill="none" stroke="url(#lux-ring)" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={R - 5} fill="none" stroke="#e7bd6a" strokeOpacity=".25" strokeWidth=".7" />
      <text x={cx} y={cy + 23} textAnchor="middle" fontFamily="'PF Cinzel Pro', serif" fontWeight={700} fontSize="66" fill="url(#lux-gold)">B</text>
      <path d={sp(12)} fill="#ffe3a0" opacity=".8" filter="url(#lux-glow)" />
      <path d={sp(9)} fill="url(#lux-gold)" />
    </svg>
  );
}

const LuxIcon = ({ name }: { name: "gear" | "info" | "power" | "play" | "plus" | "trash" | "swap" }) => {
  const common = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (name) {
    case "gear": return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>;
    case "info": return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 16v-4M12 8h.01" /></svg>;
    case "power": return <svg {...common}><path d="M18.4 6.6a9 9 0 1 1-12.8 0M12 2v10" /></svg>;
    case "play": return <svg {...common} fill="currentColor" stroke="none"><path d="M8 5.5v13a1 1 0 0 0 1.5.9l10.2-6.5a1 1 0 0 0 0-1.7L9.5 4.6A1 1 0 0 0 8 5.5z" /></svg>;
    case "plus": return <svg {...common}><path d="M12 5v14M5 12h14" /></svg>;
    case "swap": return <svg {...common}><path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" /></svg>;
    case "trash": return <svg {...common}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></svg>;
  }
};

export function MainMenu({
  hasSave,
  save,
  onNew,
  onContinue,
  onDeleteSave,
  onAbout,
  onExit,
  onSettings,
  onTransfer,
  language,
}: {
  hasSave: boolean;
  save?: GameState | null;
  onNew: () => void;
  onContinue: () => void;
  onDeleteSave: () => void;
  onAbout: () => void;
  onExit: () => void;
  onSettings: () => void;
  onTransfer: () => void;
  language: Language;
}) {
  // O save só existe no navegador: mostra o cartão dele depois de montar (evita
  // diferença entre o HTML do servidor e o do cliente).
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) { hasSave = false; save = null; }
  const askDelete = () => {
    const ok = window.confirm(t(language, "deleteSaveConfirm", "Excluir o jogo salvo? Todo o progresso deste dispositivo será apagado e não poderá ser recuperado."));
    if (ok) onDeleteSave();
  };
  type Item = { id: string; icon: string; label: string; sub: string; run: () => void; tone?: "primary" | "danger"; hidden?: boolean };
  const items: Item[] = [
    { id: "continue", icon: "▶️", label: t(language, "continue", "Continuar Jogo"), sub: t(language, "continueSub", "Retomar seu estúdio salvo"), run: onContinue, tone: "primary", hidden: !hasSave },
    { id: "new", icon: "🎬", label: t(language, "newGame", "Novo Jogo"), sub: t(language, "newGameSub", "Funde um estúdio do zero"), run: onNew, tone: hasSave ? undefined : "primary" },
    { id: "settings", icon: "⚙️", label: t(language, "settings", "Configurações"), sub: t(language, "settingsSub", "Tema e idioma"), run: onSettings },
    { id: "about", icon: "ℹ️", label: t(language, "about", "Sobre"), sub: t(language, "aboutSub", "Conheça o jogo"), run: onAbout },
    { id: "delete", icon: "🗑️", label: t(language, "deleteSave", "Excluir jogo salvo"), sub: t(language, "deleteSaveSub", "Limpar a partida e começar uma nova do zero"), run: askDelete, tone: "danger", hidden: !hasSave },
    { id: "exit", icon: "🚪", label: t(language, "exit", "Sair"), sub: t(language, "exitSub", "Fechar o jogo"), run: onExit, tone: "danger" },
  ].filter((i) => !i.hidden) as Item[];
  const rank = save ? STUDIO_RANKS_P[rankIdx(save)] : null;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Enter" && document.activeElement === document.body) { e.preventDefault(); items[0]?.run(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [items.length, hasSave]);

  // Tela inicial premium: marca no centro, ações num painel de vidro no rodapé.
  // Tudo cabe na altura da tela (sem rolagem), do iPhone SE ao Pro Max.
  const cont = items.find((i) => i.id === "continue");
  const nw = items.find((i) => i.id === "new")!;
  const del = items.find((i) => i.id === "delete");
  return (
    <div className="lux">
      <MenuWall rows={3} />
      <div className="lux-vignette" aria-hidden />
      <header className="lux-brand">
        <BrandMark />
        <h1 className="lux-title">BOX OFFICE</h1>
        <div className="lux-rule" aria-hidden><i /><span>STUDIOS</span><i /></div>
        <p className="lux-tag">Construa o próximo império de Hollywood</p>
      </header>
      <section className="lux-panel">
        {save && (
          <div className="lux-save">
            <span className="lux-save-ic">{save.icon || "🎬"}</span>
            <div className="lux-save-copy">
              <b>{save.studio}</b>
              <small>{`${rank ? `${rank.nome} · ` : ""}${save.ano} · ${fmt(save.money)}`}</small>
            </div>
            {del && <button className="lux-save-del" onClick={del.run} aria-label={del.label} title={del.label}><LuxIcon name="trash" /></button>}
          </div>
        )}
        {cont && (
          <button className="lux-btn gold" onClick={cont.run}><LuxIcon name="play" /><span>{cont.label}</span></button>
        )}
        <button className={"lux-btn" + (cont ? " ghost" : " gold")} onClick={nw.run}><LuxIcon name={cont ? "plus" : "play"} /><span>{nw.label}</span></button>
        <nav className="lux-links">
          <button onClick={onSettings}><LuxIcon name="gear" /><span>{t(language, "settingsShort", "Ajustes")}</span></button>
          <button onClick={onTransfer}><LuxIcon name="swap" /><span>{t(language, "transferShort", "Transferir")}</span></button>
          <button onClick={onAbout}><LuxIcon name="info" /><span>{t(language, "aboutShort", "Sobre")}</span></button>
          <button onClick={onExit}><LuxIcon name="power" /><span>{t(language, "exit", "Sair")}</span></button>
        </nav>
        <footer className="lux-foot">Simulador de estúdio · “Premiere”</footer>
      </section>
    </div>
  );

}

export function SettingsScreen({ settings, onChange, onBack }: { settings: UISettings; onChange: (s: UISettings) => void; onBack: () => void }) {
  const L = settings.language;
  const themes = [
    { id: "black" as const, icon: "🌙", label: t(L, "blackTheme", "Tema Black"), sub: "Sala de cinema escura" },
    { id: "light" as const, icon: "☀️", label: t(L, "lightTheme", "Tema Claro"), sub: "Visual claro para o dia" },
  ];
  const langs = [
    { id: "pt-BR" as const, flag: "PT", label: "Português (Brasil)" },
    { id: "en" as const, flag: "EN", label: "English" },
    { id: "es" as const, flag: "ES", label: "Español" },
  ];
  return (
    <MenuPage
      kicker="Menu"
      icon="⚙️"
      title={t(L, "settings", "Configurações")}
      subtitle="Escolha o visual e o idioma do jogo."
      onBack={onBack}
      action={<button className="mp-primary" onClick={onBack}>✓ {t(L, "save", "Salvar configurações")}</button>}
    >
      <div className="mp-cols">
      <div className="mp-section">
        <span className="mp-label">Tema</span>
        <div className="mp-theme-grid">
          {themes.map((th) => (
            <button key={th.id} className={"mp-theme" + (settings.theme === th.id ? " sel" : "")} onClick={() => onChange({ ...settings, theme: th.id })} aria-pressed={settings.theme === th.id}>
              <span className={"mp-swatch " + th.id} aria-hidden><i /><i /><i /></span>
              <b>{th.icon} {th.label}</b>
              <small>{th.sub}</small>
            </button>
          ))}
        </div>
      </div>
      <div className="mp-section">
        <span className="mp-label">{t(L, "language", "Idioma")}</span>
        <div className="mp-list">
          {langs.map((lg) => (
            <button key={lg.id} className={"mp-row" + (settings.language === lg.id ? " sel" : "")} onClick={() => onChange({ ...settings, language: lg.id })} aria-pressed={settings.language === lg.id}>
              <span className="mp-row-i mp-lang">{lg.flag}</span>
              <b>{lg.label}</b>
              <span className="mp-check" aria-hidden>{settings.language === lg.id ? "✓" : ""}</span>
            </button>
          ))}
        </div>
      </div>
      </div>
      <p className="mp-note">A preferência fica salva neste dispositivo.</p>
    </MenuPage>
  );
}

/** Transferir jogo entre aparelhos: exporta o save como arquivo e importa de volta. */
export function TransferScreen({ state, onBack, onImport }: { state: GameState | null; onBack: () => void; onImport: (s: GameState) => void }) {
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [native, setNative] = useState(false);
  useEffect(() => setNative(document.documentElement.dataset.native === "1"), []);
  const doExport = async () => {
    if (!state) return;
    setBusy(true);
    const r = await exportSaveFile(state);
    setBusy(false);
    setMsg(r === "error"
      ? { kind: "err", text: "Não foi possível exportar o save. Tente de novo." }
      : r === "downloaded"
        ? { kind: "ok", text: "Arquivo baixado! Agora envie-o para o outro aparelho (Drive, WhatsApp, e-mail, cabo...)." }
        : { kind: "ok", text: "Pronto! Envie o arquivo para você mesmo (Drive, WhatsApp, e-mail) e importe no outro aparelho." });
  };
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    const loaded = await readSaveFile(f);
    setBusy(false);
    if (fileRef.current) fileRef.current.value = "";
    if (!isValidSave(loaded)) { setMsg({ kind: "err", text: "Esse arquivo não é um save do Box Office Studios." }); return; }
    if (state && !window.confirm(`Substituir o jogo atual (${state.studio}, ${state.ano}) pelo save importado (${loaded.studio}, ${loaded.ano})? O jogo atual deste aparelho será perdido.`)) return;
    onImport(loaded);
  };
  return (
    <MenuPage
      kicker="Seu progresso"
      icon="🔄"
      title="Transferir jogo"
      subtitle="Leve seu estúdio do celular para o PC e vice-versa."
      onBack={onBack}
      action={<button className="mp-primary" onClick={onBack}>← Voltar ao Menu</button>}
    >
      <div className="mp-cols">
        <div className="mp-section tr-steps">
          <ol>
            <li><b>Exporte</b> no aparelho onde você está jogando.</li>
            <li><b>Envie o arquivo</b> para o outro aparelho: Google Drive, WhatsApp, e-mail ou cabo USB.</li>
            <li><b>Importe</b> o arquivo no outro aparelho e continue de onde parou.</li>
          </ol>
          <small>O save é um arquivo .txt com todo o seu estúdio. Ele funciona igual no celular e no PC.</small>
        </div>
        <div className="mp-section tr-actions">
          {state ? (
            <button className="tr-btn gold" disabled={busy} onClick={doExport}>
              <span>📤</span><span><b>{native ? "Exportar e compartilhar" : "Exportar save"}</b><small>{`${state.studio} · ${state.ano}`}</small></span>
            </button>
          ) : (
            <div className="tr-empty">Nenhum jogo salvo neste aparelho para exportar.</div>
          )}
          <button className="tr-btn" disabled={busy} onClick={() => fileRef.current?.click()}>
            <span>📥</span><span><b>Importar save</b><small>Escolha o arquivo .txt recebido</small></span>
          </button>
          <input ref={fileRef} type="file" hidden onChange={(e) => onFile(e.target.files?.[0])} />
          {msg && <p className={`tr-msg ${msg.kind}`}>{msg.text}</p>}
        </div>
      </div>
    </MenuPage>
  );
}

export function AboutScreen({ onBack, state }: { onBack: () => void; state: GameState | null }) {
  const feats = [
    ["🎬", "Produza filmes do roteiro à estreia"],
    ["🌍", "Dispute as bilheterias do mundo todo"],
    ["🏆", "Ganhe prêmios e quebre recordes"],
    ["📈", "Faça seu estúdio crescer na bolsa"],
  ];
  return (
    <MenuPage
      kicker="Menu"
      icon="ℹ️"
      title="Sobre o Jogo"
      subtitle="Simulador de gestão de estúdio de cinema."
      onBack={onBack}
      action={<button className="mp-primary" onClick={onBack}>← Voltar ao Menu</button>}
    >
      <div className="mp-cols">
      <div className="mp-section">
      <p className="mp-text">
        Box Office Studios é um simulador de gestão de estúdio de cinema: você escolhe gêneros, contrata roteiristas,
        diretores e elenco, define marketing e lança filmes contra rivais em um mercado com temporadas e tendências.
      </p>
      <ul className="mp-feats">
        {feats.map(([i, txt]) => <li key={txt}><span>{i}</span>{txt}</li>)}
      </ul>
      </div>
      <div className="mp-section">
      <div className="mp-author">
        <small>Desenvolvido por</small>
        <b>{AUTHOR.name}</b>
        <div className="about-links">
          <a href={AUTHOR.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          <a href={AUTHOR.github} target="_blank" rel="noreferrer">GitHub</a>
        </div>
      </div>
      {state && (
        <button className="mp-row" onClick={() => void exportSaveFile(state)}>
          <span className="mp-row-i">💾</span><b>Exportar save (.txt)</b><span className="mp-check" aria-hidden>›</span>
        </button>
      )}
      </div>
      </div>
    </MenuPage>
  );
}

export function ExitScreen({ onBack }: { onBack: () => void }) {
  return (
    <MenuPage
      kicker="Até logo"
      icon="👋"
      title="Até a próxima!"
      subtitle="Obrigado por jogar Box Office Studios."
      onBack={onBack}
      action={<button className="mp-primary" onClick={onBack}>← Voltar ao Menu</button>}
    >
      <p className="mp-text">Seu progresso já está salvo automaticamente neste dispositivo. Quando voltar, é só escolher Continuar Jogo.</p>
    </MenuPage>
  );
}

const DIFFICULTY: { max: number; label: string; tone: string; desc: string }[] = [
  { max: 100e6, label: "Difícil", tone: "hard", desc: "Pouco fôlego: um fracasso pode quebrar o estúdio." },
  { max: 250e6, label: "Normal", tone: "normal", desc: "Equilíbrio entre risco e espaço para crescer." },
  { max: 500e6, label: "Fácil", tone: "easy", desc: "Margem para errar e apostar em projetos maiores." },
  { max: Infinity, label: "Sandbox", tone: "sandbox", desc: "Dinheiro de sobra para experimentar à vontade." },
];
const difficultyOf = (b: number) => DIFFICULTY.find((d) => b <= d.max) || DIFFICULTY[1];

export function StartScreen({
  dispatch,
  onBack,
  onStart,
}: {
  dispatch: Dispatch<GameAction>;
  onBack: () => void;
  onStart: () => void;
}) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState(STUDIO_ICONS[0]);
  const [budget, setBudget] = useState(BUDGET_TIERS[1]);
  const [startYear, setStartYear] = useState(String(new Date().getFullYear()));
  const [starting, setStarting] = useState(false);
  const diff = difficultyOf(budget);
  const ready = !!name.trim();
  const found = () => {
    if (!ready) return;
    setStarting(true);
    dispatch({ type: "START", name: name.trim(), icon, budget, startYear: Math.max(1970, Math.min(2100, Number(startYear) || 1970)) });
    window.setTimeout(() => onStart(), 850);
  };
  const preview = (
    <>
    <div className="sf-card" aria-live="polite">
      <div className="sf-mark">{icon}</div>
      <div className="sf-copy">
        <small>Seu estúdio</small>
        <b>{name.trim() || "Nome do estúdio"}</b>
        <div className="sf-tags">
          <span>🎞️ Garagem</span>
          <span>{`📅 ${startYear || "—"}`}</span>
          <span>{`💰 ${fmt(budget)}`}</span>
          <span className={"sf-diff " + diff.tone}>{diff.label}</span>
        </div>
      </div>
    </div>
    <div className="sf-guide">
      <b>Como você começa</b>
      <ul>
        <li><span>🎞️</span><span>Rank Garagem: estúdio independente, com acesso a talentos menos famosos.</span></li>
        <li><span>💰</span><span>{`${fmt(budget)} em caixa. ${diff.desc}`}</span></li>
        <li><span>📅</span><span>{`Calendário a partir de ${startYear || "—"}.`}</span></li>
        <li><span>🏆</span><span>Faça sucessos para subir de rank, desbloquear estrelas e instalações.</span></li>
      </ul>
    </div>
    </>
  );
  return (
    <MenuPage
      kicker="Novo jogo"
      icon="🎬"
      title="Funde seu estúdio"
      subtitle="Comece como uma garagem independente e chegue ao topo de Hollywood."
      onBack={onBack}
      side={preview}
      action={
        <button className="mp-primary" disabled={!ready} onClick={found}>
          {ready ? "🎬 Fundar Estúdio" : "Dê um nome ao estúdio"}
        </button>
      }
    >
      <form className="sf-form" onSubmit={(e) => { e.preventDefault(); found(); }}>
        <div className="mp-section">
          <label className="mp-label" htmlFor="sf-name">Nome do estúdio</label>
          <input id="sf-name" type="text" maxLength={24} placeholder="Ex.: Aurora Pictures" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" enterKeyHint="done" />
        </div>
        <div className="mp-section">
          <span className="mp-label">Ícone</span>
          <div className="sf-icons">
            {STUDIO_ICONS.map((ic) => (
              <button type="button" key={ic} className={"sf-icon" + (ic === icon ? " sel" : "")} onClick={() => setIcon(ic)} aria-pressed={ic === icon}>{ic}</button>
            ))}
          </div>
        </div>
        <div className="mp-section">
          <span className="mp-label">Orçamento inicial</span>
          <div className="sf-budgets">
            {BUDGET_TIERS.map((b) => {
              const d = difficultyOf(b);
              return (
                <button type="button" key={b} className={"sf-budget " + d.tone + (b === budget ? " sel" : "")} onClick={() => setBudget(b)} aria-pressed={b === budget}>
                  <b>{fmt(b)}</b>
                  <small>{d.label}</small>
                </button>
              );
            })}
          </div>
          <p className="mp-note">{diff.desc}</p>
        </div>
        <div className="mp-section">
          <label className="mp-label" htmlFor="sf-year">Ano inicial</label>
          <input id="sf-year" type="text" inputMode="numeric" pattern="[0-9]*" value={startYear} onChange={(e) => setStartYear(e.target.value.replace(/\D/g, "").slice(0, 4))} onBlur={() => { const y = Number(startYear); if (!y || y < 1970) setStartYear("1970"); else if (y > 2100) setStartYear("2100"); }} />
          <p className="mp-note">O calendário começa nesse ano; os lançamentos acontecem sempre às quintas-feiras.</p>
        </div>
      </form>
      {starting && <LoadingOverlay label="Fundando seu estúdio..." />}
    </MenuPage>
  );
}

function LoadingOverlay({ label }: { label: string }) {
  return <div className="loading-overlay"><div className="loading-card"><div className="spinner" /><b>{label}</b><small>Preparando o mercado cinematográfico...</small></div></div>;
}

export function TopBar({ st, onMenu }: { st: GameState; onMenu: () => void }) {
  const zone = zoneOf(st.week);
  return (
    <div className="top">
      <h1>
        <button className="ghost" style={{ marginRight: 8, padding: "6px 10px" }} onClick={onMenu} title="Voltar ao menu">
          🏠
        </button>
        {st.icon || "🎬"} {st.studio}
      </h1>
      <div className="stats">
        <Stat v={fmt(st.money)} l="Caixa" />
        <Stat v={Math.round(st.rep) + "/100"} l="Reputação" />
        <Stat v={"#" + st.filme + " · Ano " + st.ano} l="Produção" />
        <Stat v={gameDateLabel(st.ano, st.week)} l={zone.nome} />
      </div>
    </div>
  );
}

export function WeekControls({ dispatch }: { dispatch: Dispatch<GameAction> }) {
  const language = loadUISettings().language;
  return (
    <div className="weekbtnrow">
      <button onClick={() => dispatch({ type: "ADV_WEEK", n: 1 })}>⏭️ {language === "en" ? "Advance 1 Week" : language === "es" ? "Avanzar 1 semana" : "Avançar 1 Semana"}</button>
      <button onClick={() => dispatch({ type: "ADV_WEEK", n: 4 })}>⏩ {language === "en" ? "Advance 4 Weeks" : language === "es" ? "Avanzar 4 semanas" : "Avançar 4 Semanas"}</button>
      <button onClick={() => dispatch({ type: "ADV_WEEK", n: 10 })}>⏭️ {language === "en" ? "Advance 10 Weeks" : language === "es" ? "Avanzar 10 semanas" : "Avançar 10 Semanas"}</button>
      <button onClick={() => dispatch({ type: "TOGGLE_CAL", open: true })}>📅 {language === "en" ? "Calendar" : language === "es" ? "Calendario" : "Calendário"}</button>
    </div>
  );
}

export function NavTabs({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const language = loadUISettings().language;
  const tabs: [string, string][] = [
    ["form", "🎬 " + t(language, "produce", "Produzir")],
    ["nowplaying", "🎟️ " + t(language, "cinemas", "Em Cartaz")],
    ["boxoffice", "🌍 " + t(language, "globalBoxOffice", "Box Office Global")],
    ["studios", "🏢 " + t(language, "studios", "Estúdios")],
    ["tomatoes", "🍅 " + t(language, "tomatoes", CRITICS_NAME)],
    ["crowdgrade", "🎫 " + t(language, "crowd", CROWD_NAME)],
    ["charts", "📺 " + t(language, "charts", "Paradas")],
    ["awards", "🏆 " + t(language, "awards", "Premiações")],
    ["rerelease", "🔁 " + t(language, "rerelease", "Relançar")],
    ["retire", "🏁 " + t(language, "retire", "Encerrar")],
    ["reset", "🔄 " + t(language, "reset", "Zerar")],
  ];
  return (
    <div className="nav">
      {tabs.map(([v, label]) => (
        <button
          key={v}
          className={st.view === v ? "active" : ""}
          onClick={() => {
            if (v === "reset") {
              dispatch({
                type: "ASK_CONFIRM",
                msg: "Isso vai apagar seu progresso atual. Continuar?",
                action: { type: "RESET" },
              });
              return;
            }
            dispatch({ type: "SET_VIEW", view: v });
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function NewsBar({ st }: { st: GameState }) {
  const zone = zoneOf(st.week);
  const topGenre = Object.entries(st.genreTrends).sort((a, b) => b[1] - a[1])[0];
  const topG = G.find((g) => g.id === topGenre[0]);
  const events: Record<string, string> = {
    normal: "Mês tranquilo no mercado cinematográfico.",
    greve: "✊ Greve no setor! Equipes caras rendem menos esse ciclo.",
    viral: "📱 Um trailer viralizou nas redes — marketing 30% mais barato.",
    economia: "📉 Retração econômica reduz o público nos cinemas.",
    feriado: "🎉 Feriado prolongado lota as salas de cinema no mundo todo.",
  };
  return (
    <div className="news">
      📈 <b>Tendência global: </b>
      {topG?.nome} lidera com {topGenre[1].toFixed(0)}% de preferência.
      <br />
      🗓️ <b>Janela de mercado: </b>
      {(zone.icone || "") + " " + zone.nome}: em temporada {seasonGenres(st.week, st.ano).map((id) => genreById(id).nome).join(", ")}.
      <br />
      📰 <b>Notícia: </b>
      {events[st.event] || events.normal}
    </div>
  );
}

export function BoxOfficeModal({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  if (!st.boxOfficeModal || !st.boxOfficeModal.length) return null;
  const reports = st.boxOfficeModal;
  const total = reports.reduce((a, r) => a + r.global, 0);
  return (
    <div
      className="modalwrap"
      id="bomModal"
      onClick={(e) => {
        if ((e.target as HTMLElement).id === "bomModal") dispatch({ type: "CLEAR_BOXMODAL" });
      }}
    >
      <div className="modalcard" style={{ maxWidth: 560 }}>
        <h3>🎟️ Bilheteria da Semana</h3>
        <p style={{ color: "var(--sub)", fontSize: ".78rem" }}>
          Total arrecadado nas semanas que você avançou, somando todos os seus filmes em cartaz.
        </p>
        {reports.map((rep) => (
          <div key={rep.ano + "-" + rep.week} className="seasonrow">
            <b>
              Ano {rep.ano} · Semana {rep.week}
            </b>
            <span>{fmt(rep.global)}</span>
          </div>
        ))}
        <div className="bo-total">
          <span>Total do período</span>
          <b>{fmt(total)}</b>
        </div>
        <button className="ghost" style={{ width: "100%", marginTop: 10 }} onClick={() => dispatch({ type: "CLEAR_BOXMODAL" })}>
          Fechar
        </button>
      </div>
    </div>
  );
}

export function CalendarModal({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const releases = [
    ...(st.scheduledReleases || []),
    ...(st.activeReleases || []),
    ...(st.history || []).filter((f) => !!f.pendingRerelease).map((f) => ({
      ...f,
      releaseYear: f.pendingRerelease!.year,
      releaseWeek: f.pendingRerelease!.week,
      __rerelease: true,
    })),
  ];
  const months = MESES.map((m, mi) => ({ m, range: MONTH_WEEK_RANGES[mi] }));
  return (
    <div
      className="modalwrap"
      id="calModal"
      onClick={(e) => {
        if ((e.target as HTMLElement).id === "calModal") dispatch({ type: "TOGGLE_CAL", open: false });
      }}
    >
      <div className="modalcard" style={{ maxWidth: 760 }}>
        <h3>📅 Calendário — Ano {st.ano}</h3>
        <div className="calendar-year">
          {months.map(({ m, range }) => {
            const weeks = [];
            for (let w = range[0]; w <= range[1]; w++) {
              const rs = releases.filter((r) => r.releaseYear === st.ano && r.releaseWeek === w);
              const zone = zoneOf(w);
              weeks.push(
                <div key={w} className={"cal-week" + (w === st.week ? " now" : "") + (rs.length ? " release" : "")}>
                  <span className="cal-season">{zone.icone}</span>
                  <b>{gameDateLabel(st.ano, w)}</b>
                  {rs.map((r) => (
                    <span key={r.id} style={{ display: "block", marginTop: 3, color: "var(--emerald)", fontSize: ".58rem" }}>
                      {filmTitle(r)}{(r as any).__rerelease ? " · RELANÇAMENTO" : ""}
                    </span>
                  ))}
                </div>,
              );
            }
            return (
              <div key={m} className="calendar-month">
                <div className="calendar-month-title">
                  <span>
                    {m} — semanas {range[0]} a {range[1]}
                  </span>
                </div>
                <div className="calendar-weeks">{weeks}</div>
              </div>
            );
          })}
        </div>
        <div className="tierbox" style={{ marginTop: 14 }}>
          <h3 style={{ marginTop: 0 }}>🎯 Melhores janelas por gênero</h3>
          <div className="catalog-grid" style={{ marginTop: 10 }}>
            {G.slice().sort((a,b) => (st.genreTrends[b.id] || 0) - (st.genreTrends[a.id] || 0)).map((g) => (
              <div className="catalog-card" key={g.id}>
                <b>{g.icone} {g.nome}</b>
                <div style={{ color: "var(--emerald)", fontSize: ".7rem", marginTop: 5 }}>{GENRE_SEASON_HINTS[g.id] || "Escolha conforme a tendência do calendário"}</div>
                <small style={{ color: "var(--sub)" }}>{(st.genreTrends[g.id] || 0).toFixed(0)}% de tendência atual</small>
              </div>
            ))}
          </div>
        </div>
        <button className="ghost" style={{ width: "100%", marginTop: 10 }} onClick={() => dispatch({ type: "TOGGLE_CAL", open: false })}>
          Fechar
        </button>
      </div>
    </div>
  );
}

export function PickerScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  if (!st.picker) return null;
  const role = st.picker.role;
  const label = role === "elenco" ? "Elenco" : role === "diretores" ? "Diretor(a)" : "Roteirista";
  const selected = st.picker.detail ? getPerson(st, role, st.picker.detail) : null;
  const ageMin = st.picker.ageMin ?? 18, ageMax = st.picker.ageMax ?? 80;
  const [ageMinInput, setAgeMinInput] = useState(String(ageMin));
  const [ageMaxInput, setAgeMaxInput] = useState(String(ageMax));
  useEffect(() => { setAgeMinInput(String(ageMin)); setAgeMaxInput(String(ageMax)); }, [st.picker.role, ageMin, ageMax]);
  if (selected) {
    const prodGenre = st.productions.find((x) => x.id === st.managingProduction)?.genre || (st.picker.genre && st.picker.genre !== "todos" ? st.picker.genre : null);
    const roleLabel = role === "elenco" ? (selected.genero === "F" ? "Atriz" : "Ator") : role === "diretores" ? (selected.genero === "F" ? "Diretora" : "Diretor") : (selected.genero === "F" ? "Roteirista" : "Roteirista");
    const base = contractCost(st, selected);
    const existing = role === "elenco" ? st.contracts[selected.id] : null;
    const step = role !== "elenco" ? null : st.picker.roleChoice ? 2 : 1;
    const isBusy = isPersonBusy(st, selected.id);
    const isLocked = talentLocked(st, selected.fama);
    const dprod = st.productions.find((x) => x.id === st.managingProduction) || null;
    const presetRole = role === "elenco" ? st.picker.castRole : undefined;
    const nowPred = dprod ? predictFilm(st, dprod) : null;
    const withPred = dprod ? predictFilm(st, dprod, { role, person: selected, castRole: presetRole }) : null;
    const nowCrit = nowPred?.score ?? null;
    const withCrit = withPred?.score ?? null;
    const preview = nowCrit != null && withCrit != null ? (
      <div className="pd-preview">
        <small>{`Com ${selected.nome.split(" ")[0]} no filme`}</small>
        <b>{`🎬 Nota ${withCrit}`}</b>
        <span>{`🍅 Crítica ${withPred!.critics}% · 🍿 Público ${withPred!.audience}%`}</span>
        <span className={withCrit > nowCrit ? "up" : withCrit < nowCrit ? "down" : ""}>{withCrit === nowCrit ? "sem mudança na nota prevista" : `${withCrit > nowCrit ? "+" : ""}${withCrit - nowCrit} vs. a equipe atual (${nowCrit})`}</span>
      </div>
    ) : null;
    let action;
    if (isBusy || isLocked) {
      action = (
        <>
          <header><span className="gs-kicker">Indisponível</span><h4>{isBusy ? "Agenda ocupada" : "Fora do seu alcance"}</h4></header>
          <div className="pd-blocked">
            <span>{isBusy ? "🎥" : "🔒"}</span>
            <p>{isBusy ? `${selected.nome} está filmando outro projeto. Volte quando a produção terminar.` : `${selected.nome} só aceita estúdios de rank ${STUDIO_RANKS_P[famousRankNeeded(selected.fama)].nome} ou maior. Cresça o estúdio para fechar com essa estrela.`}</p>
          </div>
        </>
      );
    } else if (role === "elenco" && st.picker.roleChoice) {
      action = (
        <>
          <header><span className="gs-kicker">Passo 2 de 2</span><h4>Qual será o papel?</h4></header>
          <div className="pd-options">
            <button onClick={() => dispatch({ type: "CHOOSE_CAST_ROLE", role: "protagonista" })}><span className="i">⭐</span><span><b>Protagonista</b><small>Principal destaque do filme</small></span></button>
            <button onClick={() => dispatch({ type: "CHOOSE_CAST_ROLE", role: "coadjuvante" })}><span className="i">🎭</span><span><b>Coadjuvante</b><small>Destaque secundário</small></span></button>
            <button onClick={() => dispatch({ type: "CHOOSE_CAST_ROLE", role: "apoio" })}><span className="i">🎬</span><span><b>Apoio</b><small>Participação menor</small></span></button>
          </div>
        </>
      );
    } else if (role === "elenco") {
      action = (
        <>
          <header><span className="gs-kicker">{presetRole ? `Vaga: ${CAST_ROLE_TXT[presetRole].icon} ${CAST_ROLE_TXT[presetRole].label}` : "Passo 1 de 2"}</span><h4>📄 Tipo de contrato</h4></header>
          {preview}
          {existing?.remaining ? <div className="pd-note">Contrato de {existing.type} filmes já fechado · {existing.remaining} utilização(ões) restantes.</div> : null}
          <div className="pd-options">
            <button onClick={() => dispatch({ type: "CHOOSE_CONTRACT", ctype: 1 })}><span className="i">1</span><span><b>Contrato único</b><small>1 filme · compromisso menor</small></span><strong>{fmt(base)}</strong></button>
            <button onClick={() => dispatch({ type: "CHOOSE_CONTRACT", ctype: 3 })}><span className="i">3</span><span><b>3 filmes</b><small>+US$ 2M por filme</small></span><strong>{fmt(base + 2e6)}<em>/filme</em></strong></button>
            <button onClick={() => dispatch({ type: "CHOOSE_CONTRACT", ctype: 6 })}><span className="i">6</span><span><b>6 filmes</b><small>+US$ 5M por filme</small></span><strong>{fmt(base + 5e6)}<em>/filme</em></strong></button>
          </div>
        </>
      );
    } else {
      action = (
        <>
          <header><span className="gs-kicker">Contratação</span><h4>Fechar com {selected.nome.split(" ")[0]}?</h4></header>
          {preview}
          <div className="pd-price"><small>Cachê</small><b>{fmt(base)}</b><span>{`Caixa após contratar: ${fmt(st.money - base)}`}</span></div>
          <button className="launch" style={{ margin: 0 }} disabled={st.money < base} onClick={() => dispatch({ type: "CHOOSE_CONTRACT", ctype: 1 })}>✓ Contratar</button>
        </>
      );
    }
    return (
      <div className="card picker-detail pd-wrap">
        <div className="pd-topbar">
          <button className="ghost" onClick={() => dispatch({ type: "PICKER_BACK" })}>← Voltar para a lista</button>
          {step && !isBusy && !isLocked && !presetRole && <div className="pd-steps"><span className={step >= 1 ? "on" : ""}>1 · Contrato</span><span className={step >= 2 ? "on" : ""}>2 · Papel</span></div>}
        </div>
        <PersonHeader st={st} person={selected} roleLabel={roleLabel} focusGenre={prodGenre} />
        <div className="pd-main">
          <PersonDossier st={st} dispatch={dispatch} person={selected} roleKey={role} focusGenre={prodGenre} openFilms={false} />
          <aside className="pd-action">
            {action}
            <button className="ghost pd-other" onClick={() => dispatch({ type: "PICKER_BACK" })}>Escolher outra pessoa</button>
          </aside>
        </div>
      </div>
    );
  }

  const q = (st.picker.q || "").toLowerCase();
  const gtab = st.picker.gtab || "todos";
  const genre = st.picker.genre || "todos";
  const sort = st.picker.sort || "rec";
  const onlyAvail = !!st.picker.onlyAvail;
  const castRole = st.picker.castRole;
  const prod = st.productions.find((x) => x.id === st.managingProduction) || null;
  const genreFocus = genre !== "todos";
  const fitGenre = genreFocus ? genre : null;

  let scored = scoreCandidates(st, prod, role, castRole).map((s) => (fitGenre === (prod?.genre || null) ? s : { ...s, fit: genreFit(s.person, fitGenre) }));
  if (gtab !== "todos") scored = scored.filter((s) => s.person.genero === gtab);
  scored = scored.filter((s) => s.person.idade >= ageMin && s.person.idade <= ageMax);
  if (q) scored = scored.filter((s) => s.person.nome.toLowerCase().includes(q));
  if (onlyAvail) scored = scored.filter((s) => s.avail === "ok");
  const list = sortCandidates(scored, sort);

  const pageSize = 12;
  const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
  const page = Math.min(st.picker.page ?? 0, totalPages - 1);
  const visible = list.slice(page * pageSize, page * pageSize + pageSize);
  const focusGenre = genreFocus ? genreById(genre) : null;
  const prodGenreObj = prod?.genre ? genreById(prod.genre) : null;
  const baseline = prod ? predictFilm(st, prod).score : null;

  const setAge = (field: "ageMin" | "ageMax", value: string, fallback: number) => dispatch({ type: "PICKER_FILTER", field, value: value || String(fallback) });
  const quickLabel = role === "elenco" ? (castRole ? `Contratar como ${CAST_ROLE_TXT[castRole].label.toLowerCase()}` : "Escolher papel") : "Contratar";
  const SORTS: [string, string][] = [["rec", "🏆 Recomendados"], ["fit", "🎯 Encaixe no gênero"], ["fama", "⭐ Mais famosos"], ["cheap", "💰 Mais baratos"]];

  return (
    <div className="card picker-screen">
      <div className="picker-header">
        <div>
          <span className="section-kicker">{prod ? `EQUIPE DE ${filmTitle(prod).toUpperCase()}` : "EQUIPE DO FILME"}</span>
          <h3>{role === "elenco" && castRole ? `Escolher ${CAST_ROLE_TXT[castRole].label}` : `Escolher ${label}`}</h3>
          <p>{prodGenreObj ? `Filme de ${prodGenreObj.icone} ${prodGenreObj.nome}: os cards mostram o encaixe de cada pessoa no gênero e a nota prevista do filme se ela entrar (média de crítica e público).` : "Use os filtros e escolha diretamente da lista."}</p>
        </div>
        <div className="picker-head-side">
          <div className="picker-cash"><small>Caixa</small><b>{fmt(st.money)}</b></div>
          {baseline != null && <div className="picker-cash"><small>Nota prevista hoje</small><b>{`🎬 ${baseline}`}</b></div>}
          <button className="ghost" onClick={() => dispatch({ type: "CLOSE_PICKER" })}>✕ Fechar</button>
        </div>
      </div>

      {role === "elenco" && (
        <div className="picker-roles">
          <span>Vaga:</span>
          {(["protagonista", "coadjuvante", "apoio"] as const).map((r) => (
            <button key={r} className={castRole === r ? "on" : ""} onClick={() => dispatch({ type: "PICKER_FILTER", field: "castRole", value: r })}>
              {CAST_ROLE_TXT[r].icon} {CAST_ROLE_TXT[r].label}
            </button>
          ))}
          <button className={!castRole ? "on" : ""} onClick={() => dispatch({ type: "PICKER_FILTER", field: "castRole", value: "" })}>Decidir depois</button>
          <small>{castRole ? CAST_ROLE_TXT[castRole].hint : "Você escolhe o papel ao contratar."}</small>
        </div>
      )}

      <div className="picker-sorts">
        {SORTS.map(([k, l]) => (
          <button key={k} className={sort === k ? "on" : ""} onClick={() => dispatch({ type: "PICKER_FILTER", field: "sort", value: k })}>{l}</button>
        ))}
        <label className="picker-avail">
          <input type="checkbox" checked={onlyAvail} onChange={(e) => dispatch({ type: "PICKER_FILTER", field: "onlyAvail", value: e.target.checked })} />
          Só quem posso contratar
        </label>
      </div>

      <div className="picker-toolbar">
        <div className="picker-gender-tabs">
          {["todos", "M", "F"].map((g) => <button key={g} className={gtab === g ? "on" : ""} onClick={() => dispatch({ type: "PICKER_GTAB", gtab: g })}>{role === "elenco" ? (g === "todos" ? "Todos" : g === "M" ? "Atores" : "Atrizes") : (g === "todos" ? "Todos" : g === "M" ? "Homens" : "Mulheres")}</button>)}
        </div>
        <input className="picker-search" type="text" placeholder="🔎 Buscar por nome..." value={st.picker.q || ""} onChange={(e) => dispatch({ type: "PICKER_Q", q: e.target.value })} />
      </div>

      <details className="picker-more">
        <summary>Mais filtros · idade e gênero de especialidade</summary>
        <div className="picker-filters">
          <div><label>Idade mínima</label><input className="mobile-number-input" type="number" min={18} max={80} value={ageMinInput} onChange={(e) => { const v=e.target.value.replace(/\D/g,"").slice(0,2); setAgeMinInput(v); if(v) setAge("ageMin",v,18); }} onBlur={() => { const safe=Math.max(18,Math.min(80,Number(ageMinInput)||18)); setAgeMinInput(String(safe)); setAge("ageMin",String(safe),18); }} /></div>
          <div><label>Idade máxima</label><input className="mobile-number-input" type="number" min={18} max={80} value={ageMaxInput} onChange={(e) => { const v=e.target.value.replace(/\D/g,"").slice(0,2); setAgeMaxInput(v); if(v) setAge("ageMax",v,80); }} onBlur={() => { const safe=Math.max(18,Math.min(80,Number(ageMaxInput)||80)); setAgeMaxInput(String(safe)); setAge("ageMax",String(safe),80); }} /></div>
          <div className="picker-genre-filter"><label>Encaixe medido em</label><select value={genre} onChange={e => dispatch({type:"PICKER_FILTER", field:"genre", value:e.target.value})}><option value="todos">Média de todos os gêneros</option>{G.slice().sort((a,b) => (st.genreTrends[b.id] || 0) - (st.genreTrends[a.id] || 0)).map(g => <option key={g.id} value={g.id}>{g.icone} {g.nome}{prod?.genre === g.id ? " (seu filme)" : ""}</option>)}</select></div>
        </div>
      </details>

      {perks(st).maxFame < 100 && <div className="picker-rank-note">🔒 No rank <b>{STUDIO_RANKS_P[rankIdx(st)].nome}</b>, talentos com fama acima de <b>{perks(st).maxFame}</b> ainda não aceitam seus convites. Cresça o estúdio para contratar estrelas maiores.</div>}
      <div className="picker-resultbar">
        <span>{`${list.length} profissional(is) encontrado(s)`}</span>
        {focusGenre && <b>{focusGenre.icone} {focusGenre.nome}</b>}
        <small>{sort === "rec" ? "Disponíveis primeiro, pela nota prevista" : sort === "fit" ? "Maior afinidade com o gênero" : sort === "fama" ? "Maior fama" : "Menor cachê"}</small>
      </div>

      <div className="tgrid">
        {visible.map((s, index) => (
          <TalentCard key={s.person.id} s={s} role={role} rank={page * pageSize + index + 1} genreId={fitGenre} showGain={role === "elenco" && !!prod?.cast.length}
            onOpen={() => dispatch({ type: "PICKER_SELECT", id: s.person.id })}
            onHire={prod ? () => (role === "elenco" && !castRole ? dispatch({ type: "PICKER_SELECT", id: s.person.id }) : dispatch({ type: "QUICK_HIRE", role, id: s.person.id, castRole })) : undefined}
            hireLabel={quickLabel} />
        ))}
        {!visible.length && <p className="footnote">Ninguém encontrado com esses filtros.</p>}
      </div>

      <div className="picker-pagination">
        <button className="ghost" disabled={page === 0} onClick={() => dispatch({type:"PICKER_PAGE", page:page-1})}>← Anterior</button>
        <span>Página <b>{page + 1}</b> de <b>{totalPages}</b></span>
        <button className="ghost" disabled={page >= totalPages - 1} onClick={() => dispatch({type:"PICKER_PAGE", page:page+1})}>Próxima →</button>
      </div>
    </div>
  );
}

export function ResultScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const r = st.lastResult;
  if (!r) return null;
  const isStream = r.tier === "streaming";
  const close = () => dispatch({ type: "NEXT_RESULT" });
  const maxPhase = Math.max(1, ...r.phases.map((p) => p.v));
  const roi = r.cost ? r.profit / r.cost : 0;
  const verdict = r.status === "hit" ? { label: "Sucesso", tone: "live", icon: "🏆" } : r.status === "flop" ? { label: "Fracasso", tone: "danger", icon: "📉" } : { label: "Mediano", tone: "alert", icon: "🎬" };
  return (
    <div className="modalwrap" id="resultModal" onClick={(e) => { if ((e.target as HTMLElement).id === "resultModal") close(); }}>
      <div className="modalcard result-card">
        <div className="result-hero" data-genre={r.genreId}>
          <Poster genreId={r.genreId} title={r.titulo} size="md" />
          <div className="result-copy">
            <span className="gs-kicker">{isStream && r.streamRun && !r.streamRun.done ? `Estreia no streaming · ${r.streamRun.platform} · + royalties por ${r.streamRun.weeks - r.streamRun.week} semanas` : `Carreira encerrada ${isStream ? "· streaming" : ""}`}</span>
            <h3>{r.titulo}</h3>
            <small>{r.genre} · {r.ano} · {r.cinemaScore || "—"} no CinemaTrend · {Math.round(r.critics)}% na crítica</small>
            <div className="result-verdict"><span className={"gs-pill " + verdict.tone}>{verdict.icon} {verdict.label}</span><b className={r.profit >= 0 ? "pos" : "neg"}>{(r.profit >= 0 ? "+" : "") + fmt(r.profit)}</b><em>ROI {(roi * 100).toFixed(0)}%</em></div>
          </div>
        </div>
        <div className="result-body">
          <div className="result-total"><small>Receita bruta total</small><b>{fmt(r.lifetimeGross)}</b></div>
          <div className="rev-bars">
            {r.phases.map((p, i) => (
              <div key={i} className="rev-row">
                <span>{p.n}</span>
                <span className="rev-track"><i className={i === 0 ? "us" : p.n.startsWith("VOD") ? "vod" : p.n.startsWith("Blu") ? "disc" : "stream"} style={{ width: (p.v / maxPhase) * 100 + "%" }} /></span>
                <b>{fmt(p.v)}</b>
              </div>
            ))}
          </div>
          <div className="result-actions">
            <button className="ghost" onClick={() => { close(); dispatch({ type: "VIEW_FILM", id: r.id }); }}>Ver ficha do filme</button>
            <button className="launch" onClick={close}>Continuar</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function FranchiseScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const [catalogPage, setCatalogPage] = useState(0);
  const [reunionOpen, setReunionOpen] = useState(false);
  const name = st.viewingFranchise || "";
  const films = [
    ...(st.history || []),
    ...(st.activeReleases || []),
    ...(st.productions || []),
    ...(st.scheduledReleases || []),
    ...(st.marketFilms || []),
  ].filter((f) => franchiseName(f) === name);
  const gross = (x: (typeof films)[number]) =>
    ("theatrical" in x ? Number(x.theatrical) || 0 : 0) || ("lifetimeGross" in x ? Number(x.lifetimeGross) || 0 : 0);
  const filmYear = (f: any) => Number(f.releaseYear || f.ano || 0);
  const filmWeek = (f: any) => Number(f.releaseWeek || f.week || 1);
  const filmDate = (f: any) => {
    const year = filmYear(f);
    const week = filmWeek(f);
    if (f.releaseDate) {
      const parsed = new Date(f.releaseDate);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed.toLocaleDateString(localeForLanguage(loadUISettings().language), { timeZone: "UTC", day: "2-digit", month: "long", year: "numeric" });
      }
    }
    return year ? gameDateLabel(year, week) : "Data não definida";
  };
  const orderedFilms = films.slice().sort((a: any, b: any) => {
    const ay = filmYear(a), by = filmYear(b);
    const aw = filmWeek(a), bw = filmWeek(b);
    return (ay * 52 + aw) - (by * 52 + bw);
  });
  const pages = Math.max(1, Math.ceil(orderedFilms.length / 5));
  const page = Math.min(catalogPage, pages - 1);
  const visibleFilms = orderedFilms.slice(page * 5, page * 5 + 5);
  return (
    <div className="card franchise-screen">
      <button className="ghost" onClick={() => dispatch({ type: "CLOSE_FRANCHISE" })}>
        ← Voltar
      </button>
      <div className="franchise-hero">
        <div className="franchise-hero-icon">🎬</div>
        <div>
          <div className="eyebrow">FRANQUIA</div>
          <h2>{name}</h2>
          <p>{films.length} filme{films.length === 1 ? "" : "s"} no catálogo · histórico organizado por lançamento</p>
        </div>
      </div>
      {(() => {
        const team = reunionTeam(st, name);
        if (!team) return null;
        return (
          <div className="sequel-banner frs-banner">
            <span>{team.inProgress ? `🤝 A reunião de ${name} já está em produção.` : `🤝 ${team.films.length} filmes seus nesta franquia: reúna todos os protagonistas num filme-evento.`}</span>
            <button className="launch" disabled={team.inProgress} onClick={() => setReunionOpen(true)}>Criar Reunião</button>
            {reunionOpen && <ReunionModal st={st} franchise={name} dispatch={dispatch} onClose={() => setReunionOpen(false)} />}
          </div>
        );
      })()}
      {(() => {
        const scored = films.filter((x: any) => typeof x.critics === "number");
        const openingsUS = films.map((x: any) => Number(x.openingUS || x.weeklyUS?.[0] || 0));
        const openingsGlobal = films.map((x: any) => Number(x.openingGlobal || x.opening || x.weeklyGlobal?.[0] || 0));
        const highestCritic = scored.length ? Math.max(...scored.map((x: any) => x.critics)) : 0;
        const lowestCritic = scored.length ? Math.min(...scored.map((x: any) => x.critics)) : 0;
        const lowestGross = films.length ? Math.min(...films.map(gross)) : 0;
        return <div className="franchise-stats franchise-stats-premium" style={{ marginTop: 16 }}>
          <Stat v={String(films.length)} l="Filmes da franquia" />
          <Stat v={fmt(films.reduce((a, x) => a + gross(x), 0))} l="Bilheteria acumulada" />
          <Stat v={fmt(Math.max(...openingsUS, 0))} l="Maior estreia EUA" />
          <Stat v={fmt(Math.max(...openingsGlobal, 0))} l="Maior estreia global" />
          <Stat v={highestCritic ? highestCritic + "%" : "—"} l="Melhor crítica" />
          <Stat v={lowestCritic ? lowestCritic + "%" : "—"} l="Pior crítica" />
          <Stat v={fmt(lowestGross)} l="Menor bilheteria" />
        </div>;
      })()}
      <div className="franchise-section-title">
        <div>
          <h3>🎞️ Catálogo da franquia</h3>
          <span>Todos os filmes, com ano e data de estreia</span>
        </div>
        {orderedFilms.length > 5 && <span className="catalog-count">{orderedFilms.length} filmes</span>}
      </div>
      {orderedFilms.length === 0 ? <p style={{ color: "var(--sub)" }}>Nenhum filme registrado ainda.</p> : <>
        {orderedFilms.length > 5 && <div className="catalog-nav franchise-catalog-nav">
          <button className="ghost" disabled={page === 0} onClick={() => setCatalogPage(Math.max(0, page - 1))}>← Anteriores</button>
          <span className="catalog-page">Página {page + 1} de {pages}</span>
          <button className="ghost" disabled={page >= pages - 1} onClick={() => setCatalogPage(Math.min(pages - 1, page + 1))}>Próximos →</button>
        </div>}
        <div className="franchise-catalog-list">
          {visibleFilms.map((f, index) => {
            const year = filmYear(f);
            const date = filmDate(f);
            const position = page * 5 + index + 1;
            const isUpcoming = (f as any).stage === "scheduled" || (f as any).stage === "upcoming";
            return <div key={f.id + "-" + position} className="franchise-film franchise-film-premium" onClick={() => dispatch({ type: "VIEW_FILM", id: f.id })}>
              <div className="franchise-film-rank">#{position}</div>
              <div className="poster-mini franchise-poster">{filmTitle(f)}</div>
              <div className="franchise-film-main">
                <div className="franchise-film-title-row">
                  <b>{filmTitle(f)}</b>
                  <span className="franchise-film-year">{year || "—"}</span>
                </div>
                <div className="franchise-film-meta">
                  {(f as any).genre || (f as any).genreNome || "Filme"}
                  <span>·</span>
                  {isUpcoming ? "📅 Agendado" : (f as any).stage === "cinema" ? "🎬 Em cartaz" : "🎞️ Lançado"}
                </div>
                <div className="franchise-film-gross">Bilheteria: <strong>{fmt(gross(f))}</strong></div>
              </div>
              <div className="franchise-film-date">
                <small>ESTREIA</small>
                <strong>{date}</strong>
                <span>{year ? `Ano ${year}` : "Ano não definido"}</span>
              </div>
              <div className="franchise-film-arrow">›</div>
            </div>;
          })}
        </div>
      </>}
    </div>
  );
}

export function StudioDetailScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const [catalogPage, setCatalogPage] = useState(0);
  const name = st.viewingStudio || "";
  const isMine = name === st.studio;
  const books = st.studioBooks?.[name];
  const films = studioFilms(st, name);
  const releasedCatalog = films.filter((f: any) => Number(f.theatricalGlobal || f.theatrical || 0) > 0 || f.status === "hit" || f.status === "flop");
  const upcomingCatalog = films.filter((f: any) => !releasedCatalog.includes(f));
  const cash = isMine ? st.money : books?.cash || 0;
  const biggestUS = releasedCatalog.slice().sort((a,b) => (b.theatricalUS||0)-(a.theatricalUS||0))[0];
  const biggestGlobal = releasedCatalog.slice().sort((a,b) => (b.theatricalGlobal||b.theatrical||0)-(a.theatricalGlobal||a.theatrical||0))[0];
  const biggestSuccess = releasedCatalog.slice().sort((a,b) => b.profit-a.profit)[0];
  const biggestFailure = releasedCatalog.slice().sort((a,b) => a.profit-b.profit)[0];
  const biggestCritic = releasedCatalog.slice().sort((a,b) => b.critics-a.critics)[0];
  const biggestCriticFailure = releasedCatalog.slice().sort((a,b) => a.critics-b.critics)[0];
  const over100Openings = releasedCatalog.filter((f) => Number(f.openingUS || 0) >= 100e6);
  const over200Openings = releasedCatalog.filter((f) => Number(f.openingUS || 0) >= 200e6).sort((a,b) => Number(b.openingUS || 0) - Number(a.openingUS || 0));
  const sortedFilms = films.slice().sort((a: any, b: any) => {
    const ag = Number(a.theatricalGlobal || a.theatrical || 0), bg = Number(b.theatricalGlobal || b.theatrical || 0);
    const au = Number(a.theatricalUS || 0), bu = Number(b.theatricalUS || 0);
    return bg - ag || bu - au || String(filmTitle(a)).localeCompare(String(filmTitle(b)));
  });
  const pages = Math.max(1, Math.ceil(sortedFilms.length / 10));
  const page = Math.min(catalogPage, pages - 1);
  const visible = sortedFilms.slice(page * 10, page * 10 + 10);
  const logo = isMine ? st.icon : STUDIOS.find((s) => s.nome === name)?.icone || books?.icone || "🎬";

  return (
    <div className="studio-shell">
      <button className="ghost studio-back" onClick={() => dispatch({ type: "CLOSE_STUDIO" })}>← Voltar</button>
      <section className="studio-hero">
        <div className="studio-hero-logo">{logo}</div>
        <div className="studio-hero-copy"><span className="section-kicker">DOSSIÊ DO ESTÚDIO</span><h1>{name}</h1><p>{isMine ? "Seu estúdio · visão executiva" : "Estúdio do mercado · visão executiva"} · {films.length} filme(s) registrados</p></div>
        <div className="studio-hero-tag">{isMine ? "👑 MEU ESTÚDIO" : "🏢 MERCADO"}</div>
      </section>

      <section className="studio-metric-grid">
        <div className="studio-metric"><span>💰 Caixa</span><b>{fmt(cash)}</b><small>disponível agora</small></div>
        <div className="studio-metric"><span>🇺🇸 Histórico EUA</span><b>{fmt(books?.lifetimeUS || 0)}</b><small>bilheteria acumulada</small></div>
        <div className="studio-metric"><span>🌎 Histórico Global</span><b>{fmt(books?.lifetimeGlobal || 0)}</b><small>bilheteria acumulada</small></div>
        <div className="studio-metric"><span>📅 Ano atual</span><b>{fmt(books?.yearGlobal || 0)}</b><small>global em {st.ano}</small></div>
      </section>

      <section className="studio-section">
        <div className="studio-section-head"><div><span className="section-kicker">PERFORMANCE</span><h3>Raio-X do estúdio</h3></div><span className="studio-section-note">Indicadores históricos</span></div>
        <div className="studio-dossier-grid">
          <div className="studio-highlight"><span>🏆 Maior bilheteria EUA</span><b>{biggestUS ? fmt(biggestUS.theatricalUS || 0) : "—"}</b><small>{biggestUS ? filmTitle(biggestUS) : "Nenhum lançamento"}</small></div>
          <div className="studio-highlight"><span>🌎 Maior bilheteria global</span><b>{biggestGlobal ? fmt(biggestGlobal.theatricalGlobal || biggestGlobal.theatrical || 0) : "—"}</b><small>{biggestGlobal ? filmTitle(biggestGlobal) : "Nenhum lançamento"}</small></div>
          <div className="studio-highlight"><span>💎 Maior sucesso</span><b>{biggestSuccess ? fmt(biggestSuccess.profit) : "—"}</b><small>{biggestSuccess ? filmTitle(biggestSuccess) : "Nenhum lançamento"}</small></div>
          <div className="studio-highlight"><span>📉 Maior fracasso</span><b>{biggestFailure ? fmt(biggestFailure.profit) : "—"}</b><small>{biggestFailure ? filmTitle(biggestFailure) : "Nenhum lançamento"}</small></div>
          <div className="studio-highlight"><span>🍅 Melhor crítica</span><b>{biggestCritic ? Math.round(biggestCritic.critics) + "%" : "—"}</b><small>{biggestCritic ? filmTitle(biggestCritic) : "Nenhum lançamento"}</small></div>
          <div className="studio-highlight"><span>📝 Pior crítica</span><b>{biggestCriticFailure ? Math.round(biggestCriticFailure.critics) + "%" : "—"}</b><small>{biggestCriticFailure ? filmTitle(biggestCriticFailure) : "Nenhum lançamento"}</small></div>
        </div>
      </section>

      <section className="studio-section studio-pulse">
        <div className="studio-section-head"><div><span className="section-kicker">PIPELINE</span><h3>Momento atual</h3></div></div>
        <div className="studio-pipeline">
          <div><b>{upcomingCatalog.filter((f:any)=>f.stage === "scheduled").length}</b><span>Agendados</span></div>
          <div><b>{upcomingCatalog.filter((f:any)=>f.stage === "cinema").length}</b><span>Em cartaz</span></div>
          <div><b>{upcomingCatalog.filter((f:any)=>f.stage && f.stage !== "scheduled" && f.stage !== "cinema").length}</b><span>Em produção</span></div>
          <div><b>{releasedCatalog.length}</b><span>Concluídos</span></div>
          <div><b>{over100Openings.length}</b><span>Aberturas EUA +US$100M</span></div>
          <div><b>{over200Openings.length}</b><span>Aberturas EUA +US$200M</span></div>
        </div>
      </section>

      {over200Openings.length > 0 && <section className="studio-section">
        <div className="studio-section-head"><div><span className="section-kicker">RECORDES</span><h3>Estreias acima de US$ 200M</h3></div><span className="studio-section-note">EUA</span></div>
        <div className="studio-record-list">{over200Openings.map((f:any) => <button className="studio-record-row" key={f.id} onClick={() => dispatch({ type: "VIEW_FILM", id: f.id })}><span><b>{filmTitle(f)}</b><small>{f.releaseYear || f.ano} · abertura histórica</small></span><strong>{fmt(f.openingUS || 0)}</strong><span>›</span></button>)}</div>
      </section>}

      <section className="studio-section studio-films-section">
        <div className="studio-section-head"><div><span className="section-kicker">CATÁLOGO</span><h3>Filmes do estúdio</h3></div><span className="studio-section-note">{films.length} título(s) · maior bilheteria primeiro</span></div>
        {films.length === 0 ? <p className="studio-empty">Nenhum filme registrado ainda.</p> : <>
          <div className="catalog-nav studio-catalog-nav"><span>Página {page + 1} de {pages}</span><div><button className="ghost" disabled={page === 0} onClick={() => setCatalogPage(Math.max(0, page - 1))}>← Anterior</button><button className="ghost" disabled={page >= pages - 1} onClick={() => setCatalogPage(Math.min(pages - 1, page + 1))}>Próxima →</button></div></div>
          <div className="studio-film-list studio-film-list-modern">
            <div className="studio-film-list-head"><span>Filme</span><span>EUA</span><span>Internacional</span><span>Global</span></div>
            {visible.map((f: any, i: number) => { const us=Number(f.theatricalUS||0), global=Number(f.theatricalGlobal||f.theatrical||0), intl=Number(f.theatricalIntl ?? Math.max(0,global-us)); const status=f.stage === "scheduled" ? "📅 Agendado" : f.stage === "cinema" ? "🎬 Em cartaz" : global > 0 ? "🎞️ Lançado" : "🎥 Em produção"; return <button key={(f.id||filmTitle(f))+i} className="studio-film-list-row" onClick={() => dispatch({ type: "VIEW_FILM", id: f.id })}><span className="studio-film-title"><b>{filmTitle(f)}</b><small>{f.releaseYear||f.ano||"—"} · {status}</small></span><span>{fmt(us)}</span><span>{fmt(intl)}</span><span><b>{fmt(global)}</b></span></button>; })}
          </div>
        </>}
      </section>
    </div>
  );
}

function lastOf(arr: number[] | undefined, back = 1) {
  if (!arr || arr.length < back) return null;
  return Number(arr[arr.length - back] || 0);
}

function ChangeBadge({ last, prev }: { last: number; prev: number | null }) {
  if (prev == null || !prev) return <em className="chg new">ESTREIA</em>;
  const c = last / prev - 1;
  return <em className={"chg " + (c >= 0 ? "up" : "down")}>{c >= 0 ? "+" : "−"}{Math.abs(c * 100).toFixed(0)}%</em>;
}

export function GoldenTomatoesScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const [tab, setTab] = useState<"all" | "mine">(st.listSearchContext?.tomatoesTab || "all");
  const [q, setQ] = useState(st.listSearchContext?.tomatoesQuery || "");
  const saveListContext = (patch: Record<string, unknown>) => dispatch({ type: "SET_LIST_CONTEXT", ...patch });
  const base = allRatedFilms(st).filter((f) => f.critics != null && f.releaseYear != null && f.releaseWeek != null && criticsVisibleAt(f.critics, weeksUntilRelease(st, f.releaseYear, f.releaseWeek)));
  let all = tab === "mine" ? base.filter((f) => f.isPlayer) : base;
  if (q.trim()) {
    const ql = q.toLowerCase();
    all = all.filter((f) => f.title.toLowerCase().includes(ql) || f.studioNome.toLowerCase().includes(ql));
  }
  all = all.slice().sort((a, b) => (b.critics || 0) - (a.critics || 0));
  const avg = base.length ? base.reduce((a, f) => a + (f.critics || 0), 0) / base.length : 0;
  const fresh = base.filter((f) => (f.critics || 0) >= 60).length;
  const golden = base.filter((f) => (f.critics || 0) >= 75).length;
  const pg = usePaged(all, 15, tab + "|" + q);
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <div className="screen">
      {openId && <TomatoPage st={st} id={openId} dispatch={dispatch} onClose={() => setOpenId(null)} />}
      <PageHead kicker="Prestígio" icon="🍅" title={CRITICS_NAME} desc="O agregador da crítica especializada. 60%+ é “Maduro”, 75%+ ganha o selo de Tomate Dourado.">
        <div className="head-stat"><span>Média da crítica</span><b>{avg.toFixed(0)}%</b></div>
        <div className="head-stat"><span>Maduros</span><b>{base.length ? Math.round((fresh / base.length) * 100) : 0}%</b></div>
        <div className="head-stat"><span>Tomates Dourados</span><b>{golden}</b></div>
      </PageHead>
      <div className="toolbar">
        <Segmented value={tab} options={[{ id: "all", label: "🌎 Todos" }, { id: "mine", label: "🎬 " + st.studio }]} onChange={(v) => { setTab(v); saveListContext({ tomatoesTab: v }); }} />
        <input className="search" type="text" placeholder="Buscar filme ou estúdio…" value={q} onChange={(e) => { setQ(e.target.value); saveListContext({ tomatoesQuery: e.target.value }); }} />
      </div>
      {all.length === 0 ? <div className="empty-state">🍅<b>Nenhuma crítica publicada ainda.</b><span>As críticas saem duas semanas antes de cada estreia.</span></div> : (
        <div className="score-list">
          {pg.slice.map((f, idx) => {
            const i = pg.offset + idx;
            const c = Math.round(f.critics || 0);
            const grade = f.cinemaScore || cinemaLetter(f.audience || 0);
            const audienceOut = weeksUntilRelease(st, f.releaseYear, f.releaseWeek) < 0;
            return (
              <button key={f.id} className={"score-row" + (f.isPlayer ? " mine" : "")} onClick={() => setOpenId(f.id)}>
                <span className="gs-rank-num">{i + 1}</span>
                <Poster genreId={f.genreId} title={f.title} size="sm" />
                <span className="score-title"><b>{f.title}</b><small>{f.isPlayer ? "👑 " : ""}{f.studioNome} · {f.genre} · {f.releaseYear}</small></span>
                <span className={"tomato " + (c >= 75 ? "gold" : c >= 60 ? "fresh" : "rotten")}>
                  <span className="tomato-ico">{c >= 60 ? "🍅" : "🥀"}</span>
                  <span><b>{c}%</b><small>{c >= 75 ? "Dourado" : c >= 60 ? "Maduro" : "Verde"}</small></span>
                  <i style={{ width: c + "%" }} />
                </span>
                <span className="aud">{audienceOut ? <><b className={"grade g-" + gradeTone(grade)}>{grade}</b><small>{Math.round(f.audience || 0)}% público</small></> : <small>Público após a estreia</small>}</span>
              </button>
            );
          })}
        </div>
      )}
      <Pager page={pg.page} pages={pg.pages} onPage={pg.setPage} total={pg.total} />
    </div>
  );
}

export function CrowdGradeScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const [q, setQ] = useState(st.listSearchContext?.crowdQuery || "");
  let all = allRatedFilms(st).filter((f) => f.audience != null && f.releaseYear != null && f.releaseWeek != null && weeksUntilRelease(st, f.releaseYear, f.releaseWeek) < 0);
  const total = all.length;
  const dist: Record<string, number> = { a: 0, b: 0, c: 0, d: 0 };
  all.forEach((f) => { dist[gradeTone(f.cinemaScore || cinemaLetter(f.audience || 0))]++; });
  if (q.trim()) {
    const ql = q.toLowerCase();
    all = all.filter((f) => f.title.toLowerCase().includes(ql) || f.studioNome.toLowerCase().includes(ql));
  }
  const rank = (s: string) => ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "D-", "F"].indexOf(s);
  all = all.slice().sort((a, b) => {
    const year = (b.releaseYear || 0) - (a.releaseYear || 0);
    if (year) return year;
    const grade = rank(a.cinemaScore || cinemaLetter(a.audience || 0)) - rank(b.cinemaScore || cinemaLetter(b.audience || 0));
    if (grade) return grade;
    return (b.audience || 0) - (a.audience || 0);
  });
  const pg = usePaged(all, 24, q);
  const groups = new Map<number, typeof all>();
  pg.slice.forEach((f) => {
    const y = Number(f.releaseYear || 0);
    if (!groups.has(y)) groups.set(y, []);
    groups.get(y)!.push(f);
  });
  return (
    <div className="screen">
      <PageHead kicker="Prestígio" icon="🍿" title={CROWD_NAME} desc="A pesquisa de saída das salas na noite de estreia. A nota do público define as pernas do filme nas semanas seguintes.">
        <div className="grade-dist">
          {(["a", "b", "c", "d"] as const).map((k) => (
            <div key={k} className={"grade-dist-col g-" + k}>
              <i style={{ height: total ? Math.max(6, (dist[k] / total) * 100) + "%" : "6%" }} />
              <span>{k === "d" ? "D/F" : k.toUpperCase()}</span>
            </div>
          ))}
        </div>
      </PageHead>
      <div className="toolbar">
        <input className="search" type="text" placeholder="Pesquisar um filme ou estúdio…" value={q} onChange={(e) => { setQ(e.target.value); dispatch({ type: "SET_LIST_CONTEXT", crowdQuery: e.target.value }); }} />
      </div>
      {!groups.size && <div className="empty-state">🍿<b>Nenhuma nota de público ainda.</b><span>A nota sai na sexta-feira após a pré-estreia de quinta.</span></div>}
      {Array.from(groups.entries()).map(([year, films]) => (
        <section className="year-block" key={year}>
          <header><b>{year}</b><small>{films.length} {films.length === 1 ? "filme" : "filmes"}</small></header>
          <div className="crowd-grid">
            {films.map((f) => {
              const grade = f.cinemaScore || cinemaLetter(f.audience || 0);
              return (
                <button key={f.id} className={"crowd-card" + (f.isPlayer ? " mine" : "")} onClick={() => dispatch({ type: "VIEW_FILM", id: f.id })}>
                  <span className={"grade-badge g-" + gradeTone(grade)}>{grade}</span>
                  <span className="crowd-copy"><b>{f.title}</b><small>{f.isPlayer ? "👑 " : ""}{f.studioNome} · {f.genre}</small><small>{gameDateLabel(f.releaseYear, f.releaseWeek)}</small></span>
                  <span className="crowd-pct"><b>{Math.round(f.audience || 0)}%</b><small>aprovação</small></span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
      <Pager page={pg.page} pages={pg.pages} onPage={pg.setPage} total={pg.total} />
    </div>
  );
}

export function StudiosScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const tab = st.studioTab || "gigante";
  const list = STUDIOS.filter((s) => s.tier === tab);
  const [bidVals, setBidVals] = useState<Record<string, string>>({});
  const auctionList = st.auctions || [];
  const mine = st.studioBooks?.[st.studio];
  // Bilheteria do ano por estúdio, somando os filmes lançados no ano corrente.
  const yearByStudio = new Map<string, number>();
  yearBoxOfficeRows(st, st.ano).forEach((r) => yearByStudio.set(r.studioNome, (yearByStudio.get(r.studioNome) || 0) + Number(r.theatricalGlobal || 0)));
  const tierLabel: Record<string, string> = { gigante: "Major de Hollywood", medio: "Estúdio de médio porte", indie: "Independente" };
  return (
    <div className="screen">
      <PageHead kicker="Mercado" icon="🏛️" title="Estúdios & Leilões" desc="Conheça a concorrência e dispute filmes prontos vendidos por estúdios independentes em festivais.">
        <div className="head-stat"><span>Leilões abertos</span><b>{auctionList.length}</b></div>
      </PageHead>
      <Segmented
        value={tab}
        options={[{ id: "gigante", label: "Gigantes" }, { id: "medio", label: "Médios" }, { id: "indie", label: "Independentes" }, { id: "leiloes", label: "🎟️ Leilões", count: auctionList.length }]}
        onChange={(v) => dispatch({ type: "SET_STUDIO_TAB", tab: v })}
      />
      {tab === "leiloes" ? (
        <>
          <div className="auc-intro">
            <span>🎞️</span>
            <div>
              <b>Filmes prontos de baixo orçamento, só para distribuir</b>
              <small>Estúdios independentes vendem os direitos de filmes já finalizados. Quem vence reembolsa o custo de produção e paga o lance por cima: os dois juntos viram o orçamento do filme. Ex.: custou US$ 35M + lance de US$ 25M = orçamento de US$ 60M. Os rivais cobrem lances até o limite que acham que o filme vale.</small>
            </div>
          </div>
          {auctionList.length === 0 ? <div className="empty-state">🎟️<b>Nenhum filme em leilão agora.</b><span>Novas oportunidades surgem ao longo do calendário.</span></div> : (
          <div className="auction-grid">
            {auctionList.map((a) => {
              const leading = a.bidder === PLAYER_BIDDER;
              const inc = auctionMinIncrement(a);
              const minBid = a.bidder ? a.bid + inc : a.bid;
              const typed = Math.round(+bidVals[a.id] || 0);
              const myBid = Math.max(typed, minBid);
              const quick = (n: number) => setBidVals({ ...bidVals, [a.id]: String(Math.max(typed, minBid) + inc * n) });
              const cost = auctionCost(a);
              const affordable = auctionTotal(a, myBid) <= st.money;
              return (
                <article key={a.id} className={"auction" + (leading ? " leading" : "")}>
                  <Poster genreId={a.genreId} title={a.titulo} size="md" />
                  <div className="auction-body">
                    <div className="auction-top"><b>{a.titulo}</b><span className={"gs-pill " + (a.weeksLeft <= 1 ? "alert" : "calm")}>⏳ {a.weeksLeft <= 1 ? "fecha nesta semana" : a.weeksLeft + " sem."}</span></div>
                    <small className="auction-sub">{a.studioNome} · {genreById(a.genreId).nome} · {a.rating || "PG-13"} · {a.duration || "110"} min</small>
                    <div className="auction-scores">
                      <div><small>Crítica (festival)</small><b>{a.critics ?? "—"}%</b></div>
                      <div><small>Público (festival)</small><b className={"grade g-" + gradeTone(a.cinemaScore || "")}>{a.cinemaScore || "—"}</b></div>
                      <div><small>Lance atual</small><b className="gold">{fmt(a.bid)}</b><span>{leading ? "✓ Você lidera" : a.bidder ? a.bidder : "Lance inicial"}</span></div>
                    </div>
                    <div className="auc-cost">
                      <div><small>Custo de produção</small><b>{fmt(cost)}</b></div>
                      <i>+</i>
                      <div><small>{leading ? "Seu lance" : "Lance do leilão"}</small><b>{fmt(a.bid)}</b></div>
                      <i>=</i>
                      <div className="tot"><small>Orçamento se vencer</small><b>{fmt(auctionTotal(a))}</b></div>
                    </div>
                    {(a.rivals || []).length > 0 && (
                      <div className="auc-rivals"><small>Interessados</small>{(a.rivals || []).map((r) => <span key={r.studio} className={a.bidder === r.studio ? "on" : ""}>{r.studio}</span>)}</div>
                    )}
                    {(a.bids || []).length > 0 && (
                      <ul className="auc-log">
                        {(a.bids || []).slice(0, 3).map((b, k) => <li key={k} className={b.who === PLAYER_BIDDER ? "me" : ""}><span>{b.who === PLAYER_BIDDER ? st.studio : b.who}</span><b>{fmt(b.val)}</b></li>)}
                      </ul>
                    )}
                    <div className="auction-actions">
                      <div className="auction-bidbox">
                        <input type="number" min={minBid} step={inc} placeholder={"Mínimo " + fmt(minBid)} value={bidVals[a.id] || ""} onChange={(e) => setBidVals({ ...bidVals, [a.id]: e.target.value })} />
                        <button className="ghost" onClick={() => quick(1)}>+{fmt(inc)}</button>
                        <button className="ghost" onClick={() => quick(4)}>+{fmt(inc * 4)}</button>
                      </div>
                      <small className="auc-hint">{leading ? `Você lidera. Se ninguém cobrir até o fechamento, saem ${fmt(auctionTotal(a))} do caixa.` : `Lance de ${fmt(myBid)} → orçamento total ${fmt(auctionTotal(a, myBid))}${affordable ? "" : " · caixa insuficiente"}`}</small>
                      <div className="auction-buttons">
                        <button className="ghost" disabled={leading} onClick={() => { dispatch({ type: "BID_AUCTION", id: a.id, val: myBid }); setBidVals({ ...bidVals, [a.id]: "" }); }}>{leading ? "Você lidera" : "Dar lance · " + fmt(myBid)}</button>
                        {a.buyNow ? <button className="launch" onClick={() => dispatch({ type: "BUY_AUCTION", id: a.id })}>Comprar já · {fmt(a.buyNow)}<small>{`orçamento ${fmt(auctionTotal(a, a.buyNow))}`}</small></button> : null}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          )}
        </>
      ) : (
        <div className="studio-grid">
          <button className="studio-card mine" onClick={() => dispatch({ type: "VIEW_STUDIO", name: st.studio })}>
            <span className="studio-card-top"><span className="studio-card-logo">{st.icon}</span><span><b>{st.studio}</b><small>Seu estúdio · ver catálogo</small></span></span>
            <span className="studio-card-nums"><span><small>Bilheteria {st.ano}</small><b>{fmt(yearByStudio.get(st.studio) || mine?.yearGlobal || 0)}</b></span><span><small>Carreira</small><b>{fmt(mine?.lifetimeGlobal || 0)}</b></span></span>
          </button>
          {list.map((s) => {
            const b = st.studioBooks?.[s.nome];
            const auctions = auctionList.filter((a) => a.studioNome === s.nome).length;
            const showing = st.marketFilms.filter((f) => f.studioNome === s.nome && f.stage === "cinema").length;
            return (
              <button key={s.nome} className="studio-card" onClick={() => dispatch({ type: "VIEW_STUDIO", name: s.nome })}>
                <span className="studio-card-top"><span className="studio-card-logo">{s.icone}</span><span><b>{s.nome}</b><small>{tierLabel[s.tier] || s.tier}</small>{s.perfil && <small className="studio-card-profile">{PROFILE_LABEL[s.perfil]}</small>}</span></span>
                <span className="chips">{s.especialidade.map((id) => <span key={id} className="chip-s">{genreById(id).icone} {genreById(id).nome}</span>)}</span>
                <span className="studio-card-nums">
                  <span><small>Bilheteria {st.ano}</small><b>{fmt(yearByStudio.get(s.nome) || b?.yearGlobal || 0)}</b></span>
                  <span><small>Em cartaz</small><b>{showing}</b></span>
                </span>
                {auctions > 0 && <span className="gs-pill alert">🎟️ {auctions} em leilão</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const PROFILE_LABEL: Record<string, string> = {
  universo: "Universo de super-heróis",
  "terror-barato": "Terror de baixo orçamento",
  arthouse: "Terror e cinema autoral",
};

export function ChartsScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const tab = st.chartsTab || "streaming";
  const arr = tab === "streaming" ? st.streamCharts : st.vodCharts;
  const myStreaming = st.activeReleases.filter((r) => r.stage === "streaming" && r.currentDeal);
  const maxScore = Math.max(1, ...arr.map((e) => e.viewScore));
  return (
    <div className="screen">
      <PageHead kicker="Pós-cinema" icon="📺" title="Paradas" desc="Os títulos mais vistos depois dos cinemas. Os contratos de streaming dos seus filmes são negociados automaticamente pelo estúdio, sempre com a maior oferta." />
      {myStreaming.length > 0 && (
        <section className="my-deals">
          <h3 className="section-title">Seus filmes no streaming</h3>
          <div className="deal-cards">
            {myStreaming.map((r) => (
              <button key={r.id} className="deal-card" onClick={() => dispatch({ type: "VIEW_FILM", id: r.id })}>
                <Poster genreId={r.genreId} size="sm" />
                <span className="deal-copy"><b>{r.titulo}</b><small>{r.currentDeal!.platform} · semana {r.currentDeal!.weekInDeal || 0}/{r.currentDeal!.weeks}</small>
                  <span className="gs-progress"><i style={{ width: (r.streamingWeeksDone / Math.max(1, r.streamingWeeksNeeded)) * 100 + "%" }} /></span></span>
                <b className="gold">{fmt(r.currentDeal!.bid)}</b>
              </button>
            ))}
          </div>
        </section>
      )}
      <Segmented value={tab} options={[{ id: "streaming", label: "📺 Streaming" }, { id: "vod", label: "💳 VOD" }]} onChange={(v) => dispatch({ type: "SET_CHARTS_TAB", tab: v })} />
      <div className="chart-list">
        {arr.map((e, i) => (
          <button key={i} className={"chart-row" + (e.isPlayer ? " mine" : "")} onClick={() => e.filmId && dispatch({ type: "VIEW_FILM", id: e.filmId })}>
            <span className="gs-rank-num">{i + 1}</span>
            <span className="chart-row-title"><b>{e.isPlayer ? "👑 " : ""}{e.titulo}</b><small>{e.studioNome || "Catálogo"} · {e.semanas} {e.semanas === 1 ? "semana" : "semanas"} na parada</small></span>
            <span className="chip-s">{e.plataforma}</span>
            <span className="chart-meter"><i style={{ width: (e.viewScore / maxScore) * 100 + "%" }} /></span>
          </button>
        ))}
        {!arr.length && <div className="empty-state">📺<b>Parada vazia nesta semana.</b></div>}
      </div>
      {tab === "streaming" && (
        <>
          <h3 className="section-title">Plataformas</h3>
          <div className="platform-grid">
            {PLATFORMS.slice().sort((a, b) => b.subs - a.subs).map((pl) => (
              <button key={pl.nome} className="platform-card" onClick={() => dispatch({ type: "VIEW_PLATFORM", name: pl.nome })}>
                <b>{pl.nome}</b>
                <small>{pl.subs}M assinantes</small>
                <span className="gs-progress"><i style={{ width: Math.min(100, (pl.mult / 1.4) * 100) + "%" }} /></span>
                <small>Demanda atual {(pl.mult * 100).toFixed(0)}%</small>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function PlatformDetailScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const pl = PLATFORMS.find((p) => p.nome === st.viewingPlatform);
  if (!pl) return <div className="card">Plataforma não encontrada.</div>;
  const top = (st.platformCatalog[st.viewingPlatform || ""] || []).slice(0, 10);
  return (
    <div className="card">
      <button className="ghost" onClick={() => dispatch({ type: "CLOSE_PLATFORM" })}>
        ← Voltar
      </button>
      <h2 style={{ marginTop: 12, color: "var(--gold)" }}>{pl.nome}</h2>
      <div className="grid" style={{ marginTop: 10 }}>
        <Stat v={pl.subs + "M"} l="Assinantes globais" />
        <Stat v={fmt(pl.profit)} l="Lucro médio mensal" />
        <Stat v={(pl.mult * 100).toFixed(0) + "%"} l="Índice de demanda" />
      </div>
      <h3 style={{ marginTop: 16 }}>🏆 Top 10</h3>
      <table>
        <tbody>
          {top.map((e, i) => (
            <tr key={i}>
              <td>{i + 1}º</td>
              <td>{(e.isPlayer ? "👑 " : "") + e.titulo}</td>
              <td>{e.semanas} sem.</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function RereleaseScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const all = st.history.map((f, idx) => ({ f, idx })).filter(({ f }) => f.tier && f.tier !== "streaming");
  const eligible = all.filter(({ f }) => {
    if (f.pendingRerelease || f.rereleaseActive) return false;
    if (!f.lastRereleaseYear) return true;
    return weeksBetween(f.lastRereleaseYear, f.lastRereleaseWeek || 1, st.ano, st.week) >= 156;
  });
  const busy = all.filter(({ f }) => f.pendingRerelease || f.rereleaseActive);
  const cooling = all.filter(({ f }) => !f.pendingRerelease && !f.rereleaseActive && f.lastRereleaseYear && weeksBetween(f.lastRereleaseYear, f.lastRereleaseWeek || 1, st.ano, st.week) < 156);
  const opts = futureReleaseOptions(st);
  const [choice, setChoice] = useState<Record<string, string>>({});
  const [weeks, setWeeks] = useState<Record<string, "3" | "4" | "5">>({});
  const COST: Record<string, number> = { "3": rereleaseCost(3), "4": rereleaseCost(4), "5": rereleaseCost(5) };
  const eligibleRev = eligible.slice().reverse();
  const pg = usePaged(eligibleRev, 6);
  return (
    <div className="screen">
      <PageHead kicker="Catálogo" icon="🔁" title="Relançar nos cinemas" desc="Leve clássicos do seu catálogo de volta às salas por 1 a 3 fins de semana. Cada filme pode voltar a cada 3 anos — quanto maior a bilheteria original, maior o relançamento.">
        <div className="head-stat"><span>Prontos para voltar</span><b>{eligible.length}</b></div>
        <div className="head-stat"><span>Agendados / em cartaz</span><b>{busy.length}</b></div>
      </PageHead>
      {busy.length > 0 && (
        <div className="rr-busy">
          {busy.map(({ f }) => (
            <button key={f.id} className="release-item mine" onClick={() => dispatch({ type: "VIEW_FILM", id: f.id })}>
              <Poster genreId={f.genreId} size="sm" />
              <span className="release-copy"><b>{f.titulo}</b><small>{f.rereleaseActive ? `Em cartaz · ${f.rereleaseActive.currentWeekend}º de ${f.rereleaseActive.weekends} FDS · ${fmt(f.rereleaseActive.global)}` : `Agendado para ${gameDateLabel(f.pendingRerelease!.year, f.pendingRerelease!.week)} · ${f.pendingRerelease!.weekends} FDS`}</small></span>
              <span className="gs-pill live">{f.rereleaseActive ? "Em cartaz" : "Agendado"}</span>
            </button>
          ))}
        </div>
      )}
      {eligible.length === 0 ? (
        <div className="empty-state">🎞️<b>Nenhum filme pronto para relançar.</b><span>Seus filmes entram aqui quando terminam a carreira — e voltam 3 anos após cada relançamento.</span></div>
      ) : (
        <div className="rr-grid">
          {pg.slice.map(({ f, idx }) => {
            const key = f.id;
            const sel = choice[key] || (opts[0] ? opts[0].year + "-" + opts[0].week : "");
            const w = weeks[key] || "3";
            const orig = Number(f.originalTheatricalGlobal || f.theatricalGlobal || f.theatrical || 0);
            const decay = 1 / (2 + Math.max(0, f.rereleases || 0));
            const firstWeekend = orig * 0.031 * decay;
            const estimate = firstWeekend * (w === "3" ? 2.05 : w === "4" ? 2.32 : 2.5);
            const cost = COST[w];
            return (
              <article key={key} className="rr-card">
                <Poster genreId={f.genreId} title={f.titulo} size="md" />
                <div className="rr-body">
                  <div className="rr-head"><b>{f.titulo}</b><small>{f.genre} · {f.releaseYear || f.ano} · {(f.rereleases || 0) === 0 ? "nunca relançado" : `${f.rereleases} relançamento(s)`}</small></div>
                  <div className="rr-stats">
                    <div><small>Bilheteria original</small><b>{fmt(orig)}</b></div>
                    <div><small>Público</small><b className={"grade g-" + gradeTone(f.cinemaScore || "")}>{f.cinemaScore || "—"}</b></div>
                    <div><small>Estimativa</small><b className={estimate * 0.41 > cost ? "pos" : "neg"}>{fmt(estimate)}</b></div>
                  </div>
                  <label>Data de retorno</label>
                  <select value={sel} onChange={(e) => setChoice({ ...choice, [key]: e.target.value })}>{opts.map((o) => <option key={o.year + "-" + o.week} value={o.year + "-" + o.week}>{o.label}</option>)}</select>
                  <label>Fins de semana em cartaz</label>
                  <Segmented value={w} options={(["3", "4", "5"] as const).map((n) => ({ id: n, label: `${n} sem. · ${fmt(COST[n])}` }))} onChange={(v) => setWeeks({ ...weeks, [key]: v })} />
                  <button className="launch" onClick={() => { const [year, week] = sel.split("-").map(Number); dispatch({ type: "RERELEASE", idx, year, week, weekends: Number(w) }); }}>Agendar relançamento · {fmt(cost)}</button>
                  {(f.rereleaseHistory || []).length > 0 && (
                    <details className="rr-history">
                      <summary>Histórico de relançamentos</summary>
                      {(f.rereleaseHistory || []).map((r, i) => <div key={i} className="deal-row"><span>{r.year} · {r.weekends} FDS</span><span>EUA {fmt(r.us)} · Mundo {fmt(r.global)}</span></div>)}
                    </details>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
      <Pager page={pg.page} pages={pg.pages} onPage={pg.setPage} total={pg.total} />
      {cooling.length > 0 && <p className="footnote">⏳ {cooling.length} {cooling.length === 1 ? "filme está" : "filmes estão"} no intervalo de 3 anos entre relançamentos. Você será avisado quando puderem voltar.</p>}
    </div>
  );
}

function AwardPager({
  page,
  totalPages,
  onPage,
  label,
}: {
  page: number;
  totalPages: number;
  onPage: (page: number) => void;
  label?: string;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="award-pager" aria-label={label || "Paginação"}>
      <button className="ghost award-page-btn" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        ← <span className="award-page-word">Anterior</span>
      </button>
      <span className="award-page-info">Página <b>{page}</b> de <b>{totalPages}</b></span>
      <button className="ghost award-page-btn" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
        <span className="award-page-word">Próxima</span> →
      </button>
    </div>
  );
}

export function AwardsScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const seasons = st.awardsHistory || [];
  const [seasonYear, setSeasonYear] = useState<number | null>(seasons[0]?.year ?? null);
  const [categoryPage, setCategoryPage] = useState(1);
  const [winnerPage, setWinnerPage] = useState(1);
  const [studioRank, setStudioRank] = useState<"wins" | "nominations" | "bestPicture">("wins");
  const [studioPage, setStudioPage] = useState(1);
  const categoryPageSize = 4;
  const winnerPageSize = 10;
  const studioPageSize = 8;

  useEffect(() => {
    if (!seasons.length) {
      setSeasonYear(null);
      return;
    }
    if (!seasons.some((s) => s.year === seasonYear)) setSeasonYear(seasons[0].year);
  }, [seasons, seasonYear]);

  const latest = seasons.find((s) => s.year === seasonYear) || seasons[0];
  const winners = allAwardedFilms(st);

  const studioStats = new Map<string, {
    studioNome: string;
    wins: number;
    nominations: number;
    bestPicture: number;
    bestPictureYears: number[];
  }>();
  seasons.forEach((season) => {
    season.categories.forEach((cat) => {
      cat.nominees.forEach((n) => {
        const studioNome = String(n.studioNome || "Estúdio independente").trim() || "Estúdio independente";
        const current = studioStats.get(studioNome) || {
          studioNome,
          wins: 0,
          nominations: 0,
          bestPicture: 0,
          bestPictureYears: [],
        };
        current.nominations += 1;
        if (n.filmId === cat.winnerId) current.wins += 1;
        if (cat.id === "filme" && n.filmId === cat.winnerId) {
          current.bestPicture += 1;
          current.bestPictureYears.push(season.year);
        }
        studioStats.set(studioNome, current);
      });
    });
  });

  const studioRows = Array.from(studioStats.values())
    .filter((s) => studioRank === "wins" ? s.wins > 0 : studioRank === "nominations" ? s.nominations > 0 : s.bestPicture > 0)
    .sort((a, b) => {
      const av = studioRank === "wins" ? a.wins : studioRank === "nominations" ? a.nominations : a.bestPicture;
      const bv = studioRank === "wins" ? b.wins : studioRank === "nominations" ? b.nominations : b.bestPicture;
      return bv - av || b.wins - a.wins || b.nominations - a.nominations || a.studioNome.localeCompare(b.studioNome);
    });
  const studioTotalPages = Math.max(1, Math.ceil(studioRows.length / studioPageSize));
  const safeStudioPage = Math.min(studioPage, studioTotalPages);
  const studioVisible = studioRows.slice((safeStudioPage - 1) * studioPageSize, safeStudioPage * studioPageSize);

  const categories = latest?.categories || [];
  const categoryTotalPages = Math.max(1, Math.ceil(categories.length / categoryPageSize));
  const safeCategoryPage = Math.min(categoryPage, categoryTotalPages);
  const visibleCategories = categories.slice((safeCategoryPage - 1) * categoryPageSize, safeCategoryPage * categoryPageSize);

  const winnerTotalPages = Math.max(1, Math.ceil(winners.length / winnerPageSize));
  const safeWinnerPage = Math.min(winnerPage, winnerTotalPages);
  const visibleWinners = winners.slice((safeWinnerPage - 1) * winnerPageSize, safeWinnerPage * winnerPageSize);

  const changeStudioRank = (next: "wins" | "nominations" | "bestPicture") => {
    setStudioRank(next);
    setStudioPage(1);
  };

  return (
    <div className="screen award">
      <PageHead kicker="Prestígio" icon="🏆" title="Temporada de Premiações" desc="A cerimônia acontece na última semana de cada ano. Crítica alta, boa recepção do público e gêneros de prestígio (drama, biografia, musical, fantasia) pesam nas indicações.">
        {seasons.length > 0 && (
          <div className="award-season-select">
            <label>Temporada</label>
            <select value={latest?.year || seasons[0].year} onChange={(e) => { setSeasonYear(Number(e.target.value)); setCategoryPage(1); }}>
              {seasons.map((season) => <option key={season.year} value={season.year}>Ano {season.year}</option>)}
            </select>
          </div>
        )}
      </PageHead>
      {(() => {
        const mine = studioStats.get(st.studio);
        return (
          <div className="trophy-case">
            <div className="trophy-icon">🏆</div>
            <div className="trophy-copy"><span className="gs-kicker">Estante de troféus · {st.studio}</span><b>{mine?.wins || 0} {(mine?.wins || 0) === 1 ? "prêmio" : "prêmios"} · {mine?.nominations || 0} {(mine?.nominations || 0) === 1 ? "indicação" : "indicações"}</b><small>{mine?.bestPicture ? `Melhor Filme em ${mine.bestPictureYears.join(", ")}` : "Seu primeiro Melhor Filme ainda está por vir."}</small></div>
            <div className="trophy-stats"><div><b>{seasons.length}</b><small>cerimônias</small></div><div><b>{studioRows.length}</b><small>estúdios premiados</small></div></div>
          </div>
        );
      })()}

      {!seasons.length && (
        <div className="award-empty-panel">
          <div className="award-empty-icon">🏆</div>
          <b>Ainda não houve uma cerimônia.</b>
          <p>A cerimônia do Ano {st.ano} será no encerramento do calendário (semana 52).</p>
        </div>
      )}

      {seasons.length > 0 && (
        <section className="award-studio-board">
          <div className="award-section-title">
            <div>
              <h3>🏢 Ranking histórico por estúdio</h3>
              <p>Todos os anos já disputados, somando indicações e vitórias.</p>
            </div>
          </div>
          <div className="award-rank-tabs">
            <button className={studioRank === "wins" ? "active" : ""} onClick={() => changeStudioRank("wins")}>🏆 Mais prêmios</button>
            <button className={studioRank === "nominations" ? "active" : ""} onClick={() => changeStudioRank("nominations")}>🎖️ Mais indicações</button>
            <button className={studioRank === "bestPicture" ? "active" : ""} onClick={() => changeStudioRank("bestPicture")}>🎬 Melhor Filme</button>
          </div>
          <div className="award-studio-list">
            {studioVisible.map((row, index) => {
              const absolute = (safeStudioPage - 1) * studioPageSize + index + 1;
              const value = studioRank === "wins" ? row.wins : studioRank === "nominations" ? row.nominations : row.bestPicture;
              return (
                <div className="award-studio-row" key={row.studioNome}>
                  <span className="award-rank-number">{absolute}</span>
                  <button className="award-studio-name" onClick={() => dispatch({ type: "VIEW_STUDIO", name: row.studioNome })}>{row.studioNome}</button>
                  <span className="award-studio-value">{value} {studioRank === "wins" ? (value === 1 ? "prêmio" : "prêmios") : studioRank === "nominations" ? (value === 1 ? "indicação" : "indicações") : (value === 1 ? "vez" : "vezes")}</span>
                  <span className="award-studio-extra">
                    {studioRank === "bestPicture" ? row.bestPictureYears.join(" · ") : `${row.wins} vitórias · ${row.nominations} indicações`}
                  </span>
                </div>
              );
            })}
          </div>
          <AwardPager page={safeStudioPage} totalPages={studioTotalPages} onPage={setStudioPage} label="Ranking de estúdios" />
        </section>
      )}

      {latest && (
        <section className="award-season-board">
          <div className="award-section-title">
            <div>
              <h3>📋 Ano {latest.year}</h3>
              <p>{latest.categories.length} categorias · mostrando {visibleCategories.length} por página.</p>
            </div>
          </div>
          {visibleCategories.map((cat) => (
            <div key={cat.id} className="award-cat">
              <h3>{cat.name}</h3>
              {cat.nominees.map((n) => {
                const won = n.filmId === cat.winnerId;
                return (
                  <div
                    key={n.filmId + cat.id}
                    className={"award-nom" + (won ? " winner" : "")}
                    onClick={() => dispatch({ type: "VIEW_FILM", id: n.filmId })}
                  >
                    <div>
                      <b>{won ? "🏆 " : ""}{n.titulo}</b>
                      {n.personNome ? <div className="now-meta">{n.personNome}</div> : null}
                      <div className="now-meta">
                        {n.isPlayer ? "👑 " : ""}{n.studioNome} · crítica {Math.round(n.critics)}% · público {Math.round(n.audience)}%
                      </div>
                    </div>
                    <span className="chip">{won ? "Vencedor" : "Indicado"}</span>
                  </div>
                );
              })}
            </div>
          ))}
          <AwardPager page={safeCategoryPage} totalPages={categoryTotalPages} onPage={setCategoryPage} label="Categorias da temporada" />
        </section>
      )}

      <section className="award-winners-board">
        <div className="award-section-title">
          <div>
            <h3>🎞️ Todos os prêmios entregues</h3>
            <p>{winners.length} vitórias registradas no histórico.</p>
          </div>
        </div>
        {winners.length === 0 ? <p className="award-empty">Nenhum prêmio registrado ainda.</p> : (
          <>
            <div className="scrolltable award-winners-table">
              <table>
                <tbody>
                  <tr><th>Ano</th><th>Categoria</th><th>Filme</th><th>Estúdio</th></tr>
                  {visibleWinners.map((w) => (
                    <tr key={w.year + w.category + w.filmId} className="clickable" onClick={() => dispatch({ type: "VIEW_FILM", id: w.filmId })}>
                      <td>{w.year}</td>
                      <td>{w.category}</td>
                      <td>{(w.isPlayer ? "👑 " : "") + w.titulo}</td>
                      <td><span className="franchise-link" onClick={(e) => { e.stopPropagation(); dispatch({ type: "VIEW_STUDIO", name: w.studioNome }); }}>{w.studioNome}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AwardPager page={safeWinnerPage} totalPages={winnerTotalPages} onPage={setWinnerPage} label="Histórico de prêmios" />
          </>
        )}
      </section>
    </div>
  );
}

export function BoxOfficeGlobalScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const years = Array.from({ length: Math.max(1, st.ano - st.startYear + 1) }, (_, i) => st.ano - i);
  type Ranking = "year" | "weeklyUS" | "weeklyGlobal" | "openingUS" | "openingGlobal" | "usAllTime" | "intlAllTime" | "globalAllTime" | "previewUS" | "studioGlobal" | "studioUS" | "franchiseGlobal" | "franchiseUS" | "billionStudios" | "myOpenings" | "imaxAllTime" | "imaxUS";
  type SortKey = "title" | "year" | "studio" | "opening" | "total" | "mult" | "preview" | "us" | "intl" | "global" | "weekly" | "studioGross" | "franchiseGross" | "billionCount" | "imax" | "imaxUS";
  const [selectedYear, setSelectedYear] = useState(st.boxOfficeSelectedYear || st.ano);
  const [selectedWeek, setSelectedWeek] = useState(st.boxOfficeSelectedWeek || st.week);
  const [ranking, setRanking] = useState<Ranking>((st.boxOfficeRanking as Ranking) || "year");
  const [yearSort, setYearSort] = useState<"us" | "global" | "intl" | "preview">("global");
  const [sortKey, setSortKey] = useState<SortKey>("global");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [showOpeningInsights, setShowOpeningInsights] = useState(false);
  const boxOfficeTableRef = useRef<HTMLDivElement | null>(null);
  // No celular a tabela larga vira uma lista de cards de ranking.
  const mobileCards = useDevice() === "mobile";

  // Ao avançar 1/4/10 semanas, o ranking semanal acompanha automaticamente
  // a semana atual. A navegação manual continua disponível para consultar o histórico.
  useEffect(() => {
    setSelectedYear(st.ano);
    setSelectedWeek(st.week);
    dispatch({ type: "SET_BOXOFFICE_CONTEXT", year: st.ano, week: st.week });
    setPage(1);
  }, [st.ano, st.week]);

  const all = [
    ...st.history.map((f) => ({ ...f, kind: "history" as const })),
    ...st.releasedFilms.filter((f) => !st.history.some((h) => h.id === f.id)).map((f) => ({ ...f, kind: "history" as const })),
    ...st.activeReleases.map((f) => ({ ...f, kind: "active" as const })),
    ...st.marketFilms.filter((f) => f.stage !== "upcoming").map((f) => ({ ...f, kind: "market" as const })),
  ];
  const unique = Array.from(new Map(all.map((f) => [f.id, f])).values());
  const yearRows = yearBoxOfficeRows(st, selectedYear);

  const setRank = (next: Ranking) => {
    setRanking(next);
    dispatch({ type: "SET_BOXOFFICE_CONTEXT", ranking: next });
    setPage(1);
    setSortDir("desc");
    setShowOpeningInsights(false);
    setSortKey(next === "openingUS" ? "opening" : next === "openingGlobal" ? "opening" : next === "previewUS" ? "preview" : next === "usAllTime" ? "us" : next === "intlAllTime" ? "intl" : next === "globalAllTime" ? "global" : next === "weeklyUS" || next === "weeklyGlobal" ? "weekly" : next === "studioGlobal" || next === "studioUS" ? "studioGross" : next === "franchiseGlobal" || next === "franchiseUS" ? "franchiseGross" : next === "billionStudios" ? "billionCount" : next === "imaxAllTime" ? "imax" : next === "imaxUS" ? "imaxUS" : "global");
    // Ao escolher um ranking, leva o usuário diretamente para a tabela em
    // qualquer tamanho de tela. O pequeno atraso garante que a tabela já
    // esteja renderizada com o novo ranking.
    requestAnimationFrame(() => {
      const el = boxOfficeTableRef.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY - 12;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    });
  };
  const setYear = (next: number) => { const nextWeek = next === st.ano ? st.week : 52; setSelectedYear(next); setSelectedWeek(nextWeek); dispatch({ type: "SET_BOXOFFICE_CONTEXT", year: next, week: nextWeek }); setPage(1); };
  const shiftHistoricalWeek = (delta: number) => {
    let y = selectedYear;
    let w = selectedWeek + delta;
    if (w < 1) { if (y <= st.startYear) return; y -= 1; w = 52; }
    if (w > 52) { if (y >= st.ano) return; y += 1; w = 1; }
    if (y > st.ano || (y === st.ano && w > st.week) || y < st.startYear) return;
    setSelectedYear(y); setSelectedWeek(w); dispatch({ type: "SET_BOXOFFICE_CONTEXT", year: y, week: w }); setPage(1);
  };
  const setSize = (next: number) => { setPageSize(next); setPage(1); };
  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir(key === "title" || key === "studio" ? "asc" : "desc"); }
    setPage(1);
  };

  const metrics = (r: any, historical = false) => {
    const us = Number(r.theatricalUS || 0);
    const intl = Number(r.theatricalIntl || Math.max(0, (r.theatricalGlobal || r.theatrical || 0) - us));
    const global = Number(r.theatricalGlobal || r.theatrical || 0);
    const openingUS = Number(r.openingUS || r.weeklyUS?.[0] || 0);
    const openingGlobal = Number(r.openingGlobal || r.opening || r.weeklyGlobal?.[0] || 0);
    const previewUS = Number(r.previewUS || 0);
    if (!historical) {
      const weeklyUS = Array.isArray(r.weeklyUS) ? Number(r.weeklyUS[r.weeklyUS.length - 1] || 0) : 0;
      const previousWeeklyUS = Array.isArray(r.weeklyUS) && r.weeklyUS.length > 1 ? Number(r.weeklyUS[r.weeklyUS.length - 2] || 0) : 0;
      const weeklyDrop = previousWeeklyUS > 0 ? (weeklyUS / previousWeeklyUS - 1) * 100 : null;
      const weekendNumber = Array.isArray(r.weeklyUS) ? r.weeklyUS.length : 0;
      return { us, intl, global, openingUS, openingGlobal, previewUS, weeklyUS, previousWeeklyUS, weeklyDrop, weekendNumber };
    }
    const absWeek = (y: number, w: number) => (y - st.startYear) * 52 + (w - 1);
    const targetAbs = absWeek(selectedYear, selectedWeek);
    const ry = Number(r.releaseYear || r.ano || 0);
    const rw = Number(r.releaseWeek || r.week || 0);
    const index = ry && rw ? targetAbs - absWeek(ry, rw) : -1;
    const series = Array.isArray(r.weeklyUS) ? r.weeklyUS : [];
    const originalWeeklyUS = index >= 0 && index < series.length ? Number(series[index] || 0) : 0;
    const originalPreviousUS = index > 0 && index - 1 < series.length ? Number(series[index - 1] || 0) : 0;

    let rereleaseWeeklyUS = 0, rereleaseWeeklyIntl = 0, rereleaseWeeklyGlobal = 0;
    let rereleaseCumulativeUS = 0, rereleaseCumulativeIntl = 0, rereleaseCumulativeGlobal = 0;
    let rereleaseWeekendNumber: number | null = null;
    const rereleases = Array.isArray(r.rereleaseHistory) ? r.rereleaseHistory : [];
    rereleases.forEach((rr: any) => {
      const start = absWeek(Number(rr.year), Number(rr.week));
      const rrIndex = targetAbs - start;
      const usSeries = Array.isArray(rr.weeklyUS) ? rr.weeklyUS : [];
      const intlSeries = Array.isArray(rr.weeklyIntl) ? rr.weeklyIntl : [];
      const globalSeries = Array.isArray(rr.weeklyGlobal) ? rr.weeklyGlobal : [];
      if (rrIndex >= 0 && rrIndex < usSeries.length) {
        rereleaseWeeklyUS += Number(usSeries[rrIndex] || 0);
        rereleaseWeeklyIntl += Number(intlSeries[rrIndex] || 0);
        rereleaseWeeklyGlobal += Number(globalSeries[rrIndex] || 0);
        rereleaseWeekendNumber = rrIndex + 1;
      }
      if (rrIndex >= 0) {
        rereleaseCumulativeUS += usSeries.slice(0, Math.min(rrIndex + 1, usSeries.length)).reduce((a: number, b: number) => a + Number(b || 0), 0);
        rereleaseCumulativeIntl += intlSeries.slice(0, Math.min(rrIndex + 1, intlSeries.length)).reduce((a: number, b: number) => a + Number(b || 0), 0);
        rereleaseCumulativeGlobal += globalSeries.slice(0, Math.min(rrIndex + 1, globalSeries.length)).reduce((a: number, b: number) => a + Number(b || 0), 0);
      }
    });

    const weekly = originalWeeklyUS + rereleaseWeeklyUS;
    const previous = originalPreviousUS + (index > 0 ? rereleases.reduce((sum: number, rr: any) => {
      const rrIndex = targetAbs - 1 - absWeek(Number(rr.year), Number(rr.week));
      const arr = Array.isArray(rr.weeklyUS) ? rr.weeklyUS : [];
      return sum + (rrIndex >= 0 && rrIndex < arr.length ? Number(arr[rrIndex] || 0) : 0);
    }, 0) : 0);
    const originalCumulativeUS = index >= 0 ? series.slice(0, Math.min(index + 1, series.length)).reduce((a: number, b: number) => a + Number(b || 0), 0) : 0;
    const originalCumulativeIntl = index >= 0 ? (Array.isArray(r.weeklyIntl) ? r.weeklyIntl.slice(0, Math.min(index + 1, r.weeklyIntl.length)).reduce((a: number, b: number) => a + Number(b || 0), 0) : 0) : 0;
    const originalCumulativeGlobal = index >= 0 ? (Array.isArray(r.weeklyGlobal) ? r.weeklyGlobal.slice(0, Math.min(index + 1, r.weeklyGlobal.length)).reduce((a: number, b: number) => a + Number(b || 0), 0) : originalCumulativeUS + originalCumulativeIntl) : 0;
    const cumulativeUS = originalCumulativeUS + rereleaseCumulativeUS;
    const cumulativeIntl = originalCumulativeIntl + rereleaseCumulativeIntl;
    const cumulativeGlobal = originalCumulativeGlobal + rereleaseCumulativeGlobal;
    const weeklyDrop = previous > 0 ? (weekly / previous - 1) * 100 : null;
    const weeklyGlobal = Number((index >= 0 && index < (Array.isArray(r.weeklyGlobal) ? r.weeklyGlobal.length : 0)) ? (r.weeklyGlobal?.[index] || 0) : 0) + rereleaseWeeklyGlobal;
    const previousGlobal = Number((index > 0 && index - 1 < (Array.isArray(r.weeklyGlobal) ? r.weeklyGlobal.length : 0)) ? (r.weeklyGlobal?.[index - 1] || 0) : 0) + (index > 0 ? rereleases.reduce((sum: number, rr: any) => {
      const rrIndex = targetAbs - 1 - absWeek(Number(rr.year), Number(rr.week));
      const arr = Array.isArray(rr.weeklyGlobal) ? rr.weeklyGlobal : [];
      return sum + (rrIndex >= 0 && rrIndex < arr.length ? Number(arr[rrIndex] || 0) : 0);
    }, 0) : 0);
    const weeklyDropGlobal = previousGlobal > 0 ? (weeklyGlobal / previousGlobal - 1) * 100 : null;
    const historicalIndex = index >= 0 && index < series.length ? index : -1;
    const hasRereleaseAtWeek = rereleaseWeeklyUS > 0 || rereleaseWeeklyGlobal > 0;
    return { us: cumulativeUS, intl: cumulativeIntl, global: cumulativeGlobal, openingUS, openingGlobal, previewUS, weeklyUS: weekly, weeklyGlobal, previousWeeklyUS: previous, weeklyDrop, weeklyDropGlobal, weekendNumber: hasRereleaseAtWeek ? rereleaseWeekendNumber : index + 1, historicalIndex, isRerelease: hasRereleaseAtWeek };
  };

  const getValue = (r: any, key: SortKey) => {
    const m = metrics(r);
    if (key === "title") return String(r.titulo || r.title || "").toLowerCase();
    if (key === "year") return Number(r.releaseYear || r.ano || 0);
    if (key === "studio") return String(r.studioNome || "").toLowerCase();
    if (key === "opening") return ranking === "openingUS" ? m.openingUS : m.openingGlobal;
    if (key === "total") return ranking === "openingUS" ? m.us : m.global;
    if (key === "mult") return ranking === "openingUS" ? (m.openingUS ? m.us / m.openingUS : 0) : (m.openingGlobal ? m.global / m.openingGlobal : 0);
    if (key === "preview") return m.previewUS;
    if (key === "weekly") return m.weeklyUS;
    if (key === "studioGross") return ranking === "studioUS" ? Number(r.studioGrossUS || 0) : Number(r.studioGrossGlobal || 0);
    if (key === "franchiseGross") return ranking === "franchiseUS" ? Number(r.franchiseGrossUS || 0) : Number(r.franchiseGrossGlobal || 0);
    if (key === "billionCount") return Number(r.billion1Count || 0);
    if (key === "imax") return premiumFormatGross(r).imax?.global || 0;
    if (key === "imaxUS") return premiumFormatGross(r).imax?.us || 0;
    if (key === "us") return m.us;
    if (key === "intl") return m.intl;
    return m.global;
  };

  let sourceRows: any[];
  let weeklyTotalUS = 0;
  let weeklyTotalGlobal = 0;
  if (ranking === "year") sourceRows = yearRows.slice();
  else if (ranking === "weeklyUS" || ranking === "weeklyGlobal") {
    sourceRows = unique.filter((r: any) => {
      const m = metrics(r, true);
      return (m.historicalIndex >= 0 || m.isRerelease) && (ranking === "weeklyUS" ? m.weeklyUS : m.weeklyGlobal) > 0;
    });
    weeklyTotalUS = sourceRows.reduce((sum, r) => sum + metrics(r, true).weeklyUS, 0);
    weeklyTotalGlobal = sourceRows.reduce((sum, r) => sum + metrics(r, true).weeklyGlobal, 0);
  } else if (ranking === "studioGlobal" || ranking === "studioUS") {
    const byStudio = new Map<string, { studioNome: string; us: number; global: number; films: number }>();
    unique.forEach((r: any) => {
      const studioNome = String(r.studioNome || "Estúdio independente").trim() || "Estúdio independente";
      const m = metrics(r);
      if (m.us <= 0 && m.global <= 0) return;
      const current = byStudio.get(studioNome) || { studioNome, us: 0, global: 0, films: 0 };
      current.us += m.us;
      current.global += m.global;
      current.films += 1;
      byStudio.set(studioNome, current);
    });
    sourceRows = Array.from(byStudio.values()).map((x) => ({
      id: `studio-${x.studioNome}`,
      studioNome: x.studioNome,
      titulo: x.studioNome,
      studioGrossUS: x.us,
      studioGrossGlobal: x.global,
      studioFilms: x.films,
      releaseYear: st.startYear,
    }));
  } else if (ranking === "franchiseGlobal" || ranking === "franchiseUS") {
    const byFranchise = new Map<string, { franchise: string; us: number; global: number; films: number; biggest: any | null }>();
    unique.forEach((r: any) => {
      const franchise = franchiseName(r);
      if (!franchise || franchise === "Sem franquia") return;
      const m = metrics(r);
      if (m.us <= 0 && m.global <= 0) return;
      const current = byFranchise.get(franchise) || { franchise, us: 0, global: 0, films: 0, biggest: null };
      current.us += m.us;
      current.global += m.global;
      current.films += 1;
      if (!current.biggest || m.global > metrics(current.biggest).global) current.biggest = r;
      byFranchise.set(franchise, current);
    });
    sourceRows = Array.from(byFranchise.values()).map((x) => ({
      id: `franchise-${x.franchise}`,
      titulo: x.franchise,
      franchise: x.franchise,
      franchiseGrossUS: x.us,
      franchiseGrossGlobal: x.global,
      franchiseFilms: x.films,
      franchiseAverage: x.films ? x.global / x.films : 0,
      franchiseBiggestFilm: x.biggest ? filmTitle(x.biggest) : "—",
      franchiseBiggestId: x.biggest?.id,
      franchiseBiggestGlobal: x.biggest ? metrics(x.biggest).global : 0,
      studioNome: x.biggest?.studioNome || "—",
      releaseYear: st.startYear,
    }));
  } else if (ranking === "billionStudios") {
    const byStudio = new Map<string, { studioNome: string; count1: number; count2: number; gross1: number; gross2: number; films1: string[]; films2: string[] }>();
    unique.forEach((r: any) => {
      const studioNome = String(r.studioNome || "Estúdio independente").trim() || "Estúdio independente";
      const m = metrics(r);
      if (m.global < 1e9) return;
      const current = byStudio.get(studioNome) || { studioNome, count1: 0, count2: 0, gross1: 0, gross2: 0, films1: [], films2: [] };
      current.count1 += 1;
      current.gross1 += m.global;
      current.films1.push(`${filmTitle(r)} · ${fmt(m.global)}`);
      if (m.global >= 2e9) {
        current.count2 += 1;
        current.gross2 += m.global;
        current.films2.push(`${filmTitle(r)} · ${fmt(m.global)}`);
      }
      byStudio.set(studioNome, current);
    });
    sourceRows = Array.from(byStudio.values()).map((x) => ({
      id: `billion-studio-${x.studioNome}`,
      titulo: x.studioNome,
      studioNome: x.studioNome,
      billion1Count: x.count1,
      billion2Count: x.count2,
      billion1Gross: x.gross1,
      billion2Gross: x.gross2,
      billion1Films: x.films1,
      billion2Films: x.films2,
      releaseYear: st.startYear,
    }));
  } else if (ranking === "imaxAllTime" || ranking === "imaxUS") {
    sourceRows = unique.filter((r: any) => (premiumFormatGross(r).imax?.global || 0) > 0);
  } else sourceRows = unique.slice();

  if (ranking === "year") {
    sourceRows.sort((a, b) => {
      const av = yearSort === "us" ? a.theatricalUS : yearSort === "intl" ? a.theatricalGlobal - a.theatricalUS : yearSort === "preview" ? a.previewUS : a.theatricalGlobal;
      const bv = yearSort === "us" ? b.theatricalUS : yearSort === "intl" ? b.theatricalGlobal - b.theatricalUS : yearSort === "preview" ? b.previewUS : b.theatricalGlobal;
      return bv - av;
    });
  } else {
    sourceRows.sort((a, b) => {
      const av = (ranking === "weeklyUS" || ranking === "weeklyGlobal") ? metrics(a, true)[sortKey === "us" ? "us" : (ranking === "weeklyGlobal" ? "weeklyGlobal" : "weeklyUS")] : getValue(a, sortKey), bv = (ranking === "weeklyUS" || ranking === "weeklyGlobal") ? metrics(b, true)[sortKey === "us" ? "us" : (ranking === "weeklyGlobal" ? "weeklyGlobal" : "weeklyUS")] : getValue(b, sortKey);
      if (typeof av === "string" || typeof bv === "string") {
        return String(av).localeCompare(String(bv), "pt-BR") * (sortDir === "asc" ? 1 : -1);
      }
      return (Number(av) - Number(bv)) * (sortDir === "asc" ? 1 : -1);
    });
  }

  const totalRows = sourceRows.length;
  const totalPages = pageSize === 0 ? 1 : Math.max(1, Math.ceil(totalRows / pageSize));
  const safePage = Math.min(page, totalPages);
  const rows = pageSize === 0 ? sourceRows : sourceRows.slice((safePage - 1) * pageSize, safePage * pageSize);
  const title = ranking === "year" ? `Box Office Global — ${selectedYear}`
    : ranking === "openingUS" ? "Maiores estreias nos EUA"
    : ranking === "openingGlobal" ? "Maiores estreias globais"
    : ranking === "usAllTime" ? "Maiores bilheterias da História — EUA"
    : ranking === "intlAllTime" ? "Maiores bilheterias da História — Internacional"
    : ranking === "globalAllTime" ? "Maiores bilheterias da História — Global"
    : ranking === "weeklyGlobal" ? `Bilheteria do ${selectedWeek}º fim de semana — Global`
    : ranking === "studioGlobal" ? "Top estúdios — Global"
    : ranking === "studioUS" ? "Top estúdios — EUA"
    : ranking === "franchiseGlobal" ? "Top franquias — Global"
    : ranking === "franchiseUS" ? "Top franquias — EUA"
    : ranking === "billionStudios" ? "Estúdios com filmes bilionários"
    : ranking === "imaxAllTime" ? "Maiores bilheterias em IMAX — Global"
    : ranking === "imaxUS" ? "Maiores bilheterias em IMAX — EUA"
    : ranking === "weeklyUS" ? `Bilheteria do ${selectedWeek}º fim de semana — EUA` : "Maiores pré-estreias nos EUA";
  const selectedUS = yearRows.reduce((a, r) => a + r.theatricalUS, 0);
  const selectedGlobal = yearRows.reduce((a, r) => a + r.theatricalGlobal, 0);

  const allTimeOpeningFilms = unique.filter((r: any) =>
    (r.stage !== "upcoming") && Number(r.openingUS || r.weeklyUS?.[0] || 0) > 0
  );
  const monthIndexForFilm = (r: any) => {
    const parsed = r.releaseDate ? new Date(r.releaseDate) : null;
    if (parsed && !Number.isNaN(parsed.getTime())) return parsed.getUTCMonth();
    return Math.max(0, monthOfWeek(Number(r.releaseWeek || r.week || 1)) - 1);
  };
  const monthName = (idx: number) => MESES[idx] || MESES[0];
  const monthlyLeaders = Array.from({ length: 12 }, (_, month) => {
    const films = allTimeOpeningFilms.filter((r: any) => monthIndexForFilm(r) === month);
    const us = films.slice().sort((a: any, b: any) => Number(b.openingUS || b.weeklyUS?.[0] || 0) - Number(a.openingUS || a.weeklyUS?.[0] || 0))[0] || null;
    const global = films.slice().sort((a: any, b: any) => Number(b.openingGlobal || b.opening || b.weeklyGlobal?.[0] || 0) - Number(a.openingGlobal || a.opening || a.weeklyGlobal?.[0] || 0))[0] || null;
    return { month, name: monthName(month), us, global };
  });
  const megaOpeningUS = allTimeOpeningFilms.filter((r: any) => Number(r.openingUS || r.weeklyUS?.[0] || 0) >= 100e6).length;
  const megaOpeningUS200 = allTimeOpeningFilms.filter((r: any) => Number(r.openingUS || r.weeklyUS?.[0] || 0) >= 200e6).length;
  const biggestOpeningHistoryUS = allTimeOpeningFilms.slice().sort((a: any, b: any) => Number(b.openingUS || b.weeklyUS?.[0] || 0) - Number(a.openingUS || a.weeklyUS?.[0] || 0))[0] || null;
  const biggestOpeningHistoryGlobal = allTimeOpeningFilms.slice().sort((a: any, b: any) => Number(b.openingGlobal || b.opening || b.weeklyGlobal?.[0] || 0) - Number(a.openingGlobal || a.opening || a.weeklyGlobal?.[0] || 0))[0] || null;

  /* ---------- Cards de ranking (celular) ---------- */
  type BoCard = {
    key: string; title: string; icon?: string; mine?: boolean; open: () => void; sub: string; tags: string[];
    main: { l: string; v: number; txt?: string }; extra: { l: string; v: string; tone?: "pos" | "neg"; wide?: boolean }[]; list?: string[];
  };
  const isWeeklyRank = ranking === "weeklyUS" || ranking === "weeklyGlobal";
  const pct = (v: number | null | undefined) => v == null ? "—" : (v > 0 ? "+" : "") + v.toFixed(1) + "%";
  const cardOf = (r: any): BoCard => {
    const m: any = metrics(r, isWeeklyRank);
    const film = (main: BoCard["main"], extra: BoCard["extra"], tags: string[] = []): BoCard => ({
      key: r.id,
      title: String(r.titulo || r.title || "—"),
      mine: !!r.isPlayer || r.studioNome === st.studio,
      open: () => dispatch({ type: "VIEW_FILM", id: r.id }),
      sub: [r.studioNome || "—", ranking === "year" && r.rerelease ? `${selectedYear} · orig. ${r.releaseYear || r.ano}` : (r.releaseYear || r.ano)].filter(Boolean).join(" · "),
      tags, main, extra,
    });
    if (ranking === "studioGlobal" || ranking === "studioUS") {
      const g = Number(ranking === "studioUS" ? r.studioGrossUS : r.studioGrossGlobal) || 0;
      return { key: r.id, title: r.studioNome || "—", icon: "🏢", mine: r.studioNome === st.studio, open: () => dispatch({ type: "VIEW_STUDIO", name: r.studioNome || "—" }),
        sub: `${r.studioFilms || 0} filmes`, tags: [], main: { l: ranking === "studioUS" ? "Bilheteria EUA" : "Bilheteria global", v: g },
        extra: [{ l: "Média por filme", v: fmt(r.studioFilms ? g / r.studioFilms : 0) }] };
    }
    if (ranking === "franchiseGlobal" || ranking === "franchiseUS") {
      const g = Number(ranking === "franchiseUS" ? r.franchiseGrossUS : r.franchiseGrossGlobal) || 0;
      return { key: r.id, title: r.franchise, icon: "🎬", mine: r.studioNome === st.studio, open: () => dispatch({ type: "VIEW_FRANCHISE", name: r.franchise }),
        sub: `${r.franchiseFilms || 0} filmes · ${r.studioNome || "—"}`, tags: [], main: { l: ranking === "franchiseUS" ? "Bilheteria EUA" : "Bilheteria global", v: g },
        extra: [{ l: "Média", v: fmt(r.franchiseAverage || 0) }, { l: "Maior filme", v: `${r.franchiseBiggestFilm || "—"} · ${fmt(r.franchiseBiggestGlobal || 0)}`, wide: true }] };
    }
    if (ranking === "billionStudios") {
      const n = Number(r.billion1Count || 0);
      return { key: r.id, title: r.studioNome || "—", icon: "🏢", mine: r.studioNome === st.studio, open: () => dispatch({ type: "VIEW_STUDIO", name: r.studioNome || "—" }),
        sub: `${r.billion2Count || 0} acima de US$ 2B`, tags: [], main: { l: n === 1 ? "filme de US$ 1B+" : "filmes de US$ 1B+", v: n, txt: String(n) },
        extra: [{ l: "Soma dos bilionários", v: fmt(r.billion1Gross || 0) }], list: r.billion1Films || [] };
    }
    if (isWeeklyRank) {
      const g = ranking === "weeklyGlobal";
      const drop = g ? m.weeklyDropGlobal : m.weeklyDrop;
      const tag = m.isRerelease ? `🔁 ${m.weekendNumber}º FDS` : m.weekendNumber === 1 ? "Estreia" : `${m.weekendNumber}º FDS`;
      return film({ l: g ? "Fim de semana · global" : "Fim de semana · EUA", v: g ? m.weeklyGlobal : m.weeklyUS },
        [{ l: "Variação", v: pct(drop), tone: drop == null ? undefined : drop < 0 ? "neg" : "pos" }, { l: g ? "Total global" : "Total EUA", v: fmt(g ? m.global : m.us) }], [tag]);
    }
    if (ranking === "openingUS" || ranking === "openingGlobal") {
      const g = ranking === "openingGlobal";
      const open = g ? m.openingGlobal : m.openingUS;
      const total = g ? m.global : m.us;
      return film({ l: g ? "Estreia global" : "Estreia EUA", v: open }, [{ l: g ? "Total global" : "Total EUA", v: fmt(total) }, { l: "Multiplicador", v: open ? (total / open).toFixed(2) + "x" : "—" }]);
    }
    if (ranking === "usAllTime") return film({ l: "Bilheteria EUA", v: m.us }, [{ l: "Internacional", v: fmt(m.intl) }, { l: "Global", v: fmt(m.global) }]);
    if (ranking === "intlAllTime") return film({ l: "Bilheteria internacional", v: m.intl }, [{ l: "EUA", v: fmt(m.us) }, { l: "Global", v: fmt(m.global) }]);
    if (ranking === "globalAllTime") return film({ l: "Bilheteria global", v: m.global }, [{ l: "EUA", v: fmt(m.us) }, { l: "Internacional", v: fmt(m.intl) }]);
    if (ranking === "imaxAllTime") { const im = premiumFormatGross(r).imax; return film({ l: "IMAX · global", v: im?.global || 0 }, [{ l: "IMAX EUA", v: fmt(im?.us || 0) }, { l: "Total global", v: fmt(m.global) }]); }
    if (ranking === "imaxUS") { const im = premiumFormatGross(r).imax; return film({ l: "IMAX · EUA", v: im?.us || 0 }, [{ l: "IMAX global", v: fmt(im?.global || 0) }, { l: "Total EUA", v: fmt(m.us) }]); }
    if (ranking === "previewUS") return film({ l: "Pré-estreia EUA", v: m.previewUS }, [{ l: "Estreia EUA", v: fmt(m.openingUS) }, { l: "Total EUA", v: fmt(m.us) }]);
    // Ano: o valor principal segue a ordenação escolhida.
    const cols: { k: typeof yearSort; l: string; v: number }[] = [
      { k: "global", l: "Global", v: m.global }, { k: "us", l: "EUA", v: m.us }, { k: "intl", l: "Internacional", v: m.intl }, { k: "preview", l: "Prévia EUA", v: m.previewUS },
    ];
    const main = cols.find((c) => c.k === yearSort) || cols[0];
    const tags = r.rerelease ? ["🔁 Relançamento"] : r.includesRerelease ? ["+ relançamento"] : [];
    return film({ l: main.k === "global" ? "Bilheteria global" : main.l, v: main.v }, cols.filter((c) => c !== main).map((c) => ({ l: c.l, v: fmt(c.v) })), tags);
  };
  const cards = mobileCards ? rows.map(cardOf) : [];
  const cardMax = Math.max(1, ...cards.map((c) => c.main.v));
  const rankOffset = (safePage - 1) * pageSize;
  const mobileList = (
    <>
      <div className="bo-sortchips">
        <span>{ranking === "year" ? "Ordenar por" : "Ordem"}</span>
        <div>
          {ranking === "year"
            ? ([["global", "Global"], ["us", "EUA"], ["intl", "Internacional"], ["preview", "Prévia"]] as [typeof yearSort, string][]).map(([k, l]) => (
                <button key={k} className={yearSort === k ? "on" : ""} onClick={() => { setYearSort(k); setPage(1); }}>{l}</button>
              ))
            : (<>
                <button className={sortDir === "desc" ? "on" : ""} onClick={() => { setSortDir("desc"); setPage(1); }}>↓ Maior primeiro</button>
                <button className={sortDir === "asc" ? "on" : ""} onClick={() => { setSortDir("asc"); setPage(1); }}>↑ Menor primeiro</button>
              </>)}
        </div>
      </div>
      <div ref={boxOfficeTableRef} className="bo-cards">
        {cards.map((c, i) => {
          const rank = rankOffset + i + 1;
          return (
            <button key={c.key} className={"bo-card" + (c.mine ? " mine" : "") + (rank <= 3 && sortDir === "desc" ? " podium p" + rank : "")} onClick={c.open}>
              <span className="bo-card-rank">{rank}</span>
              <span className="bo-card-body">
                <span className="bo-card-title">{c.mine ? "👑 " : c.icon ? c.icon + " " : ""}{c.title}</span>
                <span className="bo-card-sub">{c.sub}{c.tags.map((t) => <em key={t}>{t}</em>)}</span>
                <span className="bo-card-main"><strong>{c.main.txt ?? fmt(c.main.v)}</strong><small>{c.main.l}</small></span>
                <span className="bo-card-bar"><i style={{ width: Math.max(3, (c.main.v / cardMax) * 100) + "%" }} /></span>
                {c.extra.length > 0 && (
                  <span className="bo-card-extra">
                    {c.extra.map((x) => <span key={x.l} className={(x.tone || "") + (x.wide ? " wide" : "")}><small>{x.l}</small><b>{x.v}</b></span>)}
                  </span>
                )}
                {c.list && c.list.length > 0 && (
                  <span className="bo-card-list">{c.list.slice(0, 4).map((f) => <span key={f}>• {f}</span>)}{c.list.length > 4 && <span>+{c.list.length - 4} filmes</span>}</span>
                )}
              </span>
            </button>
          );
        })}
        {!cards.length && <p className="hq-empty">Ainda não há dados suficientes para este ranking.</p>}
      </div>
    </>
  );

  const SortHead = ({ label, sort }: { label: string; sort: SortKey }) => (
    <button className="bo-sort" onClick={() => toggleSort(sort)}>{label} {sortKey === sort && ranking !== "year" ? (sortDir === "asc" ? "↑" : "↓") : "↕"}</button>
  );

  // Navegação em dois níveis: categoria (abas) e recorte (EUA / Global...).
  const GROUPS: { id: string; icon: string; label: string; hint: string; items: [Ranking, string][] }[] = [
    { id: "season", icon: "📅", label: "Temporada", hint: "O ano e cada fim de semana", items: [["year", "Ano"], ["weeklyUS", "Fim de semana · EUA"], ["weeklyGlobal", "Fim de semana · Global"], ["previewUS", "Pré-estreias"]] },
    { id: "open", icon: "🚀", label: "Estreias", hint: "Maiores fins de semana de estreia", items: [["openingGlobal", "Global"], ["openingUS", "EUA"]] },
    { id: "hist", icon: "🏛️", label: "Recordes", hint: "Maiores bilheterias de todos os tempos", items: [["globalAllTime", "Global"], ["usAllTime", "EUA"], ["intlAllTime", "Internacional"], ["imaxAllTime", "🎟️ IMAX Global"], ["imaxUS", "🎟️ IMAX EUA"]] },
    { id: "studio", icon: "🏢", label: "Estúdios", hint: "Quem domina o mercado", items: [["studioGlobal", "Global"], ["studioUS", "EUA"], ["billionStudios", "Clube do bilhão"]] },
    { id: "fr", icon: "🎬", label: "Franquias", hint: "As sagas mais lucrativas", items: [["franchiseGlobal", "Global"], ["franchiseUS", "EUA"]] },
    { id: "mine", icon: "👑", label: "Meu estúdio", hint: "Suas estreias comparadas", items: [["myOpenings", "Minhas estreias"]] },
  ];
  const curGroup = GROUPS.find((g) => g.items.some(([id]) => id === ranking)) || GROUPS[0];
  const picker = (
    <div className="bo-nav">
      <div className="bo-tabs" role="tablist">
        {GROUPS.map((g) => (
          <button key={g.id} role="tab" aria-selected={g === curGroup} className={g === curGroup ? "on" : ""} onClick={() => g !== curGroup && setRank(g.items[0][0])}>
            <span aria-hidden>{g.icon}</span>{g.label}
          </button>
        ))}
      </div>
      <div className="bo-sub">
        <small>{curGroup.hint}</small>
        {curGroup.items.length > 1 && (
          <div className="bo-seg">
            {curGroup.items.map(([id, label]) => <button key={id} className={ranking === id ? "on" : ""} onClick={() => setRank(id)}>{label}</button>)}
          </div>
        )}
      </div>
    </div>
  );
  if (ranking === "myOpenings") {
    const mine = unique.filter((r: any) => r.kind === "active" || r.isPlayer || st.history.some((h) => h.id === r.id) || r.studioNome === st.studio)
      .map((r: any) => ({ r, m: metrics(r) }))
      .filter((x) => x.m.openingUS > 0 || x.m.openingGlobal > 0);
    const topUS = mine.slice().sort((a, b) => b.m.openingUS - a.m.openingUS).slice(0, 10);
    const topGlobal = mine.slice().sort((a, b) => b.m.openingGlobal - a.m.openingGlobal).slice(0, 10);
    const avgUS = mine.length ? mine.reduce((a, x) => a + x.m.openingUS, 0) / mine.length : 0;
    const avgGlobal = mine.length ? mine.reduce((a, x) => a + x.m.openingGlobal, 0) / mine.length : 0;
    const col = (rows: typeof mine, kind: "us" | "global") => (
      <section className="myop-col">
        <header><b>{kind === "us" ? "🇺🇸 Maiores estreias nos EUA" : "🌍 Maiores estreias no mundo"}</b><small>{kind === "us" ? "Primeiro fim de semana · EUA" : "Primeiro fim de semana · global"}</small></header>
        {rows.length === 0 ? <p className="hq-empty">Nenhuma estreia ainda.</p> : rows.map(({ r, m }, i) => {
          const open = kind === "us" ? m.openingUS : m.openingGlobal;
          const total = kind === "us" ? m.us : m.global;
          const top = kind === "us" ? rows[0].m.openingUS : rows[0].m.openingGlobal;
          return (
            <button key={r.id} className={"myop-row" + (i === 0 ? " first" : "")} onClick={() => dispatch({ type: "VIEW_FILM", id: r.id })}>
              <span className="myop-rank">{i === 0 ? "👑" : i + 1}</span>
              <span className="myop-copy">
                <b>{filmTitle(r)}</b>
                <small>{`${r.releaseYear || r.ano || ""} · total ${fmt(total)} · ${open ? (total / open).toFixed(2) : "—"}x${r.kind === "active" ? " · em cartaz" : ""}`}</small>
                <i style={{ width: Math.max(4, (open / Math.max(1, top)) * 100) + "%" }} />
              </span>
              <span className="myop-val">{fmt(open)}</span>
            </button>
          );
        })}
      </section>
    );
    return (
      <div className="screen bo-global-screen">
        <PageHead kicker="Mercado" icon="📊" title="Bilheteria" desc="Rankings do ano, da semana e de toda a história — por filme, estúdio e franquia." />
        {picker}
        <div className="franchise-stats" style={{ marginTop: 12 }}>
          <Stat v={String(mine.length)} l="Estreias do seu estúdio" />
          <Stat v={fmt(avgUS)} l="Estreia média · EUA" />
          <Stat v={fmt(avgGlobal)} l="Estreia média · mundo" />
        </div>
        <div className="myop-grid">
          {col(topUS, "us")}
          {col(topGlobal, "global")}
        </div>
      </div>
    );
  }
  return (
    <div className="screen bo-global-screen">
      <PageHead kicker="Mercado" icon="📊" title="Bilheteria" desc="Rankings do ano, da semana e de toda a história — por filme, estúdio e franquia." />
      {picker}
      {(ranking === "weeklyUS" || ranking === "weeklyGlobal") && <div className="bo-toolbar" style={{ marginTop: 10 }}>
        <div>
          <b>{ranking === "weeklyGlobal" ? "Histórico da bilheteria global" : "Histórico da bilheteria dos EUA"}</b>
          <div style={{ color: "var(--sub)", fontSize: ".8rem", marginTop: 3 }}>{gameDateLabel(selectedYear, selectedWeek)} · {selectedWeek}º fim de semana do ano</div>
        </div>
        <div className="opts">
          <button className="ghost" disabled={selectedYear === st.startYear && selectedWeek === 1} onClick={() => shiftHistoricalWeek(-1)}>← Semana anterior</button>
          <button className="ghost" disabled={selectedYear === st.ano && selectedWeek === st.week} onClick={() => shiftHistoricalWeek(1)}>Próxima semana →</button>
        </div>
      </div>}
      {ranking === "year" && <>
        <select style={{ marginTop: 12 }} value={selectedYear} onChange={(e) => setYear(Number(e.target.value))}>{years.map((y) => <option key={y} value={y}>{y}</option>)}</select>
      </>}
      <div className="bo-toolbar">
        <p style={{ color: "var(--sub)", fontSize: ".8rem", margin: 0 }}>{title}. Clique no título para a ficha do filme ou no estúdio para o dossiê.</p>
        <label>Itens por página
          <select value={pageSize} onChange={(e) => setSize(Number(e.target.value))}>
            <option value={10}>10</option><option value={20}>20</option><option value={50}>50</option><option value={100}>100</option><option value={0}>Todos</option>
          </select>
        </label>
      </div>
      {ranking === "year" && <div className="franchise-stats" style={{ marginTop: 10 }}><Stat v={fmt(selectedUS)} l={`EUA em ${selectedYear}`} /><Stat v={fmt(selectedGlobal)} l={`Global em ${selectedYear}`} /></div>}
      {ranking === "franchiseGlobal" || ranking === "franchiseUS" ? <div className="franchise-stats" style={{ marginTop: 10 }}><Stat v={String(sourceRows.length)} l="Franquias com bilheteria" /><Stat v={fmt(sourceRows.reduce((a, r) => a + Number(r.franchiseGrossGlobal || 0), 0))} l="Bilheteria global somada" /><Stat v={String(sourceRows.reduce((a, r) => a + Number(r.franchiseFilms || 0), 0))} l="Filmes em franquias" /></div> : null}
      {ranking === "billionStudios" ? <div className="franchise-stats" style={{ marginTop: 10 }}><Stat v={String(sourceRows.filter((r) => Number(r.billion1Count || 0) > 0).length)} l="Estúdios com filme US$ 1B+" /><Stat v={String(sourceRows.filter((r) => Number(r.billion2Count || 0) > 0).length)} l="Estúdios com filme US$ 2B+" /><Stat v={String(sourceRows.reduce((a, r) => a + Number(r.billion1Count || 0), 0))} l="Filmes US$ 1B+" /><Stat v={String(sourceRows.reduce((a, r) => a + Number(r.billion2Count || 0), 0))} l="Filmes US$ 2B+" /></div> : null}
      {ranking === "weeklyUS" && <div className="franchise-stats" style={{ marginTop: 10 }}><Stat v={fmt(weeklyTotalUS)} l={`Total arrecadado nos EUA · ${selectedYear}, fim de semana ${selectedWeek}`} /></div>}
      {ranking === "weeklyGlobal" && <div className="franchise-stats" style={{ marginTop: 10 }}><Stat v={fmt(weeklyTotalGlobal)} l={`Total arrecadado global · ${selectedYear}, fim de semana ${selectedWeek}`} /></div>}
      {mobileCards ? mobileList : <div ref={boxOfficeTableRef} className="scrolltable bo-table-wrap" style={{ marginTop: 14 }}><table className="bo-table"><thead><tr>
        <th>#</th>
        {(ranking === "studioGlobal" || ranking === "studioUS") ? <><th><SortHead label="Estúdio" sort="studio" /></th><th><SortHead label={ranking === "studioUS" ? "EUA" : "Global"} sort="studioGross" /></th><th>Filmes</th><th>Média/filme</th></> : (ranking === "franchiseGlobal" || ranking === "franchiseUS") ? <><th><SortHead label="Franquia" sort="title" /></th><th>Filmes</th><th><SortHead label={ranking === "franchiseUS" ? "EUA" : "Global"} sort="franchiseGross" /></th><th>Média</th><th>Maior filme</th></> : ranking === "billionStudios" ? <><th><SortHead label="Estúdio" sort="studio" /></th><th><SortHead label="1B+" sort="billionCount" /></th><th>2B+</th><th>Soma 1B+</th><th>Filmes</th></> : <><th><SortHead label="Título" sort="title" /></th><th><SortHead label="Ano" sort="year" /></th><th><SortHead label="Estúdio" sort="studio" /></th></>}
        {(ranking === "weeklyUS" || ranking === "weeklyGlobal") && <><th>Fim de semana</th><th><SortHead label="Semana" sort="weekly" /></th><th>Variação</th><th><SortHead label="Total" sort={ranking === "weeklyGlobal" ? "global" : "us"} /></th></>}
        {ranking === "openingUS" && <><th><SortHead label="Estreia EUA" sort="opening" /></th><th><SortHead label="Total" sort="total" /></th><th><SortHead label="Mult." sort="mult" /></th></>}
        {ranking === "openingGlobal" && <><th><SortHead label="Estreia Global" sort="opening" /></th><th><SortHead label="Total" sort="total" /></th><th><SortHead label="Mult." sort="mult" /></th></>}
        {ranking === "usAllTime" && <th><SortHead label="EUA" sort="us" /></th>}
        {ranking === "intlAllTime" && <th><SortHead label="Internacional" sort="intl" /></th>}
        {ranking === "globalAllTime" && <th><SortHead label="Global" sort="global" /></th>}
        {ranking === "previewUS" && <th><SortHead label="Prévia EUA" sort="preview" /></th>}
        {ranking === "imaxAllTime" && <><th><SortHead label="IMAX global" sort="imax" /></th><th>IMAX EUA</th><th>IMAX exterior</th><th>% do total</th></>}
        {ranking === "imaxUS" && <><th><SortHead label="IMAX EUA" sort="imaxUS" /></th><th>IMAX global</th><th>Total EUA</th><th>% dos EUA</th></>}
        {ranking === "year" && <><th>EUA</th><th>Internacional</th><th>Global</th><th>Prév. EUA</th></>}
      </tr></thead><tbody>
        {rows.map((r: any, i) => {
          const m = metrics(r, ranking === "weeklyUS" || ranking === "weeklyGlobal");
          return <tr key={r.id}>
            <td>{(safePage - 1) * pageSize + i + 1}</td>
            {(ranking === "studioGlobal" || ranking === "studioUS") ? <><td><span className="franchise-link" onClick={() => dispatch({ type: "VIEW_STUDIO", name: r.studioNome || "—" })}>🏢 {r.studioNome || "—"}</span></td><td>{fmt(ranking === "studioUS" ? (r.studioGrossUS || 0) : (r.studioGrossGlobal || 0))}</td><td>{r.studioFilms || 0}</td><td>{fmt(r.studioFilms ? (ranking === "studioUS" ? (r.studioGrossUS || 0) : (r.studioGrossGlobal || 0)) / r.studioFilms : 0)}</td></> : (ranking === "franchiseGlobal" || ranking === "franchiseUS") ? <><td><span className="franchise-link" onClick={() => r.franchiseBiggestId && dispatch({ type: "VIEW_FRANCHISE", name: r.franchise })}>🎬 {r.franchise}</span></td><td>{r.franchiseFilms || 0}</td><td>{fmt(ranking === "franchiseUS" ? (r.franchiseGrossUS || 0) : (r.franchiseGrossGlobal || 0))}</td><td>{fmt(r.franchiseAverage || 0)}</td><td><span className="franchise-link" onClick={() => r.franchiseBiggestId && dispatch({ type: "VIEW_FILM", id: r.franchiseBiggestId })}>{r.franchiseBiggestFilm || "—"}</span><small className="bo-biggest-gross">{fmt(r.franchiseBiggestGlobal || 0)} no mundo</small></td></> : ranking === "billionStudios" ? <><td><span className="franchise-link" onClick={() => dispatch({ type: "VIEW_STUDIO", name: r.studioNome || "—" })}>🏢 {r.studioNome || "—"}</span></td><td><b>{r.billion1Count || 0}</b></td><td>{r.billion2Count || 0}</td><td>{fmt(r.billion1Gross || 0)}</td><td><div className="bo-billion-films">{(r.billion1Films || []).map((name: string) => <div key={name}>• {name}</div>)}</div></td></> : <><td>
              <span className="franchise-link" onClick={() => dispatch({ type: "VIEW_FILM", id: r.id })}>{(r.isPlayer ? "👑 " : "") + (r.titulo || r.title)}</span>
              {ranking === "year" && r.rerelease && <span className="rr-tag" title="Valores apenas do relançamento neste ano">🔁 Relançamento</span>}
              {ranking === "year" && r.includesRerelease && <span className="rr-tag" title="Inclui um relançamento no mesmo ano">+ relançamento</span>}
            </td>
            <td>{ranking === "year" && r.rerelease ? <span className="rr-year">{selectedYear}<small>orig. {r.releaseYear || r.ano}</small></span> : (r.releaseYear || r.ano)}</td>
            <td><span className="franchise-link" onClick={() => dispatch({ type: "VIEW_STUDIO", name: r.studioNome || "—" })}>{r.studioNome || "—"}</span></td></>}
            {(ranking === "weeklyUS" || ranking === "weeklyGlobal") && <><td className="wk-num"><b title={m.isRerelease ? "Fim de semana do relançamento" : undefined}>{m.isRerelease ? `🔁 ${m.weekendNumber}` : m.weekendNumber}</b></td><td>{fmt(ranking === "weeklyGlobal" ? m.weeklyGlobal : m.weeklyUS)}</td><td className={((ranking === "weeklyGlobal" ? m.weeklyDropGlobal : m.weeklyDrop) ?? 0) < 0 ? "neg" : "pos"}>{(ranking === "weeklyGlobal" ? m.weeklyDropGlobal : m.weeklyDrop) == null ? "—" : ((ranking === "weeklyGlobal" ? m.weeklyDropGlobal : m.weeklyDrop)! > 0 ? "+" : "") + (ranking === "weeklyGlobal" ? m.weeklyDropGlobal : m.weeklyDrop)!.toFixed(1) + "%"}</td><td>{fmt(ranking === "weeklyGlobal" ? m.global : m.us)}</td></>}
            {ranking === "openingUS" && <><td>{fmt(m.openingUS)}</td><td>{fmt(m.us)}</td><td>{m.openingUS ? (m.us / m.openingUS).toFixed(2) + "x" : "—"}</td></>}
            {ranking === "openingGlobal" && <><td>{fmt(m.openingGlobal)}</td><td>{fmt(m.global)}</td><td>{m.openingGlobal ? (m.global / m.openingGlobal).toFixed(2) + "x" : "—"}</td></>}
            {ranking === "usAllTime" && <td>{fmt(m.us)}</td>}
            {ranking === "intlAllTime" && <td>{fmt(m.intl)}</td>}
            {ranking === "globalAllTime" && <td>{fmt(m.global)}</td>}
            {ranking === "previewUS" && <td>{fmt(m.previewUS)}</td>}
            {ranking === "imaxAllTime" && (() => { const im = premiumFormatGross(r).imax; return <><td><b>{fmt(im?.global || 0)}</b></td><td>{fmt(im?.us || 0)}</td><td>{fmt(im?.intl || 0)}</td><td>{m.global ? ((im?.global || 0) / m.global * 100).toFixed(1) + "%" : "—"}</td></>; })()}
            {ranking === "imaxUS" && (() => { const im = premiumFormatGross(r).imax; return <><td><b>{fmt(im?.us || 0)}</b></td><td>{fmt(im?.global || 0)}</td><td>{fmt(m.us)}</td><td>{m.us ? ((im?.us || 0) / m.us * 100).toFixed(1) + "%" : "—"}</td></>; })()}
            {ranking === "year" && <><td>{fmt(m.us)}</td><td>{fmt(m.intl)}</td><td>{fmt(m.global)}</td><td>{fmt(m.previewUS)}</td></>}
          </tr>;
        })}
        {!rows.length && <tr><td colSpan={(ranking === "studioGlobal" || ranking === "studioUS") ? 5 : ((ranking === "franchiseGlobal" || ranking === "franchiseUS") ? 6 : (ranking === "billionStudios" ? 6 : (ranking === "year" ? 8 : 7)))}>Ainda não há dados suficientes para este ranking.</td></tr>}
      </tbody></table></div>}
      <div className="bo-pagination">
        <button className="ghost" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>← Anterior</button>
        <span>Página <b>{safePage}</b> de <b>{totalPages}</b> · {totalRows} {ranking === "studioGlobal" || ranking === "studioUS" || ranking === "billionStudios" ? "estúdios" : (ranking === "franchiseGlobal" || ranking === "franchiseUS" ? "franquias" : "filmes")}</span>
        <button className="ghost" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Próxima →</button>
      </div>
      <div className="bo-insights-toggle bo-insights-toggle-after-table">
        <button className="ghost bo-insights-button" onClick={() => setShowOpeningInsights((v) => !v)}>
          {showOpeningInsights ? "▾ Ocultar raio-X das estreias" : "▸ Ver raio-X histórico das estreias"}
        </button>
        <span>Recordes de abertura e maiores estreias de cada mês em toda a história.</span>
      </div>
      {showOpeningInsights && <section className="bo-insights">
        <div className="bo-insight-head">
          <div><b>📊 Raio-X histórico das estreias</b><span>Os recordes abaixo consideram toda a história da partida, não apenas o ano selecionado.</span></div>
          <div className="bo-insight-records">
            {biggestOpeningHistoryUS ? <span>🇺🇸 Recorde EUA: <b>{biggestOpeningHistoryUS.titulo}</b> · {fmt(Number(biggestOpeningHistoryUS.openingUS || biggestOpeningHistoryUS.weeklyUS?.[0] || 0))}</span> : null}
            {biggestOpeningHistoryGlobal ? <span>🌍 Recorde global: <b>{biggestOpeningHistoryGlobal.titulo}</b> · {fmt(Number(biggestOpeningHistoryGlobal.openingGlobal || biggestOpeningHistoryGlobal.opening || biggestOpeningHistoryGlobal.weeklyGlobal?.[0] || 0))}</span> : null}
          </div>
        </div>
        <div className="bo-insight-stats">
          <Stat v={String(megaOpeningUS)} l="Estreias de +US$ 100M nos EUA · história" />
          <Stat v={String(megaOpeningUS200)} l="Estreias de +US$ 200M nos EUA · história" />
          <Stat v={String(allTimeOpeningFilms.length)} l="Estreias com bilheteria registrada · história" />
        </div>
        <div className="bo-monthly-grid">
          <div className="bo-monthly-card">
            <div className="bo-monthly-title">🇺🇸 Maior estreia de cada mês — História <small>12 recordes · todos os anos</small></div>
            <div className="bo-monthly-list">
              {monthlyLeaders.map((m) => <div className="bo-monthly-row" key={m.month}>
                <span className="bo-month">{String(m.month + 1).padStart(2, "0")} · {m.name}</span>
                {m.us ? <><button className="bo-month-film" onClick={() => dispatch({ type: "VIEW_FILM", id: m.us.id })}>{m.us.titulo}</button><b>{fmt(Number(m.us.openingUS || m.us.weeklyUS?.[0] || 0))}</b></> : <span className="bo-month-empty">Sem estreia</span>}
              </div>)}
            </div>
          </div>
          <div className="bo-monthly-card">
            <div className="bo-monthly-title">🌍 Maior estreia global de cada mês — História <small>12 recordes · todos os anos</small></div>
            <div className="bo-monthly-list">
              {monthlyLeaders.map((m) => <div className="bo-monthly-row" key={m.month}>
                <span className="bo-month">{String(m.month + 1).padStart(2, "0")} · {m.name}</span>
                {m.global ? <><button className="bo-month-film" onClick={() => dispatch({ type: "VIEW_FILM", id: m.global.id })}>{m.global.titulo}</button><b>{fmt(Number(m.global.openingGlobal || m.global.opening || m.global.weeklyGlobal?.[0] || 0))}</b></> : <span className="bo-month-empty">Sem estreia</span>}
              </div>)}
            </div>
          </div>
        </div>
      </section>}
    </div>
  );
}

export function NewsFlash({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const flash = st.activeFlash;
  if (!flash) return null;
  return (
    <div className="newsflash-wrap" onClick={() => dispatch({ type: "CLEAR_FLASH" })}>
      <div className={"newsflash newsflash-" + flash.kind} key={flash.id}>
        <div className="newsflash-kicker">{flash.title}</div>
        <p>{flash.text}</p>
      </div>
    </div>
  );
}

export function EndScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const totalProfit = st.history.reduce((a, r) => a + r.profit, 0);
  let titulo = "Produtor Mediano";
  if (st.rep >= 80) titulo = "Lenda de Hollywood 🏆";
  else if (st.rep >= 55) titulo = "Magnata Respeitado 🎩";
  else if (st.rep < 20) titulo = "Melhor Tentar Outra Carreira 📉";
  return (
    <div className="card end">
      <h2>🏁 Fim de Carreira — {st.studio}</h2>
      <div className="bignum">{titulo}</div>
      <p style={{ color: "var(--sub)" }}>
        Caixa final: <b style={{ color: "var(--gold)" }}>{fmt(st.money)}</b> · Lucro total {fmt(totalProfit)}
      </p>
      <button className="launch" style={{ maxWidth: 320, margin: "16px auto 0" }} onClick={() => dispatch({ type: "END_CONTINUE" })}>
        ▶️ Continuar Jogando
      </button>
    </div>
  );
}

/** Fim de jogo por falência. */
export function BankruptScreen({ st, onNew, onMenu }: { st: GameState; onNew: () => void; onMenu: () => void }) {
  const b = st.bankrupt!;
  const drop = 1 - b.price / Math.max(0.01, b.peakPrice);
  const films = (st.history || []).length;
  const gross = (st.history || []).reduce((a, r) => a + Number(r.lifetimeGross || 0), 0);
  return (
    <div className="bk">
      <div className="bk-card">
        <div className="bk-stamp">FALIDO</div>
        <span className="bk-kicker">Fim de jogo · {gameDateLabel(b.year, b.week)}</span>
        <h1>{st.studio} faliu</h1>
        <p>Depois de {b.idleWeeks} semanas sem lançamentos, os investidores perderam a confiança. A ação despencou e o estúdio fechou as portas.</p>
        <div className="bk-stats">
          <div><small>Ação final</small><b>US$ {b.price.toFixed(2)}</b></div>
          <div><small>Queda desde a máxima</small><b className="neg">−{(drop * 100).toFixed(0)}%</b></div>
          <div><small>Semanas sem lançar</small><b>{b.idleWeeks}</b></div>
          <div><small>Caixa final</small><b>{fmt(b.money)}</b></div>
          <div><small>Filmes lançados</small><b>{films}</b></div>
          <div><small>Bilheteria da carreira</small><b>{fmt(gross)}</b></div>
        </div>
        <div className="bk-actions">
          <button className="bk-primary" onClick={onNew}>🎬 Fundar um novo estúdio</button>
          <button className="bk-ghost" onClick={onMenu}>Voltar ao menu</button>
        </div>
      </div>
    </div>
  );
}
