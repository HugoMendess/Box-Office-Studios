export type ThemeMode = "black" | "light";
export type Language = "pt-BR" | "en" | "es";

export interface UISettings {
  theme: ThemeMode;
  language: Language;
}

const KEY = "bos_ui_settings_v1";
const DEFAULTS: UISettings = { theme: "black", language: "pt-BR" };

export function loadUISettings(): UISettings {
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<UISettings>;
    return {
      theme: parsed.theme === "light" ? "light" : "black",
      language: parsed.language === "en" || parsed.language === "es" ? parsed.language : "pt-BR",
    };
  } catch {
    return DEFAULTS;
  }
}

export function saveUISettings(settings: UISettings) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(settings));
}

const labels: Record<Language, Record<string, string>> = {
  "pt-BR": {},
  en: {
    newGame: "New Game", continue: "Continue Game", settings: "Settings", settingsShort: "Settings", aboutShort: "About", about: "About", exit: "Exit",
    newGameSub: "Build a studio from scratch", continueSub: "Resume your saved studio", settingsSub: "Theme and language",
    aboutSub: "Learn about the game", exitSub: "End the session", studioName: "Studio name", startYear: "Simulation start year",
    studioIcon: "Studio icon", initialBudget: "Initial budget", foundStudio: "Found Studio", back: "Back",
    blackTheme: "Black theme", lightTheme: "Light theme", language: "Language", save: "Save settings", deleteSave: "Delete saved game", deleteSaveSub: "Clear this save and start from scratch", deleteSaveConfirm: "Delete the saved game? All progress on this device will be erased and cannot be recovered.",
    produce: "Produce", cinemas: "Now Playing", globalBoxOffice: "Global Box Office", studios: "Studios", tomatoes: "Golden Tomatoes",
    crowd: "CinemaTrend", charts: "Charts", awards: "Awards", rerelease: "Re-release", retire: "End Career", reset: "Reset",
  },
  es: {
    newGame: "Nueva partida", continue: "Continuar partida", settings: "Configuración", settingsShort: "Ajustes", aboutShort: "Acerca de", about: "Acerca del juego", exit: "Salir",
    newGameSub: "Construye un estudio desde cero", continueSub: "Reanuda tu estudio guardado", settingsSub: "Tema e idioma",
    aboutSub: "Conoce el juego", exitSub: "Finalizar sesión", studioName: "Nombre del estudio", startYear: "Año inicial de la simulación",
    studioIcon: "Icono del estudio", initialBudget: "Presupuesto inicial", foundStudio: "Fundar estudio", back: "Volver",
    blackTheme: "Tema negro", lightTheme: "Tema claro", language: "Idioma", save: "Guardar configuración", deleteSave: "Eliminar partida guardada", deleteSaveSub: "Borrar esta partida y empezar desde cero", deleteSaveConfirm: "¿Eliminar la partida guardada? Todo el progreso de este dispositivo se borrará y no podrá recuperarse.",
    produce: "Producir", cinemas: "En cartelera", globalBoxOffice: "Taquilla global", studios: "Estudios", tomatoes: "Golden Tomatoes",
    crowd: "CinemaTrend", charts: "Listas", awards: "Premios", rerelease: "Reestreno", retire: "Terminar carrera", reset: "Reiniciar",
  },
};

export function t(language: Language, key: string, fallback: string) {
  return labels[language][key] || fallback;
}

export function localeForLanguage(language: Language = loadUISettings().language) {
  return language === "en" ? "en-US" : language === "es" ? "es-ES" : "pt-BR";
}
