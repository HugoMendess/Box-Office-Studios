import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.boxofficestudios.app",
  appName: "Box Office Studios",
  webDir: "dist-mobile",
  backgroundColor: "#0b0a10",
  android: { allowMixedContent: false },
  plugins: {
    SystemBars: { insetsHandling: "css", style: "DARK" },
    SplashScreen: { launchShowDuration: 3000, launchAutoHide: false, backgroundColor: "#0b0a10", showSpinner: false },
  },
};

export default config;
