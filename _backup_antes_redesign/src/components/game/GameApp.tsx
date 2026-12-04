import { useEffect, useReducer, useRef, useState, type Dispatch } from "react";
import { reducer } from "@/game/reducer";
import { loadSave, persistSave } from "@/game/save";
import { clearLocalDbSave, loadLocalDbSave, persistLocalDb } from "@/game/localDb";
import type { GameState } from "@/game/types";
import { loadUISettings, saveUISettings, type UISettings } from "@/game/ui";
import { installDocumentTranslator } from "@/game/domI18n";
import { FilmDetailScreen, PersonFilmographyScreen } from "./FilmDetail";
import { MovieScreen } from "./Produce";
import {
  AboutScreen,
  AwardsScreen,
  BoxOfficeGlobalScreen,
  BoxOfficeModal,
  CalendarModal,
  ChartsScreen,
  CrowdGradeScreen,
  EndScreen,
  ExitScreen,
  FranchiseScreen,
  GoldenTomatoesScreen,
  MainMenu,
  NavTabs,
  NewsBar,
  NewsFlash,
  NowPlayingScreen,
  PickerScreen,
  PlatformDetailScreen,
  RereleaseScreen,
  ResultScreen,
  StartScreen,
  SettingsScreen,
  StudioDetailScreen,
  StudiosScreen,
  TopBar,
  WeekControls,
} from "./Screens";
import { ConfirmModal, Toasts } from "./bits";

export function GameApp() {
  const [screen, setScreen] = useState<"menu" | "new" | "about" | "exit" | "settings" | "game">("menu");
  const [uiSettings, setUiSettings] = useState<UISettings>(() => loadUISettings());
  const [state, dispatch] = useReducer(reducer, null, loadSave);
  const [advancing, setAdvancing] = useState(0);
  const gameDispatch: Dispatch<any> = (action) => {
    if (action?.type === "ADV_WEEK") {
      const n = Number(action.n || 1);
      setAdvancing(n);
      window.setTimeout(() => { dispatch(action); setAdvancing(0); }, n >= 10 ? 1200 : n >= 4 ? 750 : 380);
      return;
    }
    dispatch(action);
  };

  // Persistência é deliberadamente desacelerada: salvar o estado completo a cada
  // tecla/clique fazia JSON.stringify + IndexedDB bloquearem a thread principal.
  // O estado React continua atualizando imediatamente; apenas o salvamento fica
  // alguns instantes atrasado.
  const saveTimer = useRef<number | null>(null);
  const idleSave = useRef<number | null>(null);
  const latestState = useRef(state);
  useEffect(() => {
    latestState.current = state;
    if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    if (idleSave.current !== null && "cancelIdleCallback" in window) {
      (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback?.(idleSave.current);
      idleSave.current = null;
    }
    // High-frequency UI actions stay completely off the serialization path.
    // Saving after the user pauses keeps the main thread free while typing or
    // toggling marketing cards.
    saveTimer.current = window.setTimeout(() => {
      saveTimer.current = null;
      const flush = () => {
        persistSave(latestState.current);
        void persistLocalDb(latestState.current);
        idleSave.current = null;
      };
      const ric = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
      if (ric) idleSave.current = ric(flush, { timeout: 1800 });
      else window.setTimeout(flush, 0);
    }, 1200);
    return () => {
      if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    };
  }, [state]);

  useEffect(() => {
    if (state || screen !== "menu") return;
    void loadLocalDbSave().then((saved) => {
      if (saved && !state) { dispatch({ type: "IMPORT_STATE", state: saved }); setScreen("game"); }
    });
  }, [state, screen]);

  useEffect(() => {
    if (screen === "game") window.scrollTo({ top: 0, behavior: "auto" });
  }, [screen]);

  useEffect(() => {
    const flushSave = () => {
      if (saveTimer.current !== null) {
        window.clearTimeout(saveTimer.current);
        saveTimer.current = null;
      }
      persistSave(latestState.current);
      void persistLocalDb(latestState.current);
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") flushSave();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flushSave);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flushSave);
    };
  }, []);

  useEffect(() => {
    if (!state?.activeFlash) return;
    const t = setTimeout(() => dispatch({ type: "CLEAR_FLASH" }), 5600);
    return () => clearTimeout(t);
  }, [state?.activeFlash]);

  useEffect(() => {
    saveUISettings(uiSettings);
    document.documentElement.dataset.theme = uiSettings.theme;
    document.documentElement.lang = uiSettings.language;
    installDocumentTranslator(uiSettings.language);
  }, [uiSettings]);

  const hasSave = !!state;

  if (screen === "menu") {
    return (
      <MainMenu
        hasSave={hasSave}
        onNew={() => setScreen("new")}
        onContinue={() => { window.scrollTo({ top: 0, behavior: "auto" }); setScreen("game"); }}
        onDeleteSave={async () => {
          await clearLocalDbSave();
          persistSave(null);
          setScreen("menu");
          dispatch({ type: "RESET" });
          window.scrollTo({ top: 0, behavior: "auto" });
        }}
        onAbout={() => setScreen("about")}
        onExit={() => setScreen("exit")}
        onSettings={() => setScreen("settings")}
        language={uiSettings.language}
      />
    );
  }
  if (screen === "about") return <AboutScreen onBack={() => setScreen("menu")} state={state} />;
  if (screen === "exit") return <ExitScreen onBack={() => setScreen("menu")} />;
  if (screen === "settings") return <SettingsScreen settings={uiSettings} onChange={setUiSettings} onBack={() => setScreen("menu")} />;
  if (screen === "new" || !state) {
    return <StartScreen dispatch={gameDispatch} onBack={() => setScreen("menu")} onStart={() => { window.scrollTo({ top: 0, behavior: "auto" }); setScreen("game"); }} />;
  }

  const st = state;
  let body;
  if (st.viewingPlatform) body = <PlatformDetailScreen st={st} dispatch={gameDispatch} />;
  else if (st.viewingPerson) body = <PersonFilmographyScreen st={st} dispatch={gameDispatch} />;
  else if (st.viewingFilm) body = <FilmDetailScreen st={st} dispatch={gameDispatch} />;
  else if (st.viewingFranchise) body = <FranchiseScreen st={st} dispatch={gameDispatch} />;
  else if (st.viewingStudio) body = <StudioDetailScreen st={st} dispatch={gameDispatch} />;
  else if (st.picker) body = <PickerScreen st={st} dispatch={gameDispatch} />;
  else if (st.showAwards || st.view === "awards") body = <AwardsScreen st={st} dispatch={gameDispatch} />;
  else if (st.ended) body = <EndScreen st={st} dispatch={gameDispatch} />;
  else if (st.lastResult) body = <ResultScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "charts") body = <ChartsScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "tomatoes") body = <GoldenTomatoesScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "crowdgrade") body = <CrowdGradeScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "nowplaying") body = <NowPlayingScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "boxoffice") body = <BoxOfficeGlobalScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "studios") body = <StudiosScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "rerelease") body = <RereleaseScreen st={st} dispatch={gameDispatch} />;
  else body = <MovieScreen st={st} dispatch={gameDispatch} />;

  return (
    <div className="wrap game-shell-v51">
      <Toasts toast={st.toast} dispatch={gameDispatch} />
      <ConfirmModal confirm={st.confirm} dispatch={gameDispatch} />
      <NewsFlash st={st} dispatch={gameDispatch} />
      <TopBar st={st} onMenu={() => setScreen("menu")} />
      <WeekControls dispatch={gameDispatch} />
      <NavTabs st={st} dispatch={gameDispatch} />
      <NewsBar st={st} />
      {body}
      {st.boxOfficeModal && <BoxOfficeModal st={st} dispatch={gameDispatch} />}
      {st.showCalendar && <CalendarModal st={st} dispatch={gameDispatch} />}
      {advancing > 0 && <div className="loading-overlay"><div className="loading-card"><div className="spinner" /><b>Avançando {advancing} {advancing === 1 ? "semana" : "semanas"}...</b><small>Atualizando lançamentos, mercado, tendências e bilheterias.</small></div></div>}
    </div>
  );
}
