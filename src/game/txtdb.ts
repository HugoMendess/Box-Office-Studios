import { SAVE_FILE_NAME, SAVE_VERSION } from "./constants";
import type { GameState } from "./types";

const HEADER = "# Box Office Studios save-db";

/** Serialize game state as a portable .txt database (JSON body, comment header). */
export function stateToTxt(state: GameState): string {
  const body = JSON.stringify({ ...state, version: SAVE_VERSION });
  return `${HEADER}\n# version=${SAVE_VERSION}\n# studio=${state.studio}\n# year=${state.ano} week=${state.week}\n${body}\n`;
}

export function txtToState(raw: string): GameState | null {
  try {
    const trimmed = raw.trim();
    const jsonStart = trimmed.indexOf("{");
    if (jsonStart < 0) return null;
    return JSON.parse(trimmed.slice(jsonStart)) as GameState;
  } catch {
    return null;
  }
}

export function downloadSaveTxt(state: GameState) {
  if (typeof document === "undefined") return;
  const blob = new Blob([stateToTxt(state)], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = SAVE_FILE_NAME;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function readSaveFile(file: File): Promise<GameState | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(txtToState(String(reader.result || "")));
    reader.onerror = () => resolve(null);
    reader.readAsText(file);
  });
}
