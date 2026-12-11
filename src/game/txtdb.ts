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

/** Nome do arquivo de transferência: estúdio + ano do jogo, sem caracteres estranhos. */
export function saveFileName(state: GameState) {
  const slug = String(state.studio || "estudio").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase().slice(0, 40);
  return `box-office-${slug || "estudio"}-${state.ano}.txt`;
}

/**
 * Exporta o save para levar a outro aparelho. No celular (app) abre o menu de
 * compartilhar do Android (Drive, WhatsApp, e-mail, salvar em Arquivos...);
 * no PC baixa o arquivo .txt.
 */
export async function exportSaveFile(state: GameState): Promise<"shared" | "downloaded" | "error"> {
  try {
    const { Capacitor } = await import("@capacitor/core");
    if (Capacitor.isNativePlatform()) {
      const { Filesystem, Directory, Encoding } = await import("@capacitor/filesystem");
      const { Share } = await import("@capacitor/share");
      const name = saveFileName(state);
      const res = await Filesystem.writeFile({ path: name, data: stateToTxt(state), directory: Directory.Cache, encoding: Encoding.UTF8 });
      await Share.share({ title: "Save do Box Office Studios", text: `Save de ${state.studio} (${state.ano})`, files: [res.uri], dialogTitle: "Enviar save para..." });
      return "shared";
    }
  } catch (e) {
    // Fechar o menu de compartilhar sem escolher nada não é erro.
    if (String((e as Error)?.message || e).toLowerCase().includes("cancel")) return "shared";
    return "error";
  }
  if (typeof document === "undefined") return "error";
  const blob = new Blob([stateToTxt(state)], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = saveFileName(state);
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "downloaded";
}

/** Confere se o texto/arquivo é mesmo um save do jogo antes de carregar. */
export function isValidSave(s: GameState | null): s is GameState {
  return !!s && typeof s === "object" && typeof s.studio === "string" && Number.isFinite(Number(s.ano)) && Array.isArray(s.productions) && !!s.people;
}
