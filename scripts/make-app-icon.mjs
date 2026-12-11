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

const cinzel = path.join(root, "node_modules/@fontsource/cinzel/files/cinzel-latin-700-normal.woff2").split(path.sep).join("/");

const defs = `
<defs>
  <radialGradient id="bg" cx="50%" cy="38%" r="75%">
    <stop offset="0" stop-color="#2a2129"/><stop offset=".45" stop-color="#151116"/><stop offset="1" stop-color="#060507"/>
  </radialGradient>
  <radialGradient id="halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#f3cf86" stop-opacity=".22"/><stop offset="1" stop-color="#f3cf86" stop-opacity="0"/></radialGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fff6d9"/><stop offset=".38" stop-color="#f1cf82"/><stop offset=".55" stop-color="#c8913a"/><stop offset=".78" stop-color="#e9bd68"/><stop offset="1" stop-color="#9c6720"/>
  </linearGradient>
  <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1c8"/><stop offset=".45" stop-color="#d8a44c"/><stop offset="1" stop-color="#7c5316"/></linearGradient>
  <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1"><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset=".58" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <filter id="shadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#000" flood-opacity=".6"/></filter>
  <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
</defs>`;

/** Fundo: preto aveludado com um leve foco de luz dourada no alto. */
const background = (s) => `<rect width="${s}" height="${s}" fill="url(#bg)"/><g transform="scale(${s / 432})"><circle cx="216" cy="226" r="190" fill="url(#halo)"/></g>`;

/** Brilho de 4 pontas (estrela de cinema, minimalista). */
const sparkle = (cx, cy, r, fill) => `<path d="M${cx} ${cy - r} C${cx + r * 0.12} ${cy - r * 0.12} ${cx + r * 0.12} ${cy - r * 0.12} ${cx + r} ${cy} C${cx + r * 0.12} ${cy + r * 0.12} ${cx + r * 0.12} ${cy + r * 0.12} ${cx} ${cy + r} C${cx - r * 0.12} ${cy + r * 0.12} ${cx - r * 0.12} ${cy + r * 0.12} ${cx - r} ${cy} C${cx - r * 0.12} ${cy - r * 0.12} ${cx - r * 0.12} ${cy - r * 0.12} ${cx} ${cy - r} Z" fill="${fill}"/>`;

/** Emblema: monograma "B" em ouro dentro de um anel fino, com brilho no topo. mono = silhueta. */
function emblem(mono = false) {
  const cx = 216, cy = 236, R = 128;
  // Anel com abertura no topo, onde fica o brilho.
  const gap = 0.36, a0 = -Math.PI / 2 + gap, a1 = -Math.PI / 2 - gap + Math.PI * 2;
  const p = (a) => `${(cx + Math.cos(a) * R).toFixed(1)} ${(cy + Math.sin(a) * R).toFixed(1)}`;
  const arc = `M${p(a0)} A${R} ${R} 0 1 1 ${p(a1)}`;
  const letter = (fill, extra = "") => `<text x="${cx}" y="${cy + 64}" text-anchor="middle" font-family="Cz" font-weight="700" font-size="190" fill="${fill}" ${extra}>B</text>`;
  if (mono) {
    return `<path d="${arc}" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/>${letter("#fff")}${sparkle(cx, cy - R, 26, "#fff")}`;
  }
  return `
<g filter="url(#shadow)">
  <path d="${arc}" fill="none" stroke="url(#ring)" stroke-width="7" stroke-linecap="round"/>
  <circle cx="${cx}" cy="${cy}" r="${R - 14}" fill="none" stroke="#e7bd6a" stroke-opacity=".28" stroke-width="1.6"/>
  ${letter("url(#gold)", 'stroke="#6e4712" stroke-width="1.5" paint-order="stroke"')}
</g>
${letter("url(#sheen)", 'style="mix-blend-mode:screen"')}
<g>${sparkle(cx, cy - R, 34, "#ffe3a0").replace("<path", '<path filter="url(#glow)" opacity=".8"')}${sparkle(cx, cy - R, 26, "url(#gold)")}</g>`;
}

const browser = await chromium.launch({ channel: "msedge" });
const ctx = await browser.newContext({ deviceScaleFactor: 1 });
const pg = await ctx.newPage();
async function render(file, w, h, svgInner, vb, opaque = false) {
  await pg.setViewportSize({ width: w, height: h });
  const html = `<!doctype html><html><head><style>
@font-face{font-family:Fr;src:url("file:///${font}") format("woff2");font-weight:100 900}
@font-face{font-family:Cz;src:url("file:///${cinzel}") format("woff2");font-weight:700}
@font-face{font-family:FrI;src:url("file:///${fontIt}") format("woff2");font-weight:100 900;font-style:italic}
html,body{margin:0;background:${opaque ? "#060507" : "transparent"}}svg{display:block}</style></head><body>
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
    return `<rect width="${w}" height="${h}" fill="#060507"/><g transform="translate(${(w - M) / 2} ${(h - M) / 2}) scale(${M / 432})">${background(432)}</g>
<g transform="translate(${w / 2} ${h / 2 - s * 0.08}) scale(${sc}) translate(-216 -216)">${em}</g>
<text x="${w / 2}" y="${h / 2 + s * 0.27}" text-anchor="middle" font-family="Cz" font-weight="700" font-size="${s * 0.062}" letter-spacing="${s * 0.018}" fill="url(#gold)">BOX OFFICE</text>
<line x1="${w / 2 - s * 0.12}" y1="${h / 2 + s * 0.305}" x2="${w / 2 + s * 0.12}" y2="${h / 2 + s * 0.305}" stroke="#d8a44c" stroke-opacity=".6" stroke-width="${s * 0.002}"/>
<text x="${w / 2}" y="${h / 2 + s * 0.345}" text-anchor="middle" font-family="Cz" font-weight="700" font-size="${s * 0.026}" letter-spacing="${s * 0.03}" fill="#e9d6ad" opacity=".85">STUDIOS</text>`;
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
