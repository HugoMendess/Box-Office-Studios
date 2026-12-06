// Gera o ícone do app (camadas adaptativas + legado + splash). Uso: node scripts/make-app-icon.mjs <raiz-do-projeto> <pasta-temporária> [preview]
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
  <radialGradient id="bg" cx="50%" cy="38%" r="75%">
    <stop offset="0" stop-color="#4a1426"/><stop offset=".45" stop-color="#1d0b17"/><stop offset="1" stop-color="#07060b"/>
  </radialGradient>
  <linearGradient id="beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffd98a" stop-opacity=".35"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></linearGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fff2c9"/><stop offset=".38" stop-color="#f3cf86"/><stop offset=".62" stop-color="#d9a24b"/><stop offset="1" stop-color="#9c6a24"/>
  </linearGradient>
  <linearGradient id="goldEdge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff4d2"/><stop offset=".5" stop-color="#c9933f"/><stop offset="1" stop-color="#7a4f18"/></linearGradient>
  <linearGradient id="plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1420"/><stop offset="1" stop-color="#0e0910"/></linearGradient>
  <radialGradient id="bulb"><stop offset="0" stop-color="#fffbe9"/><stop offset=".55" stop-color="#ffd98a"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
  <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000" flood-opacity=".6"/></filter>
</defs>`;

// Fundo: veludo escuro com dois holofotes cruzados.
const background = (s) => `
<rect width="${s}" height="${s}" fill="url(#bg)"/>
<g opacity=".9" transform="scale(${s / 432})">
  <path d="M40 432 L150 0 L215 0 Z" fill="url(#beam)"/>
  <path d="M392 432 L282 0 L217 0 Z" fill="url(#beam)"/>
  <ellipse cx="216" cy="420" rx="230" ry="60" fill="#000" opacity=".45"/>
</g>`;

// Emblema: letreiro dourado com lâmpadas, claquete no topo e "BO" em serifa.
function emblem() {
  const bulbs = [];
  const W = 224, H = 176, x0 = 216 - W / 2, y0 = 238 - H / 2, r = 28;
  // lâmpadas ao longo do contorno
  const per = 2 * (W + H - 4 * r) + 2 * Math.PI * r;
  const n = 26;
  const pt = (d) => {
    const segs = [[x0 + r, y0, 1, 0, W - 2 * r], [null, null, 0, 0, Math.PI * r / 2, x0 + W - r, y0 + r, -Math.PI / 2], [x0 + W, y0 + r, 0, 1, H - 2 * r], [null, null, 0, 0, Math.PI * r / 2, x0 + W - r, y0 + H - r, 0], [x0 + W - r, y0 + H, -1, 0, W - 2 * r], [null, null, 0, 0, Math.PI * r / 2, x0 + r, y0 + H - r, Math.PI / 2], [x0, y0 + H - r, 0, -1, H - 2 * r], [null, null, 0, 0, Math.PI * r / 2, x0 + r, y0 + r, Math.PI]];
    for (const sg of segs) {
      if (d <= sg[4]) {
        if (sg[0] !== null) return [sg[0] + sg[2] * d, sg[1] + sg[3] * d];
        const a = sg[7] + d / r; return [sg[5] + r * Math.cos(a), sg[6] + r * Math.sin(a)];
      }
      d -= sg[4];
    }
    return [x0 + r, y0];
  };
  for (let i = 0; i < n; i++) { const [x, y] = pt((i + 0.5) * per / n); bulbs.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="url(#bulb)" opacity=".55"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.2" fill="#fff6d8"/>`); }
  // claquete (barra listrada) inclinada sobre o letreiro
  const stripes = Array.from({ length: 7 }, (_, i) => `<path d="M${-96 + i * 32} 0 l18 0 l-14 26 l-18 0 z" fill="#15101a"/>`).join("");
  return `
<g filter="url(#shadow)">
  <rect x="${x0}" y="${y0}" width="${W}" height="${H}" rx="${r}" fill="url(#plate)" stroke="url(#goldEdge)" stroke-width="7"/>
  <rect x="${x0 + 14}" y="${y0 + 14}" width="${W - 28}" height="${H - 28}" rx="${r - 12}" fill="none" stroke="#f3cf86" stroke-opacity=".35" stroke-width="2"/>
</g>
${bulbs.join("")}
<g transform="translate(216 ${y0 - 6}) rotate(-9)">
  <rect x="-104" y="-26" width="208" height="30" rx="6" fill="url(#gold)" stroke="#5a3a10" stroke-width="2"/>
  <clipPath id="bar"><rect x="-104" y="-26" width="208" height="30" rx="6"/></clipPath>
  <g clip-path="url(#bar)"><g transform="translate(0 -26) scale(1 1.16)">${stripes}</g></g>
  <rect x="-104" y="-26" width="208" height="30" rx="6" fill="none" stroke="#5a3a10" stroke-width="2.5"/>
  <circle cx="-92" cy="-11" r="5" fill="#5a3a10"/>
</g>
<g filter="url(#glow)">
  <text x="216" y="${y0 + H / 2 + 34}" text-anchor="middle" font-family="Fr" font-weight="900" font-size="112" letter-spacing="-4" fill="url(#gold)" stroke="#6b4512" stroke-width="2.5" paint-order="stroke">BO</text>
</g>
<text x="216" y="${y0 + H - 22}" text-anchor="middle" font-family="FrI" font-style="italic" font-weight="700" font-size="22" letter-spacing="5" fill="#f3cf86">STUDIOS</text>
`;
}

const page = (inner, s) => `<!doctype html><html><head><style>
@font-face{font-family:Fr;src:url("file:///${font}") format("woff2");font-weight:100 900}
@font-face{font-family:FrI;src:url("file:///${fontIt}") format("woff2");font-weight:100 900;font-style:italic}
html,body{margin:0;background:transparent}</style></head><body>
<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">${defs}${inner}</svg></body></html>`;

const browser = await chromium.launch({ channel: "msedge" });
const ctx = await browser.newContext({ deviceScaleFactor: 1 });
const pg = await ctx.newPage();
async function render(file, w, h, svgInner, vb) {
  await pg.setViewportSize({ width: w, height: h });
  const html = `<!doctype html><html><head><style>
@font-face{font-family:Fr;src:url("file:///${font}") format("woff2");font-weight:100 900}
@font-face{font-family:FrI;src:url("file:///${fontIt}") format("woff2");font-weight:100 900;font-style:italic}
html,body{margin:0;background:transparent}svg{display:block}</style></head><body>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}" preserveAspectRatio="xMidYMid slice">${defs}${svgInner}</svg></body></html>`;
  const tmp = path.join(process.argv[3], "_r.html");
  fs.writeFileSync(tmp, html);
  await pg.goto("file:///" + tmp.split(path.sep).join("/"));
  await pg.evaluate(() => document.fonts.ready);
  await pg.waitForTimeout(150);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await pg.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
}
const res = path.join(root, "android/app/src/main/res");
const out = process.argv[3];
const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const em0 = emblem();
const em = `<g transform="translate(216 216) scale(.9) translate(-216 -210)">${em0}</g>`;
// prévia grande
await render(path.join(out, "preview.png"), 512, 512, background(432) + em, "0 0 432 432");
if (process.argv[4] !== "preview") {
  for (const [d, k] of Object.entries(dens)) {
    const fg = Math.round(108 * k), lg = Math.round(48 * k);
    await render(path.join(res, `mipmap-${d}/ic_launcher_foreground.png`), fg, fg, em, "0 0 432 432");
    await render(path.join(res, `mipmap-${d}/ic_launcher_background.png`), fg, fg, background(432), "0 0 432 432");
    // legado: emblema um pouco maior (sem a margem do ícone adaptativo), cantos arredondados / redondo
    const legacy = `<clipPath id="c"><rect x="0" y="0" width="432" height="432" rx="80"/></clipPath><g clip-path="url(#c)">${background(432)}<g transform="translate(216 216) scale(1.25) translate(-216 -216)">${em}</g></g>`;
    const round = `<clipPath id="c"><circle cx="216" cy="216" r="216"/></clipPath><g clip-path="url(#c)">${background(432)}<g transform="translate(216 216) scale(1.18) translate(-216 -216)">${em}</g></g>`;
    await render(path.join(res, `mipmap-${d}/ic_launcher.png`), lg, lg, legacy, "0 0 432 432");
    await render(path.join(res, `mipmap-${d}/ic_launcher_round.png`), lg, lg, round, "0 0 432 432");
  }
  // splash: fundo escuro, emblema central e nome do jogo
  const splashSvg = (w, h) => {
    const s = Math.min(w, h);
    const sc = (s * 0.62) / 432;
    return `<rect width="${w}" height="${h}" fill="#07060b"/><g transform="translate(${(w - 432 * (Math.max(w, h) / 432)) / 2} ${(h - 432 * (Math.max(w, h) / 432)) / 2}) scale(${Math.max(w, h) / 432})">${background(432)}</g>
<g transform="translate(${w / 2} ${h / 2 - s * 0.06}) scale(${sc}) translate(-216 -216)">${em}</g>
<text x="${w / 2}" y="${h / 2 + s * 0.34}" text-anchor="middle" font-family="Fr" font-weight="800" font-size="${s * 0.085}" fill="#f6e7c4">Box Office</text>
<text x="${w / 2}" y="${h / 2 + s * 0.42}" text-anchor="middle" font-family="FrI" font-style="italic" font-weight="600" font-size="${s * 0.06}" fill="#e9c37c">Studios</text>`;
  };
  const splashes = [];
  for (const dir of fs.readdirSync(res)) {
    const f = path.join(res, dir, "splash.png");
    if (!fs.existsSync(f)) continue;
    const b = fs.readFileSync(f); splashes.push([f, b.readUInt32BE(16), b.readUInt32BE(20)]);
  }
  for (const [f, w, h] of splashes) await render(f, w, h, splashSvg(w, h), `0 0 ${w} ${h}`);
  console.log("ok", splashes.length, "splash");
}
await browser.close();
