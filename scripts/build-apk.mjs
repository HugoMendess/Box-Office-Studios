// Gera o APK Android do jogo: `npm run apk`
// 1) build da versão mobile (dist-mobile)  2) cap sync  3) gradle assembleDebug
// O APK final é copiado para ./BoxOfficeStudios.apk
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const root = process.cwd();
const local = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || path.join(local, "Android", "Sdk");
const jdkDir = path.join(local, "jdks");
const jdk = process.env.APK_JAVA_HOME
  || (fs.existsSync(jdkDir) && fs.readdirSync(jdkDir).filter((d) => d.startsWith("jdk-21")).map((d) => path.join(jdkDir, d))[0])
  || process.env.JAVA_HOME;
if (!fs.existsSync(sdk)) throw new Error(`Android SDK não encontrado em ${sdk}`);
if (!jdk) throw new Error("JDK 21 não encontrado (defina APK_JAVA_HOME)");

const env = { ...process.env, ANDROID_HOME: sdk, ANDROID_SDK_ROOT: sdk, JAVA_HOME: jdk, PATH: `${path.join(jdk, "bin")}${path.delimiter}${process.env.PATH}` };
const run = (cmd, cwd = root) => { console.log(`\n> ${cmd}`); execSync(cmd, { cwd, env, stdio: "inherit" }); };

// Versão: cada APK gerado sobe a versão (1.1, 1.2, 1.3...) para o Android
// mostrar a atualização na instalação. Se o build falhar, a versão volta.
const gradleFile = path.join(root, "android", "app", "build.gradle");
const gradleSrc = fs.readFileSync(gradleFile, "utf8");
const code = Number(/versionCode\s+(\d+)/.exec(gradleSrc)?.[1] || 1) + 1;
// Versão "maior.menor": depois do x.9 vem o (x+1).0 (1.9 → 2.0, 2.9 → 3.0).
const [maj, min] = (/versionName\s+"(\d+)\.(\d+)"/.exec(gradleSrc)?.slice(1) || ["1", "0"]).map(Number);
const versionName = min + 1 > 9 ? `${maj + 1}.0` : `${maj}.${min + 1}`;
fs.writeFileSync(gradleFile, gradleSrc.replace(/versionCode\s+\d+/, `versionCode ${code}`).replace(/versionName\s+"[^"]*"/, `versionName "${versionName}"`));
process.on("exit", (c) => { if (c !== 0) fs.writeFileSync(gradleFile, gradleSrc); });
fs.writeFileSync(path.join(root, "android", "local.properties"), `sdk.dir=${sdk.split(path.sep).join("/")}\n`);
run("npx vite build -c vite.mobile.config.ts");
run("npx cap sync android");
const gradlew = path.join(root, "android", process.platform === "win32" ? "gradlew.bat" : "gradlew");
run(`"${gradlew}" assembleDebug`, path.join(root, "android"));

const apk = path.join(root, "android", "app", "build", "outputs", "apk", "debug", "app-debug.apk");
const out = path.join(root, "BoxOfficeStudios.apk");
fs.copyFileSync(apk, out);
console.log(`\n✅ APK pronto: ${out} (${(fs.statSync(out).size / 1048576).toFixed(1)} MB) — versão ${versionName} (${code})`);
