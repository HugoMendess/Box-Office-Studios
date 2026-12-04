import { useEffect, useRef, useState, type Dispatch } from "react";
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
import { contractCost, stageLabel } from "@/game/engine";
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
  futureReleaseOptions,
  zoneOf,
  weeksBetween,
} from "@/game/helpers";
import { allAwardedFilms } from "@/game/awards";
import { allRatedFilms, weeksUntilRelease } from "@/game/lookup";
import { PLATFORMS } from "@/game/market";
import { studioFilms, yearBoxOfficeRows } from "@/game/studios";
import { downloadSaveTxt } from "@/game/txtdb";
import { loadUISettings, localeForLanguage, t, type Language, type UISettings } from "@/game/ui";
import type { GameAction, GameState, Person } from "@/game/types";
import { AchievementsBox, Avatar, HistoryTable, MenuShell, Opt, Stat, WeekBars } from "./bits";

export function MainMenu({
  hasSave,
  onNew,
  onContinue,
  onDeleteSave,
  onAbout,
  onExit,
  onSettings,
  language,
}: {
  hasSave: boolean;
  onNew: () => void;
  onContinue: () => void;
  onDeleteSave: () => void;
  onAbout: () => void;
  onExit: () => void;
  onSettings: () => void;
  language: Language;
}) {
  return (
    <MenuShell>
      <div className="card menu-card">
        <button className="menu-btn primary" onClick={onNew}>
          <span className="menu-btn-icon">🎬</span><span><b>{t(language, "newGame", "Novo Jogo")}</b><small>{t(language, "newGameSub", "Funde um estúdio do zero")}</small></span>
        </button>
        <button className={"menu-btn" + (hasSave ? "" : " locked")} onClick={hasSave ? onContinue : undefined}>
          <span className="menu-btn-icon">▶️</span><span><b>{t(language, "continue", "Continuar Jogo")}</b><small>{hasSave ? t(language, "continueSub", "Retomar seu estúdio salvo") : "Nenhum jogo salvo ainda"}</small></span>
        </button>
        {hasSave && (
          <button
            className="menu-btn danger"
            onClick={() => {
              const ok = window.confirm(t(language, "deleteSaveConfirm", "Excluir o jogo salvo? Todo o progresso deste dispositivo será apagado e não poderá ser recuperado."));
              if (ok) onDeleteSave();
            }}
          >
            <span className="menu-btn-icon">🗑️</span><span><b>{t(language, "deleteSave", "Excluir jogo salvo")}</b><small>{t(language, "deleteSaveSub", "Limpar a partida e começar uma nova do zero")}</small></span>
          </button>
        )}
        <button className="menu-btn" onClick={onSettings}>
          <span className="menu-btn-icon">⚙️</span><span><b>{t(language, "settings", "Configurações")}</b><small>{t(language, "settingsSub", "Tema e idioma")}</small></span>
        </button>
        <button className="menu-btn" onClick={onAbout}>
          <span className="menu-btn-icon">ℹ️</span><span><b>{t(language, "about", "Sobre")}</b><small>{t(language, "aboutSub", "Conheça o jogo")}</small></span>
        </button>
        <button className="menu-btn danger" onClick={onExit}>
          <span className="menu-btn-icon">🚪</span><span><b>{t(language, "exit", "Sair")}</b><small>{t(language, "exitSub", "Encerrar a sessão")}</small></span>
        </button>
      </div>
    </MenuShell>
  );
}

export function SettingsScreen({ settings, onChange, onBack }: { settings: UISettings; onChange: (s: UISettings) => void; onBack: () => void }) {
  return (
    <MenuShell>
      <div className="card menu-card" style={{ textAlign: "left" }}>
        <h2 style={{ color: "var(--gold)", textAlign: "center" }}>⚙️ {t(settings.language, "settings", "Configurações")}</h2>
        <label>Tema</label>
        <div className="opts">
          <Opt sel={settings.theme === "black"} onClick={() => onChange({ ...settings, theme: "black" })}>⬛ {t(settings.language, "blackTheme", "Tema Black")}</Opt>
          <Opt sel={settings.theme === "light"} onClick={() => onChange({ ...settings, theme: "light" })}>☀️ {t(settings.language, "lightTheme", "Tema Claro")}</Opt>
        </div>
        <label>{t(settings.language, "language", "Idioma")}</label>
        <div className="opts">
          <Opt sel={settings.language === "pt-BR"} onClick={() => onChange({ ...settings, language: "pt-BR" })}>🇧🇷 Português Brasil</Opt>
          <Opt sel={settings.language === "en"} onClick={() => onChange({ ...settings, language: "en" })}>🇺🇸 English</Opt>
          <Opt sel={settings.language === "es"} onClick={() => onChange({ ...settings, language: "es" })}>🇪🇸 Español</Opt>
        </div>
        <p style={{ color: "var(--sub)", fontSize: ".75rem", lineHeight: 1.6 }}>A preferência fica salva neste dispositivo e também prepara o idioma da interface para as próximas telas.</p>
        <button className="launch" onClick={onBack}>✓ {t(settings.language, "save", "Salvar configurações")}</button>
      </div>
    </MenuShell>
  );
}

export function AboutScreen({ onBack, state }: { onBack: () => void; state: GameState | null }) {
  return (
    <MenuShell>
      <div className="card menu-card" style={{ textAlign: "left" }}>
        <h2 style={{ color: "var(--gold)", textAlign: "center" }}>ℹ️ Sobre o Jogo</h2>
        <p style={{ color: "var(--txt)", lineHeight: 1.8, fontSize: ".9rem" }}>
          Box Office Studios é um simulador de gestão de estúdio de cinema: você escolhe gêneros, contrata roteiristas,
          diretores e elenco, define marketing e lança filmes contra rivais em um mercado com temporadas e tendências.
        </p>
        <div className="tierbox" style={{ marginTop: 16, textAlign: "center" }}>
          <div style={{ fontSize: ".72rem", color: "var(--sub)", textTransform: "uppercase", letterSpacing: "1px" }}>
            Desenvolvido por
          </div>
          <div
            style={{
              fontFamily: "'Playfair Display',serif",
              fontSize: "1.15rem",
              color: "var(--gold)",
              fontWeight: 800,
              marginTop: 4,
            }}
          >
            {AUTHOR.name}
          </div>
          <div className="about-links">
            <a href={AUTHOR.linkedin} target="_blank" rel="noreferrer">
              LinkedIn
            </a>
            <a href={AUTHOR.github} target="_blank" rel="noreferrer">
              GitHub
            </a>
          </div>
        </div>
        {state && (
          <button className="ghost" style={{ width: "100%", marginTop: 12 }} onClick={() => downloadSaveTxt(state)}>
            💾 Exportar save (.txt)
          </button>
        )}
        <button className="launch" style={{ marginTop: 12 }} onClick={onBack}>
          ← Voltar ao Menu
        </button>
      </div>
    </MenuShell>
  );
}

export function ExitScreen({ onBack }: { onBack: () => void }) {
  return (
    <MenuShell>
      <div className="card menu-card" style={{ textAlign: "center" }}>
        <h2 style={{ color: "var(--gold)" }}>👋 Até a próxima!</h2>
        <p style={{ color: "var(--sub)", lineHeight: 1.8 }}>
          Obrigado por jogar Box Office Studios. Seu progresso já está salvo automaticamente.
        </p>
        <button className="ghost" style={{ marginTop: 12 }} onClick={onBack}>
          ← Voltar ao Menu
        </button>
      </div>
    </MenuShell>
  );
}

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
  return (
    <div className="wrap">
      <div className="card startbox" style={{ textAlign: "left", maxWidth: 520 }}>
        <button className="ghost" onClick={onBack} style={{ marginBottom: 14 }}>
          ← Voltar ao Menu
        </button>
        <h1 style={{ textAlign: "center" }}>🎬 Box Office Studios</h1>
        <p style={{ color: "var(--sub)", textAlign: "center" }}>Funde seu próprio estúdio de Hollywood.</p>
        <label>Nome do estúdio</label>
        <input type="text" maxLength={24} placeholder="Nome do seu estúdio" value={name} onChange={(e) => setName(e.target.value)} />
        <label>Ano inicial da simulação</label>
        <input type="text" inputMode="numeric" pattern="[0-9]*" value={startYear} onChange={(e) => setStartYear(e.target.value.replace(/\D/g, "").slice(0, 4))} onBlur={() => { const y = Number(startYear); if (!y || y < 1970) setStartYear("1970"); else if (y > 2100) setStartYear("2100"); }} />
        <small style={{ color: "var(--sub)" }}>O calendário do jogo começa nesse ano; lançamentos acontecem sempre às quintas-feiras.</small>
        <label>Ícone do estúdio</label>
        <div className="iconpick">
          {STUDIO_ICONS.map((ic) => (
            <Opt key={ic} sel={ic === icon} onClick={() => setIcon(ic)}>
              {ic}
            </Opt>
          ))}
        </div>
        <label>Orçamento inicial</label>
        <div className="budtier">
          {BUDGET_TIERS.map((b) => (
            <Opt key={b} sel={b === budget} onClick={() => setBudget(b)}>
              <b>{fmt(b)}</b>
              <small>caixa inicial</small>
            </Opt>
          ))}
        </div>
        <button
          className="launch"
          disabled={!name.trim()}
          onClick={() => {
            if (!name.trim()) return;
            setStarting(true);
            dispatch({ type: "START", name: name.trim(), icon, budget, startYear: Math.max(1970, Math.min(2100, Number(startYear) || 1970)) });
            window.setTimeout(() => onStart(), 850);
          }}
        >
          Fundar Estúdio
        </button>
        {starting && <LoadingOverlay label="Fundando seu estúdio..." />}
      </div>
    </div>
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
      {(zone.icone || "") + " " + zone.nome} favorece {zone.fav.map((id) => genreById(id).nome).join(" e ")}.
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
  if (selected && role === "elenco" && st.picker.roleChoice) {
    return (
      <div className="card picker-detail">
        <button className="ghost" onClick={() => dispatch({ type: "PICKER_BACK" })}>← Voltar</button>
        <div className="picker-profile">
          <Avatar p={selected} size={70} />
          <div><h2 style={{ color: "var(--gold)" }}>{selected.nome}</h2><div style={{ color: "var(--sub)" }}>Escolha rapidamente a função no elenco.</div></div>
        </div>
        <div className="picker-role-list">
          <button className="picker-role-row" onClick={() => dispatch({ type: "CHOOSE_CAST_ROLE", role: "protagonista" })}><span>⭐</span><b>Protagonista</b><small>Principal destaque do filme</small></button>
          <button className="picker-role-row" onClick={() => dispatch({ type: "CHOOSE_CAST_ROLE", role: "coadjuvante" })}><span>🎭</span><b>Coadjuvante</b><small>Personagem de destaque secundário</small></button>
          <button className="picker-role-row" onClick={() => dispatch({ type: "CHOOSE_CAST_ROLE", role: "apoio" })}><span>🎬</span><b>Apoio</b><small>Participação de apoio</small></button>
        </div>
      </div>
    );
  }
  if (selected && role === "elenco" && !st.picker.roleChoice) {
    const base = contractCost(st, selected);
    const existing = st.contracts[selected.id];
    return (
      <div className="card picker-detail">
        <button className="ghost" onClick={() => dispatch({ type: "PICKER_BACK" })}>← Voltar</button>
        <div className="picker-profile">
          <Avatar p={selected} size={70} />
          <div><h2 style={{ color: "var(--gold)" }}>{selected.nome}</h2><div style={{ color: "var(--sub)" }}>{selected.idade} anos · Fama {selected.fama}</div></div>
        </div>
        <h3>📄 Contrato</h3>
        {existing?.remaining ? <div className="tierbox">Contrato de {existing.type} filmes já fechado · {existing.remaining} utilização(ões) restantes.</div> : null}
        <div className="picker-role-list">
          <button className="picker-role-row" onClick={() => dispatch({ type: "CHOOSE_CONTRACT", ctype: 1 })}><b>Contrato único</b><strong>{fmt(base)}</strong><small>1 filme · compromisso menor</small></button>
          <button className="picker-role-row" onClick={() => dispatch({ type: "CHOOSE_CONTRACT", ctype: 3 })}><b>Contrato de 3 filmes</b><strong>{fmt(base + 2e6)} / filme</strong><small>+US$ 2M por filme</small></button>
          <button className="picker-role-row" onClick={() => dispatch({ type: "CHOOSE_CONTRACT", ctype: 6 })}><b>Contrato de 6 filmes</b><strong>{fmt(base + 5e6)} / filme</strong><small>+US$ 5M por filme</small></button>
        </div>
      </div>
    );
  }
  if (selected) {
    const selectedGenre = st.picker.genre && st.picker.genre !== "todos" ? genreById(st.picker.genre) : null;
    return (
      <div className="card picker-detail">
        <button className="ghost" onClick={() => dispatch({ type: "PICKER_BACK" })}>← Voltar para a lista</button>
        <div className="picker-profile">
          <Avatar p={selected} size={70} />
          <div>
            <h2 style={{ color: "var(--gold)" }}>{selected.nome}</h2>
            <div style={{ color: "var(--sub)" }}>{label} · {selected.idade} anos · {selected.genero === "F" ? "Mulher" : "Homem"}</div>
            <div style={{ marginTop: 5 }}>⭐ Fama {selected.fama} · Cachê base {fmt(contractCost(st, selected))}</div>
          </div>
        </div>
        {selectedGenre && <div className="picker-score-highlight"><span>{selectedGenre.icone}</span><div><small>Especialidade em {selectedGenre.nome}</small><b>{selected.affin[selectedGenre.id] || 0}/100</b></div></div>}
        <div className="affin compact-affin">
          {G.slice().sort((a,b) => (selected.affin[b.id] || 0) - (selected.affin[a.id] || 0)).map((g) => (
            <div className="affinrow" key={g.id}><span>{g.icone} {g.nome}</span><div className="affinbg"><div className="affinfg" style={{ width: (selected.affin[g.id] || 0) + "%" }} /></div><b>{selected.affin[g.id] || 0}</b></div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button className="ghost" style={{ flex: 1 }} onClick={() => dispatch({ type: "PICKER_BACK" })}>Escolher outra pessoa</button>
          <button className="launch" style={{ flex: 1, margin: 0 }} onClick={() => dispatch({ type: "CHOOSE_CONTRACT", ctype: 1 })}>✓ Contratar por {fmt(contractCost(st, selected))}</button>
        </div>
      </div>
    );
  }

  const q = (st.picker.q || "").toLowerCase();
  const gtab = st.picker.gtab || "todos";
  const genre = st.picker.genre || "todos";

  let list: Person[] = (st.people[role] || []).filter((p) => p.status === "ativo");
  if (gtab !== "todos") list = list.filter((p) => p.genero === gtab);
  list = list.filter((p) => p.idade >= ageMin && p.idade <= ageMax);
  if (q) list = list.filter((p) => p.nome.toLowerCase().includes(q));

  const genreFocus = genre !== "todos";
  if (genreFocus) list = list.slice().sort((a,b) => (b.affin[genre] || 0) - (a.affin[genre] || 0) || b.fama - a.fama || a.nome.localeCompare(b.nome));
  else list = list.slice().sort((a,b) => b.fama - a.fama || a.nome.localeCompare(b.nome));

  const pageSize = 12;
  const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
  const page = Math.min(st.picker.page ?? 0, totalPages - 1);
  const visible = list.slice(page * pageSize, page * pageSize + pageSize);
  const focusGenre = genreFocus ? genreById(genre) : null;
  const topScore = list[0] && focusGenre ? (list[0].affin[genre] || 0) : null;

  const setAge = (field: "ageMin" | "ageMax", value: string, fallback: number) => dispatch({ type: "PICKER_FILTER", field, value: value || String(fallback) });

  return (
    <div className="card picker-screen">
      <div className="picker-header">
        <div><span className="section-kicker">EQUIPE DO FILME</span><h3>Escolher {label}</h3><p>{genreFocus ? `Especialistas em ${focusGenre?.nome}, do maior para o menor.` : "Use os filtros e escolha diretamente da lista."}</p></div>
        <button className="ghost" onClick={() => dispatch({ type: "CLOSE_PICKER" })}>✕ Fechar</button>
      </div>

      <div className="picker-toolbar">
        <div className="picker-gender-tabs">
          {["todos", "M", "F"].map((g) => <button key={g} className={gtab === g ? "on" : ""} onClick={() => dispatch({ type: "PICKER_GTAB", gtab: g })}>{role === "elenco" ? (g === "todos" ? "Todos" : g === "M" ? "Atores" : "Atrizes") : (g === "todos" ? "Todos" : g === "M" ? "Homens" : "Mulheres")}</button>)}
        </div>
        <input className="picker-search" type="text" placeholder="🔎 Buscar por nome..." value={st.picker.q || ""} onChange={(e) => dispatch({ type: "PICKER_Q", q: e.target.value })} />
      </div>

      <div className="picker-filters">
        <div><label>Idade mínima</label><input className="mobile-number-input" type="number" min={18} max={80} value={ageMinInput} onChange={(e) => { const v=e.target.value.replace(/\D/g,"").slice(0,2); setAgeMinInput(v); if(v) setAge("ageMin",v,18); }} onBlur={() => { const safe=Math.max(18,Math.min(80,Number(ageMinInput)||18)); setAgeMinInput(String(safe)); setAge("ageMin",String(safe),18); }} /></div>
        <div><label>Idade máxima</label><input className="mobile-number-input" type="number" min={18} max={80} value={ageMaxInput} onChange={(e) => { const v=e.target.value.replace(/\D/g,"").slice(0,2); setAgeMaxInput(v); if(v) setAge("ageMax",v,80); }} onBlur={() => { const safe=Math.max(18,Math.min(80,Number(ageMaxInput)||80)); setAgeMaxInput(String(safe)); setAge("ageMax",String(safe),80); }} /></div>
        <div className="picker-genre-filter"><label>Especialidade por gênero</label><select value={genre} onChange={e => dispatch({type:"PICKER_FILTER", field:"genre", value:e.target.value})}><option value="todos">Todos os gêneros</option>{G.slice().sort((a,b) => (st.genreTrends[b.id] || 0) - (st.genreTrends[a.id] || 0)).map(g => <option key={g.id} value={g.id}>{g.icone} {g.nome}</option>)}</select></div>
      </div>

      <div className="picker-resultbar">
        <span>{list.length} profissional(is) encontrado(s)</span>
        {focusGenre && <b>{focusGenre.icone} {focusGenre.nome}: líder atual {topScore}/100</b>}
        <small>{genreFocus ? "Ordenação: especialidade → fama" : "Ordenação: fama → nome"}</small>
      </div>

      <div className="person-grid">
        {visible.map((p, index) => {
          const busy = isPersonBusy(st, p.id);
          const affinity = genreFocus ? Number(p.affin[genre] || 0) : Math.round(Object.values(p.affin).reduce((a: number, v: unknown) => a + Number(v), 0) / Math.max(1, Object.values(p.affin).length));
          return <div key={p.id} className={"person-card" + (busy ? " locked" : "")} onClick={busy ? undefined : () => dispatch({ type: "PICKER_SELECT", id: p.id })}>
            <span className="person-rank">{page * pageSize + index + 1}</span>
            <div className="person-avatar-wrap"><Avatar p={p} size={46} /><span className="person-status-dot" /></div>
            <div className="person-main"><div className="person-headline"><div className="pn">{p.nome}</div><span className="person-role-pill">{role === "elenco" ? (p.genero === "F" ? "Atriz" : "Ator") : role === "diretores" ? "Diretor" : "Roteirista"}</span></div><div className="pi">{p.idade} anos · ⭐ {p.fama} · {busy ? "🎥 Filmando" : "✓ Disponível"}</div></div>
            <div className="person-focus"><small>{genreFocus ? "GÊNERO" : "MÉDIA"}</small><b>{affinity}</b></div>
            <div className="person-cost"><small>CACHÊ</small><b>{fmt(contractCost(st, p))}</b></div>
          </div>;
        })}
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
  return (
    <>
      <div className="card result">
        <h2>
          {r.titulo} — {r.genre} {isStream ? "📺" : ""}
        </h2>
        <div className="bignum">{fmt(r.lifetimeGross)}</div>
        {!isStream && <WeekBars weeks={r.grossWeeks} />}
        <div className="phases">
          {r.phases.map((p, i) => (
            <div key={i} className="phase">
              <b>{fmt(p.v)}</b>
              <span>{p.n}</span>
            </div>
          ))}
        </div>
        <p>
          Resultado financeiro:{" "}
          <b className={"profit " + (r.profit >= 0 ? "pos" : "neg")}>{(r.profit >= 0 ? "+" : "") + fmt(r.profit)}</b>{" "}
          <span className={"tag " + r.status}>{r.status === "hit" ? "SUCESSO" : r.status === "flop" ? "FRACASSO" : "MEDIANO"}</span>
        </p>
        <button className="launch" onClick={() => dispatch({ type: "NEXT_RESULT" })}>
          Continuar
        </button>
      </div>
      <AchievementsBox achievements={st.achievements} />
      <HistoryTable history={st.history} />
    </>
  );
}

export function FranchiseScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const [catalogPage, setCatalogPage] = useState(0);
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

export function GoldenTomatoesScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const [tab, setTab] = useState<"all" | "mine">(st.listSearchContext?.tomatoesTab || "all");
  const [q, setQ] = useState(st.listSearchContext?.tomatoesQuery || "");
  const saveListContext = (patch: Record<string, unknown>) => dispatch({ type: "SET_LIST_CONTEXT", ...patch });
  let all = allRatedFilms(st).filter((f) => f.critics != null && f.releaseYear != null && f.releaseWeek != null && weeksUntilRelease(st, f.releaseYear, f.releaseWeek) <= 2);
  if (tab === "mine") all = all.filter((f) => f.isPlayer);
  if (q.trim()) {
    const ql = q.toLowerCase();
    all = all.filter((f) => f.title.toLowerCase().includes(ql) || f.studioNome.toLowerCase().includes(ql));
  }
  all = all.slice().sort((a, b) => (b.critics || 0) - (a.critics || 0));
  return (
    <div className="card">
      <h2>🍅 {CRITICS_NAME}</h2>
      <p style={{ color: "var(--sub)", fontSize: ".8rem" }}>
        Notas de crítica e público do mercado. Clique em qualquer ficha para ver o filme completo.
      </p>
      <div className="tabs">
        <button className={tab === "all" ? "on" : ""} onClick={() => { setTab("all"); saveListContext({ tomatoesTab: "all" }); }}>
          🌎 Todos os Estúdios
        </button>
        <button className={tab === "mine" ? "on" : ""} onClick={() => { setTab("mine"); saveListContext({ tomatoesTab: "mine" }); }}>
          🎬 {st.studio}
        </button>
      </div>
      <input className="search-row" type="text" placeholder="Buscar filme ou estúdio..." value={q} onChange={(e) => { setQ(e.target.value); saveListContext({ tomatoesQuery: e.target.value }); }} />
      {all.slice(0, 80).map((f) => (
        <div key={f.id} className="rt-card clickable" onClick={() => dispatch({ type: "VIEW_FILM", id: f.id })}>
          <div className="rt-poster">{f.title}</div>
          <div>
            <b>{f.title}</b>
            <div style={{ color: "var(--sub)", fontSize: ".68rem", marginTop: 4 }}>
              {f.isPlayer ? "🎬 " : "🏢 "}
              {f.studioNome} · {f.franchise}
            </div>
            <div style={{ marginTop: 7 }}>
              <span className="score-pill">
                {CROWD_NAME} {f.cinemaScore || cinemaLetter(f.audience || 0)}
              </span>
            </div>
          </div>
          <div className="rt-score">
            <b>{Math.round(f.critics || 0)}%</b>
            <small>CRÍTICO</small>
            <b style={{ display: "block", color: "var(--gold)", marginTop: 3 }}>{Math.round(f.audience || 0)}%</b>
            <small>PÚBLICO</small>
          </div>
        </div>
      ))}
    </div>
  );
}

export function CrowdGradeScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const [q, setQ] = useState(st.listSearchContext?.crowdQuery || "");
  let all = allRatedFilms(st).filter((f) => f.audience != null && f.releaseYear != null && f.releaseWeek != null && weeksUntilRelease(st, f.releaseYear, f.releaseWeek) < 0);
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
  const groups = new Map<number, typeof all>();
  all.forEach((f) => {
    const y = Number(f.releaseYear || f.ano || 0);
    if (!groups.has(y)) groups.set(y, []);
    groups.get(y)!.push(f);
  });
  return (
    <div className="card cinema-trend-page">
      <div className="cinema-trend-head">
        <div>
          <div className="cinema-trend-kicker">AUDIENCE EXIT POLL</div>
          <h2>🎫 {CROWD_NAME}</h2>
          <p>Resultados de público agrupados por ano, em uma apresentação inspirada nas páginas de CinemaScore — mantendo o visual premium do jogo.</p>
        </div>
        <div className="cinema-trend-mark">CT</div>
      </div>
      <input className="search-row" type="text" placeholder="Pesquisar um filme ou estúdio..." value={q} onChange={(e) => { setQ(e.target.value); dispatch({ type: "SET_LIST_CONTEXT", crowdQuery: e.target.value }); }} />
      {Array.from(groups.entries()).map(([year, films]) => (
        <section className="cinema-year" key={year}>
          <div className="cinema-year-head"><span>{year}</span><small>{films.length} {films.length === 1 ? "filme" : "filmes"}</small></div>
          <div className="cinema-release-list">
            {films.map((f) => {
              const grade = f.cinemaScore || cinemaLetter(f.audience || 0);
              const score = Math.round(f.audience || 0);
              return (
                <button key={f.id} className="cinema-score-row" onClick={() => dispatch({ type: "VIEW_FILM", id: f.id })}>
                  <span className="cinema-score-title">
                    <b>{f.title}</b>
                    <small>{f.studioNome} · {f.genre}</small>
                  </span>
                  <span className="cinema-score-date">{gameDateLabel(f.releaseYear, f.releaseWeek)}</span>
                  <span className="cinema-score-grade">{grade}</span>
                  <span className="cinema-score-pct">{score}%</span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
      {!groups.size && <p style={{ color: "var(--sub)" }}>Nenhum filme com nota de público disponível.</p>}
    </div>
  );
}

export function NowPlayingScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const tab = st.nowPlayingTab || "cartaz";
  const playerCinema = st.activeReleases.filter((r) => r.stage === "cinema");
  const playerRereleases = (st.history || []).filter((f) => !!f.rereleaseActive);
  const marketCinema = st.marketFilms.filter((f) => f.stage === "cinema");
  const playerUpcoming = st.scheduledReleases;
  const rereleaseUpcoming = (st.history || []).filter((f) => !!f.pendingRerelease);
  const marketUpcoming = st.marketFilms.filter((f) => f.stage === "upcoming");
  const upcomingItems = [
    ...playerUpcoming.map((p) => ({ kind: "player" as const, item: p, year: p.releaseYear, week: p.releaseWeek })),
    ...rereleaseUpcoming.map((f) => ({ kind: "rerelease" as const, item: f, year: f.pendingRerelease!.year, week: f.pendingRerelease!.week })),
    ...marketUpcoming.map((f) => ({ kind: "market" as const, item: f, year: f.releaseYear, week: f.releaseWeek })),
  ].sort((a,b) => (a.year - b.year) || (a.week - b.week));
  return (
    <div className="card">
      <h2>🎟️ Cinemas</h2>
      <p style={{ color: "var(--sub)", fontSize: ".8rem" }}>
        O que está em cartaz agora no mercado — e o que chega nas próximas semanas.
      </p>
      <div className="tabs">
        <button className={tab === "cartaz" ? "on" : ""} onClick={() => dispatch({ type: "SET_NOWPLAYING_TAB", tab: "cartaz" })}>
          Em cartaz
        </button>
        <button className={tab === "proximos" ? "on" : ""} onClick={() => dispatch({ type: "SET_NOWPLAYING_TAB", tab: "proximos" })}>
          Próximos lançamentos
        </button>
      </div>
      {tab === "cartaz" ? (
        <div className="now-grid">
          {playerCinema.map((r) => (
            <div key={r.id} className="now-card" onClick={() => dispatch({ type: "VIEW_FILM", id: r.id })}>
              <b style={{ color: "var(--gold)" }}>{r.titulo}</b>
              <div className="now-meta">
                👑 {st.studio} · {r.genreNome} · {stageLabel(r)}
              </div>
              <div className="now-gross">Global {fmt(r.theatrical)}</div>
            </div>
          ))}
          {playerRereleases.map((f) => {
            const rr = f.rereleaseActive!;
            return (
              <div key={"rerelease-now-" + f.id} className="now-card rerelease-now-card" onClick={() => dispatch({ type: "VIEW_FILM", id: f.id })}>
                <div className="now-badge-row">
                  <b style={{ color: "var(--gold)" }}>{f.titulo}</b>
                  <span className="tag rerelease-tag">RELANÇAMENTO</span>
                </div>
                <div className="now-meta">👑 {f.studioNome || st.studio} · {f.genre} · {rr.currentWeekend}º fim de semana/{rr.weekends}</div>
                <div className="now-gross">Global do relançamento {fmt(rr.global)}</div>
              </div>
            );
          })}
          {marketCinema.map((f) => (
            <div key={f.id} className="now-card" onClick={() => dispatch({ type: "VIEW_FILM", id: f.id })}>
              <b>{f.titulo}</b>
              <div className="now-meta">
                {f.studioNome} · {f.genre} · {f.weeklyUS.length}º fim de semana/{f.cinemaWeeksTotal}
              </div>
              {f.franchise !== "Sem franquia" && <div className="franchise-ribbon">FRANQUIA · {f.franchise}</div>}
              <div className="now-gross">Global {fmt(f.theatrical)}</div>
              {weeksUntilRelease(st, f.releaseYear, f.releaseWeek) < 0 && <div className="now-meta">
                {CRITICS_NAME} {f.critics}% · {CROWD_NAME} {f.cinemaScore}
              </div>}
            </div>
          ))}
          {!playerCinema.length && !playerRereleases.length && !marketCinema.length && <p style={{ color: "var(--sub)" }}>Nenhum filme em cartaz.</p>}
        </div>
      ) : (
        <div className="now-grid">
          {upcomingItems.map(({ kind, item, year, week }) => {
            const w = weeksUntilRelease(st, year, week);
            const title = kind === "player" ? filmTitle(item as any) : kind === "rerelease" ? filmTitle(item as any) : (item as any).titulo;
            const studio = kind === "player" ? st.studio : ((item as any).studioNome || st.studio);
            const genre = kind === "player" ? genreById((item as any).genre).nome : genreById((item as any).genreId || (item as any).genre).nome;
            const label = w === 1 ? "Próxima semana" : w <= 0 ? "Esta semana" : `${w} semanas`;
            return (
              <div key={`${kind}-${(item as any).id}`} className="now-card" onClick={() => dispatch({ type: "VIEW_FILM", id: (item as any).id })}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                  <b style={{ color: kind === "player" || kind === "rerelease" ? "var(--gold)" : undefined }}>{title}</b>
                  {kind === "rerelease" && <span className="tag" style={{ background: "rgba(180,135,55,.18)", color: "var(--gold)" }}>RELANÇAMENTO</span>}
                </div>
                <div className="now-meta">{kind === "player" ? "👑 " : ""}{studio} · {genre}</div>
                <div className="weeks-left">{gameDateLabel(year, week)} · <b>{label}</b>{kind === "rerelease" ? ` · ${(item as any).pendingRerelease!.weekends} fim de semana(s)` : ""}</div>
              </div>
            );
          })}
          {!upcomingItems.length && <p style={{ color: "var(--sub)" }}>Nenhum lançamento próximo.</p>}
        </div>
      )}
    </div>
  );
}

export function StudiosScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const tab = st.studioTab || "gigante";
  const list = STUDIOS.filter((s) => s.tier === tab);
  const [bidVals, setBidVals] = useState<Record<string, string>>({});
  const auctionList = st.auctions || [];
  return (
    <>
      <div className="card">
        <h3>🏢 Estúdios de Hollywood</h3>
        <div className="tabs">
          <button className={tab === "gigante" ? "on" : ""} onClick={() => dispatch({ type: "SET_STUDIO_TAB", tab: "gigante" })}>
            Gigantes
          </button>
          <button className={tab === "medio" ? "on" : ""} onClick={() => dispatch({ type: "SET_STUDIO_TAB", tab: "medio" })}>
            Médios
          </button>
          <button className={tab === "indie" ? "on" : ""} onClick={() => dispatch({ type: "SET_STUDIO_TAB", tab: "indie" })}>
            Independentes
          </button>
          <button className={tab === "leiloes" ? "on" : ""} onClick={() => dispatch({ type: "SET_STUDIO_TAB", tab: "leiloes" })}>
            🎟️ Leilões de filmes prontos
          </button>
        </div>
      </div>
      {tab === "leiloes" && (
        <div className="card">
          <h3>🎟️ Leilão de filmes prontos</h3>
          <p style={{ color: "var(--sub)", fontSize: ".78rem" }}>Estúdios independentes colocam filmes finalizados à venda para distribuição. Dê seu lance ou aguarde o fechamento do leilão.</p>
          {auctionList.length === 0 && <p style={{ color: "var(--sub)" }}>Nenhum filme em leilão nesta semana. Novas oportunidades entram ao longo do calendário.</p>}
          {auctionList.map((a) => (
            <div key={a.id} className="auction-card">
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <div><b style={{ color: "var(--gold)" }}>{a.titulo}</b><div style={{ color: "var(--sub)", fontSize: ".7rem", marginTop: 4 }}>{a.studioNome} · {genreById(a.genreId).nome} · {a.rating || "PG-13"} · {a.duration || "110"} min</div></div>
                <div style={{ textAlign: "right" }}><b>{fmt(a.bid)}</b><div style={{ color: "var(--sub)", fontSize: ".68rem" }}>{a.weeksLeft} semana(s)</div></div>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                <input type="number" min={a.bid + 500000} step={500000} placeholder="Seu lance" value={bidVals[a.id] || ""} onChange={(e) => setBidVals({ ...bidVals, [a.id]: e.target.value })} style={{ flex: "1 1 180px" }} />
                <button className="ghost" onClick={() => dispatch({ type: "BID_AUCTION", id: a.id, val: Math.round(+bidVals[a.id] || 0) })}>Dar lance</button>
                <button className="launch" style={{ margin: 0, flex: "1 1 180px" }} onClick={() => dispatch({ type: "BUY_AUCTION", id: a.id, val: Math.round(+bidVals[a.id] || a.bid) })}>Comprar agora</button>
              </div>
            </div>
          ))}
        </div>
      )}
      {tab !== "leiloes" && <div className="card clickable" onClick={() => dispatch({ type: "VIEW_STUDIO", name: st.studio })}>
        <div className="studio-head">
          <div className="studio-logo">{st.icon}</div>
          <div>
            <b style={{ color: "var(--gold)" }}>{st.studio}</b>
            <div style={{ color: "var(--sub)", fontSize: ".72rem" }}>Clique para abrir o catálogo</div>
          </div>
        </div>
      </div>}
      {tab !== "leiloes" && list.map((s) => {
        const auctions = st.auctions.filter((a) => a.studioNome === s.nome);
        return (
          <div key={s.nome} className="card" style={{ marginBottom: 10 }}>
            <div className="clickable" style={{ display: "flex", alignItems: "center", gap: 10 }} onClick={() => dispatch({ type: "VIEW_STUDIO", name: s.nome })}>
              <span style={{ fontSize: "1.6rem" }}>{s.icone}</span>
              <div>
                <b style={{ color: "var(--gold)" }}>{s.nome}</b>
                <div style={{ color: "var(--sub)", fontSize: ".76rem" }}>
                  Especialidade: {s.especialidade.map((id) => genreById(id).nome).join(", ")}
                </div>
              </div>
            </div>
            {auctions.map((a) => (
              <div key={a.id} className="tierbox" style={{ marginTop: 10 }}>
                🎬 <b>{a.titulo}</b> ({genreById(a.genreId).nome}) — lance {fmt(a.bid)} · {a.weeksLeft} sem.
                <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                  <input
                    type="number"
                    min={a.bid + 500000}
                    step={500000}
                    placeholder="Seu lance"
                    style={{ flex: 1 }}
                    value={bidVals[a.id] || ""}
                    onChange={(e) => setBidVals({ ...bidVals, [a.id]: e.target.value })}
                  />
                  <button className="ghost" onClick={() => dispatch({ type: "BID_AUCTION", id: a.id, val: Math.round(+bidVals[a.id] || 0) })}>
                    Dar Lance
                  </button>
                </div>
              </div>
            ))}
          </div>
        );
      })}
    </>
  );
}

export function ChartsScreen({ st, dispatch }: { st: GameState; dispatch: Dispatch<GameAction> }) {
  const tab = st.chartsTab || "streaming";
  const arr = tab === "streaming" ? st.streamCharts : st.vodCharts;
  return (
    <div className="card">
      <h3>📊 Paradas de Mercado</h3>
      <div className="tabs">
        <button className={tab === "streaming" ? "on" : ""} onClick={() => dispatch({ type: "SET_CHARTS_TAB", tab: "streaming" })}>
          📺 Streaming
        </button>
        <button className={tab === "vod" ? "on" : ""} onClick={() => dispatch({ type: "SET_CHARTS_TAB", tab: "vod" })}>
          💳 VOD
        </button>
      </div>
      <div className="scrolltable">
        <table>
          <tbody>
            <tr>
              <th>#</th>
              <th>Título</th>
              <th>Plataforma</th>
              <th>Semanas</th>
            </tr>
            {arr.map((e, i) => (
              <tr key={i}>
                <td>{i + 1}º</td>
                <td>{(e.isPlayer ? "👑 " : "") + e.titulo}</td>
                <td>
                  <span className="chip">{e.plataforma}</span>
                </td>
                <td>{e.semanas} sem.</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {tab === "streaming" && (
        <div className="grid" style={{ marginTop: 14 }}>
          {PLATFORMS.map((pl) => (
            <div key={pl.nome} className="opt" style={{ textAlign: "left" }} onClick={() => dispatch({ type: "VIEW_PLATFORM", name: pl.nome })}>
              <b style={{ color: "var(--gold)" }}>{pl.nome}</b>
              <br />
              <small>{pl.subs}M assinantes</small>
            </div>
          ))}
        </div>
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
  const eligible = st.history.map((f, idx) => ({ f, idx })).filter(({ f }) => {
    if (!f.tier || f.tier === "streaming" || f.pendingRerelease || f.rereleaseActive) return false;
    if (!f.lastRereleaseYear) return true;
    return weeksBetween(f.lastRereleaseYear, f.lastRereleaseWeek || 1, st.ano, st.week) >= 156;
  });
  const opts = futureReleaseOptions(st).filter(o => o.year >= st.ano + 0);
  const [choice, setChoice] = useState<Record<string,string>>({});
  const [weeks, setWeeks] = useState<Record<string,number>>({});
  if (!eligible.length) return <div className="card"><h3>🔁 Relançamento</h3><p style={{color:"var(--sub)"}}>Nenhum filme elegível no catálogo ainda.</p></div>;
  return <div className="card">
    <h3>🔁 Relançar um Filme do Catálogo</h3>
    <p style={{color:"var(--sub)",fontSize:".8rem"}}>Filmes com relançamento recente ficam ocultos até completar 3 anos. Quando chegar a hora, você receberá uma notificação no sistema e o filme voltará a aparecer aqui.</p>
    {eligible.slice().reverse().map(({f,idx}) => {
      const available = opts;
      const key=f.id, sel=choice[key] || (available[0] ? available[0].year+"-"+available[0].week : ""), w=weeks[key] || 1;
      return <div key={key} className="picked" style={{display:"block"}}>
        <b>{f.titulo}</b> — {f.genre} · {f.rereleases||0} relançamento(s) {f.pendingRerelease ? `· agendado para ${f.pendingRerelease.year}` : ""}
        <div className="grid" style={{marginTop:8}}>
          <div><label>Data</label><select value={sel} onChange={e=>setChoice({...choice,[key]:e.target.value})}>{available.map(o=><option key={o.year+"-"+o.week} value={o.year+"-"+o.week}>{o.label}</option>)}</select></div>
          <div><label>Fins de semana</label><select value={w} onChange={e=>setWeeks({...weeks,[key]:Number(e.target.value)})}><option value={1}>1 · US$ 4M</option><option value={2}>2 · US$ 8M</option><option value={3}>3 · US$ 16M</option></select></div>
        </div>
        <button className="ghost" style={{marginTop:8}} disabled={!!f.pendingRerelease} onClick={() => { const [year,week]=sel.split("-").map(Number); dispatch({type:"RERELEASE",idx,year,week,weekends:w}); }}>{f.pendingRerelease ? "Relançamento agendado" : "Agendar relançamento"}</button>
        {(f.rereleaseHistory||[]).length>0 && <div className="now-meta" style={{marginTop:8}}>
          <b>Histórico de relançamentos:</b> {(f.rereleaseHistory||[]).map((r,i)=><div key={i} style={{marginTop:5}}>
            <div>{r.year} · {r.weekends} fim de semana(s) · EUA {fmt(r.us)} · mundo {fmt(r.global)}</div>
            {(Array.isArray(r.weeklyGlobal) ? r.weeklyGlobal : []).map((g:number,j:number)=><div key={j} style={{paddingLeft:14,color:"var(--sub)"}}>↳ {j+1}º fim de semana: EUA {fmt(r.weeklyUS?.[j]||0)} · mundo {fmt(g)}</div>)}
          </div>)}
          <div>Original: EUA {fmt(f.originalTheatricalUS||f.theatricalUS||0)} · Mundo {fmt(f.originalTheatricalGlobal||f.theatricalGlobal||0)}</div>
          <div><b>Total com relançamentos:</b> EUA {fmt(f.theatricalUS||0)} · Mundo {fmt(f.theatricalGlobal||f.theatrical||0)}</div>
        </div>}
      </div>;
    })}
  </div>;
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
    <div className="card award">
      <div className="award-hero-head">
        <div>
          <h2>🏆 Temporada de Premiações</h2>
          <p style={{ color: "var(--sub)", fontSize: ".8rem", marginBottom: 0 }}>
            Histórico completo das cerimônias, indicações, vitórias e recordes por estúdio.
          </p>
        </div>
        {seasons.length > 0 && (
          <div className="award-season-select">
            <label>Temporada</label>
            <select value={latest?.year || seasons[0].year} onChange={(e) => { setSeasonYear(Number(e.target.value)); setCategoryPage(1); }}>
              {seasons.map((season) => <option key={season.year} value={season.year}>Ano {season.year}</option>)}
            </select>
          </div>
        )}
      </div>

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
  type Ranking = "year" | "weeklyUS" | "weeklyGlobal" | "openingUS" | "openingGlobal" | "usAllTime" | "intlAllTime" | "globalAllTime" | "previewUS" | "studioGlobal" | "studioUS" | "franchiseGlobal" | "franchiseUS" | "billionStudios";
  type SortKey = "title" | "year" | "studio" | "opening" | "total" | "mult" | "preview" | "us" | "intl" | "global" | "weekly" | "studioGross" | "franchiseGross" | "billionCount";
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
    setSortKey(next === "openingUS" ? "opening" : next === "openingGlobal" ? "opening" : next === "previewUS" ? "preview" : next === "usAllTime" ? "us" : next === "intlAllTime" ? "intl" : next === "globalAllTime" ? "global" : next === "weeklyUS" || next === "weeklyGlobal" ? "weekly" : next === "studioGlobal" || next === "studioUS" ? "studioGross" : next === "franchiseGlobal" || next === "franchiseUS" ? "franchiseGross" : next === "billionStudios" ? "billionCount" : "global");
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

  const SortHead = ({ label, sort }: { label: string; sort: SortKey }) => (
    <button className="bo-sort" onClick={() => toggleSort(sort)}>{label} {sortKey === sort && ranking !== "year" ? (sortDir === "asc" ? "↑" : "↓") : "↕"}</button>
  );

  return (
    <div className="card bo-global-screen">
      <h2>🌍 Box Office Global</h2>
      <div className="opts bo-main-options" style={{ marginTop: 10 }}>
        <Opt sel={ranking === "year"} onClick={() => setRank("year")}>Box Office Global</Opt>
        <Opt sel={ranking === "weeklyUS"} onClick={() => setRank("weeklyUS")}>Bilheteria da semana — EUA</Opt>
        <Opt sel={ranking === "weeklyGlobal"} onClick={() => setRank("weeklyGlobal")}>Bilheteria da semana — Global</Opt>
        <Opt sel={ranking === "openingUS"} onClick={() => setRank("openingUS")}>Maiores estreias nos EUA</Opt>
        <Opt sel={ranking === "openingGlobal"} onClick={() => setRank("openingGlobal")}>Maiores estreias globais</Opt>
        <Opt sel={ranking === "usAllTime"} onClick={() => setRank("usAllTime")}>Maiores bilheterias da História — EUA</Opt>
        <Opt sel={ranking === "intlAllTime"} onClick={() => setRank("intlAllTime")}>Maiores bilheterias da História — Internacional</Opt>
        <Opt sel={ranking === "globalAllTime"} onClick={() => setRank("globalAllTime")}>Maiores bilheterias da História — Global</Opt>
        <Opt sel={ranking === "studioGlobal"} onClick={() => setRank("studioGlobal")}>🏢 Top estúdios — Global</Opt>
        <Opt sel={ranking === "studioUS"} onClick={() => setRank("studioUS")}>🇺🇸 Top estúdios — EUA</Opt>
        <Opt sel={ranking === "franchiseGlobal"} onClick={() => setRank("franchiseGlobal")}>🎬 Top franquias — Global</Opt>
        <Opt sel={ranking === "franchiseUS"} onClick={() => setRank("franchiseUS")}>🇺🇸 Top franquias — EUA</Opt>
        <Opt sel={ranking === "billionStudios"} onClick={() => setRank("billionStudios")}>💰 Estúdios com filmes bilionários</Opt>
        <Opt sel={ranking === "previewUS"} onClick={() => setRank("previewUS")}>Maiores pré-estreias nos EUA</Opt>
      </div>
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
      <div ref={boxOfficeTableRef} className="scrolltable bo-table-wrap" style={{ marginTop: 14 }}><table className="bo-table"><thead><tr>
        <th>#</th>
        {(ranking === "studioGlobal" || ranking === "studioUS") ? <><th><SortHead label="Estúdio" sort="studio" /></th><th><SortHead label={ranking === "studioUS" ? "Bilheteria EUA" : "Bilheteria Global"} sort="studioGross" /></th><th>Filmes</th><th>Média por filme</th></> : (ranking === "franchiseGlobal" || ranking === "franchiseUS") ? <><th><SortHead label="Franquia" sort="title" /></th><th>Filmes</th><th><SortHead label={ranking === "franchiseUS" ? "Bilheteria EUA" : "Bilheteria Global"} sort="franchiseGross" /></th><th>Média global</th><th>Maior filme</th></> : ranking === "billionStudios" ? <><th><SortHead label="Estúdio" sort="studio" /></th><th><SortHead label="Filmes US$ 1B+" sort="billionCount" /></th><th>Filmes US$ 2B+</th><th>Bilheteria dos US$ 1B+</th><th>Filmes</th></> : <><th><SortHead label="Título" sort="title" /></th><th><SortHead label="Ano" sort="year" /></th><th><SortHead label="Estúdio" sort="studio" /></th></>}
        {(ranking === "weeklyUS" || ranking === "weeklyGlobal") && <><th>Fim de semana</th><th><SortHead label={ranking === "weeklyGlobal" ? "Arrecadação da semana Global" : "Arrecadação da semana EUA"} sort="weekly" /></th><th>Queda vs. semana passada</th><th><SortHead label={ranking === "weeklyGlobal" ? "Total Global" : "Total EUA"} sort={ranking === "weeklyGlobal" ? "global" : "us"} /></th></>}
        {ranking === "openingUS" && <><th><SortHead label="Estreia EUA" sort="opening" /></th><th><SortHead label="Total EUA" sort="total" /></th><th><SortHead label="Multiplicador" sort="mult" /></th></>}
        {ranking === "openingGlobal" && <><th><SortHead label="Estreia Global" sort="opening" /></th><th><SortHead label="Total Global" sort="total" /></th><th><SortHead label="Multiplicador" sort="mult" /></th></>}
        {ranking === "usAllTime" && <th><SortHead label="Bilheteria EUA" sort="us" /></th>}
        {ranking === "intlAllTime" && <th><SortHead label="Bilheteria Internacional" sort="intl" /></th>}
        {ranking === "globalAllTime" && <th><SortHead label="Bilheteria Global" sort="global" /></th>}
        {ranking === "previewUS" && <th><SortHead label="Pré-estreia EUA" sort="preview" /></th>}
        {ranking === "year" && <><th>EUA</th><th>Internacional</th><th>Global</th><th>Prév. EUA</th></>}
      </tr></thead><tbody>
        {rows.map((r: any, i) => {
          const m = metrics(r, ranking === "weeklyUS" || ranking === "weeklyGlobal");
          return <tr key={r.id}>
            <td>{(safePage - 1) * pageSize + i + 1}</td>
            {(ranking === "studioGlobal" || ranking === "studioUS") ? <><td><span className="franchise-link" onClick={() => dispatch({ type: "VIEW_STUDIO", name: r.studioNome || "—" })}>🏢 {r.studioNome || "—"}</span></td><td>{fmt(ranking === "studioUS" ? (r.studioGrossUS || 0) : (r.studioGrossGlobal || 0))}</td><td>{r.studioFilms || 0}</td><td>{fmt(r.studioFilms ? (ranking === "studioUS" ? (r.studioGrossUS || 0) : (r.studioGrossGlobal || 0)) / r.studioFilms : 0)}</td></> : (ranking === "franchiseGlobal" || ranking === "franchiseUS") ? <><td><span className="franchise-link" onClick={() => r.franchiseBiggestId && dispatch({ type: "VIEW_FRANCHISE", name: r.franchise })}>🎬 {r.franchise}</span></td><td>{r.franchiseFilms || 0}</td><td>{fmt(ranking === "franchiseUS" ? (r.franchiseGrossUS || 0) : (r.franchiseGrossGlobal || 0))}</td><td>{fmt(r.franchiseAverage || 0)}</td><td><span className="franchise-link" onClick={() => r.franchiseBiggestId && dispatch({ type: "VIEW_FILM", id: r.franchiseBiggestId })}>{r.franchiseBiggestFilm || "—"}</span><small className="bo-biggest-gross">{fmt(r.franchiseBiggestGlobal || 0)} no mundo</small></td></> : ranking === "billionStudios" ? <><td><span className="franchise-link" onClick={() => dispatch({ type: "VIEW_STUDIO", name: r.studioNome || "—" })}>🏢 {r.studioNome || "—"}</span></td><td><b>{r.billion1Count || 0}</b></td><td>{r.billion2Count || 0}</td><td>{fmt(r.billion1Gross || 0)}</td><td><div className="bo-billion-films">{(r.billion1Films || []).map((name: string) => <div key={name}>• {name}</div>)}</div></td></> : <><td>
              <span className="franchise-link" onClick={() => dispatch({ type: "VIEW_FILM", id: r.id })}>{(r.isPlayer ? "👑 " : "") + (r.titulo || r.title)}</span>
            </td>
            <td>{r.releaseYear || r.ano}</td>
            <td><span className="franchise-link" onClick={() => dispatch({ type: "VIEW_STUDIO", name: r.studioNome || "—" })}>{r.studioNome || "—"}</span></td></>}
            {(ranking === "weeklyUS" || ranking === "weeklyGlobal") && <><td><b>{m.isRerelease ? `🔁 Relançamento · ${m.weekendNumber}º fim de semana` : `${m.weekendNumber}º fim de semana`}</b></td><td>{fmt(ranking === "weeklyGlobal" ? m.weeklyGlobal : m.weeklyUS)}</td><td>{(ranking === "weeklyGlobal" ? m.weeklyDropGlobal : m.weeklyDrop) == null ? "—" : ((ranking === "weeklyGlobal" ? m.weeklyDropGlobal : m.weeklyDrop)! > 0 ? "+" : "") + (ranking === "weeklyGlobal" ? m.weeklyDropGlobal : m.weeklyDrop)!.toFixed(1) + "%"}</td><td>{fmt(ranking === "weeklyGlobal" ? m.global : m.us)}</td></>}
            {ranking === "openingUS" && <><td>{fmt(m.openingUS)}</td><td>{fmt(m.us)}</td><td>{m.openingUS ? (m.us / m.openingUS).toFixed(2) + "x" : "—"}</td></>}
            {ranking === "openingGlobal" && <><td>{fmt(m.openingGlobal)}</td><td>{fmt(m.global)}</td><td>{m.openingGlobal ? (m.global / m.openingGlobal).toFixed(2) + "x" : "—"}</td></>}
            {ranking === "usAllTime" && <td>{fmt(m.us)}</td>}
            {ranking === "intlAllTime" && <td>{fmt(m.intl)}</td>}
            {ranking === "globalAllTime" && <td>{fmt(m.global)}</td>}
            {ranking === "previewUS" && <td>{fmt(m.previewUS)}</td>}
            {ranking === "year" && <><td>{fmt(m.us)}</td><td>{fmt(m.intl)}</td><td>{fmt(m.global)}</td><td>{fmt(m.previewUS)}</td></>}
          </tr>;
        })}
        {!rows.length && <tr><td colSpan={(ranking === "studioGlobal" || ranking === "studioUS") ? 5 : ((ranking === "franchiseGlobal" || ranking === "franchiseUS") ? 6 : (ranking === "billionStudios" ? 6 : (ranking === "year" ? 8 : 7)))}>Ainda não há dados suficientes para este ranking.</td></tr>}
      </tbody></table></div>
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
