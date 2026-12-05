// Entrada do app Android/iOS (Capacitor): SPA pura, sem SSR, sem servidor.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { StatusBar, Style } from "@capacitor/status-bar";
import { SplashScreen } from "@capacitor/splash-screen";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import { GameApp } from "@/components/game/GameApp";
import "@/styles.css";
import "@/premium.css";
import "@/premium-screens.css";
import "@/premium-progress.css";
import "@/premium-mobile.css";
import "./fonts.css";

const native = Capacitor.isNativePlatform();
document.documentElement.dataset.native = native ? "1" : "0";

if (native) {
  (window as Window & { __nativeExit?: () => void }).__nativeExit = () => { void App.exitApp(); };

  void StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
  void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
  void StatusBar.setBackgroundColor({ color: "#0b0a10" }).catch(() => {});

  // Vibração curta ao tocar em botões, como num app nativo.
  document.addEventListener("click", (e) => {
    const el = (e.target as HTMLElement | null)?.closest("button, [role=button], .menu-btn");
    if (el && !(el as HTMLButtonElement).disabled) void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
  }, { capture: true, passive: true });

  // Botão "voltar" do Android: fecha pôster/modal, volta uma tela, ou minimiza.
  const visible = (el: Element) => {
    const r = (el as HTMLElement).getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
  };
  void App.addListener("backButton", () => {
    if (document.querySelector(".poster-modal")) {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      return;
    }
    const sel = ".back-btn, .pp-back, .studio-back, .mp-back, .mp-back-d, [aria-label='Fechar'], [aria-label='Voltar']";
    const candidates = [
      ...Array.from(document.querySelectorAll(sel)),
      ...Array.from(document.querySelectorAll("button")).filter((b) => /^\s*(←|✕|×|Voltar|Fechar|Back|Close|Volver|Cerrar)/i.test(b.textContent || "")),
    ].filter(visible);
    const btn = candidates[0] as HTMLElement | undefined;
    if (btn) { btn.click(); return; }
    void App.minimizeApp();
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <GameApp />
  </StrictMode>,
);

if (native) window.setTimeout(() => { void SplashScreen.hide(); }, 250);
