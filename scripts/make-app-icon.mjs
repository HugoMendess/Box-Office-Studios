// Gera o ícone do app para Android (adaptativo + monocromático + legado),
// iOS/PWA (PNG opaco 1024 e apple-touch-icon) e as telas de splash.
// Uso: node scripts/make-app-icon.mjs <raiz-do-projeto> <pasta-temporária> [preview]
//
// Desenho pensado para ler bem em qualquer tamanho: uma claquete dourada com
// uma estrela facetada no centro, sobre veludo carmim com raios de estúdio.
// Sem texto no ícone (ilegível em 48 px); o nome aparece só no splash.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const root = process.argv[2];
const require = createRequire(path.join(root, "package.json"));
const { chromium } = require("playwright");
const font = path.join(root, "node_modules/@fontsource-variable/fraunces/files/fraunces-latin-full-normal.woff2").split(path.sep).join("/");
const fontIt = path.join(root, "node_modules/@fontsource-variable/fraunces/files/fraunces-latin-full-italic.woff2").split(path.sep).join("/");

const defs = `
<defs>
  <radialGradient id="bg" cx="50%" cy="42%" r="72%">
    <stop offset="0" stop-color="#b3173f"/><stop offset=".42" stop-color="#6a0d2a"/><stop offset=".78" stop-color="#2a0716"/><stop offset="1" stop-color="#12040b"/>
  </radialGradient>
  <radialGradient id="halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd27a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fff3c8"/><stop offset=".35" stop-color="#f6cf72"/><stop offset=".7" stop-color="#d79a32"/><stop offset="1" stop-color="#a86a16"/>
  </linearGradient>
  <linearGradient id="goldEdge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1c2"/><stop offset=".5" stop-color="#d9a03f"/><stop offset="1" stop-color="#8a5513"/></linearGradient>
  <linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1622"/><stop offset="1" stop-color="#0c070b"/></linearGradient>
  <filter id="shadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="12" stdDeviation="12" flood-color="#000" flood-opacity=".55"/></filter>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>`;

/** Fundo: veludo carmim com raios dourados suaves (estilo logo de estúdio). */
const background = (s) => {
  const rays = Array.from({ length: 18 }, (_, i) => {
    const a0 = (i / 18) * Math.PI * 2, a1 = a0 + Math.PI / 18;
    const R = 420, cx = 216, cy = 250;
    return `<path d="M${cx} ${cy} L${(cx + Math.cos(a0) * R).toFixed(1)} ${(cy + Math.sin(a0) * R).toFixed(1)} L${(cx + Math.cos(a1) * R).toFixed(1)} ${(cy + Math.sin(a1) * R).toFixed(1)} Z" fill="#ffd98a" opacity=".07"/>`;
  }).join("");
  return `<rect width="${s}" height="${s}" fill="url(#bg)"/><g transform="scale(${s / 432})">${rays}<circle cx="216" cy="236" r="170" fill="url(#halo)"/></g>`;
};

/** Estrela de 5 pontas facetada (luz em cima/esquerda). */
function star(cx, cy, R, r, mono) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r : R;
    return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
  });
  if (mono) return `<polygon points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ")}" fill="#000"/>`;
  const facets = pts.map((p, i) => {
    const q = pts[(i + 1) % 10];
    const light = i % 2 === 0 ? (i < 5 ? "#fff0bd" : "#f4c862") : (i < 5 ? "#e2a640" : "#b57a1e");
    return `<polygon points="${cx},${cy} ${p[0].toFixed(1)},${p[1].toFixed(1)} ${q[0].toFixed(1)},${q[1].toFixed(1)}" fill="${light}"/>`;
  }).join("");
  return `<g>${facets}<polygon points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ")}" fill="none" stroke="#7a4a10" stroke-width="3" stroke-linejoin="round"/></g>`;
}

/** Emblema: claquete dourada com estrela. mono = silhueta para ícone temático. */
function emblem(mono = false) {
  const X = 100, W = 232, Y = 196, H = 150, R = 24;
  const stripes = (y, h, dir) => Array.from({ length: 6 }, (_, i) => {
    const x = X - 20 + i * 46;
    return dir > 0 ? `<path d="M${x} ${y + h} l24 0 l26 ${-h} l-24 0 z" fill="${mono ? "#000" : "#17101a"}"/>` : `<path d="M${x} ${y} l24 0 l26 ${h} l-24 0 z" fill="${mono ? "#000" : "#17101a"}"/>`;
  }).join("");
  if (mono) {
    // Silhueta branca; a estrela vira recorte (transparente) via máscara.
    return `<mask id="mk"><rect width="432" height="432" fill="#fff"/>${star(216, 272, 60, 25, true)}
<rect x="${X + 8}" y="${Y - 30}" width="${W - 16}" height="22" fill="#000"/></mask>
<g mask="url(#mk)" fill="#fff"><rect x="${X}" y="${Y - 34}" width="${W}" height="${H + 34}" rx="${R}"/></g>
<g transform="rotate(-14 ${X + 4} ${Y - 38})" fill="#fff"><rect x="${X}" y="${Y - 76}" width="${W}" height="34" rx="8"/></g>`;
  }
  return `
<g filter="url(#shadow)">
  <!-- corpo -->
  <rect x="${X}" y="${Y - 34}" width="${W}" height="${H + 34}" rx="${R}" fill="url(#body)" stroke="url(#goldEdge)" stroke-width="8"/>
  <!-- barra fixa listrada -->
  <clipPath id="fixed"><rect x="${X + 4}" y="${Y - 30}" width="${W - 8}" height="30" rx="${R - 6}"/></clipPath>
  <g clip-path="url(#fixed)"><rect x="${X}" y="${Y - 30}" width="${W}" height="30" fill="url(#gold)"/>${stripes(Y - 30, 30, 1)}</g>
  <line x1="${X + 4}" y1="${Y}" x2="${X + W - 4}" y2="${Y}" stroke="#7a4a10" stroke-width="3"/>
  <!-- haste articulada aberta -->
  <g transform="rotate(-14 ${X + 4} ${Y - 38})">
    <clipPath id="arm"><rect x="${X}" y="${Y - 76}" width="${W}" height="34" rx="8"/></clipPath>
    <g clip-path="url(#arm)"><rect x="${X}" y="${Y - 76}" width="${W}" height="34" fill="url(#gold)"/>${stripes(Y - 76, 34, -1)}</g>
    <rect x="${X}" y="${Y - 76}" width="${W}" height="34" rx="8" fill="none" stroke="#7a4a10" stroke-width="3.5"/>
  </g>
  <circle cx="${X + 12}" cy="${Y - 40}" r="9" fill="url(#gold)" stroke="#7a4a10" stroke-width="3"/>
</g>
<circle cx="216" cy="272" r="84" fill="url(#halo)"/>
${star(216, 272, 66, 27, false)}`;
}

const browser = await chromium.launch({ channel: "msedge" });
const ctx = await browser.newContext({ deviceScaleFactor: 1 });
const pg = await ctx.newPage();
async function render(file, w, h, svgInner, vb, opaque = false) {
  await pg.setViewportSize({ width: w, height: h });
  const html = `<!doctype html><html><head><style>
@font-face{font-family:Fr;src:url("file:///${font}") format("woff2");font-weight:100 900}
@font-face{font-family:FrI;src:url("file:///${fontIt}") format("woff2");font-weight:100 900;font-style:italic}
html,body{margin:0;background:${opaque ? "#12040b" : "transparent"}}svg{display:block}</style></head><body>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}" preserveAspectRatio="xMidYMid slice">${defs}${svgInner}</svg></body></html>`;
  const tmp = path.join(process.argv[3], "_r.html");
  fs.writeFileSync(tmp, html);
  await pg.goto("file:///" + tmp.split(path.sep).join("/"));
  await pg.evaluate(() => document.fonts.ready);
  await pg.waitForTimeout(120);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await pg.screenshot({ path: file, omitBackground: !opaque, clip: { x: 0, y: 0, width: w, height: h } });
}
const res = path.join(root, "android/app/src/main/res");
const out = process.argv[3];
const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
// Emblema dentro da zona segura do ícone adaptativo (66 dp de 108 dp).
const em = `<g transform="translate(216 216) scale(.92) translate(-216 -236)">${emblem()}</g>`;
const emMono = `<g transform="translate(216 216) scale(.92) translate(-216 -236)">${emblem(true)}</g>`;
const full = (scale) => `${background(432)}<g transform="translate(216 216) scale(${scale}) translate(-216 -216)">${em}</g>`;
await render(path.join(out, "preview.png"), 512, 512, full(1.12), "0 0 432 432");
await render(path.join(out, "preview-mono.png"), 256, 256, `<rect width="432" height="432" fill="#333"/>${emMono}`, "0 0 432 432");
if (process.argv[4] !== "preview") {
  for (const [d, k] of Object.entries(dens)) {
    const fg = Math.round(108 * k), lg = Math.round(48 * k);
    await render(path.join(res, `mipmap-${d}/ic_launcher_foreground.png`), fg, fg, em, "0 0 432 432");
    await render(path.join(res, `mipmap-${d}/ic_launcher_background.png`), fg, fg, background(432), "0 0 432 432");
    await render(path.join(res, `mipmap-${d}/ic_launcher_monochrome.png`), fg, fg, emMono, "0 0 432 432");
    // Legado (Android < 8): quadrado arredondado e redondo, emblema maior.
    const legacy = `<clipPath id="c"><rect x="0" y="0" width="432" height="432" rx="88"/></clipPath><g clip-path="url(#c)">${full(1.22)}</g>`;
    const round = `<clipPath id="c"><circle cx="216" cy="216" r="216"/></clipPath><g clip-path="url(#c)">${full(1.14)}</g>`;
    await render(path.join(res, `mipmap-${d}/ic_launcher.png`), lg, lg, legacy, "0 0 432 432");
    await render(path.join(res, `mipmap-${d}/ic_launcher_round.png`), lg, lg, round, "0 0 432 432");
  }
  // iOS / PWA: PNG opaco (a Apple não aceita transparência; ela aplica os cantos).
  const ios = full(1.2);
  await render(path.join(root, "resources/icon.png"), 1024, 1024, ios, "0 0 432 432", true);
  await render(path.join(root, "resources/icon-foreground.png"), 1024, 1024, em, "0 0 432 432");
  await render(path.join(root, "resources/icon-background.png"), 1024, 1024, background(432), "0 0 432 432", true);
  await render(path.join(root, "mobile/icons/apple-touch-icon.png"), 180, 180, ios, "0 0 432 432", true);
  await render(path.join(root, "mobile/icons/icon-192.png"), 192, 192, ios, "0 0 432 432", true);
  await render(path.join(root, "mobile/icons/icon-512.png"), 512, 512, ios, "0 0 432 432", true);
  // Splash: fundo, emblema central e nome do jogo.
  const splashSvg = (w, h) => {
    const s = Math.min(w, h), M = Math.max(w, h);
    const sc = (s * 0.6) / 432;
    return `<rect width="${w}" height="${h}" fill="#12040b"/><g transform="translate(${(w - M) / 2} ${(h - M) / 2}) scale(${M / 432})">${background(432)}</g>
<g transform="translate(${w / 2} ${h / 2 - s * 0.08}) scale(${sc}) translate(-216 -216)">${em}</g>
<text x="${w / 2}" y="${h / 2 + s * 0.3}" text-anchor="middle" font-family="Fr" font-weight="800" font-size="${s * 0.085}" fill="#fbecc8">Box Office</text>
<text x="${w / 2}" y="${h / 2 + s * 0.38}" text-anchor="middle" font-family="FrI" font-style="italic" font-weight="600" font-size="${s * 0.06}" fill="#f2c86e">Studios</text>`;
  };
  const splashes = [];
  for (const dir of fs.readdirSync(res)) {
    const f = path.join(res, dir, "splash.png");
    if (!fs.existsSync(f)) continue;
    const b = fs.readFileSync(f); splashes.push([f, b.readUInt32BE(16), b.readUInt32BE(20)]);
  }
  for (const [f, w, h] of splashes) await render(f, w, h, splashSvg(w, h), `0 0 ${w} ${h}`, true);
  await render(path.join(root, "resources/splash.png"), 2732, 2732, splashSvg(2732, 2732), "0 0 2732 2732", true);
  console.log("ok", splashes.length, "splash");
}
await browser.close();
