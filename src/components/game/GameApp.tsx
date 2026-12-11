import { FranchisesScreen } from "./FranchisesScreen";
import { TrailersScreen } from "./TrailersScreen";
import { PresaleScreen } from "./PresaleScreen";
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
  BankruptScreen,
  AboutScreen,
  TransferScreen,
  AwardsScreen,
  BoxOfficeGlobalScreen,
  CalendarModal,
  ChartsScreen,
  CrowdGradeScreen,
  EndScreen,
  ExitScreen,
  FranchiseScreen,
  GoldenTomatoesScreen,
  MainMenu,
  NewsFlash,
  PickerScreen,
  PlatformDetailScreen,
  RereleaseScreen,
  ResultScreen,
  StartScreen,
  SettingsScreen,
  StudioDetailScreen,
  StudiosScreen,
} from "./Screens";
import { ConfirmModal, Toasts, syncAuteurs, useDevice } from "./bits";
import { GameShell, PromotionModal, WeekendModal } from "./Shell";
import { Dashboard } from "./Dashboard";
import { StocksScreen } from "./Stocks";
import { CareerScreen, LevelUpModal } from "./Career";
import { NewsScreen } from "./News";
import { MyFilmsScreen } from "./MyFilms";
import { NowPlayingScreen } from "./NowPlaying";
import { TrackingToast } from "./Tracking";
import { NewsArticleView, NewsToast } from "./NewsArticle";
import { FacilitiesScreen, ScriptMarketScreen } from "./StudioOps";

/** Partes do estado que importam para o save (ações de interface não as tocam). */
const SAVE_KEYS: (keyof GameState)[] = ["money", "ano", "week", "rep", "history", "activeReleases", "productions", "scheduledReleases", "marketFilms", "newsFeed", "stock", "career", "facilities", "construction"];

export function GameApp() {
  const [screen, setScreen] = useState<"menu" | "new" | "about" | "exit" | "settings" | "transfer" | "game">("menu");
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
  const lastSaved = useRef<GameState | null>(null);
  useEffect(() => {
    latestState.current = state;
    // Navegação e outras ações só de interface não mudam o jogo: nada de
    // serializar o save inteiro (e travar a rolagem) só por trocar de tela.
    const prev = lastSaved.current;
    if (state && prev && SAVE_KEYS.every((k) => state[k] === prev[k])) return;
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
        lastSaved.current = latestState.current;
        const txt = persistSave(latestState.current);
        void persistLocalDb(latestState.current, txt);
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
      const txt = persistSave(latestState.current);
      void persistLocalDb(latestState.current, txt);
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

  const device = useDevice();
  useEffect(() => { document.documentElement.dataset.device = device; }, [device]);
  const [closing, setClosing] = useState(false);
  const exitGame = async () => {
    setClosing(true);
    try { if (state) { persistSave(state); await persistLocalDb(state); } } catch { /* salvar é best-effort */ }
    window.setTimeout(() => {
      // Navegadores só permitem fechar abas abertas por script; se a janela
      // continuar aberta, encerramos a página do jogo.
      const nativeExit = (window as Window & { __nativeExit?: () => void }).__nativeExit;
      if (nativeExit) { nativeExit(); return; }
      try { window.close(); } catch { /* ignore */ }
      window.setTimeout(() => { if (!window.closed) window.location.replace("about:blank"); }, 250);
    }, 450);
  };

  const hasSave = !!state;

  if (closing) return <div className="game-closing"><div><b>👋 Até a próxima!</b>Salvando e fechando o jogo…</div></div>;
  if (screen === "menu") {
    return (
      <MainMenu
        hasSave={hasSave}
        save={state}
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
        onExit={() => { void exitGame(); }}
        onSettings={() => setScreen("settings")}
        onTransfer={() => setScreen("transfer")}
        language={uiSettings.language}
      />
    );
  }
  if (screen === "transfer") {
    return (
      <TransferScreen
        state={state}
        onBack={() => setScreen("menu")}
        onImport={(s) => { dispatch({ type: "IMPORT_STATE", state: s }); window.scrollTo({ top: 0, behavior: "auto" }); setScreen("game"); }}
      />
    );
  }
  if (screen === "about") return <AboutScreen onBack={() => setScreen("menu")} state={state} />;
  if (screen === "exit") return <ExitScreen onBack={() => setScreen("menu")} />;
  if (screen === "settings") return <SettingsScreen settings={uiSettings} onChange={setUiSettings} onBack={() => setScreen("menu")} />;
  if (screen === "new" || !state) {
    return <StartScreen dispatch={gameDispatch} onBack={() => setScreen("menu")} onStart={() => { window.scrollTo({ top: 0, behavior: "auto" }); setScreen("game"); }} />;
  }

  if (state.bankrupt) {
    return (
      <BankruptScreen
        st={state}
        onMenu={() => setScreen("menu")}
        onNew={async () => {
          await clearLocalDbSave();
          persistSave(null);
          dispatch({ type: "RESET" });
          setScreen("new");
          window.scrollTo({ top: 0, behavior: "auto" });
        }}
      />
    );
  }
  const st = state;
  syncAuteurs(st);
  let body;
  if (st.viewingPlatform) body = <PlatformDetailScreen st={st} dispatch={gameDispatch} />;
  else if (st.viewingPerson) body = <PersonFilmographyScreen st={st} dispatch={gameDispatch} />;
  else if (st.viewingFilm) body = <FilmDetailScreen st={st} dispatch={gameDispatch} />;
  else if (st.viewingFranchise) body = <FranchiseScreen st={st} dispatch={gameDispatch} />;
  else if (st.viewingStudio) body = <StudioDetailScreen st={st} dispatch={gameDispatch} />;
  else if (st.picker) body = <PickerScreen st={st} dispatch={gameDispatch} />;
  else if (st.showAwards || st.view === "awards") body = <AwardsScreen st={st} dispatch={gameDispatch} />;
  else if (st.ended) body = <EndScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "charts") body = <ChartsScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "tomatoes") body = <GoldenTomatoesScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "crowdgrade") body = <CrowdGradeScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "trailers") body = <TrailersScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "presale") body = <PresaleScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "franchises") body = <FranchisesScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "nowplaying") body = <NowPlayingScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "boxoffice") body = <BoxOfficeGlobalScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "studios") body = <StudiosScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "rerelease") body = <RereleaseScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "scripts") body = <ScriptMarketScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "facilities") body = <FacilitiesScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "hq") body = <Dashboard st={st} dispatch={gameDispatch} />;
  else if (st.view === "stocks") body = <StocksScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "career") body = <CareerScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "myfilms") body = <MyFilmsScreen st={st} dispatch={gameDispatch} />;
  else if (st.view === "news") body = <NewsScreen st={st} dispatch={gameDispatch} />;
  else body = <MovieScreen st={st} dispatch={gameDispatch} />;

  return (
    <GameShell st={st} dispatch={gameDispatch} onMenu={() => setScreen("menu")}>
      <Toasts toast={st.toast} dispatch={gameDispatch} />
      <ConfirmModal confirm={st.confirm} dispatch={gameDispatch} />
      <NewsFlash st={st} dispatch={gameDispatch} />
      <div className="gs-view" key={st.view + (st.viewingFilm || "") + (st.viewingStudio || "") + (st.viewingFranchise || "") + (st.viewingPlatform || "")}>{body}</div>
      {st.boxOfficeModal ? <WeekendModal st={st} dispatch={gameDispatch} /> : st.lastResult ? <ResultScreen st={st} dispatch={gameDispatch} /> : st.pendingPromotion != null ? <PromotionModal st={st} dispatch={gameDispatch} /> : st.career?.pendingLevelUp ? <LevelUpModal st={st} dispatch={gameDispatch} /> : null}
      <TrackingToast st={st} dispatch={gameDispatch} />
      <NewsToast st={st} dispatch={gameDispatch} />
      {st.viewingNews && <NewsArticleView st={st} dispatch={gameDispatch} />}
      {st.showCalendar && <CalendarModal st={st} dispatch={gameDispatch} />}
      {advancing > 0 && (
        <div className="gs-advance">
          <div className="gs-advance-card">
            <div className="gs-reel"><i /><i /><i /><i /><i /></div>
            <b>Avançando {advancing} {advancing === 1 ? "semana" : "semanas"}</b>
            <small>Apurando bilheterias, críticas e tendências…</small>
          </div>
        </div>
      )}
    </GameShell>
  );
}
