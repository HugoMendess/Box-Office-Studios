import { memo, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { hashStr, seededRand } from "@/game/helpers";
import { CREDIT_FONTS, GENRE_MOTIF, HEAD_PROFILE, bustArt, motifArt, pickTitleType, titleMotif, type BustOpts } from "./posterKit";

/* ------------------------------------------------------------------ */
/* Pôsteres procedurais — estilo "blockbuster"                         */
/* Cada filme ganha um pôster único e estável (mesmo título → mesmo    */
/* pôster), desenhado em SVG: cena em camadas com profundidade,        */
/* personagens com poses, luz de contorno, fumaça, faíscas, gradação   */
/* de cor de cinema, título metálico e bloco de créditos condensado.   */
/* ------------------------------------------------------------------ */

export type PosterInfo = {
  title?: string;
  genreId?: string;
  studio?: string;
  cast?: string[];
  director?: string;
  /** Diretor consagrado: ganha "UM FILME DE ..." em destaque. */
  auteur?: boolean;
  rating?: string;
  year?: number | string;
  /** Texto do rodapé (ex.: "Em breve", "18 de março"). */
  dateLabel?: string;
  /** Quantos protagonistas o filme tem (quando conhecido). */
  leads?: number;
  /** Formatos de exibição (imax, 3d): viram selos no rodapé. */
  formats?: string[];
};

type Rng = () => number;
type Pal = { top: string; bot: string; accent: string; sil: string; ink: string; glow: string; haze: string };
type P2 = [number, number];

/** Paletas por família de gênero (cada filme sorteia uma). */
const PALETTES: Record<string, Pal[]> = {
  acao: [
    { top: "#1a2433", bot: "#c2461f", accent: "#ff9b3d", sil: "#0a0c10", ink: "#fff4e0", glow: "#ffb067", haze: "#6b4a3a" },
    { top: "#0c1824", bot: "#2b5f7a", accent: "#ff8a2b", sil: "#05080c", ink: "#ffffff", glow: "#ffc27a", haze: "#3d5566" },
    { top: "#22100c", bot: "#9c2f16", accent: "#ffd27a", sil: "#0e0503", ink: "#fff1d6", glow: "#ff7a33", haze: "#6a3426" },
  ],
  super: [
    { top: "#07101f", bot: "#2c5677", accent: "#ff8a2b", sil: "#06090e", ink: "#eef5ff", glow: "#8fd3ff", haze: "#4a6b86" },
    { top: "#12060c", bot: "#8a1f2c", accent: "#ffc94d", sil: "#0b0306", ink: "#fff2e0", glow: "#ff6a5e", haze: "#6e3540" },
    { top: "#061411", bot: "#1a6a5c", accent: "#d6ff5c", sil: "#030b09", ink: "#eafff6", glow: "#5ff0c2", haze: "#2f6a60" },
    { top: "#0d0a1f", bot: "#3b2f8a", accent: "#ffb23f", sil: "#05040d", ink: "#f2efff", glow: "#a99bff", haze: "#4a4380" },
  ],
  comedia: [
    // Comédia de verdade: fundo branco, elenco recortado e título colorido.
    { top: "#ffffff", bot: "#f1f1f1", accent: "#e63946", sil: "#2a2a2a", ink: "#17181c", glow: "#ffffff", haze: "#e8e8e8" },
    { top: "#ffffff", bot: "#eef3f7", accent: "#1d6fe0", sil: "#20262e", ink: "#141820", glow: "#ffffff", haze: "#e3eaf0" },
    { top: "#fffdf6", bot: "#f6efe0", accent: "#ff7a00", sil: "#2b2116", ink: "#1b150d", glow: "#ffffff", haze: "#eee3cc" },
    { top: "#ffffff", bot: "#f4f4f4", accent: "#00a676", sil: "#222222", ink: "#151515", glow: "#ffffff", haze: "#e6e6e6" },
  ],
  holiday: [
    { top: "#0b3d2e", bot: "#1f6b45", accent: "#e63946", sil: "#04170f", ink: "#fff8ec", glow: "#ffd166", haze: "#3f7a5e" },
    { top: "#1d2b5c", bot: "#4a6bc0", accent: "#ff4d5a", sil: "#0b1230", ink: "#ffffff", glow: "#fff4c2", haze: "#7f95d6" },
  ],
  drama: [
    { top: "#efe6d8", bot: "#c9b79a", accent: "#7a4a2a", sil: "#2a2119", ink: "#1e1812", glow: "#fff6e6", haze: "#e6d6bd" },
    { top: "#dfe7ef", bot: "#9fb2c6", accent: "#2d4a6b", sil: "#1a2431", ink: "#121a24", glow: "#ffffff", haze: "#c7d4e2" },
    { top: "#f1dcd2", bot: "#c99486", accent: "#6b2a2a", sil: "#2a1414", ink: "#1f0f0f", glow: "#fff1ea", haze: "#e5bfb3" },
  ],
  terror: [
    { top: "#050506", bot: "#3b0a10", accent: "#e0102e", sil: "#000000", ink: "#f2e9e9", glow: "#ff2d4a", haze: "#3a1a1e" },
    { top: "#04080a", bot: "#1d3a33", accent: "#b8f5d0", sil: "#000203", ink: "#e9fff4", glow: "#7affc1", haze: "#20403a" },
    { top: "#0a0710", bot: "#3a2457", accent: "#e8d7ff", sil: "#030106", ink: "#f4edff", glow: "#b98bff", haze: "#3a2a52" },
  ],
  romance: [
    { top: "#2d1b4e", bot: "#f08a8a", accent: "#ffe0c2", sil: "#1a0d24", ink: "#fff5f0", glow: "#ffc4b0", haze: "#c77a8e" },
    { top: "#4a1d3a", bot: "#ff9e7a", accent: "#fff1c9", sil: "#200b19", ink: "#fff8f2", glow: "#ffd6a8", haze: "#c9786e" },
    { top: "#13294b", bot: "#e58fb1", accent: "#fff0f6", sil: "#08121f", ink: "#ffffff", glow: "#ffc2da", haze: "#9a7aa8" },
  ],
  ficcao: [
    { top: "#020512", bot: "#1b1f5e", accent: "#5ff6ff", sil: "#01020a", ink: "#e8fdff", glow: "#4de3ff", haze: "#2a3a7a" },
    { top: "#0b0220", bot: "#5b1a75", accent: "#ff4fd8", sil: "#05010d", ink: "#ffeefe", glow: "#ff7ae6", haze: "#5a2a78" },
    { top: "#02110f", bot: "#164f4a", accent: "#ffb84d", sil: "#010605", ink: "#eafffb", glow: "#ffd08a", haze: "#2a5f58" },
  ],
  fantasia: [
    { top: "#0a1a2f", bot: "#4a7a99", accent: "#ffe9a8", sil: "#06101c", ink: "#fff9e6", glow: "#ffe08a", haze: "#6f93ad" },
    { top: "#170a2a", bot: "#6a3d9a", accent: "#ffd6ff", sil: "#0b0414", ink: "#fbf0ff", glow: "#e5b3ff", haze: "#7a5aa3" },
    { top: "#0b2016", bot: "#2f7a52", accent: "#f7ffb0", sil: "#04100a", ink: "#f2fff2", glow: "#d6ff8a", haze: "#4f8a68" },
  ],
  noir: [
    { top: "#07090d", bot: "#2b3440", accent: "#e23b3b", sil: "#020304", ink: "#f2f2f2", glow: "#ffe0a3", haze: "#3a4450" },
    { top: "#0d0b07", bot: "#4a3b22", accent: "#f2c14e", sil: "#050402", ink: "#fbf3df", glow: "#ffd36b", haze: "#5a4a30" },
    { top: "#050b12", bot: "#173a52", accent: "#9ad7ff", sil: "#010407", ink: "#eef8ff", glow: "#bfe6ff", haze: "#2a4a62" },
  ],
  western: [
    { top: "#3a1c0b", bot: "#f08a2c", accent: "#ffe3a3", sil: "#1a0b03", ink: "#fff3dc", glow: "#ffc266", haze: "#b86a3a" },
    { top: "#2b1408", bot: "#c4532a", accent: "#ffd08a", sil: "#140802", ink: "#fff0dc", glow: "#ff9b52", haze: "#8a4a2a" },
  ],
  animacao: [
    { top: "#4fb8ff", bot: "#c6f2ff", accent: "#ff6b9a", sil: "#2f7a45", ink: "#ffffff", glow: "#fff7c2", haze: "#9fdcff" },
    { top: "#ff9fc6", bot: "#ffe3a3", accent: "#6c63ff", sil: "#7a4fb0", ink: "#ffffff", glow: "#ffffff", haze: "#ffd0e0" },
    { top: "#6c5cff", bot: "#ffb86b", accent: "#3df2c5", sil: "#3b2b8a", ink: "#ffffff", glow: "#fff2b3", haze: "#b39cff" },
  ],
  musical: [
    { top: "#12061f", bot: "#7a1f5c", accent: "#ffd66b", sil: "#07020d", ink: "#fff6e0", glow: "#ffe08a", haze: "#5a2a5a" },
    { top: "#0a0f2b", bot: "#c2185b", accent: "#80ffea", sil: "#04061a", ink: "#ffffff", glow: "#ff8ac0", haze: "#5a2a6a" },
  ],
  biografico: [
    { top: "#ece3d3", bot: "#b8a27c", accent: "#5a3e1e", sil: "#231b10", ink: "#1b150c", glow: "#fff8ea", haze: "#dccaa8" },
    { top: "#e4e6ea", bot: "#8a96a6", accent: "#2a3442", sil: "#141a22", ink: "#10151c", glow: "#ffffff", haze: "#c3cad4" },
  ],
  aventura: [
    { top: "#0f2a3a", bot: "#e0a458", accent: "#fff1c1", sil: "#081620", ink: "#fffaf0", glow: "#ffd98a", haze: "#7a8a70" },
    { top: "#12301f", bot: "#a7c46a", accent: "#ffe9a8", sil: "#071a10", ink: "#fbfff2", glow: "#f6ff9e", haze: "#5f8a5a" },
  ],
};
const FAMILY: Record<string, string> = {
  acao: "acao", super: "super", comedia: "comedia", holiday: "holiday", drama: "drama", biografico: "biografico",
  terror: "terror", horror: "terror", slasher: "terror", monstro: "terror", romance: "romance", musical: "musical",
  ficcao: "ficcao", fantasia: "fantasia", aventura: "aventura", thriller: "noir", suspense: "noir", crime: "noir",
  western: "western", animacao: "animacao", documentario: "drama",
};

/** Frases de efeito por gênero (traduzidas pelo dicionário da interface). */
const TAGLINES: Record<string, string[]> = {
  acao: ["Nenhuma regra. Nenhuma saída.", "A contagem regressiva começou.", "Uma última missão."],
  super: ["Todo herói tem um começo.", "O mundo precisa de um herói.", "O poder tem um preço."],
  comedia: ["Nada poderia dar errado. Tudo deu.", "A confusão está só começando.", "Prepare-se para rir."],
  holiday: ["Este Natal, tudo pode acontecer.", "A magia está no ar."],
  drama: ["Algumas histórias mudam tudo.", "A verdade tem um preço.", "Baseado em escolhas impossíveis."],
  biografico: ["Uma história real.", "O homem por trás da lenda."],
  terror: ["Não olhe para trás.", "Algo está esperando no escuro.", "Ninguém sai daqui com vida."],
  horror: ["Não olhe para trás.", "Algo está esperando no escuro."],
  slasher: ["Ninguém sai daqui com vida.", "Ele voltou."],
  monstro: ["Ele não está sozinho.", "Algo acordou."],
  romance: ["Algumas histórias de amor são para sempre.", "O amor não tem hora."],
  musical: ["Siga o ritmo do seu coração.", "O show precisa continuar."],
  ficcao: ["O futuro começa agora.", "Nós não estamos sozinhos.", "Além das estrelas."],
  fantasia: ["A lenda está prestes a despertar.", "Um reino. Um destino.", "A magia tem um preço."],
  aventura: ["A maior aventura de todas.", "O mapa é só o começo."],
  thriller: ["Ninguém é quem parece.", "Confie em ninguém."],
  suspense: ["Ninguém é quem parece.", "O silêncio também mata."],
  crime: ["Todo crime deixa um rastro.", "Na cidade, ninguém é inocente."],
  western: ["A lei chegou à cidade.", "Uma bala. Uma chance."],
  animacao: ["Uma aventura para toda a família.", "Pequeno herói. Grande coração."],
};

function hashOf(info: PosterInfo) {
  // Só título + gênero: o mesmo filme tem o mesmo pôster em todas as telas.
  return hashStr(`${(info.title || "").trim().toLowerCase()}|${info.genreId || ""}`);
}

/* ------------------------------ util ------------------------------ */

const r1 = (n: number) => Math.round(n * 10) / 10;

function hex(c: string): [number, number, number] {
  const h = c.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
/** Mistura duas cores hex (t = 0 → a, t = 1 → b). */
/** Cor hex → [r, g, b] em 0..1 (matrizes de filtro SVG). */
function rgb01(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6), 16) || 0;
  return [+(((n >> 16) & 255) / 255).toFixed(3), +(((n >> 8) & 255) / 255).toFixed(3), +((n & 255) / 255).toFixed(3)];
}

function mix(a: string, b: string, t: number) {
  const A = hex(a), B = hex(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("");
}
const pickOf = <T,>(rng: Rng, arr: T[]) => arr[Math.floor(rng() * arr.length)];

/* ---------------------------- personagens ---------------------------- */

type Pose = "stand" | "power" | "fight" | "aim" | "raise" | "cheer" | "walk" | "crouch" | "back";
type Prop = "none" | "sword" | "hammer" | "shield" | "gun" | "staff" | "bow" | "mic" | "knife";
type Body = { head: P2; sh: [P2, P2]; hip: [P2, P2]; arms: [[P2, P2], [P2, P2]]; legs: [[P2, P2], [P2, P2]] };

const T0 = { head: [0, -90] as P2, sh: [[-14, -79], [14, -79]] as [P2, P2], hip: [[-8, -47], [8, -47]] as [P2, P2] };
const POSES: Record<Pose, Body> = {
  stand: { ...T0, arms: [[[-15, -64], [-17, -48]], [[15, -64], [17, -48]]], legs: [[[-7, -25], [-9, 0]], [[7, -25], [9, 0]]] },
  back: { ...T0, arms: [[[-14, -64], [-15, -49]], [[14, -64], [15, -49]]], legs: [[[-6, -25], [-8, 0]], [[6, -25], [8, 0]]] },
  power: { ...T0, arms: [[[-22, -64], [-10, -51]], [[22, -64], [10, -51]]], legs: [[[-12, -25], [-18, 0]], [[12, -25], [18, 0]]] },
  fight: { ...T0, arms: [[[-18, -67], [-8, -79]], [[20, -69], [28, -82]]], legs: [[[-11, -26], [-20, 0]], [[11, -26], [16, 0]]] },
  aim: { ...T0, arms: [[[6, -71], [24, -78]], [[22, -78], [35, -79]]], legs: [[[-10, -25], [-16, 0]], [[10, -25], [14, 0]]] },
  raise: { ...T0, arms: [[[-16, -64], [-19, -49]], [[17, -95], [19, -110]]], legs: [[[-10, -25], [-14, 0]], [[10, -25], [14, 0]]] },
  cheer: { ...T0, arms: [[[-20, -95], [-26, -110]], [[20, -95], [26, -110]]], legs: [[[-9, -25], [-13, 0]], [[9, -25], [13, 0]]] },
  walk: { ...T0, arms: [[[-11, -64], [-6, -49]], [[14, -63], [22, -51]]], legs: [[[-3, -25], [-13, 0]], [[8, -24], [10, 0]]] },
  // Aterrissagem de herói: um joelho no chão, punho apoiado.
  crouch: { head: [9, -57], sh: [[-3, -48], [17, -50]], hip: [[-3, -25], [9, -25]], arms: [[[-16, -40], [-30, -30]], [[21, -28], [25, 0]]], legs: [[[-17, -18], [-19, 0]], [[14, -3], [30, -1]]] },
};

/** Uniforme de herói: cor principal, acabamento (luvas, botas, cinto) e emblema. */
type Suit = { main: string; trim: string; emblem: string; lenses?: boolean; emblemShape?: 0 | 1 | 2 | 3 };
type Figure = { x: number; base: number; h: number; pose: Pose; prop?: Prop; flip?: boolean; cape?: string; depth?: number; hat?: boolean; mask?: boolean; shirt?: string; pants?: string; skin?: string; face?: boolean; glowEyes?: string; chest?: string; suit?: Suit };

/** Gradiente de volume (definido no <defs> do pôster em renderização). */
let FIG_SHADE = "";
/** Modo pôster premium: personagens em silhueta com contraluz (sem rosto desenhado). */
let SILHOUETTE = false;

/** Paleta de uniformes de super-herói (principal, acabamento, emblema). */
const SUITS: Suit[] = [
  { main: "#b3202a", trim: "#1d3f8f", emblem: "#ffd23f" },
  { main: "#1f3f9a", trim: "#b3202a", emblem: "#f4f4f4" },
  { main: "#1b1d24", trim: "#c9a23a", emblem: "#f2c94c", lenses: true },
  { main: "#1f7a4d", trim: "#0e2e22", emblem: "#d6ff5c" },
  { main: "#5b2a86", trim: "#1a0f2a", emblem: "#ffb84d", lenses: true },
  { main: "#26324a", trim: "#0d1320", emblem: "#4de3ff", lenses: true },
  { main: "#d4462a", trim: "#2a2a2a", emblem: "#ffe08a" },
  { main: "#0f6e8c", trim: "#f2b33d", emblem: "#ffffff" },
];

function torsoPath(b: Body) {
  const [sl, sr] = b.sh, [hl, hr] = b.hip;
  const wl: P2 = [sl[0] + (hl[0] - sl[0]) * 0.72 + 2, sl[1] + (hl[1] - sl[1]) * 0.72];
  const wr: P2 = [sr[0] + (hr[0] - sr[0]) * 0.72 - 2, sr[1] + (hr[1] - sr[1]) * 0.72];
  const mid: P2 = [(sl[0] + sr[0]) / 2, (sl[1] + sr[1]) / 2 - 3];
  // Tronco em V: ombros arredondados, peito, cintura mais fina e quadril.
  return `M${sl[0] - 3} ${sl[1] + 3} Q${sl[0] - 2} ${sl[1] - 3} ${sl[0] + 4} ${sl[1] - 2} Q${mid[0]} ${mid[1]} ${sr[0] - 4} ${sr[1] - 2} Q${sr[0] + 2} ${sr[1] - 3} ${sr[0] + 3} ${sr[1] + 3} C${sr[0] + 2} ${sr[1] + 14} ${wr[0] + 1} ${wr[1] - 8} ${wr[0] - 0.5} ${wr[1]} L${hr[0] + 1.5} ${hr[1] + 3} L${hl[0] - 1.5} ${hl[1] + 3} L${wl[0] + 0.5} ${wl[1]} C${wl[0] - 1} ${wl[1] - 8} ${sl[0] - 2} ${sl[1] + 14} ${sl[0] - 3} ${sl[1] + 3} Z`;
}

/** Membro afunilado (coxa→joelho, braço→cotovelo...) com juntas arredondadas. */
function taper(a: P2, b: P2, wa: number, wb: number, fill: string, k: string): ReactNode {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const pt = (p: P2, w: number, s: number) => `${r1(p[0] + nx * w * s / 2)} ${r1(p[1] + ny * w * s / 2)}`;
  return (
    <g key={k} fill={fill}>
      <path d={`M${pt(a, wa, 1)} L${pt(b, wb, 1)} L${pt(b, wb, -1)} L${pt(a, wa, -1)} Z`} />
      <circle cx={a[0]} cy={a[1]} r={wa / 2} />
      <circle cx={b[0]} cy={b[1]} r={wb / 2} />
    </g>
  );
}

/** Segmentos dos membros: parte de cima (coxa/braço) e de baixo (canela/antebraço). */
function limbSegs(b: Body, which: "arms" | "legs", part: 0 | 1) {
  const set = which === "arms" ? b.arms : b.legs;
  const roots = which === "arms" ? b.sh : b.hip;
  return set.map(([j, e], i) => part === 0 ? `M${roots[i][0]} ${roots[i][1]} L${j[0]} ${j[1]}` : `M${j[0]} ${j[1]} L${e[0]} ${e[1]}`).join(" ");
}

function propShape(prop: Prop, b: Body, color: string, accent: string, k: string): ReactNode {
  const h = b.arms[1][1], l = b.arms[0][1];
  switch (prop) {
    case "sword": return <g key={k}><path d={`M${h[0]} ${h[1] + 4} L${h[0] + 5} ${h[1] - 46}`} stroke={color} strokeWidth={2.8} strokeLinecap="round" /><path d={`M${h[0] - 6} ${h[1] - 3} L${h[0] + 7} ${h[1] - 6}`} stroke={color} strokeWidth={2.4} strokeLinecap="round" /></g>;
    case "hammer": return <g key={k}><path d={`M${h[0]} ${h[1] + 8} L${h[0]} ${h[1] - 18}`} stroke={color} strokeWidth={2.8} /><rect x={h[0] - 8} y={h[1] - 29} width={16} height={11} rx={1.5} fill={color} /></g>;
    case "shield": return <g key={k}><circle cx={l[0] - 2} cy={l[1] - 4} r={13} fill={color} /><circle cx={l[0] - 2} cy={l[1] - 4} r={10} fill="none" stroke={accent} strokeWidth={2.2} opacity={0.9} /><circle cx={l[0] - 2} cy={l[1] - 4} r={3.6} fill={accent} opacity={0.9} /></g>;
    case "gun": return <path key={k} d={`M${h[0] - 2} ${h[1]} L${h[0] + 15} ${h[1] - 1.5}`} stroke={color} strokeWidth={3.6} strokeLinecap="round" />;
    case "staff": return <g key={k}><path d={`M${h[0]} ${h[1] + 40} L${h[0] + 1} ${h[1] - 42}`} stroke={color} strokeWidth={2.4} strokeLinecap="round" /><circle cx={h[0] + 1} cy={h[1] - 45} r={4} fill={accent} /><circle cx={h[0] + 1} cy={h[1] - 45} r={9} fill={accent} opacity={0.25} /></g>;
    case "bow": return <path key={k} d={`M${h[0] - 2} ${h[1] - 24} Q${h[0] + 14} ${h[1]} ${h[0] - 2} ${h[1] + 24}`} stroke={color} strokeWidth={2.2} fill="none" />;
    case "mic": return <g key={k}><path d={`M${h[0]} ${h[1]} L${h[0] - 2} ${h[1] + 9}`} stroke={color} strokeWidth={2.4} /><circle cx={h[0]} cy={h[1] - 2} r={3.2} fill={color} /></g>;
    case "knife": return h[1] > -70
      ? <path key={k} d={`M${h[0] - 2} ${h[1] + 2} L${h[0] + 1} ${h[1] + 24} L${h[0] + 4} ${h[1] + 2} Z`} fill={color} />
      : <path key={k} d={`M${h[0]} ${h[1] + 2} L${h[0] + 3} ${h[1] - 16} L${h[0] + 6} ${h[1] - 3} Z`} fill={color} />;
    default: return null;
  }
}

/** Desenha um personagem com pose, adereço, capa e luz de contorno. */
function person(f: Figure, fill: string, rim: string | null, accent: string, propColor: string, k: string): ReactNode {
  const b = POSES[f.pose];
  const u = f.h / 100;
  // Cabelo varia por personagem (0 = raspado/capacete, 1 = curto, 2 = comprido, 3 = rabo de cavalo).
  const hair = Math.abs(Math.round(f.x * 7 + f.h * 3)) % 4;
  const hairColor = ["#2a1a10", "#4a2e1a", "#c99a5b", "#111111"][Math.abs(Math.round(f.x + f.h)) % 4];
  const suit = f.suit;
  const parts = (color: string, isRim: boolean) => {
    const shirt = !isRim && suit ? suit.main : !isRim && f.shirt ? f.shirt : color;
    const pants = !isRim && suit ? suit.main : !isRim && f.pants ? f.pants : color;
    const skin = !isRim && suit ? suit.main : !isRim && f.skin ? f.skin : color;
    // Botas e luvas: um tom mais escuro (ou o acabamento do uniforme).
    const boot = isRim || color.startsWith("url") ? color : suit ? suit.trim : mix(pants, "#000000", 0.38);
    const glove = isRim || color.startsWith("url") ? color : suit ? suit.trim : skin;
    return (
      <>
        {f.cape && <path d={`M${b.sh[0][0]} ${b.sh[0][1]} L${b.sh[1][0]} ${b.sh[1][1]} C${b.sh[1][0] + 12} ${b.sh[1][1] + 30} ${b.sh[1][0] + 22} ${b.sh[1][1] + 62} ${b.sh[1][0] + 16} ${-2} Q${0} ${6} ${b.sh[0][0] - 16} ${-4} C${b.sh[0][0] - 20} ${b.sh[0][1] + 50} ${b.sh[0][0] - 8} ${b.sh[0][1] + 24} ${b.sh[0][0]} ${b.sh[0][1]} Z`} fill={isRim ? color : f.cape} />}
        {b.legs.map(([j, e], i) => {
          const knee: P2 = [j[0] + (e[0] - j[0]) * 0.5, j[1] + (e[1] - j[1]) * 0.5];
          return <g key={"lg" + i}>{taper(b.hip[i], j, 13.5, 9.6, pants, "th")}{taper(j, e, 9.6, 6.4, pants, "sh")}{taper(knee, e, 8.4, 7, boot, "bt")}<path d={`M${r1(e[0] - (i ? 2.5 : 6.5))} ${r1(e[1] + 0.5)} Q${r1(e[0] + (i ? 7 : 2))} ${r1(e[1] + 1)} ${r1(e[0] + (i ? 6.5 : 2.5))} ${r1(e[1] - 2.5)} L${r1(e[0] + (i ? 1 : -3))} ${r1(e[1] - 4)} Z`} fill={boot} /></g>;
        })}
        <path d={torsoPath(b)} fill={shirt} />
        {!isRim && !color.startsWith("url") && (
          <g>
            {/* Peitoral e abdômen: volume no tronco. */}
            <path d={`M${r1((b.sh[0][0] + b.sh[1][0]) / 2)} ${r1(b.sh[0][1] + 3)} L${r1((b.hip[0][0] + b.hip[1][0]) / 2)} ${r1(b.hip[0][1] - 2)}`} stroke={mix(shirt, "#000000", 0.35)} strokeWidth={0.7} opacity={0.6} />
            <path d={`M${r1(b.sh[0][0] + 3)} ${r1(b.sh[0][1] + 10)} Q${r1((b.sh[0][0] + b.sh[1][0]) / 2)} ${r1(b.sh[0][1] + 15)} ${r1(b.sh[1][0] - 3)} ${r1(b.sh[1][1] + 10)}`} stroke={mix(shirt, "#000000", 0.3)} strokeWidth={0.6} fill="none" opacity={0.55} />
            {/* Cinto. */}
            <path d={`M${r1(b.hip[0][0] - 2)} ${r1(b.hip[0][1] - 1)} L${r1(b.hip[1][0] + 2)} ${r1(b.hip[1][1] - 1)}`} stroke={suit ? suit.trim : mix(pants, "#000000", 0.5)} strokeWidth={2.6} />
            {suit && <rect x={r1((b.hip[0][0] + b.hip[1][0]) / 2 - 2)} y={r1(b.hip[0][1] - 2.6)} width={4} height={3.2} rx={0.6} fill={suit.emblem} />}
          </g>
        )}
        {b.arms.map(([j, e], i) => {
          const fore: P2 = [j[0] + (e[0] - j[0]) * 0.45, j[1] + (e[1] - j[1]) * 0.45];
          return <g key={"ar" + i}>{taper(b.sh[i], j, 9.6, 7.2, shirt, "ua")}{taper(j, e, 7.2, 5.4, shirt, "fa")}{suit && taper(fore, e, 6.2, 5.6, glove, "gl")}<ellipse cx={e[0]} cy={e[1]} rx={3.4} ry={3.9} fill={suit ? glove : skin} /></g>;
        })}
        {!isRim && suit && (() => {
          const cx = (b.sh[0][0] + b.sh[1][0]) / 2, cy = b.sh[0][1] + 9;
          const sh = suit.emblemShape ?? 0;
          return <g key="emb">
            {sh === 0 && <path d={`M${r1(cx)} ${r1(cy - 5.5)} L${r1(cx + 6)} ${r1(cy)} L${r1(cx)} ${r1(cy + 5.5)} L${r1(cx - 6)} ${r1(cy)} Z`} fill={suit.emblem} stroke={suit.trim} strokeWidth={0.6} />}
            {sh === 1 && <path d={`M${r1(cx)} ${r1(cy - 6)} L${r1(cx + 1.8)} ${r1(cy - 1.8)} L${r1(cx + 6)} ${r1(cy - 1.5)} L${r1(cx + 2.6)} ${r1(cy + 1.4)} L${r1(cx + 3.8)} ${r1(cy + 5.6)} L${r1(cx)} ${r1(cy + 3.2)} L${r1(cx - 3.8)} ${r1(cy + 5.6)} L${r1(cx - 2.6)} ${r1(cy + 1.4)} L${r1(cx - 6)} ${r1(cy - 1.5)} L${r1(cx - 1.8)} ${r1(cy - 1.8)} Z`} fill={suit.emblem} />}
            {sh === 2 && <g><circle cx={r1(cx)} cy={r1(cy)} r={4.6} fill={suit.emblem} opacity={0.35} /><circle cx={r1(cx)} cy={r1(cy)} r={2.8} fill={suit.emblem} /></g>}
            {sh === 3 && <path d={`M${r1(cx - 7)} ${r1(cy - 3)} L${r1(cx + 7)} ${r1(cy - 3)} L${r1(cx)} ${r1(cy + 6)} Z`} fill={suit.emblem} stroke={suit.trim} strokeWidth={0.6} />}
          </g>;
        })()}
        <path d={`M${b.head[0] - 3.4} ${b.head[1] + 4} L${(b.sh[0][0] + b.sh[1][0]) / 2 - 5} ${(b.sh[0][1] + b.sh[1][1]) / 2 + 1} L${(b.sh[0][0] + b.sh[1][0]) / 2 + 5} ${(b.sh[0][1] + b.sh[1][1]) / 2 + 1} L${b.head[0] + 3.4} ${b.head[1] + 4} Z`} fill={skin} />
        <path d={`M${b.head[0] - 6} ${b.head[1] - 1} Q${b.head[0] - 6.4} ${b.head[1] - 8.2} ${b.head[0]} ${b.head[1] - 8.2} Q${b.head[0] + 6.4} ${b.head[1] - 8.2} ${b.head[0] + 6} ${b.head[1] - 1} Q${b.head[0] + 5.6} ${b.head[1] + 5.4} ${b.head[0] + 1.2} ${b.head[1] + 7.6} Q${b.head[0]} ${b.head[1] + 8} ${b.head[0] - 1.2} ${b.head[1] + 7.6} Q${b.head[0] - 5.6} ${b.head[1] + 5.4} ${b.head[0] - 6} ${b.head[1] - 1} Z`} fill={skin} />
        {!f.hat && !f.mask && !(suit && suit.lenses) && hair !== 0 && (
          <path fill={isRim ? color : f.skin ? hairColor : color} d={
            hair === 1 ? `M${b.head[0] - 6.8} ${b.head[1] - 1} Q${b.head[0] - 7} ${b.head[1] - 9.5} ${b.head[0]} ${b.head[1] - 9} Q${b.head[0] + 7.5} ${b.head[1] - 9} ${b.head[0] + 6.8} ${b.head[1] - 1} Q${b.head[0]} ${b.head[1] - 5} ${b.head[0] - 6.8} ${b.head[1] - 1} Z`
            : hair === 2 ? `M${b.head[0] - 7} ${b.head[1] + 1} Q${b.head[0] - 8} ${b.head[1] - 10} ${b.head[0]} ${b.head[1] - 9.5} Q${b.head[0] + 8} ${b.head[1] - 10} ${b.head[0] + 7} ${b.head[1] + 1} L${b.head[0] + 8.5} ${b.head[1] + 13} L${b.head[0] + 4} ${b.head[1] + 11} L${b.head[0] + 5} ${b.head[1] - 2} L${b.head[0] - 5} ${b.head[1] - 2} L${b.head[0] - 4} ${b.head[1] + 11} L${b.head[0] - 8.5} ${b.head[1] + 13} Z`
            : `M${b.head[0] - 6.8} ${b.head[1] - 1} Q${b.head[0] - 7} ${b.head[1] - 9.5} ${b.head[0]} ${b.head[1] - 9} Q${b.head[0] + 7} ${b.head[1] - 9.5} ${b.head[0] + 6.8} ${b.head[1] - 2} Q${b.head[0] + 12} ${b.head[1] - 3} ${b.head[0] + 11} ${b.head[1] + 9} Q${b.head[0] + 8} ${b.head[1] + 2} ${b.head[0] + 5} ${b.head[1] - 3} Q${b.head[0]} ${b.head[1] - 5} ${b.head[0] - 6.8} ${b.head[1] - 1} Z`
          } />
        )}
        {f.hat && <g fill={isRim ? color : pants}><ellipse cx={b.head[0]} cy={b.head[1] - 5} rx={13} ry={2.4} /><rect x={b.head[0] - 7} y={b.head[1] - 14} width={14} height={9} rx={3} /></g>}
        {!isRim && f.mask && <g><ellipse cx={b.head[0]} cy={b.head[1] + 0.5} rx={6.2} ry={7} fill="#e9e4d8" /><ellipse cx={b.head[0] - 2.4} cy={b.head[1] - 1} rx={1.4} ry={1.9} fill="#000" /><ellipse cx={b.head[0] + 2.4} cy={b.head[1] - 1} rx={1.4} ry={1.9} fill="#000" /></g>}
        {!isRim && f.face && <g><circle cx={b.head[0] - 2.4} cy={b.head[1] - 1} r={1.1} fill="#1b1b2f" /><circle cx={b.head[0] + 2.4} cy={b.head[1] - 1} r={1.1} fill="#1b1b2f" /><path d={`M${b.head[0] - 3} ${b.head[1] + 2.4} Q${b.head[0]} ${b.head[1] + 5.4} ${b.head[0] + 3} ${b.head[1] + 2.4}`} stroke="#1b1b2f" strokeWidth={1} fill="none" strokeLinecap="round" /></g>}
        {!isRim && suit && (
          <g>
            <path d={`M${b.head[0] - 6} ${b.head[1] + 1} Q${b.head[0]} ${b.head[1] + 9} ${b.head[0] + 6} ${b.head[1] + 1} L${b.head[0] + 4} ${b.head[1] + 6} Q${b.head[0]} ${b.head[1] + 8.6} ${b.head[0] - 4} ${b.head[1] + 6} Z`} fill={suit.lenses ? suit.main : (f.skin || "#e0ac7f")} />
            <path d={`M${b.head[0] - 5} ${b.head[1] - 2.4} L${b.head[0] - 1} ${b.head[1] - 0.8} L${b.head[0] - 1.6} ${b.head[1] + 0.8} L${b.head[0] - 4.6} ${b.head[1]} Z`} fill={suit.lenses ? "#ffffff" : "#f4f4f4"} opacity={0.95} />
            <path d={`M${b.head[0] + 5} ${b.head[1] - 2.4} L${b.head[0] + 1} ${b.head[1] - 0.8} L${b.head[0] + 1.6} ${b.head[1] + 0.8} L${b.head[0] + 4.6} ${b.head[1]} Z`} fill={suit.lenses ? "#ffffff" : "#f4f4f4"} opacity={0.95} />
          </g>
        )}
        {!isRim && !suit && !f.face && !f.mask && f.skin && (
          <g stroke="#1a1010" strokeWidth={0.9} strokeLinecap="round" opacity={0.75}>
            <path d={`M${b.head[0] - 3.6} ${b.head[1] - 1.2} L${b.head[0] - 1.2} ${b.head[1] - 0.8}`} />
            <path d={`M${b.head[0] + 1.2} ${b.head[1] - 0.8} L${b.head[0] + 3.6} ${b.head[1] - 1.2}`} />
            <path d={`M${b.head[0] - 1.4} ${b.head[1] + 4} L${b.head[0] + 1.4} ${b.head[1] + 4}`} strokeWidth={0.6} opacity={0.6} />
          </g>
        )}
        {!isRim && f.glowEyes && <g fill={f.glowEyes}><rect x={b.head[0] - 4} y={b.head[1] - 2} width={3} height={1.3} rx={0.6} /><rect x={b.head[0] + 1} y={b.head[1] - 2} width={3} height={1.3} rx={0.6} /></g>}
        {!isRim && f.chest && <circle cx={(b.sh[0][0] + b.sh[1][0]) / 2} cy={(b.sh[0][1] + b.hip[0][1]) / 2 - 8} r={2.6} fill={f.chest} />}
        {f.prop && f.prop !== "none" && (isRim ? <g opacity={0.9}>{propShape(f.prop, b, color, color, "rp")}</g> : propShape(f.prop, b, propColor, accent, "p"))}
      </>
    );
  };
  const d = 1.1 / u;
  if (SILHOUETTE) {
    const glowId = FIG_SHADE.replace(/-fshade$/, "-rimglow");
    const eyes = f.glowEyes || (suit && suit.lenses ? "#ffffff" : null);
    return (
      <g key={k} transform={`translate(${r1(f.x)} ${r1(f.base)}) scale(${r1((f.flip ? -1 : 1) * u * 100) / 100} ${r1(u * 100) / 100})`}>
        <ellipse cx={0} cy={0.5} rx={26} ry={3.4} fill="#000000" opacity={0.45} />
        {rim && <g opacity={0.55} filter={`url(#${glowId})`}>{parts(rim, true)}</g>}
        {rim && <g opacity={0.95} transform={`translate(${r1(d * 0.9)} ${r1(-d * 0.5)})`}>{parts(rim, true)}</g>}
        {rim && <g opacity={0.7} transform={`translate(${r1(-d * 0.9)} ${r1(-d * 0.5)})`}>{parts(rim, true)}</g>}
        {parts(fill, true)}
        {eyes && <g fill={eyes}><rect x={b.head[0] - 4} y={b.head[1] - 2} width={3} height={1.1} rx={0.5} /><rect x={b.head[0] + 1} y={b.head[1] - 2} width={3} height={1.1} rx={0.5} /></g>}
        {suit && <circle cx={(b.sh[0][0] + b.sh[1][0]) / 2} cy={b.sh[0][1] + 9} r={2.2} fill={suit.emblem} opacity={0.85} />}
      </g>
    );
  }
  return (
    <g key={k} transform={`translate(${r1(f.x)} ${r1(f.base)}) scale(${r1((f.flip ? -1 : 1) * u * 100) / 100} ${r1(u * 100) / 100})`}>
      <ellipse cx={0} cy={0.5} rx={24} ry={3.2} fill="#000000" opacity={0.35} />
      {rim && <g opacity={0.85} transform={`translate(${r1(d)} ${r1(-d * 0.4)})`}>{parts(rim, true)}</g>}
      {rim && <g opacity={0.6} transform={`translate(${r1(-d)} ${r1(-d * 0.4)})`}>{parts(rim, true)}</g>}
      {parts(fill, false)}
      {FIG_SHADE && <g style={{ mixBlendMode: "multiply" }} opacity={0.62}>{parts(`url(#${FIG_SHADE})`, true)}</g>}
    </g>
  );
}

/** Time em formação de pirâmide (estilo pôster de equipe de heróis). */
function teamLayout(rng: Rng, n: number, base: number, centerH: number): Figure[] {
  const poses: Pose[] = ["power", "stand", "fight", "raise", "aim", "walk"];
  const props: Prop[] = ["hammer", "shield", "bow", "gun", "sword", "staff", "none", "none"];
  const out: Figure[] = [];
  const slots: { dx: number; db: number; s: number }[] = [
    { dx: 0, db: 0, s: 1 },
    { dx: -40, db: -8, s: 0.84 }, { dx: 40, db: -8, s: 0.84 },
    { dx: -72, db: -15, s: 0.72 }, { dx: 72, db: -15, s: 0.72 },
    { dx: -20, db: 10, s: 0.62 },
  ];
  const take = Math.max(1, Math.min(slots.length, n));
  for (let i = 0; i < take; i++) {
    const sl = slots[i];
    const pose: Pose = i === 0 ? pickOf(rng, ["power", "stand", "raise"] as Pose[]) : i === 5 ? "crouch" : pickOf(rng, poses);
    const prop: Prop = pose === "raise" ? pickOf(rng, ["hammer", "sword", "staff"] as Prop[]) : pickOf(rng, props);
    out.push({ x: 100 + sl.dx + (rng() - 0.5) * 6, base: base + sl.db, h: centerH * sl.s, pose, prop, flip: sl.dx > 0 ? rng() < 0.8 : sl.dx < 0 ? rng() < 0.2 : rng() < 0.5, depth: i === 0 ? 0 : i <= 2 ? 1 : i <= 4 ? 2 : 0 });
  }
  // Desenha de trás para a frente.
  return out.sort((a, b) => (b.depth || 0) - (a.depth || 0) || a.base - b.base);
}

/* ------------------------------ cenário ------------------------------ */

function blobs(rng: Rng, n: number, x: P2, y: P2, rr: P2, fill: string, k: string, op: P2 = [0.3, 0.6]) {
  return (
    <g key={k} fill={fill}>
      {Array.from({ length: n }, (_, i) => <ellipse key={i} cx={r1(x[0] + rng() * (x[1] - x[0]))} cy={r1(y[0] + rng() * (y[1] - y[0]))} rx={r1(rr[0] + rng() * (rr[1] - rr[0]))} ry={r1((rr[0] + rng() * (rr[1] - rr[0])) * 0.6)} opacity={r1((op[0] + rng() * (op[1] - op[0])) * 100) / 100} />)}
    </g>
  );
}

function embers(rng: Rng, n: number, fill: string, k: string, y: P2 = [0, 300]) {
  return (
    <g key={k} fill={fill}>
      {Array.from({ length: n }, (_, i) => <circle key={i} cx={r1(rng() * 200)} cy={r1(y[0] + rng() * (y[1] - y[0]))} r={r1(0.3 + rng() * 1.1)} opacity={r1((0.4 + rng() * 0.6) * 100) / 100} />)}
    </g>
  );
}

function stars(rng: Rng, n: number, fill: string, k: string, maxY = 180) {
  return (
    <g key={k} fill={fill}>
      {Array.from({ length: n }, (_, i) => <circle key={i} cx={r1(rng() * 200)} cy={r1(rng() * maxY)} r={r1(0.3 + rng() * 0.9)} opacity={r1((0.3 + rng() * 0.7) * 100) / 100} />)}
    </g>
  );
}

function shafts(cx: number, cy: number, n: number, spread: number, fill: string, k: string, op = 0.1) {
  return (
    <g key={k} fill={fill} opacity={op}>
      {Array.from({ length: n }, (_, i) => {
        const a = Math.PI / 2 + (i / Math.max(1, n - 1) - 0.5) * spread;
        const w = 0.035;
        return <polygon key={i} points={`${cx},${cy} ${r1(cx + Math.cos(a - w) * 420)},${r1(cy + Math.sin(a - w) * 420)} ${r1(cx + Math.cos(a + w) * 420)},${r1(cy + Math.sin(a + w) * 420)}`} />;
      })}
    </g>
  );
}

function debris(rng: Rng, n: number, y: P2, fill: string, k: string, size: P2 = [3, 10]) {
  return (
    <g key={k} fill={fill}>
      {Array.from({ length: n }, (_, i) => {
        const cx = rng() * 210 - 5, cy = y[0] + rng() * (y[1] - y[0]), s = size[0] + rng() * (size[1] - size[0]);
        const pts = Array.from({ length: 5 }, (_, j) => { const a = (j / 5) * Math.PI * 2 + rng() * 0.6; const rr = s * (0.5 + rng() * 0.6); return `${r1(cx + Math.cos(a) * rr)},${r1(cy + Math.sin(a) * rr * 0.7)}`; });
        return <polygon key={i} points={pts.join(" ")} />;
      })}
    </g>
  );
}

function mountains(rng: Rng, base: number, fill: string, k: string, peakMin = 60, peakMax = 130, opacity = 1) {
  const pts: string[] = [`-10,${base + 10}`];
  let x = -10;
  while (x < 210) {
    const pw = 26 + rng() * 40;
    const ph = peakMin + rng() * (peakMax - peakMin);
    pts.push(`${r1(x + pw * 0.45)},${r1(base - ph * 0.8)}`, `${r1(x + pw / 2)},${r1(base - ph)}`);
    x += pw;
    pts.push(`${r1(x)},${r1(base - ph * (0.2 + rng() * 0.3))}`);
  }
  pts.push(`210,${base + 10}`);
  return <polygon key={k} points={pts.join(" ")} fill={fill} opacity={opacity} />;
}

/** Rua de cidade em perspectiva com prédios (destruídos ou não). */
function cityStreet(rng: Rng, pal: Pal, vx: number, vy: number, ruined: boolean, k: string, hs = 1) {
  const out: ReactNode[] = [];
  const slope = (300 - vy) / 150;
  const groundAt = (x: number) => vy + Math.abs(x - vx) * slope;
  // Silhueta distante no ponto de fuga.
  for (let i = 0; i < 9; i++) {
    const x = vx - 34 + i * 8 + rng() * 3, h = 8 + rng() * 26;
    out.push(<rect key={`fs${i}`} x={r1(x)} y={r1(vy - h)} width={r1(6 + rng() * 4)} height={r1(h + 2)} fill={mix(pal.sil, pal.haze, 0.7)} />);
  }
  out.push(<polygon key="street" points={`${vx - 2},${vy} ${vx + 2},${vy} 260,300 -60,300`} fill={mix(pal.sil, pal.haze, 0.15)} />);
  for (let i = 0; i < 6; i++) {
    const t0 = Math.pow(i / 6, 1.6), t1 = Math.pow((i + 0.45) / 6, 1.6);
    const y0 = vy + (300 - vy) * t0, y1 = vy + (300 - vy) * t1;
    const w0 = 0.4 + t0 * 3, w1 = 0.4 + t1 * 3;
    out.push(<polygon key={`ln${i}`} points={`${r1(vx - w0 / 2)},${r1(y0)} ${r1(vx + w0 / 2)},${r1(y0)} ${r1(vx + w1 / 2)},${r1(y1)} ${r1(vx - w1 / 2)},${r1(y1)}`} fill={pal.glow} opacity={0.35} />);
  }
  for (const side of [-1, 1]) {
    const edges = [5, 12, 22, 36, 56, 86, 130];
    for (let i = 0; i < edges.length - 1; i++) {
      const xin = vx + side * edges[i], xout = vx + side * edges[i + 1];
      const k1 = (1.3 + rng() * 1.6) * hs;
      const tin = vy - Math.abs(xin - vx) * k1 - 6, tout = vy - Math.abs(xout - vx) * k1 - 10;
      const bin = groundAt(xin), bout = groundAt(xout);
      const top: string[] = [`${r1(xin)},${r1(tin)}`];
      if (ruined && rng() < 0.7) {
        const steps = 3 + Math.floor(rng() * 3);
        for (let s = 1; s < steps; s++) {
          const t = s / steps;
          const x = xin + (xout - xin) * t, y = tin + (tout - tin) * t;
          top.push(`${r1(x)},${r1(y + (rng() < 0.5 ? rng() * 22 : -rng() * 4))}`);
        }
      }
      top.push(`${r1(xout)},${r1(tout)}`);
      const fill = mix(pal.sil, pal.haze, 0.5 * (1 - i / (edges.length - 1)));
      out.push(<polygon key={`b${side}${i}`} points={`${top.join(" ")} ${r1(xout)},${r1(bout)} ${r1(xin)},${r1(bin)}`} fill={fill} />);
      // Janelas acesas.
      for (let w = 0; w < 7; w++) {
        if (rng() > 0.4) continue;
        const t = 0.15 + rng() * 0.7, sy = 0.15 + rng() * 0.75;
        const x = xin + (xout - xin) * t;
        const yTop = tin + (tout - tin) * t, yBot = bin + (bout - bin) * t;
        const y = yTop + (yBot - yTop) * sy;
        const sz = 0.6 + (Math.abs(x - vx) / 130) * 2.2;
        out.push(<rect key={`w${side}${i}${w}`} x={r1(x)} y={r1(y)} width={r1(sz)} height={r1(sz * 1.4)} fill={pal.accent} opacity={0.55} />);
      }
    }
  }
  return <g key={k}>{out}</g>;
}

function fire(x: number, base: number, s: number, pal: Pal, k: string) {
  return (
    <g key={k}>
      <circle cx={x} cy={base - s * 0.6} r={s * 2.4} fill={pal.accent} opacity={0.18} />
      <path d={`M${x - s} ${base} Q${x - s * 0.9} ${base - s * 1.3} ${x - s * 0.2} ${base - s * 2.2} Q${x} ${base - s * 1.2} ${x + s * 0.3} ${base - s * 1.8} Q${x + s * 1.1} ${base - s * 1.1} ${x + s} ${base} Z`} fill={pal.accent} opacity={0.9} />
      <path d={`M${x - s * 0.5} ${base} Q${x - s * 0.4} ${base - s * 0.8} ${x} ${base - s * 1.3} Q${x + s * 0.5} ${base - s * 0.7} ${x + s * 0.5} ${base} Z`} fill={pal.glow} />
    </g>
  );
}

function car(x: number, base: number, s: number, fill: string, k: string, flipped = false) {
  return (
    <g key={k} transform={`translate(${x} ${base}) ${flipped ? "rotate(168)" : ""} scale(${s})`} fill={fill}>
      <path d="M-20 0 L-20 -7 L-12 -8 L-7 -14 L8 -14 L13 -8 L20 -7 L20 0 Z" />
      <circle cx={-12} cy={0} r={4} /><circle cx={12} cy={0} r={4} />
    </g>
  );
}

function profilePath(fx: number, by: number, s: number, flip: boolean) {
  // Perfil de rosto + ombros, virado para a direita (flip → esquerda).
  const P = (x: number, y: number) => `${r1(fx + (flip ? -x : x) * s)} ${r1(by + y * s)}`;
  return `M${P(-70, 0)} C${P(-70, -60)} ${P(-40, -85)} ${P(-15, -95)} C${P(-30, -110)} ${P(-34, -140)} ${P(-28, -165)} C${P(-22, -195)} ${P(5, -212)} ${P(30, -208)} C${P(52, -204)} ${P(62, -184)} ${P(60, -162)} L${P(70, -144)} L${P(60, -140)} C${P(62, -128)} ${P(58, -118)} ${P(48, -116)} C${P(46, -104)} ${P(42, -96)} ${P(32, -92)} C${P(60, -82)} ${P(90, -60)} ${P(95, 0)} Z`;
}

function dragon(x: number, y: number, s: number, fill: string, k: string) {
  return (
    <g key={k} transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
      <path d="M-30 4 Q-10 -2 0 2 Q12 -2 26 -8 L30 -6 L24 -2 Q16 2 6 6 Q-8 10 -30 4 Z" />
      <path d="M-4 2 Q-14 -22 -36 -30 Q-24 -16 -26 -6 Q-14 -8 -4 2 Z" />
      <path d="M4 2 Q8 -26 30 -36 Q22 -20 24 -8 Q14 -6 4 2 Z" />
      <path d="M-30 4 Q-42 8 -50 2 Q-40 10 -28 8 Z" />
    </g>
  );
}

function deadTree(x: number, base: number, h: number, stroke: string, k: string) {
  return (
    <g key={k} stroke={stroke} strokeLinecap="round" fill="none">
      <path d={`M${x} ${base} L${x + 2} ${base - h}`} strokeWidth={5} />
      <path d={`M${x + 1} ${base - h * 0.55} L${x - h * 0.3} ${base - h * 0.85} M${x + 1} ${base - h * 0.7} L${x + h * 0.32} ${base - h * 0.98} M${x + 2} ${base - h * 0.85} L${x + h * 0.12} ${base - h * 1.1} M${x - h * 0.18} ${base - h * 0.72} L${x - h * 0.36} ${base - h * 0.7}`} strokeWidth={2.2} />
    </g>
  );
}

function leaf(x: number, y: number, s: number, rot: number, fill: string, k: string) {
  return <path key={k} transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} fill={fill} d="M0 0 C10 -20 40 -28 70 -20 C50 -6 30 6 0 0 Z M10 -4 L60 -18" />;
}

const SKIN = ["#f1c7a5", "#d9a27a", "#a8704a", "#7a4a2e", "#f5d6bf"];

/* ----------------------------- ilustração ----------------------------- */

/** Títulos com máquinas/criaturas gigantes no plural: um herói na frente e os gigantes ao fundo. */
const GIANTS_RE = /\b(transformers?|robôs|robos|robots|máquinas|maquinas|mechas?|titãs|titas|titans|gigantes|giants|colossos|colossi|jaegers?|autobots|decepticons|androides|androids|ciborgues|cyborgs|sentinelas|sentinels|megazords?|gundams?)\b/i;
/** Nome de grupo/equipe no plural: vários protagonistas. */
const TEAM_RE = /^(os|as)\s+\S+|\b(guardiões|guardioes|vingadores|defensores|heróis|herois|liga|esquadrão|esquadrao|equipe|legião|legiao|tropa|irmãos|irmaos|amigos|aliados|rebeldes|mercenários|mercenarios|caçadores|cacadores|cavaleiros|guerreiros|agentes|espiões|espioes|justiceiros|avengers|guardians|squad|league|team|legion|brothers|friends|heroes|warriors|knights|hunters|agents|expendables)\b/i;

/** Quantos protagonistas desenhar e se há gigantes ao fundo, a partir do elenco ou do título. */
export function posterCastPlan(title: string, family: string, leads: number | undefined, r0: number): { n: number; giants: boolean } {
  const main = title.split(":")[0];
  const giants = GIANTS_RE.test(main);
  if (leads && leads > 0) return { n: leads, giants };
  if (giants) return { n: 1, giants };
  if (TEAM_RE.test(main)) return { n: 3 + Math.floor(r0 * 3), giants };
  if (["comedia", "holiday", "animacao", "romance"].includes(family)) return { n: 2 + Math.floor(r0 * 2), giants };
  return { n: 1, giants };
}

/** Robô/mecha gigante (silhueta com placas, visor aceso e núcleo no peito). */
function giantRobot(cx: number, base: number, s: number, fill: string, edge: string, glow: string, flip: boolean, k: string): ReactNode {
  const f = flip ? -1 : 1;
  const P = (pts: [number, number][]) => pts.map(([x, y]) => `${r1(cx + x * s * f)},${r1(base - y * s)}`).join(" ");
  const parts: [number, number][][] = [];
  for (const m of [1, -1]) {
    const M = (pts: [number, number][]) => pts.map(([x, y]) => [x * m, y] as [number, number]);
    parts.push(M([[6, 0], [30, 0], [28, 9], [8, 9]]), M([[8, 9], [26, 9], [24, 52], [10, 50]]), M([[9, 50], [27, 50], [30, 90], [6, 88]]),
      M([[44, 148], [72, 150], [78, 174], [44, 178]]), M([[50, 150], [64, 150], [66, 110], [52, 110]]), M([[50, 112], [68, 112], [71, 72], [52, 70]]), M([[51, 72], [69, 72], [67, 58], [53, 58]]));
  }
  parts.push([[-28, 86], [28, 86], [20, 106], [-20, 106]], [[-22, 102], [22, 102], [46, 160], [-46, 160]], [[-6, 158], [6, 158], [6, 168], [-6, 168]],
    [[-15, 166], [15, 166], [13, 192], [-13, 192]], [[-15, 180], [-23, 197], [-13, 190]], [[15, 180], [23, 197], [13, 190]]);
  const shapes = (extra: Record<string, unknown>) => parts.map((pts, i) => <polygon key={i} points={P(pts)} {...extra} />);
  return (
    <g key={k}>
      {/* Contorno (luz de recorte) por baixo e o corpo sólido por cima: nada "vaza" entre as peças. */}
      <g fill="none" stroke={edge} strokeWidth={2.2} strokeOpacity={0.55} strokeLinejoin="round">{shapes({})}</g>
      <g fill={fill}>{shapes({})}</g>
      <g fill="none" stroke={mix(fill, "#000000", 0.35)} strokeWidth={0.8}>
        <polyline points={P([[-40, 156], [-6, 132], [-30, 126]])} />
        <polyline points={P([[40, 156], [6, 132], [30, 126]])} />
        <polyline points={P([[-17, 52], [-17, 30]])} /><polyline points={P([[17, 52], [17, 30]])} />
      </g>
      <rect x={r1(cx - 10 * s)} y={r1(base - 182 * s)} width={r1(20 * s)} height={r1(4 * s)} fill={glow} />
      <rect x={r1(cx - 14 * s)} y={r1(base - 184 * s)} width={r1(28 * s)} height={r1(8 * s)} fill={glow} opacity={0.22} />
      <circle cx={r1(cx)} cy={r1(base - 138 * s)} r={r1(5 * s)} fill={glow} />
      <circle cx={r1(cx)} cy={r1(base - 138 * s)} r={r1(13 * s)} fill={glow} opacity={0.22} />
    </g>
  );
}

/** Dois gigantes ao fundo, um de cada lado. */
function giantsBack(rng: Rng, pal: Pal, uid: string, base: number): ReactNode {
  const fill = mix(pal.sil, pal.haze, 0.42);
  return (
    <g key="giants">
      {giantRobot(44 + rng() * 10, base, 1.02 + rng() * 0.1, fill, pal.glow, pal.glow, false, "gr1")}
      {giantRobot(158 + rng() * 10, base - 6, 0.86 + rng() * 0.08, mix(pal.sil, pal.haze, 0.55), pal.glow, pal.accent, true, "gr2")}
      <g filter={`url(#${uid}-blur)`}>{blobs(rng, 7, [-20, 220], [base - 30, base + 10], [26, 46], pal.haze, "gfog", [0.35, 0.6])}</g>
    </g>
  );
}

function illustration(family: string, genreId: string, rng: Rng, pal: Pal, uid: string, nCast: number, giants = false): ReactNode[] {
  const art: ReactNode[] = [];
  const rim = pal.glow;
  const metal = mix(pal.sil, pal.ink, 0.45);
  const smoke = (n: number, y: P2, color: string, op: P2 = [0.25, 0.55]) => <g key={"smk" + art.length} filter={`url(#${uid}-blur)`}>{blobs(rng, n, [-20, 220], y, [22, 50], color, "s", op)}</g>;
  switch (family) {
    case "super": {
      const vx = 100 + (rng() - 0.5) * 20, vy = 168;
      art.push(<circle key="sky-glow" cx={vx} cy={60} r={130} fill={`url(#${uid}-glow)`} />);
      art.push(smoke(10, [10, 120], pal.haze, [0.35, 0.7]));
      // Portal no céu com feixe de luz.
      const px = vx + (rng() - 0.5) * 30, py = 34 + rng() * 14;
      art.push(<g key="portal">
        <ellipse cx={px} cy={py} rx={44} ry={12} fill={pal.glow} opacity={0.18} />
        <ellipse cx={px} cy={py} rx={30} ry={8} fill="none" stroke={pal.glow} strokeWidth={2} opacity={0.7} />
        <ellipse cx={px} cy={py} rx={18} ry={5} fill="#ffffff" opacity={0.85} />
        <rect x={px - 1.4} y={py} width={2.8} height={vy - 40 - py} fill="#ffffff" opacity={0.9} />
        <rect x={px - 6} y={py} width={12} height={vy - 40 - py} fill={pal.glow} opacity={0.25} />
      </g>);
      for (let i = 0; i < 9; i++) { const x = rng() * 200, y = 20 + rng() * 90; art.push(<path key={"ship" + i} d={`M${r1(x)} ${r1(y)} l4 1.4 l-4 1.4 l1 -1.4 z`} fill={pal.sil} opacity={0.8} />); }
      art.push(cityStreet(rng, pal, vx, vy, true, "city"));
      for (let i = 0; i < 4; i++) art.push(fire(rng() < 0.5 ? 10 + rng() * 40 : 150 + rng() * 40, 215 + rng() * 40, 4 + rng() * 5, pal, "fire" + i));
      art.push(smoke(8, [150, 250], mix(pal.sil, pal.haze, 0.4), [0.3, 0.6]));
      art.push(car(28, 276, 1.3, pal.sil, "car1", true));
      art.push(car(178, 280, 1.1, pal.sil, "car2"));
      if (giants) art.push(giantsBack(rng, pal, uid, 250));
      art.push(<circle key="backlight" cx={100} cy={170} r={95} fill={`url(#${uid}-glow)`} opacity={0.8} />);
      const team = teamLayout(rng, Math.max(1, Math.min(6, nCast)), 246, nCast <= 1 ? 168 : 150);
      const heroCape = rng() < 0.5;
      team.forEach((f, i) => {
        if (i === team.length - 1 && heroCape && f.depth === 0) f.cape = mix(pal.accent, pal.sil, 0.55);
        const base = SUITS[(Math.floor(rng() * SUITS.length) + i * 3) % SUITS.length];
        // Heróis mais ao fundo ficam envoltos na névoa da cena.
        const fog = (f.depth || 0) * 0.16;
        f.suit = { ...base, main: mix(base.main, pal.haze, fog), trim: mix(base.trim, pal.haze, fog), emblemShape: Math.floor(rng() * 4) as Suit["emblemShape"] };
        f.skin = pickOf(rng, ["#f1c7a1", "#d9a77c", "#b87a52", "#8a5634", "#5e3a22"]);
        const fill = mix(pal.sil, pal.haze, (f.depth || 0) * 0.14);
        art.push(person(f, fill, rim, pal.accent, metal, "hero" + i));
      });
      art.push(debris(rng, 14, [280, 302], pal.sil, "deb", [3, 9]));
      art.push(embers(rng, 50, pal.accent, "emb", [80, 300]));
      break;
    }
    case "acao": {
      const fx = 60 + rng() * 80, fy = 150 + rng() * 30;
      const ground = 240;
      art.push(<circle key="fglow" cx={fx} cy={fy} r={150} fill={`url(#${uid}-glow)`} />);
      art.push(smoke(9, [20, 140], mix(pal.sil, pal.haze, 0.3), [0.45, 0.8]));
      art.push(<g key="fireball" filter={`url(#${uid}-soft)`}>
        <circle cx={fx} cy={fy} r={58} fill={pal.bot} opacity={0.9} />
        <circle cx={fx - 14} cy={fy + 8} r={42} fill={pal.accent} />
        <circle cx={fx + 18} cy={fy - 6} r={36} fill={pal.accent} />
        <circle cx={fx} cy={fy + 4} r={26} fill={pal.glow} />
        <circle cx={fx + 4} cy={fy + 8} r={13} fill="#fff6d8" />
      </g>);
      art.push(<ellipse key="shock" cx={fx} cy={ground} rx={120} ry={10} fill={pal.glow} opacity={0.35} />);
      for (let i = 0; i < 16; i++) { const a = rng() * Math.PI * 2, d = 50 + rng() * 80; art.push(<polygon key={"chunk" + i} points={`${r1(fx + Math.cos(a) * d)},${r1(fy + Math.sin(a) * d * 0.8)} ${r1(fx + Math.cos(a) * d + 3)},${r1(fy + Math.sin(a) * d * 0.8 + 1)} ${r1(fx + Math.cos(a) * d + 1)},${r1(fy + Math.sin(a) * d * 0.8 + 4)}`} fill={pal.sil} />); }
      if (giants) art.push(giantsBack(rng, pal, uid, ground + 4));
      art.push(<rect key="ground" x={0} y={ground} width={200} height={70} fill={pal.sil} />);
      art.push(car(30 + rng() * 20, ground + 8, 1.4, pal.sil, "c1", rng() < 0.5));
      art.push(car(160 + rng() * 20, ground + 6, 1.2, pal.sil, "c2"));
      const hx = 100 + (rng() - 0.5) * 30;
      const n = Math.max(1, Math.min(3, nCast));
      const outfit = (k: number) => ({
        shirt: mix(["#2b2f38", "#3b2a22", "#24313a", "#3a3a3a"][k % 4], pal.bot, 0.18),
        pants: mix(["#1b1e25", "#22262e", "#2a2018"][k % 3], pal.bot, 0.12),
        skin: mix(pickOf(rng, ["#e0ac7f", "#c68a5f", "#a56b40", "#f1c7a1"]), pal.bot, 0.2),
      });
      if (n >= 2) art.push(person({ x: hx - 46, base: 250, h: 118, pose: "aim", prop: "gun", flip: false, ...outfit(1) }, mix(pal.sil, pal.haze, 0.1), rim, pal.accent, metal, "s1"));
      if (n >= 3) art.push(person({ x: hx + 48, base: 248, h: 114, pose: "stand", prop: "gun", flip: true, ...outfit(2) }, mix(pal.sil, pal.haze, 0.1), rim, pal.accent, metal, "s2"));
      art.push(person({ x: hx, base: 260, h: 148, pose: rng() < 0.6 ? "walk" : "power", prop: "gun", flip: rng() < 0.5, ...outfit(Math.floor(rng() * 4)) }, pal.sil, rim, pal.accent, metal, "hero"));
      art.push(embers(rng, 60, pal.glow, "emb", [40, 300]));
      break;
    }
    case "ficcao": {
      art.push(stars(rng, 90, pal.ink, "st", 230));
      art.push(<g key="neb" filter={`url(#${uid}-blur)`}>{blobs(rng, 8, [0, 200], [20, 160], [20, 50], pal.bot, "nb", [0.25, 0.5])}{blobs(rng, 5, [0, 200], [20, 140], [14, 30], pal.accent, "nb2", [0.12, 0.25])}</g>);
      const px = 60 + rng() * 80, py = 78 + rng() * 20, pr = 58 + rng() * 18;
      art.push(<circle key="atm" cx={px} cy={py} r={pr * 1.5} fill={`url(#${uid}-glow)`} />);
      art.push(<circle key="planet" cx={px} cy={py} r={pr} fill={mix(pal.bot, pal.accent, 0.25)} />);
      art.push(<circle key="shade" cx={px + pr * 0.35} cy={py + pr * 0.25} r={pr * 0.95} fill={pal.top} opacity={0.75} />);
      art.push(<circle key="rimP" cx={px} cy={py} r={pr} fill="none" stroke={pal.glow} strokeWidth={1.4} opacity={0.8} />);
      art.push(<ellipse key="ring" cx={px} cy={py} rx={pr * 1.7} ry={pr * 0.3} fill="none" stroke={pal.accent} strokeWidth={2.2} opacity={0.7} transform={`rotate(-14 ${px} ${py})`} />);
      // Nave-mãe cruzando o céu.
      const sy = 130 + rng() * 20;
      art.push(<g key="ship">
        <path d={`M-10 ${sy + 18} L210 ${sy - 14} L210 ${sy - 2} L120 ${sy + 16} L-10 ${sy + 34} Z`} fill={pal.sil} />
        {Array.from({ length: 16 }, (_, i) => <rect key={i} x={i * 13} y={r1(sy + 20 - i * 2.05)} width={4} height={1.2} fill={pal.accent} opacity={0.8} />)}
      </g>);
      art.push(<polygon key="beam" points={`${100 - 6},${sy + 10} ${100 + 6},${sy + 10} ${100 + 40},250 ${100 - 40},250`} fill={pal.glow} opacity={0.22} />);
      if (giants) art.push(giantsBack(rng, pal, uid, 246));
      art.push(mountains(rng, 300, pal.sil, "ridge", 64, 90));
      const n = Math.max(1, Math.min(4, nCast));
      for (let i = 0; i < n; i++) art.push(person({ x: 100 + (i - (n - 1) / 2) * 22, base: 228 + Math.abs(i - (n - 1) / 2) * 3, h: 64 - Math.abs(i - (n - 1) / 2) * 6, pose: "back" }, pal.sil, rim, pal.accent, metal, "astro" + i));
      art.push(embers(rng, 30, pal.glow, "dust", [180, 300]));
      break;
    }
    case "fantasia": {
      const mx = 40 + rng() * 120;
      art.push(<circle key="mglow" cx={mx} cy={62} r={80} fill={`url(#${uid}-glow)`} />);
      art.push(<circle key="moon" cx={mx} cy={62} r={24} fill={pal.accent} opacity={0.95} />);
      art.push(stars(rng, 40, pal.ink, "st", 150));
      art.push(dragon(200 - mx + (rng() - 0.5) * 30, 52 + rng() * 30, 0.9 + rng() * 0.4, mix(pal.sil, pal.haze, 0.3), "dragon"));
      art.push(mountains(rng, 215, mix(pal.sil, pal.haze, 0.65), "m0", 70, 130));
      const cxs = 100 + (rng() - 0.5) * 60;
      art.push(<g key="castle" fill={mix(pal.sil, pal.haze, 0.4)}>
        <rect x={cxs - 26} y={170} width={52} height={50} />
        {[-26, -12, 6, 22].map((dx, i) => <g key={i}><rect x={cxs + dx - 4} y={150 - i % 2 * 16} width={8} height={70} /><polygon points={`${cxs + dx - 6},${150 - i % 2 * 16} ${cxs + dx},${136 - i % 2 * 16} ${cxs + dx + 6},${150 - i % 2 * 16}`} /></g>)}
        <rect x={cxs - 5} y={126} width={10} height={60} /><polygon points={`${cxs - 8},126 ${cxs},104 ${cxs + 8},126`} />
      </g>);
      for (let i = 0; i < 8; i++) art.push(<rect key={"cw" + i} x={r1(cxs - 22 + rng() * 44)} y={r1(140 + rng() * 60)} width={1.6} height={2.6} fill={pal.glow} opacity={0.9} />);
      art.push(<g key="mist" filter={`url(#${uid}-blur)`}>{blobs(rng, 8, [-20, 220], [205, 235], [30, 50], pal.haze, "ms", [0.4, 0.7])}</g>);
      art.push(mountains(rng, 250, mix(pal.sil, pal.haze, 0.25), "m1", 30, 60));
      art.push(<path key="rock" d={`M-10 300 L-10 262 Q40 238 90 244 Q140 236 210 258 L210 300 Z`} fill={pal.sil} />);
      const n = Math.max(1, Math.min(3, nCast));
      if (n >= 2) art.push(person({ x: 46, base: 262, h: 100, pose: "stand", prop: "staff", flip: false, cape: mix(pal.sil, pal.haze, 0.2) }, mix(pal.sil, pal.haze, 0.08), rim, pal.glow, metal, "wiz"));
      if (n >= 3) art.push(person({ x: 156, base: 264, h: 96, pose: "aim", prop: "bow", flip: true }, mix(pal.sil, pal.haze, 0.08), rim, pal.glow, metal, "arch"));
      art.push(person({ x: 100, base: 256, h: 140, pose: "raise", prop: "sword", flip: rng() < 0.5, cape: mix(pickOf(rng, ["#7a1f2c", "#1f3f6b", "#2f5a3a", "#4a2a6b"]), pal.sil, 0.35),
        shirt: mix("#6b6f78", pal.bot, 0.3), pants: mix("#3a2e24", pal.bot, 0.25), skin: mix("#d9a77c", pal.bot, 0.25) }, pal.sil, rim, pal.glow, mix(pal.ink, pal.glow, 0.3), "hero"));
      art.push(embers(rng, 30, pal.glow, "sp", [140, 300]));
      break;
    }
    case "aventura": {
      const sx = 100 + (rng() - 0.5) * 50;
      art.push(<circle key="sun" cx={sx} cy={120} r={34} fill={pal.accent} opacity={0.95} />);
      art.push(<circle key="sglow" cx={sx} cy={120} r={110} fill={`url(#${uid}-glow)`} />);
      art.push(shafts(sx, 120, 9, 1.6, pal.accent, "shafts", 0.12));
      art.push(mountains(rng, 190, mix(pal.sil, pal.haze, 0.7), "m0", 50, 90));
      // Templo em degraus.
      const tx = sx + (rng() - 0.5) * 40;
      art.push(<g key="temple" fill={mix(pal.sil, pal.haze, 0.45)}>
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={tx - 40 + i * 8} y={200 - i * 11} width={80 - i * 16} height={12} />)}
        <rect x={tx - 6} y={140} width={12} height={10} />
        <rect x={tx - 2} y={170} width={4} height={46} fill={pal.accent} opacity={0.4} />
      </g>);
      art.push(<g key="jungle" filter={`url(#${uid}-blur)`}>{blobs(rng, 14, [-20, 220], [205, 230], [16, 30], mix(pal.sil, pal.haze, 0.3), "jg", [0.8, 1])}</g>);
      art.push(<path key="cliff" d="M-10 300 L-10 256 Q60 240 120 248 Q170 252 210 244 L210 300 Z" fill={pal.sil} />);
      const n = Math.max(1, Math.min(3, nCast));
      for (let i = 0; i < n; i++) art.push(person({ x: 100 + (i - (n - 1) / 2) * 34, base: 252 + Math.abs(i - (n - 1) / 2) * 2, h: i === Math.floor((n - 1) / 2) ? 112 : 98, pose: i === 0 ? "back" : pickOf(rng, ["back", "walk"] as Pose[]), hat: i === 0 || rng() < 0.4, prop: rng() < 0.3 ? "staff" : "none" }, pal.sil, rim, pal.accent, metal, "exp" + i));
      art.push(leaf(-6, 70, 1.2, 30, pal.sil, "lf1"));
      art.push(leaf(206, 40, 1.1, 150, pal.sil, "lf2"));
      art.push(leaf(-10, 180, 1, 10, pal.sil, "lf3"));
      art.push(leaf(210, 210, 1.2, 170, pal.sil, "lf4"));
      break;
    }
    case "terror": {
      const mx = 40 + rng() * 120, my = 56 + rng() * 30;
      art.push(<circle key="mglow" cx={mx} cy={my} r={90} fill={`url(#${uid}-glow)`} />);
      art.push(<circle key="moon" cx={mx} cy={my} r={28} fill={pal.ink} opacity={0.92} />);
      art.push(stars(rng, 18, pal.ink, "st", 140));
      if (genreId === "monstro") {
        // Kaiju de perfil: cabeça à esquerda, placas nas costas e cauda.
        const kx = rng() < 0.5 ? 0 : 1;
        art.push(<circle key="kglow" cx={120} cy={150} r={110} fill={`url(#${uid}-glow)`} />);
        art.push(<g key="kaiju" fill={pal.sil} stroke={pal.glow} strokeWidth={1.1} strokeOpacity={0.55} transform={kx ? "translate(200 0) scale(-1 1)" : undefined}>
          <path d="M40 300 L52 220 Q46 180 58 156 Q46 146 40 132 L18 134 L10 126 L26 120 L20 112 L42 102 Q64 94 80 110 Q118 140 140 188 Q160 228 212 246 L212 300 Z" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => { const x = 84 + i * 9, y = 112 + i * 12; return <polygon key={i} points={`${x - 5},${y + 4} ${x + 2},${y - 14} ${x + 7},${y + 6}`} />; })}
          <path d="M58 168 Q40 172 32 186 L38 188 Q46 178 60 176 Z" />
          <ellipse cx={34} cy={112} rx={3.6} ry={1.4} fill={pal.glow} />
          <polygon points="12,126 -20,150 -20,172" fill={pal.glow} opacity={0.4} />
        </g>);
        art.push(cityStreet(rng, { ...pal, haze: mix(pal.haze, pal.sil, 0.2) }, 100, 236, true, "city", 0.32));
        art.push(smoke(9, [200, 290], pal.haze, [0.4, 0.7]));
        for (let i = 0; i < 3; i++) art.push(person({ x: 70 + i * 26, base: 296, h: 30, pose: "back" }, pal.sil, rim, pal.accent, pal.sil, "tiny" + i));
      } else if (genreId === "slasher") {
        art.push(deadTree(30, 260, 90, pal.sil, "t1"));
        art.push(deadTree(176, 262, 70, pal.sil, "t2"));
        art.push(<g key="fog" filter={`url(#${uid}-blur)`}>{blobs(rng, 9, [-20, 220], [200, 260], [30, 50], pal.haze, "fg", [0.4, 0.7])}</g>);
        art.push(person({ x: 100, base: 352, h: 300, pose: "stand", prop: "knife", mask: true, flip: rng() < 0.5, cape: pal.sil }, pal.sil, mix(pal.accent, pal.sil, 0.3), pal.accent, "#d8d8d8", "killer"));
        const drips = Array.from({ length: 9 }, (_, i) => { const x = i * 25 + rng() * 10; const l = 10 + rng() * 32; return `L${r1(x)} 0 L${r1(x + 3)} ${r1(l)} Q${r1(x + 6)} ${r1(l + 6)} ${r1(x + 9)} ${r1(l)} L${r1(x + 11)} 0`; }).join(" ");
        art.push(<path key="drip" d={`M0 0 ${drips} L200 0 Z`} fill={pal.accent} />);
      } else {
        art.push(mountains(rng, 250, mix(pal.sil, pal.haze, 0.4), "hills", 20, 45));
        const hx = 100 + (rng() - 0.5) * 40;
        art.push(<g key="house" fill={pal.sil}>
          <polygon points={`${hx - 46},236 ${hx - 46},176 ${hx - 20},150 ${hx + 6},176 ${hx + 6},236`} />
          <polygon points={`${hx + 2},236 ${hx + 2},168 ${hx + 26},140 ${hx + 50},168 ${hx + 50},236`} />
          <rect x={hx + 36} y={140} width={6} height={20} />
          <rect x={hx - 30} y={186} width={8} height={10} fill={pal.glow} opacity={0.85} />
          <rect x={hx + 20} y={176} width={10} height={12} fill={pal.glow} opacity={0.5} />
        </g>);
        // Porta acesa com uma figura parada nela.
        art.push(<rect key="door" x={hx + 18} y={206} width={14} height={30} fill={pal.glow} opacity={0.95} />);
        art.push(person({ x: hx + 25, base: 236, h: 28, pose: "stand" }, pal.sil, null, pal.accent, pal.sil, "door-fig"));
        art.push(<polygon key="doorlight" points={`${hx + 18},236 ${hx + 32},236 ${hx + 60},300 ${hx - 10},300`} fill={pal.glow} opacity={0.14} />);
        art.push(deadTree(22 + rng() * 14, 280, 110, pal.sil, "t1"));
        art.push(deadTree(176 - rng() * 10, 284, 80, pal.sil, "t2"));
        art.push(<g key="fog" filter={`url(#${uid}-blur)`}>{blobs(rng, 10, [-20, 220], [235, 290], [30, 55], pal.haze, "fg", [0.45, 0.75])}</g>);
        art.push(person({ x: 100 + (rng() - 0.5) * 30, base: 312, h: 112, pose: "back", flip: rng() < 0.5, cape: pal.sil }, pal.sil, mix(pal.glow, pal.sil, 0.55), pal.accent, pal.sil, "victim"));
      }
      break;
    }
    case "noir": {
      for (let i = 0; i < 10; i++) art.push(<rect key={"bl" + i} x={-20} y={20 + i * 16} width={240} height={7} fill={pal.glow} opacity={0.06} transform="skewY(-10)" />);
      art.push(<g key="city">{cityStreet(rng, { ...pal, haze: mix(pal.haze, pal.top, 0.3) }, 100 + (rng() - 0.5) * 40, 210, false, "c")}</g>);
      const lx = rng() < 0.5 ? 46 : 154;
      art.push(<rect key="post" x={lx - 1.6} y={96} width={3.2} height={200} fill={pal.sil} />);
      art.push(<path key="arm" d={`M${lx} 98 Q${lx} 88 ${lx + (lx < 100 ? 14 : -14)} 90`} stroke={pal.sil} strokeWidth={3} fill="none" />);
      const lampX = lx + (lx < 100 ? 14 : -14);
      art.push(<polygon key="cone" points={`${lampX - 3},94 ${lampX + 3},94 ${lampX + 46},300 ${lampX - 46},300`} fill={`url(#${uid}-cone)`} />);
      art.push(<circle key="lamp" cx={lampX} cy={95} r={3} fill={pal.glow} />);
      art.push(<circle key="lampg" cx={lampX} cy={95} r={14} fill={pal.glow} opacity={0.3} />);
      for (let i = 0; i < 80; i++) { const x = rng() * 220 - 10, y = rng() * 300; art.push(<line key={"rn" + i} x1={r1(x)} y1={r1(y)} x2={r1(x - 3)} y2={r1(y + 12)} stroke={pal.ink} strokeWidth={0.45} opacity={0.22} />); }
      const det: Figure = { x: lampX, base: 288, h: 150, pose: "stand", hat: true, cape: pal.sil, prop: genreId === "crime" ? "gun" : "none", flip: lx > 100 };
      art.push(<g key="refl" transform="translate(0 576) scale(1 -1)" opacity={0.25}>{person(det, pal.sil, null, pal.accent, pal.sil, "r")}</g>);
      art.push(person(det, pal.sil, mix(pal.glow, pal.sil, 0.2), pal.accent, pal.sil, "det"));
      art.push(<rect key="redline" x={0} y={210} width={200} height={2} fill={pal.accent} opacity={0.75} />);
      break;
    }
    case "drama":
    case "biografico": {
      // Dupla exposição: uma paisagem dentro do perfil do protagonista.
      const fx = 80 + rng() * 40;
      const flip = rng() < 0.5;
      const prof = profilePath(fx, 300, 1.05, flip);
      art.push(<g key="clip-def"><defs><clipPath id={`${uid}-face`}><path d={prof} /></clipPath></defs></g>);
      art.push(<path key="face" d={prof} fill={pal.sil} />);
      art.push(<g key="inside" clipPath={`url(#${uid}-face)`}>
        <rect x={0} y={60} width={200} height={240} fill={`url(#${uid}-inner)`} />
        <circle cx={fx + (flip ? -20 : 20)} cy={170} r={22} fill={pal.glow} opacity={0.95} />
        {family === "biografico" ? cityStreet(rng, { ...pal, sil: mix(pal.sil, pal.accent, 0.2), haze: pal.haze }, fx, 220, false, "insc") : mountains(rng, 250, mix(pal.sil, pal.haze, 0.35), "insm", 30, 70)}
        {family === "drama" && Array.from({ length: 9 }, (_, i) => deadTree(fx - 70 + i * 18, 300, 40 + rng() * 40, mix(pal.sil, pal.accent, 0.15), "tr" + i))}
        {Array.from({ length: 6 }, (_, i) => <path key={"bd" + i} d={`M${r1(fx - 40 + rng() * 80)} ${r1(100 + rng() * 40)} l3 -2 l3 2`} stroke={pal.sil} strokeWidth={0.8} fill="none" />)}
        <rect x={0} y={60} width={200} height={240} fill={pal.glow} opacity={0.18} />
      </g>);
      art.push(<path key="edge" d={prof} fill="none" stroke={pal.sil} strokeWidth={0.8} opacity={0.5} />);
      break;
    }
    case "romance": {
      const sy = 150 + rng() * 30;
      art.push(<circle key="sunglow" cx={100} cy={sy} r={120} fill={`url(#${uid}-glow)`} />);
      art.push(<circle key="sun" cx={100} cy={sy} r={44} fill={pal.glow} opacity={0.9} />);
      art.push(<g key="bokeh" filter={`url(#${uid}-blur)`}>{Array.from({ length: 16 }, (_, i) => <circle key={i} cx={r1(rng() * 200)} cy={r1(rng() * 220)} r={r1(5 + rng() * 12)} fill={i % 2 ? pal.accent : pal.glow} opacity={r1((0.18 + rng() * 0.25) * 100) / 100} />)}</g>);
      art.push(<rect key="sea" x={0} y={sy + 26} width={200} height={140} fill={pal.sil} opacity={0.45} />);
      for (let i = 0; i < 6; i++) art.push(<rect key={"glint" + i} x={r1(70 + rng() * 60)} y={r1(sy + 32 + i * 6)} width={r1(10 + rng() * 20)} height={1.1} fill={pal.glow} opacity={0.5} />);
      art.push(<path key="p1" d={profilePath(44, 314, 0.74, false)} fill={pal.sil} stroke={pal.glow} strokeWidth={0.9} strokeOpacity={0.7} />);
      art.push(<path key="p2" d={profilePath(157, 318, 0.71, true)} fill={pal.sil} stroke={pal.glow} strokeWidth={0.9} strokeOpacity={0.7} />);
      break;
    }
    case "musical": {
      art.push(<polygon key="spot" points="100,-10 40,300 160,300" fill={pal.glow} opacity={0.18} />);
      art.push(<polygon key="spot2" points="20,-10 -10,300 70,300" fill={pal.accent} opacity={0.12} />);
      art.push(<polygon key="spot3" points="180,-10 130,300 210,300" fill={pal.accent} opacity={0.12} />);
      art.push(embers(rng, 50, pal.accent, "conf", [0, 220]));
      art.push(<ellipse key="stage" cx={100} cy={262} rx={110} ry={20} fill={pal.sil} />);
      art.push(<ellipse key="stageL" cx={100} cy={256} rx={60} ry={8} fill={pal.glow} opacity={0.35} />);
      art.push(person({ x: 100, base: 258, h: 150, pose: "raise", prop: "mic", flip: rng() < 0.5, cape: rng() < 0.4 ? mix(pal.accent, pal.sil, 0.5) : undefined }, pal.sil, pal.glow, pal.accent, pal.sil, "singer"));
      for (let i = 0; i < 14; i++) { const x = i * 15 - 4 + rng() * 6; art.push(<g key={"crowd" + i} fill={pal.sil}><circle cx={r1(x)} cy={r1(276 + rng() * 6)} r={7} /><rect x={r1(x - 8)} y={282} width={16} height={20} rx={5} />{rng() < 0.5 && <path d={`M${r1(x + 4)} 282 L${r1(x + 8)} ${r1(250 + rng() * 10)}`} stroke={pal.sil} strokeWidth={3.4} strokeLinecap="round" />}</g>); }
      break;
    }
    case "western": {
      art.push(<circle key="sunglow" cx={100} cy={170} r={140} fill={`url(#${uid}-glow)`} />);
      art.push(<circle key="sun" cx={100} cy={176} r={60} fill={pal.accent} opacity={0.92} />);
      art.push(<g key="mesa" fill={mix(pal.sil, pal.haze, 0.45)}><polygon points="-10,232 18,176 74,176 94,232" /><polygon points="118,232 140,188 190,188 215,232" /></g>);
      art.push(<rect key="ground" x={0} y={230} width={200} height={70} fill={pal.sil} />);
      art.push(<g key="dust" filter={`url(#${uid}-blur)`}>{blobs(rng, 7, [-20, 220], [222, 245], [20, 40], pal.haze, "ds", [0.3, 0.6])}</g>);
      art.push(<polygon key="shadow" points="150,236 154,236 60,300 30,300" fill="#000" opacity={0.35} />);
      art.push(person({ x: 152, base: 236, h: 54, pose: "stand", hat: true, prop: "gun", flip: true }, pal.sil, pal.glow, pal.accent, pal.sil, "rival"));
      art.push(person({ x: 46, base: 320, h: 210, pose: "stand", hat: true, prop: "gun", flip: false, cape: pal.sil }, pal.sil, pal.glow, pal.accent, pal.sil, "cowboy"));
      break;
    }
    case "comedia":
    case "holiday": {
      const holiday = family === "holiday";
      if (holiday) {
        art.push(<circle key="spot" cx={100} cy={170} r={110} fill={pal.glow} opacity={0.18} />);
        art.push(embers(rng, 60, "#ffffff", "snow", [0, 300]));
      } else {
        // Explosão de cor atrás do elenco recortado (pôster clássico de comédia).
        const burst = mix(pal.accent, "#ffffff", 0.55);
        art.push(<g key="burst">
          <circle cx={100} cy={200} r={150} fill={mix(pal.accent, "#ffffff", 0.78)} />
          {shafts(100, 200, 22, Math.PI * 2, burst, "bray", 0.55)}
          <circle cx={100} cy={200} r={70} fill={mix(pal.accent, "#ffffff", 0.7)} opacity={0.6} />
        </g>);
        for (let i = 0; i < 26; i++) { const cx = rng() * 200, cy = 70 + rng() * 140; art.push(<rect key={"cf" + i} x={r1(cx)} y={r1(cy)} width={r1(2 + rng() * 2.5)} height={r1(1.2 + rng())} rx={0.4} transform={`rotate(${Math.round(rng() * 180)} ${r1(cx)} ${r1(cy)})`} fill={pickOf(rng, [pal.accent, "#ffd23f", "#3ec1d3", "#ff7aa2", "#7bd389"])} opacity={0.9} />); }
      }
      const n = Math.max(1, Math.min(4, nCast));
      const shirts = holiday ? ["#c1121f", "#2a9d5c", "#f4f1de", "#1d3557"] : ["#f4a261", "#2a9d8f", "#e9c46a", "#457b9d", "#e76f51", "#8d99ae", "#ffffff"];
      const jackets = ["#264653", "#3d405b", "#6d597a", "#1d3557", "#5e503f"];
      const hairs = ["#2a1a10", "#4a2e1a", "#c99a5b", "#111111", "#8a4b2a", "#9a9a9a"];
      const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2));
      const spread = n === 2 ? 70 : n === 3 ? 58 : 46;
      order.forEach((i) => {
        const center = Math.abs(i - (n - 1) / 2) < 0.6;
        const opts: BustOpts = {
          skin: pickOf(rng, SKIN), hair: pickOf(rng, hairs), style: Math.floor(rng() * 5) as BustOpts["style"],
          shirt: shirts[(i + Math.floor(rng() * 3)) % shirts.length], jacket: rng() < 0.45 ? pickOf(rng, jackets) : undefined,
          expr: (i === 0 ? 0 : Math.floor(rng() * 4)) as BustOpts["expr"], gesture: Math.floor(rng() * 5) as BustOpts["gesture"],
          beard: rng() < 0.25, look: (rng() - 0.5) * 3, hat: holiday && rng() < 0.45 ? "#c1121f" : undefined,
        };
        const bust = bustArt(opts, 100 + (i - (n - 1) / 2) * spread, holiday ? 300 : 278, center ? 0.9 : 0.78, i > (n - 1) / 2, "b" + i);
        art.push(holiday ? bust : <g key={"st" + i} filter={`url(#${uid}-sticker)`}>{bust}</g>);
      });
      if (holiday) art.push(<g key="tree"><polygon points="180,120 204,206 156,206" fill="#1f6b45" /><polygon points="180,110 184,118 176,118" fill={pal.glow} /></g>);
      break;
    }
    case "animacao": {
      // Animação "3D": cenário em camadas com volume e criaturas brilhantes.
      const sunX = 40 + rng() * 120;
      const G = (id: string, c: string, light = 0.45, dark = 0.35) => (
        <radialGradient key={id} id={`${uid}-${id}`} cx="0.34" cy="0.28" r="0.8">
          <stop offset="0" stopColor={mix(c, "#ffffff", light)} />
          <stop offset="0.55" stopColor={c} />
          <stop offset="1" stopColor={mix(c, "#000000", dark)} />
        </radialGradient>
      );
      const heroC = pal.accent;
      const sideC = pickOf(rng, ["#ffd166", "#7bdff2", "#c3f584", "#ff9f68", "#b8a1ff"]);
      const hillA = mix(pal.sil, pal.haze, 0.45), hillB = mix(pal.sil, "#ffffff", 0.12), hillC = pal.sil;
      art.push(<defs key="adefs">{G("cb1", heroC)}{G("cb2", sideC)}{G("h1", hillA, 0.3, 0.2)}{G("h2", hillB, 0.35, 0.3)}{G("h3", hillC, 0.3, 0.4)}{G("tree", mix(pal.sil, "#9be15d", 0.35), 0.4, 0.35)}
        <radialGradient id={`${uid}-iris`} cx="0.4" cy="0.35" r="0.7"><stop offset="0" stopColor="#7fd6ff" /><stop offset="0.6" stopColor="#2a6fd6" /><stop offset="1" stopColor="#123a7a" /></radialGradient>
      </defs>);
      art.push(<circle key="sunglow" cx={sunX} cy={74} r={130} fill={`url(#${uid}-glow)`} />);
      art.push(<circle key="sun" cx={sunX} cy={74} r={18} fill="#fffbe8" opacity={0.95} />);
      art.push(shafts(sunX, 74, 16, Math.PI * 2, "#ffffff", "rays", 0.08));
      const cloud = (x: number, y: number, s: number, k: string) => (
        <g key={k} transform={`translate(${r1(x)} ${r1(y)}) scale(${r1(s * 100) / 100})`}>
          <ellipse cx={0} cy={6} rx={30} ry={7} fill={pal.haze} opacity={0.5} />
          <circle cx={-16} cy={0} r={10} fill="#ffffff" /><circle cx={0} cy={-6} r={14} fill="#ffffff" /><circle cx={16} cy={0} r={10} fill="#ffffff" />
          <ellipse cx={0} cy={4} rx={26} ry={6} fill="#ffffff" />
          <ellipse cx={2} cy={6} rx={22} ry={3} fill={pal.haze} opacity={0.35} />
        </g>
      );
      art.push(cloud(20 + rng() * 40, 40 + rng() * 20, 0.9, "cl1"), cloud(130 + rng() * 50, 100 + rng() * 25, 0.7, "cl2"), cloud(60 + rng() * 60, 140 + rng() * 10, 0.5, "cl3"));
      art.push(<path key="h1" d="M-10 210 Q40 170 95 192 Q150 160 210 186 L210 300 L-10 300 Z" fill={`url(#${uid}-h1)`} />);
      // Árvores-pirulito ao longe.
      for (let i = 0; i < 5; i++) { const tx = 8 + i * 46 + rng() * 14, ty = 196 - rng() * 10, ts = 0.6 + rng() * 0.4; art.push(<g key={"tr" + i} transform={`translate(${r1(tx)} ${r1(ty)}) scale(${r1(ts * 100) / 100})`}><rect x={-1.6} y={0} width={3.2} height={14} rx={1.4} fill={mix(pal.sil, "#6b3f1f", 0.6)} /><circle cx={0} cy={-6} r={11} fill={`url(#${uid}-tree)`} /></g>); }
      art.push(<path key="h2" d="M-10 238 Q60 206 120 228 Q170 214 210 232 L210 300 L-10 300 Z" fill={`url(#${uid}-h2)`} />);
      art.push(<path key="h3" d="M-10 270 Q70 248 130 262 Q180 252 210 266 L210 300 L-10 300 Z" fill={`url(#${uid}-h3)`} />);
      for (let i = 0; i < 16; i++) { const fx = rng() * 200, fy = 246 + rng() * 40; art.push(<g key={"fl" + i}><circle cx={r1(fx)} cy={r1(fy)} r={1.6} fill={pickOf(rng, ["#ffffff", "#ffe066", "#ff8fab"])} /><circle cx={r1(fx)} cy={r1(fy)} r={0.6} fill="#ffb703" /></g>); }
      const creature = (cx: number, base: number, s: number, grad: string, col: string, variant: number, ears: number, flip: boolean, k: string) => {
        const body = variant === 0 ? <ellipse cx={0} cy={-40} rx={36} ry={40} fill={grad} />
          : variant === 1 ? <path d="M0 -92 C30 -92 40 -50 36 -22 C32 0 -32 0 -36 -22 C-40 -50 -30 -92 0 -92 Z" fill={grad} />
          : <path d="M-6 -86 C24 -96 44 -62 38 -30 C34 0 -34 2 -38 -26 C-42 -52 -30 -78 -6 -86 Z" fill={grad} />;
        const top = variant === 1 ? -88 : variant === 0 ? -78 : -84;
        const dark = mix(col, "#000000", 0.35);
        return (
          <g key={k} transform={`translate(${r1(cx)} ${r1(base)}) scale(${(flip ? -1 : 1) * s} ${s})`}>
            <ellipse cx={0} cy={2} rx={34} ry={6} fill="#000000" opacity={0.18} />
            {ears === 0 && <g fill={grad}><path d={`M-26 ${top + 14} L-30 ${top - 14} L-8 ${top + 4} Z`} /><path d={`M26 ${top + 14} L30 ${top - 14} L8 ${top + 4} Z`} /></g>}
            {ears === 1 && <g stroke={dark} strokeWidth={2.4} strokeLinecap="round"><path d={`M-10 ${top + 6} Q-16 ${top - 14} -20 ${top - 20}`} fill="none" /><path d={`M10 ${top + 6} Q16 ${top - 14} 20 ${top - 20}`} fill="none" /><circle cx={-20} cy={top - 21} r={4.5} fill="#ffe066" stroke="none" /><circle cx={20} cy={top - 21} r={4.5} fill="#ffe066" stroke="none" /></g>}
            {ears === 2 && <g fill={grad}><circle cx={-24} cy={top + 4} r={10} /><circle cx={24} cy={top + 4} r={10} /></g>}
            {ears === 3 && <path d={`M0 ${top + 4} Q-4 ${top - 10} -14 ${top - 14} Q-2 ${top - 16} 0 ${top - 4} Q4 ${top - 18} 16 ${top - 16} Q6 ${top - 8} 0 ${top + 4} Z`} fill="#6bd16b" />}
            {/* pés e braços */}
            <ellipse cx={-14} cy={-2} rx={11} ry={6} fill={dark} /><ellipse cx={14} cy={-2} rx={11} ry={6} fill={dark} />
            <path d="M-34 -44 Q-50 -56 -48 -72" stroke={col} strokeWidth={9} strokeLinecap="round" fill="none" />
            <path d="M34 -40 Q46 -30 50 -22" stroke={col} strokeWidth={9} strokeLinecap="round" fill="none" />
            {body}
            {/* barriga clara e brilho especular */}
            <ellipse cx={0} cy={-24} rx={20} ry={16} fill="#ffffff" opacity={0.22} />
            <ellipse cx={-14} cy={top + 18} rx={9} ry={5} fill="#ffffff" opacity={0.45} transform={`rotate(-25 -14 ${top + 18})`} />
            {/* olhos grandes com íris e reflexos */}
            {[-12, 12].map((ex) => (
              <g key={ex}>
                <ellipse cx={ex} cy={top + 30} rx={11} ry={13} fill="#ffffff" stroke={dark} strokeWidth={0.8} />
                <circle cx={ex + 2} cy={top + 32} r={7.5} fill={`url(#${uid}-iris)`} />
                <circle cx={ex + 2} cy={top + 32} r={3.6} fill="#0c1020" />
                <circle cx={ex - 0.5} cy={top + 28.5} r={2.6} fill="#ffffff" />
                <circle cx={ex + 4.5} cy={top + 35} r={1.1} fill="#ffffff" />
                <path d={`M${ex - 10} ${top + 14} Q${ex} ${top + 9 + (ex < 0 ? 0 : -2)} ${ex + 10} ${top + 15}`} stroke={dark} strokeWidth={2.6} strokeLinecap="round" fill="none" />
              </g>
            ))}
            {/* sorriso aberto com língua */}
            <path d={`M-12 ${top + 50} Q0 ${top + 66} 12 ${top + 50} Z`} fill="#3a0d1a" />
            <path d={`M-6 ${top + 58} Q0 ${top + 54} 6 ${top + 58} Q0 ${top + 63} -6 ${top + 58} Z`} fill="#ff7a90" />
            <rect x={-6} y={top + 50} width={12} height={3} rx={1} fill="#ffffff" />
            <ellipse cx={-24} cy={top + 46} rx={6} ry={3.5} fill="#ff8fab" opacity={0.55} />
            <ellipse cx={24} cy={top + 46} rx={6} ry={3.5} fill="#ff8fab" opacity={0.55} />
          </g>
        );
      };
      const v1 = Math.floor(rng() * 3), e1 = Math.floor(rng() * 4), v2 = Math.floor(rng() * 3), e2 = Math.floor(rng() * 4);
      const heroX = 70 + rng() * 60, flip = rng() < 0.5;
      if (nCast >= 2) art.push(creature(heroX < 100 ? 158 : 42, 262, 0.58, `url(#${uid}-cb2)`, sideC, v2, e2, heroX < 100, "side"));
      art.push(creature(heroX, 268, 1.12, `url(#${uid}-cb1)`, heroC, v1, e1, flip, "hero"));
      for (let i = 0; i < 14; i++) art.push(<path key={"sp" + i} transform={`translate(${r1(rng() * 196)} ${r1(96 + rng() * 120)}) scale(${r1(0.5 + rng() * 0.7)})`} d="M0 -5 L1.2 -1.2 L5 0 L1.2 1.2 L0 5 L-1.2 1.2 L-5 0 L-1.2 -1.2 Z" fill="#ffffff" opacity={r1(0.5 + rng() * 0.5)} />);
      break;
    }
  }
  return art;
}

/* --------------------------- acabamento --------------------------- */

/** Acabamento por gênero: molduras, reflexos e selos que dão identidade ao pôster. */
function genreDecor(family: string, pal: Pal, rng: Rng, uid: string, titleY: number): ReactNode {
  const gold = "#e9c46a";
  switch (family) {
    case "fantasia":
    case "aventura": {
      const c = (x: number, y: number, sx: number, sy: number, k: string) => (
        <path key={k} transform={`translate(${x} ${y}) scale(${sx} ${sy})`} d="M0 22 L0 4 Q0 0 4 0 L22 0 M6 6 L14 6 M6 6 L6 14 M3 3 m-1.4 0 a1.4 1.4 0 1 0 2.8 0 a1.4 1.4 0 1 0 -2.8 0" fill="none" stroke={gold} strokeWidth={0.9} opacity={0.85} />
      );
      return <g key="decor">
        <rect x={5} y={5} width={190} height={290} fill="none" stroke={gold} strokeWidth={0.4} opacity={0.45} />
        {c(7, 7, 1, 1, "c1")}{c(193, 7, -1, 1, "c2")}
      </g>;
    }
    case "terror": {
      return <g key="decor" opacity={0.5}>
        {Array.from({ length: 9 }, (_, i) => { const x = rng() * 200, y = rng() * 300, l = 10 + rng() * 40; return <path key={i} d={`M${r1(x)} ${r1(y)} l${r1((rng() - 0.5) * 6)} ${r1(l)}`} stroke="#ffffff" strokeWidth={0.25} opacity={0.5} />; })}
        <rect x={3} y={3} width={194} height={294} fill="none" stroke={pal.accent} strokeWidth={0.5} opacity={0.6} />
      </g>;
    }
    case "ficcao": {
      const tick = (x: number, y: number, dx: number, dy: number, k: string) => <path key={k} d={`M${x} ${y + dy * 10} L${x} ${y} L${x + dx * 10} ${y}`} stroke={pal.glow} strokeWidth={0.7} fill="none" opacity={0.8} />;
      return <g key="decor">
        {tick(8, 8, 1, 1, "t1")}{tick(192, 8, -1, 1, "t2")}
        <g opacity={0.06}>{Array.from({ length: 75 }, (_, i) => <rect key={i} x={0} y={i * 4} width={200} height={1} fill={pal.glow} />)}</g>
        <path d={`M14 ${r1(titleY - 6)} L60 ${r1(titleY - 6)} M140 ${r1(titleY - 6)} L186 ${r1(titleY - 6)}`} stroke={pal.glow} strokeWidth={0.4} opacity={0.6} />
      </g>;
    }
    case "super":
    case "acao": {
      // Reflexo anamórfico de lente atravessando o pôster.
      const y = 120 + rng() * 60;
      const cx = r1(60 + rng() * 80);
      const gx = r1(200 - cx), gy = r1(y + 26);
      return <g key="decor" style={{ mixBlendMode: "screen" }}>
        {/* Halo largo e desfocado + núcleo fino: brilho de lente anamórfica. */}
        <ellipse cx={cx} cy={r1(y)} rx={120} ry={3.6} fill={`url(#${uid}-flare)`} opacity={0.5} filter={`url(#${uid}-streak)`} />
        <rect x={r1(cx - 85)} y={r1(y - 0.35)} width={170} height={0.7} fill={`url(#${uid}-flare)`} opacity={0.9} />
        <circle cx={cx} cy={r1(y)} r={7} fill="#ffffff" opacity={0.35} filter={`url(#${uid}-streak)`} />
        <circle cx={cx} cy={r1(y)} r={1.5} fill="#ffffff" opacity={0.95} />
        {/* Reflexos "fantasma" na direção oposta, como numa lente de cinema. */}
        <circle cx={gx} cy={gy} r={6} fill="none" stroke="#9fd8ff" strokeWidth={0.5} opacity={0.3} />
        <circle cx={r1((cx + gx) / 2)} cy={r1(y + 13)} r={2.6} fill={pal.glow} opacity={0.22} />
      </g>;
    }
    case "drama":
    case "biografico": {
      if (rng() < 0.45) return null;
      const ink = parseInt(pal.ink.slice(1, 3), 16) < 128 ? pal.ink : "#ffffff";
      const leaf = (sx: number) => <g transform={`translate(36 52) scale(${sx} 1)`} fill={ink} opacity={0.75}>
        {Array.from({ length: 6 }, (_, i) => <ellipse key={i} cx={-14 + i * 0.6} cy={-12 + i * 4.6} rx={1.4} ry={3.2} transform={`rotate(${-35 + i * 9} ${-14 + i * 0.6} ${-12 + i * 4.6})`} />)}
      </g>;
      return <g key="decor">
        {leaf(1)}{leaf(-1)}
        <text x={36} y={48} textAnchor="middle" fontSize={3.4} fontWeight={700} letterSpacing={0.5} fill={ink} opacity={0.8} fontFamily={CREDIT_FONTS.names}>SELEÇÃO</text>
        <text x={36} y={52.5} textAnchor="middle" fontSize={3.4} fontWeight={700} letterSpacing={0.5} fill={ink} opacity={0.8} fontFamily={CREDIT_FONTS.names}>OFICIAL</text>
        <text x={36} y={57} textAnchor="middle" fontSize={2.6} letterSpacing={0.4} fill={ink} opacity={0.7} fontFamily={CREDIT_FONTS.names}>FESTIVAL</text>
      </g>;
    }
    case "romance": {
      return <g key="decor" fill={pal.glow} filter={`url(#${uid}-soft)`}>
        {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={r1(rng() * 200)} cy={r1(rng() * 200)} r={r1(3 + rng() * 9)} opacity={r1((0.08 + rng() * 0.18) * 100) / 100} />)}
      </g>;
    }
    case "animacao":
      return <rect key="decor" x={0} y={232} width={200} height={68} fill={`url(#${uid}-fadew)`} />;
    case "western":
      return <rect key="decor" x={2} y={2} width={196} height={296} fill="none" stroke="#3a1c0b" strokeWidth={4} opacity={0.35} />;
    case "noir":
      return <g key="decor"><rect x={4} y={4} width={192} height={292} fill="none" stroke={pal.ink} strokeWidth={0.4} opacity={0.4} /><rect x={6} y={6} width={188} height={288} fill="none" stroke={pal.ink} strokeWidth={0.25} opacity={0.3} /></g>;
    default:
      return null;
  }
}

/**
 * Selos de formato no rodapé, como nos cartazes de cinema: "TAMBÉM EM" e os
 * logotipos de cada formato premium (IMAX, 3D, PLF e 4DX), lado a lado.
 */
const FORMAT_ORDER = ["imax", "plf", "4dx", "3d"];
const FORMAT_W: Record<string, number> = { imax: 24, plf: 13, "4dx": 18, "3d": 14 };
function formatLogo(id: string, x: number, uid: string, ink: string, light = false): ReactNode {
  const cond = "'PF Anton', Impact, 'Arial Black', sans-serif";
  switch (id) {
    case "imax":
      // Orbitron larga com acabamento cromado: cara de tela gigante.
      return <g key={id} transform={`translate(${x} 0)`}>
        <text x="12" y="7.6" textAnchor="middle" fontFamily="'PF Orbitron', 'Arial Black', sans-serif" fontWeight={700} fontSize={7.8} letterSpacing={0.4}
          fill={light ? ink : `url(#${uid}-fmtchrome)`} stroke={light ? "none" : "rgba(0,0,0,.55)"} strokeWidth={0.35} style={{ paintOrder: "stroke" }} textLength={24} lengthAdjust="spacingAndGlyphs">IMAX</text>
      </g>;
    case "3d":
      // Anaglifo: cópias vermelha e ciano deslocadas + letra cheia com contorno.
      return <g key={id} transform={`translate(${x} 0)`} fontFamily="'PF Anton', Impact, 'Arial Black', sans-serif" fontSize={10.4} textAnchor="middle">
        <text x="6" y="8.6" fill="#ff2a3d" opacity={0.95}>3D</text>
        <text x="8.2" y="8.6" fill="#18d6ff" opacity={0.95}>3D</text>
        <text x="7.1" y="8.6" fill={light ? ink : "#ffffff"} stroke={light ? "rgba(255,255,255,.7)" : "rgba(0,0,0,.6)"} strokeWidth={0.45} style={{ paintOrder: "stroke" }}>3D</text>
      </g>;
    case "plf":
      return <g key={id} transform={`translate(${x} 0)`}>
        <text x="6.5" y="7.3" textAnchor="middle" fontFamily="var(--font-ui), 'Arial Black', Arial, sans-serif" fontWeight={900} fontSize={7.6} letterSpacing={0.5} fill={ink} textLength={12.6} lengthAdjust="spacingAndGlyphs">PLF</text>
      </g>;
    case "4dx":
      return <g key={id} transform={`translate(${x} 0)`}>
        <g stroke="#c17cff" strokeWidth={0.6} strokeLinecap="round">
          <line x1="0.4" y1="2.6" x2="3.2" y2="2.6" /><line x1="0" y1="4.4" x2="3.6" y2="4.4" /><line x1="0.4" y1="6.2" x2="3.2" y2="6.2" />
        </g>
        <text x="11" y="7.4" textAnchor="middle" fontFamily={cond} fontSize={8} fontStyle="italic" fill={`url(#${uid}-fmt4dx)`} transform="skewX(-8)">4DX</text>
      </g>;
    default:
      return null;
  }
}

function formatLine(formats: string[], uid: string, ink: string, light = false): ReactNode {
  const f = FORMAT_ORDER.filter((x) => formats.includes(x));
  if (!f.length) return null;
  const gap = 5;
  const label = 19;
  const total = label + f.reduce((a, x) => a + FORMAT_W[x], 0) + gap * (f.length - 1);
  // Cabe sempre: até ~124 unidades de largura (os 4 formatos juntos), centralizado.
  const sc = Math.min(1.15, 124 / (total + 6));
  let x = label;
  return (
    <g key="fmt" transform={`translate(${r1(100 - (total * sc) / 2)} ${r1(296.6 - 10.4 * sc)}) scale(${r1(sc * 100) / 100})`}>
      <defs>
        <linearGradient id={`${uid}-fmtchrome`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset=".5" stopColor="#e4ecf5" /><stop offset=".56" stopColor="#9fb0c4" /><stop offset="1" stopColor="#f4f8fc" /></linearGradient>
        <linearGradient id={`${uid}-fmt4dx`} x1="0" x2="1"><stop offset="0" stopColor="#b678ff" /><stop offset="1" stopColor="#ff5cb4" /></linearGradient>
      </defs>
      {/* Pílula translúcida: os selos ficam legíveis sobre qualquer arte. */}
      <rect x="-3" y="-1.8" width={r1(total + 6)} height="12" rx="3" fill={light ? "rgba(255,255,255,.62)" : "rgba(4,6,10,.5)"} stroke={ink} strokeOpacity={0.22} strokeWidth={0.35} />
      <text x="0" y="5.4" fontFamily="var(--font-ui), Arial, sans-serif" fontWeight={800} fontSize={2.7} letterSpacing={0.45} fill={ink} opacity={0.8}>
        <tspan x="0" dy="-1.5">TAMBÉM</tspan><tspan x="0" dy="3.1">EM</tspan>
      </text>
      {f.map((id, i) => {
        if (i) x += gap;
        const at = x;
        x += FORMAT_W[id];
        return [
          <rect key={"s" + i} x={r1(at - gap / 2 - 0.15)} y="0.6" width="0.3" height="7.4" fill={ink} opacity={0.28} />,
          formatLogo(id, r1(at), uid, ink, light),
        ];
      })}
    </g>
  );
}

/** Separa título e subtítulo ("Herói: O Começo", "Herói - O Começo"). */
export function splitTitle(title: string): [string, string] {
  const m = title.match(/^(.{2,}?)(?::\s+|\s+[-–—]\s+)(.{2,})$/);
  return m ? [m[1].trim(), m[2].trim()] : [title, ""];
}

/* ------------------------------ texto ------------------------------ */

function wrap(title: string, maxChars: number) {
  const words = title.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + " " + w).length <= maxChars) cur += " " + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

/** Ajusta tamanho da fonte para o título caber em até 3 linhas. */
function fitTitle(title: string, widthFactor: number, maxFs = 36, maxW = 180) {
  for (let fs = maxFs; fs >= 11; fs -= 1) {
    const maxChars = Math.max(4, Math.floor(maxW / (fs * widthFactor)));
    const lines = wrap(title, maxChars);
    if (lines.length <= 3 && lines.every((l) => l.length <= maxChars)) return { fs, lines };
  }
  return { fs: 11, lines: wrap(title, 26).slice(0, 4) };
}

/** Cor do "volume" 3D atrás dos títulos metálicos. */
const EXTRUDE: Record<string, string> = { metal: "#1b1f27", chrome: "#08131f", gold: "#3d2603", blood: "#2b0003", wood: "#2a1405" };

const TITLE_STYLE: Record<string, "epic" | "serif" | "block" | "wide"> = {
  acao: "epic", super: "epic", ficcao: "epic", fantasia: "epic", aventura: "epic",
  comedia: "block", holiday: "block", animacao: "block", western: "block",
  drama: "serif", biografico: "serif", romance: "serif", musical: "serif",
  terror: "wide", noir: "wide",
};
/** Título no alto (1) ou embaixo (0). */
const TITLE_LAYOUT: Record<string, number> = {
  super: 0, acao: 0, ficcao: 0, fantasia: 0, aventura: 0, western: 0,
  comedia: 1, holiday: 1, animacao: 1, musical: 1, drama: 1, biografico: 1, romance: 1,
};

/* ---------------------- composições de "cartaz de estúdio" ---------------------- */
/*
 * Três composições clássicas de cartaz de cinema (originais, sem copiar filmes):
 *  - "ensemble": retrato gigante no alto + elenco em cascata, horizonte e astro.
 *  - "embrace":  casal em close no céu + objeto monumental subindo da base.
 *  - "hero":     herói ajoelhado em primeiro plano, esquadrão voando ao fundo.
 */
type BustLook = { skin: string; hair: string; long: boolean; coat: string; shirt: string; tilt: number };

function portraitLook(rng: Rng, pal: Pal, i: number): BustLook {
  const skin = mix(SKIN[Math.floor(rng() * 4)], pal.glow, 0.18);
  return {
    skin,
    hair: mix(["#1c130d", "#3a2414", "#7a5330", "#0d0d0f", "#a8875a"][Math.floor(rng() * 5)], pal.sil, 0.25),
    long: (i + Math.floor(rng() * 3)) % 2 === 1,
    coat: mix(pal.sil, pal.haze, 0.25 + rng() * 0.25),
    shirt: mix(pal.ink, pal.haze, 0.35),
    tilt: (rng() - 0.5) * 8,
  };
}

/** Retrato de meio-corpo em 3/4, com luz de recorte (base em y = 0, topo ~ -150). */
function portraitBust(o: BustLook, x: number, base: number, s: number, flip: boolean, uid: string, pal: Pal, k: string): ReactNode {
  const head = "M-24 -120 C-26 -142 -6 -151 8 -147 C24 -143 31 -129 29 -113 L31 -105 Q30 -100 33 -95 L35.5 -88 Q34 -84.5 30 -85.5 Q30.5 -81 29.5 -78 Q29.5 -75.5 28 -74 Q27 -70 25 -68 Q19 -61 9 -61.5 Q-3 -63 -10 -72 L-14 -80 Q-24 -90 -26 -104 Z";
  const neck = "M-11 -76 L12 -66 L15 -46 L-15 -46 Z";
  const torso = "M-70 0 Q-68 -38 -38 -50 Q-20 -57 -9 -55 L17 -53 Q42 -51 58 -37 Q69 -24 71 0 Z";
  const hairShort = "M-27 -104 C-32 -142 -4 -158 14 -149 C29 -143 33 -128 29 -116 Q22 -130 6 -127 Q-8 -122 -14 -108 Q-16 -96 -21 -90 Z";
  const hairLong = "M-29 -108 C-34 -146 -2 -160 16 -150 C31 -143 34 -128 30 -114 Q22 -131 6 -128 Q-6 -124 -10 -110 Q-8 -88 -14 -70 Q-12 -52 -2 -44 L-40 -44 Q-36 -62 -36 -78 Q-34 -94 -29 -108 Z";
  const shadeId = `${uid}-bshade`;
  const parts = (fills: { skin: string; hair: string; coat: string; shirt: string }) => (
    <>
      {o.long && <path d={hairLong} fill={fills.hair} />}
      <path d={torso} fill={fills.coat} />
      <path d="M-9 -55 L4 -14 L17 -53 Z" fill={fills.shirt} />
      <path d="M-9 -55 L-20 -30 L4 -14 M17 -53 L30 -28 L4 -14" fill="none" stroke={fills.coat === "none" ? "none" : mix(fills.coat, "#000000", 0.35)} strokeWidth={1.4} />
      <path d={neck} fill={fills.skin} />
      <path d={head} fill={fills.skin} />
      <ellipse cx={-8} cy={-97} rx={4} ry={7} fill={fills.skin} />
      {!o.long && <path d={hairShort} fill={fills.hair} />}
      {o.long && <path d="M-27 -104 C-32 -142 -4 -158 14 -149 C29 -143 33 -128 29 -116 Q22 -130 6 -127 Q-8 -122 -14 -108 Q-18 -98 -24 -94 Z" fill={fills.hair} />}
    </>
  );
  return (
    <g key={k} transform={`translate(${r1(x)} ${r1(base)}) rotate(${r1(o.tilt)}) scale(${r1((flip ? -1 : 1) * s * 100) / 100} ${r1(s * 100) / 100})`}>
      {/* Contraluz: halo suave do recorte. */}
      <g opacity={0.5} filter={`url(#${uid}-rimglow)`}>{parts({ skin: pal.glow, hair: pal.glow, coat: pal.glow, shirt: pal.glow })}</g>
      {parts(o)}
      {/* Volume: rosto iluminado de frente/lado, nuca e ombro de trás na sombra. */}
      <g style={{ mixBlendMode: "multiply" }}>{parts({ skin: `url(#${shadeId})`, hair: `url(#${shadeId})`, coat: `url(#${shadeId})`, shirt: `url(#${shadeId})` })}</g>
      {/* Traços do rosto: sobrancelha, olho, sombra do nariz e boca. */}
      <g stroke={mix(o.skin, "#000000", 0.62)} strokeLinecap="round" fill="none">
        <path d="M14 -110 Q20 -113 27 -110" strokeWidth={2.2} />
        <path d="M17 -103 Q21 -105.5 25.5 -103" strokeWidth={1.4} />
        <path d="M30 -86 Q28 -84 25 -85" strokeWidth={1} opacity={0.7} />
        <path d="M21 -76.5 Q25 -75.5 28.5 -77" strokeWidth={1.2} opacity={0.8} />
      </g>
      <circle cx={22} cy={-103.4} r={1.3} fill="#ffffff" opacity={0.6} />
      {/* Fio de luz no perfil (lado da câmera). */}
      <path d="M8 -147 C24 -143 31 -129 29 -113 L31 -105 Q30 -100 33 -95 L35.5 -88" fill="none" stroke={pal.glow} strokeWidth={1.3} opacity={0.75} />
    </g>
  );
}

/** Figura voando com propulsores (esquadrão ao fundo do cartaz de herói). */
function flyer(x: number, y: number, s: number, rot: number, pal: Pal, k: string): ReactNode {
  return (
    <g key={k} transform={`translate(${r1(x)} ${r1(y)}) rotate(${r1(rot)})`}>
      <path d={`M${r1(-2.2 * s)} 0 L${r1(-0.6 * s)} ${r1(26 * s)} L${r1(0.6 * s)} ${r1(26 * s)} L${r1(2.2 * s)} 0 Z`} fill={pal.glow} opacity={0.28} />
      <ellipse cx={-1.4 * s} cy={2 * s} rx={1.2 * s} ry={4 * s} fill={pal.accent} opacity={0.95} />
      <ellipse cx={1.4 * s} cy={2 * s} rx={1.2 * s} ry={4 * s} fill={pal.accent} opacity={0.95} />
      <ellipse cx={0} cy={3 * s} rx={3.6 * s} ry={6 * s} fill={pal.glow} opacity={0.35} />
      {person({ x: 0, base: 0, h: 22 * s, pose: "stand", flip: false }, pal.sil, pal.glow, pal.accent, pal.sil, k + "p")}
    </g>
  );
}

function ensembleArt(rng: Rng, pal: Pal, uid: string, n: number): ReactNode {
  const looks = Array.from({ length: 6 }, (_, i) => portraitLook(rng, pal, i));
  const flip0 = rng() < 0.5;
  const sunX = flip0 ? 156 : 44;
  const rows: { x: number; b: number; s: number }[] = [
    { x: 58, b: 200, s: 0.5 }, { x: 144, b: 196, s: 0.52 },
    { x: 100, b: 214, s: 0.46 }, { x: 34, b: 230, s: 0.4 }, { x: 168, b: 232, s: 0.4 },
  ].slice(0, Math.max(3, Math.min(5, n + 1)));
  return (
    <g key="ens">
      {stars(rng, 70, pal.ink, "ens-st", 150)}
      {/* Astro/planeta no horizonte, com brilho e raios. */}
      <circle cx={100} cy={250} r={150} fill={`url(#${uid}-glow)`} opacity={0.55} />
      <circle cx={100} cy={262} r={112} fill={mix(pal.bot, pal.glow, 0.15)} opacity={0.5} />
      <circle cx={100} cy={262} r={112} fill="none" stroke={pal.glow} strokeWidth={1} opacity={0.7} />
      <circle cx={sunX} cy={30} r={46} fill={`url(#${uid}-glow)`} />
      {shafts(sunX, 30, 12, Math.PI * 2, pal.glow, "ens-sun", 0.08)}
      <circle cx={sunX} cy={30} r={3.4} fill="#ffffff" />
      {/* Horizonte com marcos: casarão de um lado, veleiro do outro. */}
      <rect x={0} y={176} width={200} height={124} fill={mix(pal.sil, pal.bot, 0.25)} opacity={0.85} />
      <rect x={0} y={175.4} width={200} height={1} fill={pal.glow} opacity={0.55} />
      <g fill={pal.sil} opacity={0.9}>
        <path d={`M${flip0 ? 162 : 8} 176 l0 -14 l6 -6 l6 6 l0 -9 l5 -5 l5 5 l0 23 Z`} />
        <path d={`M${flip0 ? 24 : 170} 176 l14 0 l-2 4 l-10 0 Z M${flip0 ? 31 : 177} 175 l0 -18 l7 15 Z M${flip0 ? 30 : 176} 174 l0 -13 l-5 12 Z`} />
      </g>
      {/* Elenco em cascata. */}
      {rows.map((r, i) => portraitBust(looks[i + 1], r.x, r.b, r.s, r.x > 100, uid, pal, "eb" + i))}
      {/* Retrato principal gigante no alto, dissolvendo no céu. */}
      <g mask={`url(#${uid}-topfade)`}>{portraitBust({ ...looks[0], tilt: 0 }, flip0 ? 86 : 114, 168, 0.86, flip0, uid, pal, "eb-main")}</g>
    </g>
  );
}

function embraceArt(rng: Rng, pal: Pal, uid: string): ReactNode {
  const a = portraitLook(rng, pal, 0), b = portraitLook(rng, pal, 1);
  const wood = rng() < 0.5;
  return (
    <g key="emb">
      {blobs(rng, 9, [-20, 220], [20, 180], [30, 60], mix(pal.glow, "#ffffff", 0.35), "emb-cl", [0.18, 0.4])}
      <g mask={`url(#${uid}-topfade)`}>
        {portraitBust({ ...b, long: true, tilt: -12 }, 68, 168, 0.9, false, uid, pal, "emb-b")}
        {portraitBust({ ...a, long: false, tilt: 14 }, 128, 162, 0.98, true, uid, pal, "emb-a")}
      </g>
      {/* Objeto monumental subindo da base: proa de navio vista de baixo. */}
      <g>
        {/* Casco: face esquerda iluminada, direita na sombra, quilha ao centro. */}
        <path d="M100 132 L4 300 L100 300 Z" fill={wood ? mix(pal.sil, "#5a3a22", 0.35) : mix(pal.sil, "#3a4656", 0.45)} />
        <path d="M100 132 L196 300 L100 300 Z" fill={mix(pal.sil, "#000000", 0.3)} />
        <path d="M100 132 L100 300" stroke={pal.glow} strokeWidth={0.8} opacity={0.45} />
        {/* Faixa dourada logo abaixo do convés. */}
        <path d="M100 140 L196 300 M100 140 L4 300" stroke={pal.accent} strokeWidth={1.6} opacity={0.9} fill="none" />
        {/* Amurada com balaústres no alto do casco. */}
        <path d="M100 116 L-6 296 M100 116 L206 296" stroke={pal.ink} strokeWidth={0.9} opacity={0.85} fill="none" />
        <path d="M100 124 L0 300 M100 124 L200 300" stroke={pal.ink} strokeWidth={0.45} opacity={0.6} fill="none" />
        <g stroke={pal.ink} strokeWidth={0.5} opacity={0.75}>
          {Array.from({ length: 16 }, (_, i) => { const t = 0.04 + i * 0.06; const y = 116 + 180 * t; return <g key={"bal" + i}><path d={`M${r1(100 - 106 * t)} ${r1(y)} L${r1(100 - 100 * t)} ${r1(y + 8 + t * 4)}`} /><path d={`M${r1(100 + 106 * t)} ${r1(y)} L${r1(100 + 100 * t)} ${r1(y + 8 + t * 4)}`} /></g>; })}
        </g>
        {/* Rebites/escotilhas e âncora. */}
        {Array.from({ length: 14 }, (_, i) => { const t = 0.28 + i * 0.05; return <circle key={"port" + i} cx={r1(i % 2 ? 100 - 70 * t : 100 + 70 * t)} cy={r1(150 + t * 120)} r={0.9} fill={pal.glow} opacity={0.5} />; })}
        <g transform="translate(78 214)" stroke={pal.ink} strokeWidth={0.8} fill="none" opacity={0.7}><path d="M0 -6 L0 6 M-4 -3 L4 -3 M-5 3 Q0 9 5 3" /><circle cx={0} cy={-7.6} r={1.6} /></g>
      </g>
      {/* Espuma do mar na base. */}
      <g fill="#ffffff" opacity={0.5}>{Array.from({ length: 22 }, (_, i) => <ellipse key={i} cx={r1(rng() * 200)} cy={r1(286 + rng() * 14)} rx={r1(6 + rng() * 14)} ry={1.6} />)}</g>
    </g>
  );
}

function heroArt(rng: Rng, pal: Pal, uid: string): ReactNode {
  const flip = rng() < 0.5;
  const hx = 100, hb = 252, hh = 196, u = hh / 100;
  const chestX = hx + (flip ? -7 : 7) * u, chestY = hb - 45 * u;
  return (
    <g key="hero">
      {blobs(rng, 10, [-10, 210], [10, 150], [26, 54], mix(pal.haze, pal.glow, 0.2), "hero-sm", [0.2, 0.45])}
      {Array.from({ length: 6 }, (_, i) => {
        const x = 18 + rng() * 164, y = 22 + rng() * 110, s = 0.6 + (y / 140) * 0.7;
        return flyer(x, y, s, (x - 100) * 0.12 + (rng() - 0.5) * 16, pal, "fly" + i);
      })}
      {/* Destroço em chamas de um lado. */}
      <g>
        <path d={`M${flip ? 200 : 0} 222 L${flip ? 152 : 48} 214 Q${flip ? 140 : 60} 206 ${flip ? 146 : 54} 198 L${flip ? 200 : 0} 186 Z`} fill={pal.sil} />
        {fire(flip ? 168 : 32, 208, 8, pal, "hero-f1")}
        {fire(flip ? 182 : 18, 200, 6, pal, "hero-f2")}
        {blobs(rng, 6, flip ? [150, 210] : [-10, 50], [150, 196], [10, 22], mix(pal.sil, pal.haze, 0.4), "hero-smk", [0.35, 0.6])}
      </g>
      {/* Mar revolto. */}
      <rect x={0} y={232} width={200} height={68} fill={mix(pal.sil, pal.bot, 0.35)} />
      {Array.from({ length: 16 }, (_, i) => <path key={"wv" + i} d={`M${r1(rng() * 200)} ${r1(234 + i * 4)} q8 -2 16 0`} stroke={pal.glow} strokeWidth={0.6} fill="none" opacity={0.4} />)}
      {/* Herói em aterrissagem, com reator no peito. */}
      {person({ x: hx, base: hb, h: hh, pose: "crouch", flip }, pal.sil, pal.glow, pal.accent, pal.sil, "hero-main")}
      <circle cx={r1(chestX)} cy={r1(chestY)} r={16} fill={`url(#${uid}-glow)`} />
      <circle cx={r1(chestX)} cy={r1(chestY)} r={4.4} fill={pal.glow} />
      <circle cx={r1(chestX)} cy={r1(chestY)} r={2.2} fill="#ffffff" />
      {/* Respingos do impacto. */}
      <g fill="#ffffff">
        {Array.from({ length: 18 }, (_, i) => { const a = -Math.PI * (0.1 + rng() * 0.8), d = 30 + rng() * 60; return <ellipse key={"sp" + i} cx={r1(hx + Math.cos(a) * d)} cy={r1(hb - 4 + Math.sin(a) * d * 0.35)} rx={r1(0.6 + rng() * 1.6)} ry={r1(1 + rng() * 3)} opacity={r1(0.25 + rng() * 0.5)} />; })}
        <ellipse cx={hx} cy={hb + 2} rx={70} ry={4} opacity={0.35} />
      </g>
    </g>
  );
}

/* ---------------- animação: composições de cartaz de estúdio ---------------- */
function toonEye(cx: number, cy: number, rx: number, ry: number, look: number, brow: number, dark: string, uid: string, k: string): ReactNode {
  return (
    <g key={k}>
      <ellipse cx={r1(cx)} cy={r1(cy)} rx={r1(rx)} ry={r1(ry)} fill="#ffffff" stroke={dark} strokeWidth={0.7} />
      <circle cx={r1(cx + look * rx * 0.32)} cy={r1(cy + ry * 0.12)} r={r1(rx * 0.6)} fill={`url(#${uid}-tiris)`} />
      <circle cx={r1(cx + look * rx * 0.32)} cy={r1(cy + ry * 0.12)} r={r1(rx * 0.3)} fill="#0c1020" />
      <circle cx={r1(cx + look * rx * 0.32 - rx * 0.2)} cy={r1(cy - ry * 0.12)} r={r1(rx * 0.2)} fill="#ffffff" />
      {brow !== 0 && <path d={`M${r1(cx - rx)} ${r1(cy - ry - (brow > 0 ? 3 : 1))} L${r1(cx + rx)} ${r1(cy - ry - (brow > 0 ? 1 : 4) + (brow < 0 ? 4 : 0))}`} stroke={dark} strokeWidth={r1(rx * 0.38)} strokeLinecap="round" />}
    </g>
  );
}
function toonDefs(uid: string, cols: Record<string, string>): ReactNode {
  return (
    <defs key="tdefs">
      <radialGradient id={`${uid}-tiris`} cx="0.4" cy="0.35" r="0.7"><stop offset="0" stopColor="#8fdcff" /><stop offset="0.6" stopColor="#3a6fc0" /><stop offset="1" stopColor="#173a6a" /></radialGradient>
      {Object.entries(cols).map(([id, c]) => (
        <radialGradient key={id} id={`${uid}-t${id}`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor={mix(c, "#ffffff", 0.4)} /><stop offset="0.55" stopColor={c} /><stop offset="1" stopColor={mix(c, "#000000", 0.4)} />
        </radialGradient>
      ))}
    </defs>
  );
}

/** Aventureira com capa e chapéu cônico, orbe brilhante na mão (base em y = 0). */
function toonAdventurer(x: number, base: number, s: number, flip: boolean, uid: string, cape: string, orb: string, k: string): ReactNode {
  const dark = "#2a1a12";
  return (
    <g key={k} transform={`translate(${r1(x)} ${r1(base)}) scale(${(flip ? -1 : 1) * s} ${s})`}>
      <ellipse cx={0} cy={1} rx={26} ry={4} fill="#000000" opacity={0.35} />
      <path d="M-12 -80 Q-44 -56 -58 -6 Q-44 -12 -30 -10 Q-22 -40 -6 -60 Z" fill={`url(#${uid}-tcape)`} />
      <path d="M-58 -6 Q-44 -12 -30 -10 Q-40 -2 -50 0 Z" fill={mix(cape, "#ffd166", 0.5)} />
      <path d="M-7 -30 L-9 -2 L-2 -2 L-1 -30 Z M2 -30 L3 -2 L10 -2 L8 -30 Z" fill="#5a4630" />
      <path d="M-11 -3 L-1 -3 L-1 1 L-13 1 Z M2 -3 L12 -3 L14 1 L2 1 Z" fill="#3a2a1a" />
      <path d="M-14 -80 L14 -80 L19 -28 L-19 -28 Z" fill={`url(#${uid}-ttunic)`} />
      <path d="M-14 -50 L14 -50 L15 -45 L-15 -45 Z" fill="#c99a3b" />
      <path d="M12 -76 Q22 -60 22 -44" stroke={`url(#${uid}-tskin)`} strokeWidth={6} strokeLinecap="round" fill="none" />
      <path d="M22 -44 L40 -8" stroke="#dfe6ee" strokeWidth={2.4} strokeLinecap="round" />
      <path d="M-12 -76 Q-24 -62 -26 -50" stroke={`url(#${uid}-tskin)`} strokeWidth={6} strokeLinecap="round" fill="none" />
      <circle cx={-27} cy={-47} r={14} fill={orb} opacity={0.25} />
      <circle cx={-27} cy={-47} r={5} fill={orb} /><circle cx={-28.5} cy={-48.5} r={1.8} fill="#ffffff" />
      <path d="M-18 -104 Q-24 -80 -16 -66 L16 -66 Q22 -84 18 -104 Z" fill="#1c120c" />
      <rect x={-4} y={-84} width={8} height={7} fill={`url(#${uid}-tskin)`} />
      <circle cx={0} cy={-96} r={16} fill={`url(#${uid}-tskin)`} />
      {toonEye(-6, -95, 4.6, 5.6, 0.5, -1, dark, uid, k + "e1")}
      {toonEye(6.5, -95, 4.6, 5.6, 0.5, -1, dark, uid, k + "e2")}
      <path d="M-3 -85 Q1 -83 4 -85" stroke={dark} strokeWidth={1} fill="none" strokeLinecap="round" />
      <path d="M-34 -104 L0 -126 L34 -104 Q0 -97 -34 -104 Z" fill="#d6ad62" stroke="#8a6a2a" strokeWidth={0.8} />
      <path d="M-22 -110 L0 -124 M22 -110 L0 -124 M-10 -106 L0 -125 M10 -106 L0 -125" stroke="#a07c3a" strokeWidth={0.5} />
    </g>
  );
}

/** Selva enevoada, criatura gigante no nevoeiro e a heroína no caminho de pedras. */
function aniQuestArt(rng: Rng, pal: Pal, uid: string): ReactNode {
  const cape = pickOf(rng, ["#c0392b", "#d35400", "#8e44ad", "#2471a3"]);
  const orb = pickOf(rng, ["#7dfcff", "#a8ff60", "#ffd166", "#ff8fe0"]);
  const leafC = ["#0f4a3a", "#14614a", "#1d7a55", "#0b3a2e"];
  return (
    <g key="aq">
      {toonDefs(uid, { cape, tunic: mix(pal.accent, "#e9d8a6", 0.6), skin: "#c98a5a" })}
      <rect width={200} height={300} fill="#103a33" />
      <rect width={200} height={200} fill="#cfe9e2" opacity={0.55} />
      <circle cx={100} cy={70} r={120} fill="#eafff8" opacity={0.35} filter={`url(#${uid}-blur)`} />
      {/* Criatura colossal no nevoeiro. */}
      <g opacity={0.42} fill="#0d3a30" filter={`url(#${uid}-soft)`}>
        <path d="M30 150 Q20 90 70 60 Q100 42 140 52 Q176 62 184 94 Q170 84 150 88 Q170 104 160 126 Q140 110 118 112 Q90 116 80 150 Z" />
        <path d="M120 50 Q132 20 150 14 Q140 34 138 54 Z M146 58 Q170 34 188 34 Q172 50 160 66 Z" />
      </g>
      <circle cx={142} cy={80} r={3} fill={orb} opacity={0.85} /><circle cx={142} cy={80} r={8} fill={orb} opacity={0.2} />
      {shafts(100, -20, 9, 0.8, "#ffffff", "aq-sh", 0.12)}
      {/* Árvores e folhagem em camadas. */}
      <g fill="#1f5a4a" opacity={0.6}><rect x={14} y={60} width={10} height={200} /><rect x={170} y={40} width={14} height={220} /></g>
      <path d="M-10 230 Q100 196 210 232 L210 300 L-10 300 Z" fill="#14473b" />
      <path d="M70 300 Q86 260 96 232 L106 232 Q118 262 138 300 Z" fill="#6f7f6a" opacity={0.75} />
      {Array.from({ length: 8 }, (_, i) => <ellipse key={"stone" + i} cx={r1(86 + rng() * 28 + i * 2)} cy={r1(240 + i * 8)} rx={r1(5 + i)} ry={r1(2 + i * 0.4)} fill="#9aa89a" opacity={0.6} />)}
      {toonAdventurer(100, 244, 1.12, rng() < 0.5, uid, cape, orb, "aq-hero")}
      {/* Folhas em primeiro plano emoldurando o cartaz. */}
      {Array.from({ length: 26 }, (_, i) => {
        const left = i % 2 === 0, y = 10 + rng() * 280;
        return leaf(left ? rng() * 26 - 8 : 208 - rng() * 26, y, 0.35 + rng() * 0.4, left ? -40 + rng() * 60 : 140 + rng() * 60, pickOf(rng, leafC), "aql" + i);
      })}
      {Array.from({ length: 30 }, (_, i) => <path key={"rain" + i} d={`M${r1(rng() * 200)} ${r1(rng() * 260)} l-1 7`} stroke="#ffffff" strokeWidth={0.35} opacity={0.35} />)}
    </g>
  );
}

/** Fundo dividido em duas cores, personagem alto com engenhoca e parceiros miúdos. */
function aniDuoArt(rng: Rng, pal: Pal, uid: string): ReactNode {
  const coat = pickOf(rng, ["#2b2f45", "#3b2a4a", "#1f3a4a"]);
  const gadget = pickOf(rng, ["#3a8dff", "#ff5a7a", "#33d29a"]);
  const buddy = pickOf(rng, ["#9b6bff", "#ff9f43", "#2ec4b6"]);
  const dark = "#1a1424";
  return (
    <g key="ad">
      {toonDefs(uid, { coat, head: pickOf(rng, ["#e0a878", "#c98a5a", "#f1c7a5"]), buddy, gad: gadget, baby: "#ffcf9e" })}
      <defs>
        <linearGradient id={`${uid}-split`} x1="0" y1="0.2" x2="1" y2="0.8">
          <stop offset="0" stopColor="#2a2fd8" /><stop offset="0.48" stopColor="#4a35c8" /><stop offset="0.62" stopColor="#c8365a" /><stop offset="1" stopColor="#ff8a3a" />
        </linearGradient>
      </defs>
      <rect width={200} height={300} fill={`url(#${uid}-split)`} />
      <circle cx={170} cy={210} r={70} fill="#ffb36b" opacity={0.35} filter={`url(#${uid}-blur)`} />
      {/* Estrada com rastros de luz. */}
      {[0, 1, 2, 3].map((i) => <path key={"road" + i} d={`M${120 + i * 22} 300 L${200} ${226 + i * 14}`} stroke="#ffe0b0" strokeWidth={0.8} strokeDasharray="7 5" opacity={0.6} />)}
      {/* Personagem alto: casaco de gola alta, careca, nariz pontudo. */}
      <g>
        <path d="M70 300 Q64 170 92 120 Q112 98 150 104 Q178 116 182 170 L188 300 Z" fill={`url(#${uid}-tcoat)`} />
        <path d="M96 118 Q120 132 150 108 L156 126 Q122 146 92 132 Z" fill={mix(coat, "#000000", 0.35)} />
        <ellipse cx={128} cy={74} rx={24} ry={32} fill={`url(#${uid}-thead)`} />
        <path d="M108 50 L112 34 L118 46 L124 30 L130 45 L137 31 L141 46 L148 36 L148 52 Q128 42 108 50 Z" fill="#e0662f" />
        <circle cx={154} cy={80} r={8} fill={`url(#${uid}-thead)`} />
        <path d="M106 52 Q128 44 150 52" stroke="#5a3a1e" strokeWidth={3} fill="none" />
        <circle cx={118} cy={50} r={5} fill="#9fd8ff" stroke="#5a3a1e" strokeWidth={1.4} /><circle cx={136} cy={49} r={5} fill="#9fd8ff" stroke="#5a3a1e" strokeWidth={1.4} />
        {toonEye(124, 66, 5.4, 4, 1, 1, dark, uid, "ad-e1")}
        {toonEye(140, 66, 5.4, 4, 1, 1, dark, uid, "ad-e2")}
        <path d="M118 61 L130 59 M134 59 L147 62" stroke={dark} strokeWidth={2.2} strokeLinecap="round" />
        <path d="M132 94 Q142 96 150 92" stroke={dark} strokeWidth={1.2} fill="none" strokeLinecap="round" />
        <circle cx={112} cy={150} r={4} fill="#ffd166" />
        {/* Engenhoca na mão. */}
        <path d="M168 150 Q182 160 176 182" stroke={`url(#${uid}-tcoat)`} strokeWidth={13} strokeLinecap="round" fill="none" />
        <g transform="rotate(-24 182 180)"><rect x={170} y={172} width={36} height={14} rx={5} fill={`url(#${uid}-tgad)`} /><rect x={204} y={168} width={10} height={22} rx={3} fill={mix(gadget, "#ffffff", 0.3)} /><rect x={176} y={184} width={7} height={12} rx={2} fill={mix(gadget, "#000000", 0.3)} /></g>
        <circle cx={176} cy={182} r={6} fill="#e8d6c4" />
      </g>
      {/* Bebê no ombro. */}
      <g transform="translate(82 104)">
        <ellipse cx={0} cy={10} rx={11} ry={12} fill="#3a4a8a" />
        <circle cx={0} cy={-8} r={13} fill={`url(#${uid}-tbaby)`} />
        {toonEye(-4.6, -8, 3.4, 4, 0.4, 0, dark, uid, "ad-b1")}
        {toonEye(4.6, -8, 3.4, 4, 0.4, 0, dark, uid, "ad-b2")}
        <path d="M0 -21 Q2 -30 7 -31" stroke="#ff8a3a" strokeWidth={1.6} fill="none" strokeLinecap="round" />
        <circle cx={0} cy={1} r={2.6} fill="#5ab0ff" />
      </g>
      {/* Parceiro baixinho e peludo na frente. */}
      <g transform="translate(58 240) scale(0.9)">
        <ellipse cx={0} cy={4} rx={30} ry={5} fill="#000000" opacity={0.3} />
        <path d="M-26 0 Q-30 -46 0 -50 Q30 -46 26 0 Z" fill={`url(#${uid}-tbuddy)`} />
        <path d="M-20 -44 L-26 -62 L-10 -48 Z M20 -44 L26 -62 L10 -48 Z" fill={`url(#${uid}-tbuddy)`} />
        {toonEye(-8, -30, 7, 8, 0.6, -1, dark, uid, "ad-m1")}
        {toonEye(9, -30, 7, 8, 0.6, -1, dark, uid, "ad-m2")}
        <path d="M-6 -14 Q0 -12 6 -14" stroke={dark} strokeWidth={1.4} fill="none" strokeLinecap="round" />
        <g transform="rotate(-18 24 -20)"><rect x={18} y={-26} width={22} height={8} rx={3} fill={`url(#${uid}-tgad)`} /><circle cx={40} cy={-22} r={5} fill={mix(gadget, "#ffffff", 0.35)} /></g>
      </g>
    </g>
  );
}

/** Quarto escuro: turma de costas diante de uma tela com cara de vilão. */
function aniScreenArt(rng: Rng, pal: Pal, uid: string): ReactNode {
  const frame = pickOf(rng, ["#4cc76b", "#ff7a4d", "#b07cff", "#35b6e8"]);
  const dark = "#10121c";
  const faces = [pickOf(rng, ["#ff9f68", "#ffd166"]), pickOf(rng, ["#7bdff2", "#c3f584"]), pickOf(rng, ["#ff8fab", "#b8a1ff"])];
  return (
    <g key="as">
      {toonDefs(uid, { frame, f0: faces[0], f1: faces[1], f2: faces[2] })}
      <rect width={200} height={300} fill="#0b1a3a" />
      <circle cx={100} cy={140} r={150} fill="#3a7bd5" opacity={0.35} filter={`url(#${uid}-blur)`} />
      {/* Aparelho com olhos-câmera e sobrancelhas de LED. */}
      <g>
        <circle cx={62} cy={70} r={22} fill={`url(#${uid}-tframe)`} /><circle cx={138} cy={70} r={22} fill={`url(#${uid}-tframe)`} />
        {toonEye(62, 70, 15, 13, 0.3, 0, dark, uid, "as-e1")}
        {toonEye(138, 70, 15, 13, -0.3, 0, dark, uid, "as-e2")}
        <path d="M44 52 L80 62 M120 62 L156 52" stroke={dark} strokeWidth={6} strokeLinecap="round" />
        <rect x={26} y={74} width={148} height={128} rx={18} fill={`url(#${uid}-tframe)`} />
        <rect x={36} y={90} width={128} height={100} rx={6} fill="#0d2a52" />
        <rect x={36} y={90} width={128} height={100} rx={6} fill="#7fd6ff" opacity={0.25} />
        <circle cx={100} cy={82} r={2} fill="#9dff9d" />
        {/* Turma assustada dentro da tela. */}
        {faces.map((c, i) => {
          const fx = 66 + i * 34, fy = 140 + (i === 1 ? 10 : 0);
          return <g key={"face" + i}>
            <circle cx={fx} cy={fy} r={17} fill={`url(#${uid}-tf${i})`} />
            {toonEye(fx - 6, fy - 3, 5, 6.4, i === 0 ? 0.6 : -0.4, 1, dark, uid, "fe" + i + "a")}
            {toonEye(fx + 6, fy - 3, 5, 6.4, i === 0 ? 0.6 : -0.4, 1, dark, uid, "fe" + i + "b")}
            <ellipse cx={fx} cy={fy + 9} rx={3} ry={3.6} fill="#3a0d1a" />
          </g>;
        })}
        <rect x={36} y={90} width={128} height={18} fill="#ffffff" opacity={0.08} />
      </g>
      {/* Plateia de costas em primeiro plano, com contorno de luz da tela. */}
      {[{ x: 24, s: 1.15, ear: 1 }, { x: 176, s: 1.2, ear: 2 }, { x: 96, s: 0.9, ear: 0 }].map((p, i) => (
        <g key={"back" + i} transform={`translate(${p.x} 300) scale(${p.s})`}>
          <path d="M-46 0 Q-44 -42 -20 -50 L20 -50 Q44 -42 46 0 Z" fill={dark} stroke="#7fd6ff" strokeWidth={1} strokeOpacity={0.6} />
          <circle cx={0} cy={-70} r={24} fill={dark} stroke="#7fd6ff" strokeWidth={1} strokeOpacity={0.7} />
          {p.ear === 1 && <path d="M-34 -78 Q0 -86 34 -78 L30 -74 Q0 -80 -30 -74 Z M-16 -82 Q0 -104 16 -82 Z" fill={dark} stroke="#7fd6ff" strokeWidth={0.8} strokeOpacity={0.6} />}
          {p.ear === 2 && <g fill={dark} stroke="#7fd6ff" strokeWidth={0.8} strokeOpacity={0.6}><ellipse cx={-12} cy={-104} rx={6} ry={16} /><ellipse cx={12} cy={-104} rx={6} ry={16} /></g>}
        </g>
      ))}
    </g>
  );
}

/* ---------------- mais composições de cartaz (ângulos e minimalismo) ---------------- */
/** Contra-plongée: arranha-céus convergindo, símbolo em chamas na torre, figura solitária. */
function towerArt(rng: Rng, pal: Pal, uid: string, motif: string, cape: boolean): ReactNode {
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const tower = (xb0: number, xb1: number, xt0: number, xt1: number, yt: number, fill: string, k: string) => {
    const rows = 22, cols = 9;
    return (
      <g key={k}>
        <path d={`M${xb0} 300 L${xt0} ${yt} L${xt1} ${yt} L${xb1} 300 Z`} fill={fill} />
        {Array.from({ length: rows }, (_, j) => {
          const t = (j + 0.5) / rows, y = lerp(yt, 300, t * t * 0.9 + t * 0.1);
          const x0 = lerp(xt0, xb0, (y - yt) / (300 - yt)), x1 = lerp(xt1, xb1, (y - yt) / (300 - yt));
          const w = (x1 - x0) / cols;
          return Array.from({ length: cols }, (_, i) => rng() < 0.82 && <rect key={j + "-" + i} x={r1(x0 + w * (i + 0.2))} y={r1(y)} width={r1(w * 0.6)} height={r1(1.2 + t * 4)} fill={rng() < 0.12 ? pal.glow : "#000000"} opacity={rng() < 0.12 ? 0.55 : 0.35} />);
        })}
      </g>
    );
  };
  const fx = 100, fy = 104;
  return (
    <g key="tw">
      <rect width={200} height={300} fill={mix(pal.top, "#000000", 0.25)} />
      <rect width={200} height={300} fill="#fff" filter={`url(#${uid}-clouds)`} opacity={0.4} style={{ mixBlendMode: "screen" }} />
      {tower(-40, 40, -6, 22, 40, mix(pal.sil, pal.haze, 0.3), "tw-l")}
      {tower(160, 240, 176, 210, 28, mix(pal.sil, pal.haze, 0.3), "tw-r")}
      {tower(24, 176, 62, 140, 18, mix(pal.sil, pal.haze, 0.18), "tw-c")}
      <path d="M90 18 L95 6 L100 12 L105 4 L110 18 Z" fill={mix(pal.sil, pal.haze, 0.18)} />
      {/* Símbolo em chamas na fachada, escorrendo fogo. */}
      <g filter={`url(#${uid}-ember)`}>
        <circle cx={fx} cy={fy} r={56} fill={pal.accent} opacity={0.18} filter={`url(#${uid}-blur)`} />
        {motifArt(motif as never, fx, fy, 1.2, pal.accent, "#fff3c4", mix(pal.sil, pal.haze, 0.18), rng, "tw-m")}
        {Array.from({ length: 14 }, (_, i) => { const x = fx - 40 + rng() * 80, y = fy + 10 + rng() * 20; return <path key={"drip" + i} d={`M${r1(x)} ${r1(y)} l0 ${r1(10 + rng() * 40)}`} stroke={pal.accent} strokeWidth={r1(0.4 + rng() * 0.8)} opacity={0.7} />; })}
      </g>
      <g opacity={0.5} filter={`url(#${uid}-blur)`}>{blobs(rng, 8, [40, 170], [40, 110], [14, 26], mix(pal.haze, "#ffffff", 0.2), "tw-smk", [0.3, 0.6])}</g>
      {person({ x: 100, base: 262, h: 132, pose: "stand", cape: cape ? pal.sil : undefined, flip: rng() < 0.5 }, pal.sil, pal.glow, pal.accent, pal.sil, "tw-fig")}
      {Array.from({ length: 22 }, (_, i) => <circle key={"spk" + i} cx={r1(rng() * 200)} cy={r1(120 + rng() * 150)} r={r1(0.4 + rng() * 0.7)} fill={pal.accent} opacity={r1(0.5 + rng() * 0.5)} />)}
    </g>
  );
}

/** Minimalista: um objeto misterioso com rachadura luminosa sobre o preto. */
function minimalArt(rng: Rng, pal: Pal, uid: string): ReactNode {
  const cx = 100, cy = 150;
  return (
    <g key="mn">
      <defs>
        <radialGradient id={`${uid}-ovo`} cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#d8d8d0" /><stop offset="0.5" stopColor="#6a6a66" /><stop offset="1" stopColor="#121212" /></radialGradient>
      </defs>
      <rect width={200} height={300} fill="#030304" />
      <ellipse cx={cx} cy={cy + 40} rx={50} ry={22} fill={pal.glow} opacity={0.22} filter={`url(#${uid}-blur)`} />
      <path d={`M${cx} ${cy - 46} C${cx + 30} ${cy - 46} ${cx + 34} ${cy + 6} ${cx + 30} ${cy + 22} C${cx + 24} ${cy + 42} ${cx - 24} ${cy + 42} ${cx - 30} ${cy + 22} C${cx - 34} ${cy + 6} ${cx - 30} ${cy - 46} ${cx} ${cy - 46} Z`} fill={`url(#${uid}-ovo)`} />
      {Array.from({ length: 26 }, (_, i) => <circle key={"crt" + i} cx={r1(cx - 26 + rng() * 40)} cy={r1(cy - 38 + rng() * 60)} r={r1(0.5 + rng() * 1.6)} fill="#000000" opacity={0.3} />)}
      <g filter={`url(#${uid}-neon)`}>
        <path d={`M${cx - 26} ${cy + 4} L${cx - 14} ${cy + 10} L${cx - 6} ${cy + 26} L${cx + 2} ${cy + 22} L${cx + 12} ${cy + 8} L${cx + 26} ${cy + 2}`} stroke={pal.glow} strokeWidth={1.6} fill="none" strokeLinejoin="round" />
      </g>
      <ellipse cx={cx - 2} cy={cy + 22} rx={14} ry={9} fill={pal.glow} opacity={0.3} filter={`url(#${uid}-soft)`} />
      <ellipse cx={cx} cy={cy + 62} rx={40} ry={6} fill={pal.glow} opacity={0.35} filter={`url(#${uid}-blur)`} />
      {/* Piso orgânico em fileiras na base. */}
      {Array.from({ length: 9 }, (_, j) => (
        <path key={"fl" + j} d={Array.from({ length: 14 }, (_, i) => `${i ? "Q" : "M"}${r1(-10 + i * 16 + (i ? -8 : 0))} ${r1(236 + j * 7 + (i % 2 ? -3 : 0))}${i ? ` ${r1(-10 + i * 16)} ${r1(236 + j * 7)}` : ""}`).join(" ")}
          stroke={mix("#8a8a7a", pal.glow, 0.15)} strokeWidth={0.6 + j * 0.15} fill="none" opacity={0.25 + j * 0.06} />
      ))}
    </g>
  );
}

/** Terror: traço vermelho que escorre do título até um rosto deitado no rodapé. */
function redlineArt(rng: Rng, pal: Pal, uid: string): ReactNode {
  const red = "#e0102e";
  const look = portraitLook(rng, { ...pal, glow: "#ff6a6a", haze: "#5a0a12", sil: "#1a0004", ink: "#ffd0d0" }, 0);
  return (
    <g key="rl">
      <rect width={200} height={300} fill="#020202" />
      <path d="M100 96 L100 218" stroke={red} strokeWidth={1.1} />
      <path d="M98.6 214 Q100 226 101.4 214 Z" fill={red} />
      <circle cx={100} cy={224} r={1.6} fill={red} />
      <g>
        <ellipse cx={120} cy={286} rx={90} ry={34} fill={red} opacity={0.18} filter={`url(#${uid}-blur)`} />
        {/* Rosto deitado, iluminado de vermelho. */}
        <g transform="translate(232 238) rotate(-84)">{portraitBust({ ...look, long: true, tilt: 0 }, 0, 0, 0.82, false, uid, { ...pal, glow: "#ff3a4a" }, "rl-face")}</g>
        <rect x={0} y={226} width={200} height={74} fill={red} opacity={0.45} style={{ mixBlendMode: "multiply" }} />
        <rect x={0} y={226} width={200} height={30} fill="#020202" opacity={0.55} />
      </g>
    </g>
  );
}

/** Duelo: duas figuras frente a frente diante de um sol gigante no horizonte. */
function duelArt(rng: Rng, pal: Pal, uid: string): ReactNode {
  const props = ["sword", "staff", "gun", "knife"] as const;
  return (
    <g key="du">
      <defs>
        <linearGradient id={`${uid}-dusky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix(pal.top, pal.accent, 0.35)} /><stop offset="0.55" stopColor={mix(pal.accent, pal.glow, 0.5)} /><stop offset="1" stopColor={mix(pal.glow, "#fff6e0", 0.5)} />
        </linearGradient>
      </defs>
      <rect width={200} height={300} fill={`url(#${uid}-dusky)`} />
      <circle cx={100} cy={246} r={110} fill="#ffffff" opacity={0.25} filter={`url(#${uid}-blur)`} />
      <circle cx={100} cy={254} r={58} fill="#fffaf0" />
      <path d="M40 196 L160 196" stroke="#ffffff" strokeWidth={0.5} opacity={0.6} />
      <path d="M-10 250 Q60 242 120 248 Q170 252 210 246 L210 300 L-10 300 Z" fill={mix(pal.sil, pal.accent, 0.25)} />
      {[0, 1].map((i) => person({ x: i ? 150 : 50, base: 252, h: 92, pose: i ? "fight" : "walk", prop: props[Math.floor(rng() * props.length)], cape: mix(pal.sil, pal.accent, 0.2), flip: i === 1 }, pal.sil, "#fff1c4", pal.accent, pal.sil, "du" + i))}
      {Array.from({ length: 40 }, (_, i) => <circle key={"dust" + i} cx={r1(rng() * 200)} cy={r1(220 + rng() * 40)} r={r1(0.3 + rng() * 0.8)} fill="#fff1c4" opacity={r1(0.3 + rng() * 0.5)} />)}
    </g>
  );
}

/** Túnel espiral: o agente caminha para a câmera no fim de um cano raiado. */
function tunnelArt(rng: Rng, pal: Pal, uid: string): ReactNode {
  const cx = 100, cy = 150;
  return (
    <g key="tn">
      <defs>
        <radialGradient id={`${uid}-tube`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.12" stopColor="#ffffff" /><stop offset="0.2" stopColor="#c9c9c9" /><stop offset="0.55" stopColor="#3a3a3a" /><stop offset="1" stopColor="#050505" />
        </radialGradient>
      </defs>
      <rect width={200} height={300} fill="#050505" />
      <circle cx={cx} cy={cy} r={150} fill={`url(#${uid}-tube)`} />
      {/* Raiamento espiral. */}
      {Array.from({ length: 6 }, (_, k) => {
        const a0 = (k / 6) * Math.PI * 2;
        const pts = Array.from({ length: 30 }, (_, i) => { const t = i / 29, r = 26 + t * 160, a = a0 + t * 2.4; return `${r1(cx + Math.cos(a) * r)} ${r1(cy + Math.sin(a) * r)}`; });
        return <path key={"rif" + k} d={`M${pts.join(" L")}`} stroke="#000000" strokeWidth={9} strokeLinecap="round" fill="none" opacity={0.55} />;
      })}
      <circle cx={cx} cy={cy} r={24} fill="#ffffff" />
      <circle cx={cx} cy={cy} r={34} fill="#ffffff" opacity={0.4} filter={`url(#${uid}-blur)`} />
      <path d={`M${cx - 22} ${cy + 14} L${cx + 22} ${cy + 14} L${cx + 60} 300 L${cx - 60} 300 Z`} fill="#1a1a1a" opacity={0.5} />
      {person({ x: cx, base: cy + 22, h: 46, pose: "walk", prop: rng() < 0.6 ? "gun" : "none", flip: rng() < 0.5 }, "#0a0a0a", pal.glow, pal.accent, "#0a0a0a", "tn-fig")}
    </g>
  );
}

/** Close extremo: metade de um rosto com olho luminoso. */
function eyeArt(rng: Rng, pal: Pal, uid: string): ReactNode {
  const skin = mix(SKIN[Math.floor(rng() * 4)], pal.haze, 0.45);
  const iris = pal.glow;
  return (
    <g key="ey">
      <defs>
        <radialGradient id={`${uid}-iris2`} cx="0.5" cy="0.5" r="0.5"><stop offset="0.25" stopColor="#0a0a0a" /><stop offset="0.32" stopColor={mix(iris, "#000000", 0.2)} /><stop offset="0.7" stopColor={iris} /><stop offset="1" stopColor={mix(iris, "#000000", 0.5)} /></radialGradient>
        <linearGradient id={`${uid}-faceSh`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000000" stopOpacity="0.85" /><stop offset="0.35" stopColor="#000000" stopOpacity="0.15" /><stop offset="1" stopColor="#000000" stopOpacity="0" /></linearGradient>
      </defs>
      <rect width={200} height={300} fill={mix(pal.top, "#000000", 0.2)} />
      {/* Cabelo e silhueta do rosto ocupando a direita do cartaz. */}
      <path d="M40 -10 Q30 80 50 150 Q60 230 30 310 L-10 310 L-10 -10 Z" fill={mix(pal.sil, "#000000", 0.3)} />
      <path d="M58 -10 Q44 40 50 90 Q46 140 62 190 Q80 250 110 280 Q150 300 210 300 L210 -10 Z" fill={skin} />
      <rect x={40} y={-10} width={170} height={320} fill={`url(#${uid}-faceSh)`} />
      {/* Sobrancelha, pálpebra e olho. */}
      <path d="M70 92 Q110 74 158 86 Q120 82 72 98 Z" fill={mix(skin, "#000000", 0.6)} />
      <path d="M78 126 Q112 100 154 120 Q116 142 78 126 Z" fill="#f4f1ea" />
      <clipPath id={`${uid}-eyeclip`}><path d="M78 126 Q112 100 154 120 Q116 142 78 126 Z" /></clipPath>
      <g clipPath={`url(#${uid}-eyeclip)`}>
        <circle cx={114} cy={122} r={17} fill={`url(#${uid}-iris2)`} />
        <path d="M78 126 Q112 100 154 120 L154 112 L78 112 Z" fill="#000000" opacity={0.3} />
      </g>
      <circle cx={108} cy={115} r={3.4} fill="#ffffff" opacity={0.9} />
      <path d="M76 126 Q112 98 156 119" stroke={mix(skin, "#000000", 0.75)} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      {Array.from({ length: 9 }, (_, i) => <path key={"lash" + i} d={`M${r1(84 + i * 8)} ${r1(117 - Math.sin((i / 8) * Math.PI) * 9)} l${r1(-2 + i * 0.4)} -5`} stroke={mix(skin, "#000000", 0.75)} strokeWidth={0.9} strokeLinecap="round" />)}
      <path d="M86 140 Q118 150 150 134" stroke={mix(skin, "#000000", 0.35)} strokeWidth={0.8} fill="none" opacity={0.6} />
      {/* Nariz e boca entrando pela direita. */}
      <path d="M168 118 Q176 170 196 200 Q190 214 176 210" stroke={mix(skin, "#000000", 0.45)} strokeWidth={1.4} fill="none" />
      <path d="M150 262 Q176 252 210 258 Q182 270 150 262 Z" fill={mix(skin, "#7a2a2a", 0.4)} />
      {/* Sardas luminosas e pintura facial. */}
      <path d="M128 60 Q140 140 124 210" stroke={pal.glow} strokeWidth={6} opacity={0.18} fill="none" filter={`url(#${uid}-soft)`} />
      {Array.from({ length: 40 }, (_, i) => <circle key={"frk" + i} cx={r1(70 + rng() * 120)} cy={r1(150 + rng() * 90)} r={r1(0.4 + rng() * 0.9)} fill={pal.glow} opacity={r1(0.4 + rng() * 0.5)} />)}
    </g>
  );
}

/* ---------------- composições extras (2ª leva) ---------------- */
/** Herói de costas na escotilha aberta de uma aeronave, cidade lá embaixo. */
function backviewArt(rng: Rng, pal: Pal, uid: string, shield: boolean): ReactNode {
  const metal = mix(pal.sil, pal.haze, 0.25);
  return (
    <g key="bv">
      <defs>
        <linearGradient id={`${uid}-bvsky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="0.5" stopColor={mix(pal.glow, "#ffffff", 0.45)} /><stop offset="1" stopColor={mix(pal.haze, pal.glow, 0.3)} /></linearGradient>
      </defs>
      <rect width={200} height={300} fill={mix(pal.sil, "#000000", 0.2)} />
      <rect x={34} y={34} width={132} height={150} fill={`url(#${uid}-bvsky)`} />
      {/* Cidade e baía vistas do alto. */}
      <rect x={34} y={140} width={132} height={44} fill={mix(pal.haze, pal.glow, 0.25)} />
      {Array.from({ length: 30 }, (_, i) => <rect key={"bd" + i} x={r1(36 + rng() * 128)} y={r1(146 + rng() * 30)} width={r1(1 + rng() * 3)} height={r1(1 + rng() * 5)} fill={mix(pal.sil, pal.haze, 0.5)} opacity={0.6} />)}
      <path d="M34 156 Q100 146 166 160" stroke="#ffffff" strokeWidth={0.6} opacity={0.6} fill="none" />
      <circle cx={140} cy={46} r={30} fill="#ffffff" opacity={0.6} filter={`url(#${uid}-blur)`} />
      {/* Moldura da escotilha, costelas e rampa. */}
      <path d="M0 0 L200 0 L200 300 L0 300 Z M34 34 L34 184 L166 184 L166 34 Z" fill={metal} fillRule="evenodd" />
      {[10, 22].map((d) => <path key={"rib" + d} d={`M${34 - d} ${34 - d} L${34 - d} ${190 + d} M${166 + d} ${34 - d} L${166 + d} ${190 + d} M${34 - d} ${34 - d} L${166 + d} ${34 - d}`} stroke="#000000" strokeWidth={2} opacity={0.4} fill="none" />)}
      <path d="M34 184 L166 184 L210 300 L-10 300 Z" fill={mix(metal, "#000000", 0.15)} />
      {[0.25, 0.5, 0.75].map((t) => <path key={"rl" + t} d={`M${r1(34 + 132 * t)} 184 L${r1(-10 + 220 * t)} 300`} stroke="#000000" strokeWidth={0.6} opacity={0.4} />)}
      <ellipse cx={100} cy={268} rx={46} ry={10} fill="none" stroke={pal.glow} strokeWidth={0.8} opacity={0.35} />
      <path d="M34 184 L166 184" stroke={pal.glow} strokeWidth={1} opacity={0.7} />
      {person({ x: 100, base: 266, h: 150, pose: "back", flip: false }, pal.sil, pal.glow, pal.accent, pal.sil, "bv-fig")}
      {shield && <g><circle cx={100} cy={162} r={15} fill={mix(pal.accent, "#000000", 0.2)} /><circle cx={100} cy={162} r={11} fill="none" stroke="#e8e8e8" strokeWidth={2.4} /><circle cx={100} cy={162} r={5} fill={pal.glow} /></g>}
    </g>
  );
}

/** Terror: máscara gigante (na neve ou à luz do fogo, com lâmina). */
function maskArt(rng: Rng, pal: Pal, uid: string): ReactNode {
  const snow = rng() < 0.5;
  const bone = snow ? "#d9dde2" : "#e9e1cf";
  return (
    <g key="mk">
      <defs>
        <radialGradient id={`${uid}-mask`} cx="0.4" cy="0.3" r="0.8"><stop offset="0" stopColor="#ffffff" /><stop offset="0.6" stopColor={bone} /><stop offset="1" stopColor={mix(bone, "#000000", 0.45)} /></radialGradient>
        <linearGradient id={`${uid}-blade`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7a4a12" /><stop offset="0.5" stopColor="#ffd27a" /><stop offset="1" stopColor="#5a3008" /></linearGradient>
      </defs>
      <rect width={200} height={300} fill={snow ? "#c9ced4" : "#0a0504"} />
      {snow ? <g>{Array.from({ length: 160 }, (_, i) => <circle key={"sn" + i} cx={r1(rng() * 200)} cy={r1(rng() * 300)} r={r1(0.4 + rng() * 1.6)} fill="#ffffff" opacity={r1(0.4 + rng() * 0.6)} />)}</g>
        : <g><circle cx={170} cy={120} r={110} fill="#ff7a1a" opacity={0.35} filter={`url(#${uid}-blur)`} /><path d="M-10 0 Q40 40 30 300 L-10 300 Z" fill="#000000" opacity={0.6} /></g>}
      {/* Capuz/sombra e a máscara. */}
      {!snow && <path d="M20 40 Q100 -10 180 40 L190 300 L10 300 Z" fill="#120a08" />}
      <path d="M100 38 C140 38 158 70 156 116 C154 160 132 214 100 226 C68 214 46 160 44 116 C42 70 60 38 100 38 Z" fill={`url(#${uid}-mask)`} />
      {snow && <path d="M54 70 L40 34 L66 58 Z M146 70 L160 34 L134 58 Z" fill={`url(#${uid}-mask)`} />}
      <path d="M62 104 Q74 88 90 104 Q78 116 62 104 Z M110 104 Q126 88 138 104 Q122 116 110 104 Z" fill="#050303" />
      <path d="M96 130 L100 116 L104 130 Q100 134 96 130 Z" fill="#2a1c14" opacity={0.7} />
      {snow
        ? <g><path d="M66 160 Q100 184 134 160 Q100 172 66 160 Z" fill="#1a0e0a" />{Array.from({ length: 9 }, (_, i) => <rect key={"tooth" + i} x={r1(70 + i * 7)} y={r1(160 + Math.sin((i / 8) * Math.PI) * 8)} width={5} height={6} rx={1} fill="#ece6d6" />)}</g>
        : <path d="M86 156 Q100 150 114 156 Q118 196 100 206 Q82 196 86 156 Z" fill="#050303" />}
      {Array.from({ length: 6 }, (_, i) => { const x = 60 + rng() * 80, y = 60 + rng() * 120; return <path key={"crk" + i} d={`M${r1(x)} ${r1(y)} l${r1(rng() * 10 - 5)} ${r1(6 + rng() * 8)} l${r1(rng() * 8 - 4)} ${r1(4 + rng() * 6)}`} stroke="#000000" strokeWidth={0.5} opacity={0.4} fill="none" />; })}
      {!snow && <g>
        <path d="M150 40 L172 70 L134 260 L122 256 Z" fill={`url(#${uid}-blade)`} />
        <rect x={116} y={252} width={22} height={6} rx={2} transform="rotate(12 127 255)" fill="#2a1a10" />
        {Array.from({ length: 24 }, (_, i) => <circle key={"emb" + i} cx={r1(100 + rng() * 100)} cy={r1(20 + rng() * 260)} r={r1(0.4 + rng() * 0.8)} fill="#ff9a3a" opacity={r1(0.5 + rng() * 0.5)} />)}
      </g>}
      {snow && <rect width={200} height={300} fill="#ffffff" opacity={0.08} />}
    </g>
  );
}

/** Rosto pálido em close com um inseto/símbolo pousado sobre a boca. */
function faceIconArt(rng: Rng, pal: Pal, uid: string): ReactNode {
  const iris = pickOf(rng, ["#a0401a", "#6a3a1a", "#2a6a8a", "#5a7a2a"]);
  const wing = pickOf(rng, ["#c8441a", "#d89a2a", "#7a2a8a"]);
  return (
    <g key="fi">
      <defs>
        <radialGradient id={`${uid}-pale`} cx="0.42" cy="0.45" r="0.65"><stop offset="0" stopColor="#f6f6f4" /><stop offset="0.65" stopColor="#d8dbe0" /><stop offset="1" stopColor="#1a1d24" /></radialGradient>
      </defs>
      <rect width={200} height={300} fill={`url(#${uid}-pale)`} />
      <rect width={200} height={300} filter={`url(#${uid}-grain)`} fill="#fff" />
      {[62, 138].map((x, i) => <g key={"eye" + i}>
        <path d={`M${x - 20} 84 Q${x} 70 ${x + 20} 84 Q${x} 94 ${x - 20} 84 Z`} fill="#ffffff" stroke="#3a3a3a" strokeWidth={0.5} />
        <circle cx={x} cy={83} r={8} fill={iris} /><circle cx={x} cy={83} r={3.4} fill="#0a0a0a" /><circle cx={x - 2.4} cy={80.6} r={1.8} fill="#ffffff" />
        <path d={`M${x - 20} 84 Q${x} 68 ${x + 20} 84`} stroke="#1a1a1a" strokeWidth={1.6} fill="none" />
        <path d={`M${x - 22} 66 Q${x} 58 ${x + 22} 66`} stroke="#8a8a8a" strokeWidth={2.4} fill="none" opacity={0.5} />
      </g>)}
      <path d="M94 138 Q100 144 106 138" stroke="#4a4a4a" strokeWidth={2} fill="none" opacity={0.6} />
      <ellipse cx={93} cy={138} rx={3} ry={2} fill="#2a2a2a" opacity={0.6} /><ellipse cx={107} cy={138} rx={3} ry={2} fill="#2a2a2a" opacity={0.6} />
      {/* Mariposa sobre a boca. */}
      <g transform="translate(100 172)">
        <ellipse cx={0} cy={6} rx={46} ry={8} fill="#000000" opacity={0.15} filter={`url(#${uid}-soft)`} />
        {[-1, 1].map((sd) => <g key={"w" + sd} transform={`scale(${sd} 1)`}>
          <path d="M3 -4 Q24 -22 46 -12 Q40 0 22 2 Q10 2 3 0 Z" fill={wing} />
          <path d="M6 -6 Q24 -18 42 -11" stroke="#1a0a04" strokeWidth={1.6} fill="none" />
          <path d="M10 -2 Q22 -10 36 -6" stroke="#f2c14e" strokeWidth={1.2} fill="none" />
          <path d="M3 1 Q20 4 30 14 Q16 16 3 6 Z" fill="#f2b33d" />
          <path d="M6 4 Q18 8 24 13" stroke="#1a0a04" strokeWidth={1} fill="none" />
        </g>)}
        <ellipse cx={0} cy={2} rx={4} ry={16} fill="#2a1a0a" />
        {[-6, 0, 6, 12].map((y) => <rect key={"st" + y} x={-4} y={y} width={8} height={2} fill="#f2b33d" />)}
        <ellipse cx={0} cy={-10} rx={4.4} ry={4} fill="#e8dcc4" />
        <path d="M-2 -14 Q-6 -22 -10 -24 M2 -14 Q6 -22 10 -24" stroke="#1a0a04" strokeWidth={0.6} fill="none" />
      </g>
    </g>
  );
}

/** Letreiro gigante vazado atrás do personagem de perfil, no espaço. */
function bigLettersArt(rng: Rng, pal: Pal, uid: string, word: string): ReactNode {
  const w = word.toUpperCase().replace(/[^A-ZÀ-Ü0-9]/g, "").slice(0, 8) || "X";
  const half = Math.ceil(w.length / 2);
  const lines = w.length > 4 ? [w.slice(0, half), w.slice(half)] : [w];
  const look = portraitLook(rng, pal, 0);
  return (
    <g key="bl">
      <rect width={200} height={300} fill="#050608" />
      {stars(rng, 90, "#ffffff", "bl-st", 300)}
      <g fill="none" stroke={pal.accent} strokeWidth={2.2} fontFamily={CREDIT_FONTS.names} fontWeight={800} textAnchor="middle" opacity={0.95}>
        {lines.map((l, i) => <text key={"bl" + i} x={100} y={lines.length > 1 ? 110 + i * 98 : 170} fontSize={lines.length > 1 ? 104 : 120} letterSpacing={-2} textLength={226} lengthAdjust="spacingAndGlyphs" transform={`translate(0 0) scale(1 1.05)`}>{l}</text>)}
      </g>
      {portraitBust({ ...look, tilt: 0, coat: mix("#1a1a1c", pal.haze, 0.15) }, 108, 300, 1.55, true, uid, pal, "bl-bust")}
    </g>
  );
}

/** Dois dragões frente a frente sobre um mar de nuvens ao pôr do sol. */
function skyDuelArt(rng: Rng, pal: Pal, uid: string): ReactNode {
  return (
    <g key="sd">
      <defs>
        <linearGradient id={`${uid}-sdsky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mix(pal.top, "#3a2a4a", 0.3)} /><stop offset="0.6" stopColor={mix(pal.glow, "#ffb36b", 0.4)} /><stop offset="1" stopColor="#fff1d6" /></linearGradient>
      </defs>
      <rect width={200} height={300} fill={`url(#${uid}-sdsky)`} />
      <circle cx={100} cy={200} r={90} fill="#fff3d6" opacity={0.5} filter={`url(#${uid}-blur)`} />
      <circle cx={100} cy={206} r={16} fill="#ffffff" />
      {shafts(100, 206, 14, Math.PI * 2, "#ffffff", "sd-sh", 0.08)}
      {blobs(rng, 16, [-20, 220], [214, 300], [20, 44], "#fff6ea", "sd-cl", [0.6, 0.95])}
      {blobs(rng, 10, [-20, 220], [226, 300], [16, 30], mix(pal.haze, "#ffb3a0", 0.4), "sd-cl2", [0.4, 0.7])}
      <g transform="translate(54 124) rotate(-6)">{dragon(0, 0, 1.25, mix(pal.sil, "#5a1a10", 0.45), "sd-d1")}</g>
      <g transform="translate(146 118) scale(-1 1) rotate(-6)">{dragon(0, 0, 1.25, mix(pal.sil, "#101a2a", 0.3), "sd-d2")}</g>
      <circle cx={112} cy={109} r={1.2} fill="#d6ff5c" /><circle cx={88} cy={116} r={1.2} fill="#ffb84d" />
    </g>
  );
}

/** Fantasia: rosto grande recortado na lateral, elenco ao fundo, castelo no céu tempestuoso. */
function frontFaceArt(rng: Rng, pal: Pal, uid: string, n: number): ReactNode {
  const looks = Array.from({ length: 5 }, (_, i) => portraitLook(rng, pal, i));
  const left = rng() < 0.5;
  return (
    <g key="ff">
      <rect width={200} height={300} fill={mix(pal.top, "#0a2a30", 0.35)} />
      <rect width={200} height={300} fill="#fff" filter={`url(#${uid}-clouds)`} opacity={0.45} style={{ mixBlendMode: "screen" }} />
      {/* Castelo no penhasco. */}
      <g fill={mix(pal.sil, pal.haze, 0.35)} transform={`translate(${left ? 128 : 18} 74)`}>
        <path d="M0 40 L6 22 L8 10 L10 22 L16 18 L20 0 L24 18 L30 14 L34 26 L40 20 L44 40 Z" />
        <path d="M-10 60 Q20 36 54 60 Z" />
        {Array.from({ length: 8 }, (_, i) => <rect key={"cw" + i} x={4 + i * 4.6} y={26 + (i % 3) * 4} width={1} height={1.6} fill={pal.glow} />)}
      </g>
      <path d="M-10 250 Q40 214 100 226 Q150 210 210 232 L210 300 L-10 300 Z" fill={mix(pal.sil, "#0a2a30", 0.3)} />
      {/* Elenco ao fundo. */}
      {[{ x: left ? 120 : 80, b: 214, s: 0.46 }, { x: left ? 156 : 44, b: 226, s: 0.5 }, { x: left ? 90 : 110, b: 236, s: 0.4 }].slice(0, Math.max(2, Math.min(3, n))).map((r, i) => portraitBust(looks[i + 1], r.x, r.b, r.s, left ? r.x < 140 : r.x > 60, uid, pal, "ff" + i))}
      {/* Protagonista em primeiro plano, cortado pela borda. */}
      {portraitBust({ ...looks[0], tilt: left ? 6 : -6 }, left ? 44 : 156, 300, 1.45, !left, uid, pal, "ff-main")}
    </g>
  );
}

/* ---------------- 3ª leva: equipe, comédia e animação ---------------- */
/** Equipe em formação na avenida destruída, líder à frente com a mão brilhando. */
function teamStreetArt(rng: Rng, pal: Pal, uid: string, n: number): ReactNode {
  const side = (x0: number, x1: number, top: number, k: string) => (
    <g key={k}>
      <rect x={x0} y={top} width={x1 - x0} height={300 - top} fill={mix(pal.sil, pal.haze, 0.3)} />
      {Array.from({ length: 40 }, (_, i) => <rect key={i} x={r1(x0 + 2 + (i % 5) * ((x1 - x0 - 4) / 5))} y={r1(top + 4 + Math.floor(i / 5) * 12)} width={r1((x1 - x0) / 9)} height={4} fill={rng() < 0.15 ? pal.glow : "#000000"} opacity={0.4} />)}
    </g>
  );
  const slots = [
    { x: 92, b: 248, h: 124, pose: "raise" as Pose, prop: "none" as Prop },
    { x: 146, b: 238, h: 112, pose: "stand" as Pose, prop: "hammer" as Prop },
    { x: 46, b: 236, h: 104, pose: "aim" as Pose, prop: "bow" as Prop },
    { x: 120, b: 214, h: 80, pose: "power" as Pose, prop: "shield" as Prop },
    { x: 70, b: 210, h: 74, pose: "walk" as Pose, prop: "gun" as Prop },
    { x: 168, b: 206, h: 70, pose: "fight" as Pose, prop: "none" as Prop },
  ].slice(0, Math.max(3, Math.min(6, n + 1)));
  const lead = slots[0], u = lead.h / 100;
  return (
    <g key="ts">
      <rect width={200} height={300} fill={mix(pal.top, "#0a2a30", 0.3)} />
      <rect width={200} height={300} fill="#fff" filter={`url(#${uid}-clouds)`} opacity={0.4} style={{ mixBlendMode: "screen" }} />
      {/* Torre ao fundo com feixe de energia para o céu. */}
      <rect x={97} y={0} width={6} height={90} fill={pal.glow} opacity={0.5} filter={`url(#${uid}-soft)`} />
      <rect x={99.3} y={0} width={1.4} height={90} fill="#ffffff" />
      <path d="M92 150 L96 90 L104 90 L108 150 Z" fill={mix(pal.sil, pal.haze, 0.45)} />
      {side(-4, 44, 40, "ts-l1")}{side(30, 62, 96, "ts-l2")}{side(156, 204, 30, "ts-r1")}{side(136, 168, 90, "ts-r2")}
      {/* Explosão no prédio. */}
      <g filter={`url(#${uid}-ember)`}><circle cx={172} cy={64} r={22} fill="#ff7a1a" opacity={0.5} filter={`url(#${uid}-blur)`} />{fire(172, 76, 10, pal, "ts-fire")}</g>
      {Array.from({ length: 3 }, (_, i) => flyer(40 + i * 50 + rng() * 20, 50 + rng() * 40, 0.5, (rng() - 0.5) * 60, pal, "ts-fly" + i))}
      {/* Avenida e escombros. */}
      <path d="M60 300 L94 150 L106 150 L140 300 Z" fill={mix(pal.sil, pal.haze, 0.2)} opacity={0.7} />
      <path d="M-10 300 L-10 250 L30 236 L60 262 L40 300 Z M210 300 L210 240 L176 232 L150 268 L164 300 Z" fill={pal.sil} />
      {[...slots].reverse().map((s, i) => person({ x: s.x, base: s.b, h: s.h, pose: s.pose, prop: s.prop, flip: s.x > 100, cape: i === 1 && rng() < 0.6 ? pal.sil : undefined }, pal.sil, pal.glow, pal.accent, pal.sil, "ts" + i))}
      {/* Mão do líder com propulsor aceso. */}
      <circle cx={r1(lead.x + 19 * u)} cy={r1(lead.b - 110 * u)} r={14} fill={`url(#${uid}-glow)`} />
      <circle cx={r1(lead.x + 19 * u)} cy={r1(lead.b - 110 * u)} r={3.4} fill="#ffffff" />
      <circle cx={r1(lead.x + 0.5 * u)} cy={r1(lead.b - 70 * u)} r={3} fill={pal.glow} />
      {Array.from({ length: 30 }, (_, i) => <circle key={"ts-sp" + i} cx={r1(rng() * 200)} cy={r1(150 + rng() * 140)} r={r1(0.4 + rng() * 0.8)} fill={pal.accent} opacity={r1(0.5 + rng() * 0.5)} />)}
    </g>
  );
}

/** Comédia: dupla de costas uma para a outra no fundo branco. */
function comedyDuoArt(rng: Rng, pal: Pal, uid: string): ReactNode {
  const hairs = ["#2a1a10", "#4a2e1a", "#c99a5b", "#111111", "#8a4b2a"];
  const shirts = ["#f4a261", "#2a9d8f", "#e9c46a", "#457b9d", "#e76f51", "#ffffff"];
  const jackets = ["#264653", "#3d405b", "#6d597a", "#5e7a3a", "#1d3557"];
  const mk = (i: number): BustOpts => ({
    skin: pickOf(rng, SKIN), hair: pickOf(rng, hairs), style: (i === 0 ? pickOf(rng, [0, 1, 3]) : pickOf(rng, [2, 4])) as BustOpts["style"],
    shirt: pickOf(rng, shirts), jacket: rng() < 0.6 ? pickOf(rng, jackets) : undefined,
    expr: (i === 0 ? 0 : pickOf(rng, [0, 1, 2])) as BustOpts["expr"], gesture: pickOf(rng, [0, 2, 3]) as BustOpts["gesture"],
    beard: i === 0 && rng() < 0.5, look: i === 0 ? -1.5 : 1.5,
  });
  return (
    <g key="cd">
      <rect width={200} height={300} fill={pal.top} />
      <ellipse cx={100} cy={286} rx={80} ry={8} fill="#000000" opacity={0.08} />
      {/* Cada um olha para fora, ombro com ombro. */}
      <g filter={`url(#${uid}-sticker)`}>{bustArt(mk(1), 126, 282, 0.98, false, "cd-b")}</g>
      <g filter={`url(#${uid}-sticker)`}>{bustArt(mk(0), 76, 284, 1.02, true, "cd-a")}</g>
    </g>
  );
}

/** Animação: elenco de criaturas expressivas lotando o quadro. */
function aniCrowdArt(rng: Rng, pal: Pal, uid: string): ReactNode {
  // Embaralhamento determinístico (sort com comparador aleatório varia entre motores).
  const cols = ["#ffd23f", "#e63946", "#3a86ff", "#8338ec", "#2ec4b6", "#ff8fab", "#80c904", "#ff7a00"];
  for (let i = cols.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [cols[i], cols[j]] = [cols[j], cols[i]]; }
  const dark = "#1a1024";
  const spots = [
    { x: 30, y: 40, r: 46, b: 1, m: 1 }, { x: 170, y: 46, r: 50, b: 1, m: 2 }, { x: 100, y: 70, r: 40, b: -1, m: 3 },
    { x: 34, y: 150, r: 42, b: 0, m: 0 }, { x: 166, y: 160, r: 46, b: -1, m: 2 }, { x: 62, y: 228, r: 44, b: 1, m: 3 },
    { x: 150, y: 236, r: 48, b: -1, m: 1 }, { x: 100, y: 150, r: 52, b: 0, m: 0 },
  ];
  const ids: Record<string, string> = {};
  cols.forEach((c, i) => { ids["c" + i] = c; });
  return (
    <g key="ac">
      {toonDefs(uid, ids)}
      <rect width={200} height={300} fill="#120c1c" />
      {spots.map((s, i) => {
        const c = cols[i % cols.length];
        const ey = s.y - s.r * 0.15, ex = s.r * 0.34, er = s.r * 0.26;
        return (
          <g key={"cr" + i}>
            <path d={`M${s.x - s.r} ${s.y + s.r * 1.4} Q${s.x - s.r * 1.1} ${s.y - s.r * 0.9} ${s.x} ${s.y - s.r} Q${s.x + s.r * 1.1} ${s.y - s.r * 0.9} ${s.x + s.r} ${s.y + s.r * 1.4} Z`} fill={`url(#${uid}-tc${i % cols.length})`} />
            {Array.from({ length: 22 }, (_, j) => <circle key={j} cx={r1(s.x + (rng() - 0.5) * s.r * 1.8)} cy={r1(s.y + (rng() - 0.6) * s.r * 1.6)} r={0.6} fill="#ffffff" opacity={0.25} />)}
            {i === 0 || i === 5 ? <path d={`M${s.x - s.r * 0.7} ${s.y - s.r * 0.8} Q${s.x} ${s.y - s.r * 1.4} ${s.x + s.r * 0.7} ${s.y - s.r * 0.8}`} stroke={mix(c, "#000000", 0.3)} strokeWidth={s.r * 0.25} fill="none" strokeLinecap="round" /> : null}
            {toonEye(s.x - ex, ey, er, er * 1.15, (rng() - 0.5) * 1.4, s.b, dark, uid, "ce" + i + "a")}
            {toonEye(s.x + ex, ey, er, er * 1.15, (rng() - 0.5) * 1.4, s.b, dark, uid, "ce" + i + "b")}
            {s.m === 0 && <path d={`M${s.x - s.r * 0.3} ${s.y + s.r * 0.35} Q${s.x} ${s.y + s.r * 0.6} ${s.x + s.r * 0.3} ${s.y + s.r * 0.35} Z`} fill="#3a0d1a" />}
            {s.m === 1 && <g><ellipse cx={s.x} cy={s.y + s.r * 0.5} rx={s.r * 0.42} ry={s.r * 0.3} fill="#3a0d1a" /><rect x={s.x - s.r * 0.32} y={s.y + s.r * 0.24} width={s.r * 0.64} height={s.r * 0.1} fill="#ffffff" /></g>}
            {s.m === 2 && <path d={`M${s.x - s.r * 0.3} ${s.y + s.r * 0.5} Q${s.x} ${s.y + s.r * 0.3} ${s.x + s.r * 0.3} ${s.y + s.r * 0.5}`} stroke={dark} strokeWidth={2} fill="none" strokeLinecap="round" />}
            {s.m === 3 && <g><rect x={s.x - s.r * 0.36} y={s.y + s.r * 0.3} width={s.r * 0.72} height={s.r * 0.2} rx={2} fill="#ffffff" stroke={dark} strokeWidth={0.8} /><path d={`M${s.x - s.r * 0.12} ${s.y + s.r * 0.3} L${s.x - s.r * 0.12} ${s.y + s.r * 0.5} M${s.x + s.r * 0.12} ${s.y + s.r * 0.3} L${s.x + s.r * 0.12} ${s.y + s.r * 0.5}`} stroke={dark} strokeWidth={0.6} /></g>}
          </g>
        );
      })}
    </g>
  );
}

/** Animação: personagem boiando na linha d'água, céu e mar divididos ao meio. */
function aniWaterArt(rng: Rng, pal: Pal, uid: string): ReactNode {
  const skin = pickOf(rng, ["#f1c7a5", "#d9a27a", "#a8704a"]);
  const tail = pickOf(rng, ["#3a7bd5", "#2ec4b6", "#7b5cff"]);
  return (
    <g key="aw">
      {toonDefs(uid, { skin, tail })}
      <defs>
        <linearGradient id={`${uid}-awsky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1e88e5" /><stop offset="1" stopColor="#8fd3ff" /></linearGradient>
        <linearGradient id={`${uid}-awsea`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#38b6ff" /><stop offset="1" stopColor="#063a7a" /></linearGradient>
      </defs>
      <rect width={200} height={176} fill={`url(#${uid}-awsky)`} />
      {blobs(rng, 5, [20, 190], [70, 140], [14, 26], "#ffffff", "aw-cl", [0.85, 1])}
      <path d="M-4 176 L-4 150 Q10 136 22 142 L30 136 L40 150 L50 176 Z" fill="#8a7a5a" />
      {Array.from({ length: 6 }, (_, i) => <rect key={"hs" + i} x={2 + i * 6} y={146 - (i % 3) * 4} width={5} height={8} fill={pickOf(rng, ["#ffd166", "#ff9f68", "#f4f1de", "#e76f51"])} />)}
      <path d="M170 176 Q178 160 192 162 Q204 166 204 176 Z" fill="#5a7a3a" />
      {Array.from({ length: 3 }, (_, i) => <path key={"gull" + i} d={`M${60 + i * 40} ${40 + i * 12} q3 -3 6 0 q3 -3 6 0`} stroke="#ffffff" strokeWidth={0.9} fill="none" />)}
      <rect y={176} width={200} height={124} fill={`url(#${uid}-awsea)`} />
      {/* Corpo submerso: escamas e nadadeiras sob a água. */}
      <g opacity={0.8}>
        <path d="M40 184 Q70 176 110 182 Q150 186 176 200 Q150 214 112 206 Q74 204 40 196 Z" fill={`url(#${uid}-ttail)`} />
        {Array.from({ length: 14 }, (_, i) => <path key={"scale" + i} d={`M${54 + i * 8} ${190 + (i % 2) * 3} q3 4 6 0`} stroke="#ffffff" strokeWidth={0.6} fill="none" opacity={0.6} />)}
        <path d="M168 196 Q190 186 196 204 Q186 214 168 206 Z" fill={mix(tail, "#a8ff60", 0.3)} />
      </g>
      {Array.from({ length: 14 }, (_, i) => <circle key={"bub" + i} cx={r1(30 + rng() * 150)} cy={r1(200 + rng() * 80)} r={r1(0.8 + rng() * 1.6)} fill="none" stroke="#ffffff" strokeWidth={0.5} opacity={0.6} />)}
      {/* Cabeça boiando, olhando para o céu. */}
      <g>
        <ellipse cx={74} cy={172} rx={26} ry={11} fill="#5a3a1e" />
        <ellipse cx={86} cy={168} rx={22} ry={14} fill={`url(#${uid}-tskin)`} />
        {toonEye(84, 162, 4.2, 5, 0, 0, "#2a1a10", uid, "aw-e1")}
        {toonEye(96, 164, 4.2, 5, 0, 0, "#2a1a10", uid, "aw-e2")}
        <path d="M100 172 Q104 174 106 171" stroke="#2a1a10" strokeWidth={1} fill="none" />
        <path d="M60 176 Q70 172 82 176 L120 177" stroke="#ffffff" strokeWidth={0.8} fill="none" />
      </g>
      <path d="M0 176 L200 176" stroke="#ffffff" strokeWidth={1.2} opacity={0.8} />
    </g>
  );
}

/** Animação: retrato grande de um personagem diante do céu de pôr do sol. */
function aniPortraitArt(rng: Rng, pal: Pal, uid: string): ReactNode {
  const skin = pickOf(rng, ["#e8b98a", "#d9a27a", "#c98a5a", "#f1c7a5", "#9fd8ff"]);
  const hat = pickOf(rng, ["#e9c46a", "#e63946", "#3a86ff", "#2a9d8f"]);
  const tie = pickOf(rng, ["#3a86ff", "#e63946", "#ffd166"]);
  const dark = "#1a1024";
  return (
    <g key="ap">
      {toonDefs(uid, { skin, hat, tie })}
      <defs>
        <linearGradient id={`${uid}-apsky`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1b2a6b" /><stop offset="0.55" stopColor="#4a5fb0" /><stop offset="1" stopColor="#ffb36b" /></linearGradient>
      </defs>
      <rect width={200} height={300} fill={`url(#${uid}-apsky)`} />
      {stars(rng, 30, "#ffffff", "ap-st", 120)}
      <path d="M24 30 L26 40 L36 42 L26 44 L24 54 L22 44 L12 42 L22 40 Z" fill="#ffffff" />
      <path d="M-10 250 L30 200 L60 230 L100 190 L150 236 L210 200 L210 300 L-10 300 Z" fill="#2a3a6a" opacity={0.8} />
      {/* Gola, gravata-borboleta e cabeça grande. */}
      <path d="M40 300 Q46 220 100 214 Q154 220 160 300 Z" fill="#c0392b" />
      <path d="M58 222 Q100 250 142 222 L132 212 Q100 236 68 212 Z" fill="#f4f1de" />
      <path d="M86 232 L100 238 L114 232 L114 248 L100 242 L86 248 Z" fill={`url(#${uid}-ttie)`} />
      <rect x={90} y={196} width={20} height={22} fill={`url(#${uid}-tskin)`} />
      <circle cx={100} cy={136} r={62} fill={`url(#${uid}-tskin)`} />
      <ellipse cx={40} cy={140} rx={10} ry={14} fill={`url(#${uid}-tskin)`} />
      <path d="M38 104 Q48 52 104 50 Q160 52 166 104 Q130 86 100 88 Q66 86 38 104 Z" fill={`url(#${uid}-that)`} />
      <path d="M36 106 Q100 82 168 106" stroke={mix(hat, "#000000", 0.3)} strokeWidth={5} fill="none" strokeLinecap="round" />
      <path d="M58 64 Q46 30 66 20 Q62 40 72 56 Z" fill="#ff5a8a" />
      {toonEye(80, 134, 13, 16, 0.6, 0, dark, uid, "ap-e1")}
      {toonEye(118, 134, 13, 16, 0.6, 0, dark, uid, "ap-e2")}
      <path d="M68 110 Q80 104 92 110 M106 110 Q118 104 130 110" stroke={dark} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      <ellipse cx={104} cy={160} rx={10} ry={8} fill={mix(skin, "#c0392b", 0.2)} />
      <path d="M84 176 Q102 192 122 176" stroke={dark} strokeWidth={2.2} fill="none" strokeLinecap="round" />
      <ellipse cx={70} cy={168} rx={8} ry={4} fill="#ff8fab" opacity={0.45} /><ellipse cx={134} cy={168} rx={8} ry={4} fill="#ff8fab" opacity={0.45} />
    </g>
  );
}

/* ---------------- 4ª leva: retratos de super-herói ---------------- */
function emblemShape(sh: number, cx: number, cy: number, s: number, fill: string, edge: string, k: string): ReactNode {
  const p = (pts: number[][]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${r1(cx + x * s)} ${r1(cy + y * s)}`).join(" ") + " Z";
  return (
    <g key={k}>
      {sh === 0 && <path d={p([[0, -10], [12, -4], [0, 11], [-12, -4]])} fill={fill} stroke={edge} strokeWidth={1.2 * s} />}
      {sh === 1 && <path d={p([[0, -11], [3, -3], [11, -3], [5, 2], [7, 10], [0, 5], [-7, 10], [-5, 2], [-11, -3], [-3, -3]])} fill={fill} stroke={edge} strokeWidth={1 * s} />}
      {sh === 2 && <g><circle cx={cx} cy={cy} r={11 * s} fill={edge} /><circle cx={cx} cy={cy} r={8 * s} fill={fill} /><circle cx={cx} cy={cy} r={3.4 * s} fill={edge} /></g>}
      {sh === 3 && <path d={p([[-12, -8], [12, -8], [0, 11]])} fill={fill} stroke={edge} strokeWidth={1.2 * s} />}
    </g>
  );
}

/** Retrato do herói de braços cruzados, contra uma luz estourada. */
function heroPortraitArt(rng: Rng, pal: Pal, uid: string): ReactNode {
  const suit = pickOf(rng, SUITS);
  const look = { ...portraitLook(rng, pal, 0), coat: suit.main, shirt: suit.main, long: false, tilt: 0 };
  const sh = Math.floor(rng() * 4);
  return (
    <g key="hp">
      <defs>
        <radialGradient id={`${uid}-bloom`} cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#ffffff" /><stop offset="0.4" stopColor="#fff6dc" stopOpacity="0.85" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width={200} height={300} fill={mix("#2a6fd6", pal.top, 0.3)} />
      {Array.from({ length: 14 }, (_, i) => <rect key={"str" + i} x={r1(rng() * 200)} y={0} width={r1(2 + rng() * 10)} height={300} fill={pickOf(rng, ["#ffffff", "#7fd6ff", suit.trim, suit.main])} opacity={r1(0.08 + rng() * 0.2)} filter={`url(#${uid}-soft)`} />)}
      <circle cx={112} cy={118} r={110} fill={`url(#${uid}-bloom)`} />
      {/* Capa entrando pelas bordas. */}
      <path d="M200 60 Q170 90 176 140 Q186 200 210 230 Z" fill={suit.trim === "#1d3f8f" ? "#b3202a" : mix(suit.trim, "#b3202a", 0.6)} opacity={0.85} />
      <path d="M-10 220 Q24 200 30 260 Q20 290 -10 300 Z" fill={mix(suit.trim, "#b3202a", 0.6)} opacity={0.8} filter={`url(#${uid}-soft)`} />
      {portraitBust(look, 100, 292, 1.34, rng() < 0.5, uid, pal, "hp-bust")}
      {emblemShape(suit.emblemShape ?? sh, 100, 238, 1.7, suit.emblem, suit.trim, "hp-emb")}
      {/* Braços cruzados. */}
      <g>
        <path d="M34 286 Q70 262 150 270 Q160 282 150 292 Q80 288 40 300 Z" fill={mix(suit.main, "#000000", 0.15)} />
        <path d="M166 280 Q120 262 52 276 Q44 288 54 296 Q120 284 160 300 Z" fill={suit.main} />
        <path d="M52 276 Q48 286 54 296" stroke={suit.trim} strokeWidth={5} fill="none" strokeLinecap="round" />
      </g>
      <rect width={200} height={300} fill="#ffffff" opacity={0.05} />
    </g>
  );
}

/** HQ: herói de perfil sobre a gárgula, capa ao vento, cidade ao pôr do sol. */
function rooftopArt(rng: Rng, pal: Pal, uid: string): ReactNode {
  const suit = pickOf(rng, SUITS);
  const prev = SILHOUETTE; SILHOUETTE = false;
  const hero = person({ x: 88, base: 258, h: 196, pose: "power", flip: true, cape: mix(suit.trim, "#c0392b", 0.5), suit: { ...suit, emblemShape: Math.floor(rng() * 4) as Suit["emblemShape"] }, skin: pickOf(rng, SKIN) }, pal.sil, null, pal.accent, pal.sil, "rt-hero");
  SILHOUETTE = prev;
  const ink = "#6a4a2a";
  return (
    <g key="rt">
      <defs>
        <linearGradient id={`${uid}-rtsky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e88a2a" /><stop offset="1" stopColor="#ffe0a8" /></linearGradient>
      </defs>
      <rect width={200} height={300} fill={`url(#${uid}-rtsky)`} />
      {Array.from({ length: 6 }, (_, i) => <path key={"cl" + i} d={`M${r1(rng() * 200)} ${r1(20 + rng() * 80)} q30 -6 60 0`} stroke="#fff3dc" strokeWidth={1.4} opacity={0.5} fill="none" />)}
      {/* Cidade em traço de HQ. */}
      {Array.from({ length: 14 }, (_, i) => {
        const x = -6 + i * 16 + rng() * 6, w = 12 + rng() * 10, top = 60 + rng() * 120;
        return <g key={"bd" + i}><rect x={r1(x)} y={r1(top)} width={r1(w)} height={r1(300 - top)} fill="#fbe7c4" stroke={ink} strokeWidth={0.5} />
          {Array.from({ length: 8 }, (_, j) => <rect key={j} x={r1(x + 2 + (j % 2) * (w / 2 - 1))} y={r1(top + 6 + Math.floor(j / 2) * 10)} width={r1(w / 2 - 4)} height={5} fill="none" stroke={ink} strokeWidth={0.3} />)}</g>;
      })}
      <g transform="translate(160 200)"><rect x={-2} y={0} width={4} height={40} fill="#d6a85a" /><circle cx={0} cy={-6} r={14} fill="#e9b949" stroke={ink} strokeWidth={0.6} /><ellipse cx={0} cy={-6} rx={22} ry={5} fill="none" stroke={ink} strokeWidth={1.4} /></g>
      <circle cx={30} cy={180} r={40} fill="#ffffff" opacity={0.5} filter={`url(#${uid}-blur)`} />
      {/* Gárgula/beiral em primeiro plano. */}
      <path d="M-10 300 L-10 250 Q20 240 60 252 Q100 246 140 258 Q150 266 132 270 Q90 276 60 290 L40 300 Z" fill="#8a86b8" stroke="#3a3660" strokeWidth={1} />
      <path d="M0 262 Q30 256 60 266 M20 280 Q50 272 80 280" stroke="#3a3660" strokeWidth={0.6} fill="none" />
      {hero}
    </g>
  );
}

/** Herói descendo do céu sobre a Terra, capa enorme se abrindo. */
function flyoverArt(rng: Rng, pal: Pal, uid: string): ReactNode {
  const suit = pickOf(rng, SUITS);
  const cape = mix(suit.trim, "#b3202a", 0.55);
  const prev = SILHOUETTE; SILHOUETTE = false;
  const hero = person({ x: 0, base: 0, h: 150, pose: "stand", flip: false, suit: { ...suit, emblemShape: Math.floor(rng() * 4) as Suit["emblemShape"] }, skin: pickOf(rng, SKIN) }, pal.sil, null, pal.accent, pal.sil, "fo-hero");
  SILHOUETTE = prev;
  return (
    <g key="fo">
      <rect width={200} height={300} fill="#041018" />
      {stars(rng, 50, "#ffffff", "fo-st", 120)}
      {/* Terra vista de cima com nuvens. */}
      <circle cx={100} cy={430} r={330} fill="#0f3a5a" />
      <circle cx={100} cy={430} r={330} fill="#fff" filter={`url(#${uid}-clouds)`} opacity={0.6} style={{ mixBlendMode: "screen" }} />
      <circle cx={100} cy={430} r={330} fill="none" stroke="#9fdcff" strokeWidth={3} opacity={0.6} filter={`url(#${uid}-soft)`} />
      <circle cx={170} cy={60} r={40} fill="#ffffff" opacity={0.6} filter={`url(#${uid}-blur)`} /><circle cx={170} cy={60} r={6} fill="#ffffff" />
      {/* Capa aberta como asa. */}
      <path d="M96 60 Q40 20 -10 60 Q10 100 0 140 Q40 120 70 140 Q60 100 96 90 Z" fill={cape} />
      <path d="M96 60 Q40 20 -10 60 Q20 50 60 70 Z" fill={mix(cape, "#ffffff", 0.2)} opacity={0.6} />
      <g transform="translate(102 210) rotate(-8)">{hero}</g>
    </g>
  );
}

/* ------------------------------ pôster ------------------------------ */

function PosterArtImpl({ info, detail = "full" }: { info: PosterInfo; detail?: "full" | "title" | "art" }) {
  const rawId = useId();
  const uid = "pa" + rawId.replace(/[^a-zA-Z0-9]/g, "");
  const genreId = info.genreId || "drama";
  const family = FAMILY[genreId] || "drama";
  const seed = hashOf(info);
  const rng = seededRand(seed);
  const pals = PALETTES[family] || PALETTES.drama;
  const pal = pals[Math.floor(rng() * pals.length)];
  const title = (info.title || "Sem título").trim();
  const cast = (info.cast || [])
    .map((n) => String(n || "").replace(/\s*\([^)]*\)\s*/g, " ").trim())
    .filter((n) => n && n !== "—")
    .slice(0, 4);
  const plan = posterCastPlan(title, family, info.leads, rng());
  FIG_SHADE = uid + "-fshade";
  // Comédia e animação continuam cartunescas; o resto vira silhueta com contraluz.
  const premium = family !== "comedia" && family !== "animacao";
  SILHOUETTE = premium;
  const art = illustration(family, genreId, rng, pal, uid, plan.n, plan.giants);
  // Composições de "cartaz de estúdio" (sorteio próprio, não altera os demais).
  const crng = seededRand(hashStr(`${seed}|studio-comp`));
  crng(); crng();
  const cr = crng();
  type StudioComp = "ensemble" | "embrace" | "hero" | "aniQuest" | "aniDuo" | "aniScreen" | "tower" | "minimal" | "redline" | "duel" | "tunnel" | "eye" | "backview" | "mask" | "faceicon" | "letters" | "skyduel" | "frontface" | "team" | "comedyDuo" | "aniCrowd" | "aniWater" | "aniPortrait" | "heroPortrait" | "rooftop" | "flyover";
  // Faixas de sorteio por família para as composições extras (acima das já usadas).
  const EXTRA: Record<string, [number, number, StudioComp][]> = {
    super: [[0.3, 0.4, "tower"], [0.4, 0.5, "backview"], [0.5, 0.58, "letters"], [0.58, 0.72, "heroPortrait"], [0.72, 0.84, "rooftop"], [0.84, 0.96, "flyover"]],
    acao: [[0.3, 0.4, "tower"], [0.4, 0.5, "tunnel"], [0.5, 0.58, "duel"], [0.58, 0.68, "backview"]],
    noir: [[0.36, 0.46, "tunnel"], [0.46, 0.56, "tower"], [0.56, 0.68, "faceicon"]],
    terror: [[0.36, 0.46, "minimal"], [0.46, 0.56, "redline"], [0.56, 0.7, "mask"], [0.7, 0.8, "faceicon"]],
    ficcao: [[0.36, 0.46, "minimal"], [0.46, 0.56, "eye"], [0.56, 0.64, "duel"], [0.64, 0.74, "letters"]],
    fantasia: [[0.36, 0.44, "duel"], [0.44, 0.52, "eye"], [0.52, 0.62, "skyduel"], [0.62, 0.76, "frontface"]],
    aventura: [[0.36, 0.5, "duel"], [0.5, 0.62, "frontface"]],
    western: [[0.36, 0.54, "duel"]],
  };
  const extraComp = (EXTRA[family] || []).find(([a, b]) => cr >= a && cr < b)?.[2] ?? null;
  const studioComp: StudioComp | null = detail === "art" || plan.giants ? null
    : family === "animacao" ? (cr < 0.13 ? "aniQuest" : cr < 0.26 ? "aniDuo" : cr < 0.39 ? "aniScreen" : cr < 0.54 ? "aniCrowd" : cr < 0.66 ? "aniWater" : cr < 0.78 ? "aniPortrait" : null)
    : family === "comedia" ? (plan.n >= 2 && cr < 0.45 ? "comedyDuo" : null)
    // Filmes de equipe (vários protagonistas): formação na avenida em ruínas.
    : ["super", "acao", "ficcao"].includes(family) && plan.n >= 3 && cr < 0.6 ? "team"
    : ["super", "acao", "ficcao"].includes(family) && plan.n <= 2 && cr < 0.3 ? "hero"
    : ["romance", "drama", "musical", "biografico"].includes(family) && plan.n <= 2 && cr < 0.3 ? "embrace"
    : ["drama", "ficcao", "fantasia", "aventura", "noir", "biografico", "musical", "romance", "terror", "western"].includes(family) && plan.n >= 2 && cr < 0.36 ? "ensemble"
    : extraComp;
  const studioArt = studioComp === "hero" ? heroArt(crng, pal, uid) : studioComp === "embrace" ? embraceArt(crng, pal, uid) : studioComp === "ensemble" ? ensembleArt(crng, pal, uid, plan.n)
    : studioComp === "aniQuest" ? aniQuestArt(crng, pal, uid) : studioComp === "aniDuo" ? aniDuoArt(crng, pal, uid) : studioComp === "aniScreen" ? aniScreenArt(crng, pal, uid)
    : studioComp === "tower" ? towerArt(crng, pal, uid, titleMotif(title) || GENRE_MOTIF[genreId] || GENRE_MOTIF[family] || "star", family === "super")
    : studioComp === "minimal" ? minimalArt(crng, pal, uid) : studioComp === "redline" ? redlineArt(crng, pal, uid)
    : studioComp === "duel" ? duelArt(crng, pal, uid) : studioComp === "tunnel" ? tunnelArt(crng, pal, uid) : studioComp === "eye" ? eyeArt(crng, pal, uid)
    : studioComp === "backview" ? backviewArt(crng, pal, uid, family === "super") : studioComp === "mask" ? maskArt(crng, pal, uid)
    : studioComp === "faceicon" ? faceIconArt(crng, pal, uid) : studioComp === "letters" ? bigLettersArt(crng, pal, uid, splitTitle(title)[0].split(/\s+/).sort((a, b) => b.length - a.length)[0] || title)
    : studioComp === "skyduel" ? skyDuelArt(crng, pal, uid) : studioComp === "frontface" ? frontFaceArt(crng, pal, uid, plan.n)
    : studioComp === "team" ? teamStreetArt(crng, pal, uid, plan.n) : studioComp === "comedyDuo" ? comedyDuoArt(crng, pal, uid)
    : studioComp === "aniCrowd" ? aniCrowdArt(crng, pal, uid) : studioComp === "aniWater" ? aniWaterArt(crng, pal, uid) : studioComp === "aniPortrait" ? aniPortraitArt(crng, pal, uid)
    : studioComp === "heroPortrait" ? heroPortraitArt(crng, pal, uid) : studioComp === "rooftop" ? rooftopArt(crng, pal, uid) : studioComp === "flyover" ? flyoverArt(crng, pal, uid) : null;
  SILHOUETTE = false;
  // Camada de atmosfera (raios, névoa, partículas) com sementes próprias,
  // para não alterar a composição sorteada de cada filme.
  const prng = seededRand(seed + 101);
  const lightX = 40 + prng() * 120;
  const style = TITLE_STYLE[family] || "serif";
  const layout0 = TITLE_LAYOUT[family] ?? Math.floor(rng() * 2);
  const layout = studioComp ? (studioComp === "minimal" || studioComp === "redline" || studioComp === "comedyDuo" || studioComp === "aniWater" ? 1 : 0) : layout0;
  const tags = TAGLINES[genreId] || TAGLINES[family] || TAGLINES.drama;
  const tagline = tags[Math.floor(rng() * tags.length)];
  // Tipografia do título conforme gênero e palavras do título.
  const tt = pickTitleType(genreId, family, rng, title);
  const cw = tt.wf + tt.ls;
  const [mainT, subT] = splitTitle(title);
  const disp = (s: string) => (tt.upper ? s.toUpperCase() : s);
  const { fs, lines } = fitTitle(disp(mainT), cw, Math.round((subT ? Math.min(tt.maxFs, 42) : tt.maxFs) * 0.66), 156);
  const subFs = subT ? Math.max(7, Math.min(11.5, fs * 0.4)) : 0;
  const subFit = subT ? fitTitle(subT.toUpperCase(), 0.62, subFs, 150) : { fs: 0, lines: [] as string[] };
  const subLines = subFit.lines.slice(0, 2);
  const subFsFit = subFit.fs;
  const scaleY = tt.sy;
  // Subtítulo com serifa clássica nos épicos/dramas, condensado no resto.
  const subSerif = ["fantasia", "aventura", "drama", "biografico", "romance", "musical", "western"].includes(family) || tt.fx === "gold";
  const lineH = fs * (tt.fx === "script" ? 0.98 : tt.upper ? 0.98 : 1.08) * scaleY;
  const subH = subLines.length ? subLines.length * subFsFit * 1.18 + 6 : 0;
  const blockH = lines.length * lineH + subH;
  // Composição: clássica, símbolo central (minimalista) ou dupla exposição.
  const kwMotif = titleMotif(title);
  const cartoon = family === "comedia" || family === "holiday" || family === "animacao";
  const exposureOk = ["drama", "terror", "noir", "romance", "ficcao", "biografico", "musical"].includes(family);
  const roll = rng();
  const comp: "classic" | "symbol" | "exposure" | "studio" = studioComp ? "studio" : cartoon || detail === "art" || plan.giants || plan.n >= 3 ? "classic" : roll < 0.24 ? "symbol" : roll < 0.46 && exposureOk ? "exposure" : "classic";
  const symMotif = kwMotif || GENRE_MOTIF[genreId] || GENRE_MOTIF[family] || "star";
  const headFlip = rng() < 0.5;
  const full = detail === "full";
  const titleTop = layout === 0 ? (full ? 250 : 270) - blockH : full ? 34 : 18;
  const billing = [
    info.studio ? `${info.studio.toUpperCase()} APRESENTA` : "",
    ...cast.map((c) => c.toUpperCase()),
    info.director ? `DIREÇÃO ${info.director.toUpperCase()}` : "",
  ].filter(Boolean).join("  ");
  // Cartazes de animação "de estúdio" têm fundo escuro/saturado: texto claro.
  const lightBg = ["comedia", "animacao", "drama", "biografico"].includes(family) && !(family === "animacao" && studioComp);
  const darkInk = parseInt(pal.ink.slice(1, 3), 16) < 128;
  const showText = detail !== "art";
  const inkStroke = darkInk ? "rgba(255,255,255,.5)" : "rgba(0,0,0,.45)";
  const FX: Record<string, [string, string, number]> = {
    metal: [`url(#${uid}-metal)`, "rgba(0,0,0,.6)", 0.05],
    chrome: [`url(#${uid}-chrome)`, "#0b1622", 0.05],
    gold: [`url(#${uid}-gold)`, "#3a2604", 0.05],
    blood: [`url(#${uid}-blood)`, "#1a0000", 0.035],
    neon: ["#fffaf2", pal.glow, 0.07],
    comic: [lightBg ? pal.accent : mix(pal.accent, "#ffe14d", 0.45), "#111111", lightBg ? 0.08 : 0.14],
    bubble: lightBg ? [pal.accent, mix(pal.accent, "#000000", 0.45), 0.07] : ["#ffffff", mix(pal.accent, "#000000", 0.35), 0.17],
    script: [pal.ink, "none", 0],
    ink: [pal.ink, inkStroke, 0.035],
    type: [pal.ink, inkStroke, 0.02],
    wood: [`url(#${uid}-wood)`, "#2a1606", 0.06],
  };
  const [titleFill, titleStroke, sw] = FX[tt.fx];
  const titleStrokeW = fs * sw;
  const bevelFx = ["metal", "chrome", "gold", "blood", "ink", "type", "wood"].includes(tt.fx) && !lightBg;
  const titleFilter = tt.fx === "neon" ? `url(#${uid}-neon)` : tt.fx === "comic" ? undefined : bevelFx && full ? `url(#${uid}-bevel)` : `url(#${uid}-tshadow)`;
  const lineY = (i: number) => r1(titleTop + (i + 0.82) * lineH);
  const lineFit = (l: string) => (l.length * cw * fs > 182 ? { textLength: 182, lengthAdjust: "spacingAndGlyphs" as const } : {});
  const titleCy = titleTop + blockH / 2;
  const symCy = layout === 0 ? 108 : 172;
  const headTf = `${headFlip ? "translate(200 0) scale(-1 1) " : ""}${layout === 0 ? "translate(12 -34) scale(0.88)" : "translate(14 44) scale(0.86)"}`;
  return (
    <svg className="poster-art" viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label={title}>
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={pal.top} />
          <stop offset="1" stopColor={pal.bot} />
        </linearGradient>
        <linearGradient id={`${uid}-inner`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={pal.glow} />
          <stop offset="1" stopColor={pal.haze} />
        </linearGradient>
        <radialGradient id={`${uid}-glow`}>
          <stop offset="0" stopColor={pal.glow} stopOpacity="0.8" />
          <stop offset="0.45" stopColor={pal.glow} stopOpacity="0.25" />
          <stop offset="1" stopColor={pal.glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-cone`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={pal.glow} stopOpacity="0.5" />
          <stop offset="1" stopColor={pal.glow} stopOpacity="0.04" />
        </linearGradient>
        <linearGradient id={`${uid}-shade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity={lightBg ? 0 : layout === 1 ? 0.6 : 0.35} />
          <stop offset="0.3" stopColor="#000" stopOpacity="0" />
          <stop offset="0.62" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity={lightBg ? 0.15 : layout === 0 ? 0.85 : 0.5} />
        </linearGradient>
        <radialGradient id={`${uid}-vig`} cx="0.5" cy="0.45" r="0.75">
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity={lightBg ? 0.18 : 0.6} />
        </radialGradient>
        <linearGradient id={`${uid}-grade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1f6f8b" stopOpacity="0.22" />
          <stop offset="1" stopColor="#ff7a2b" stopOpacity="0.16" />
        </linearGradient>
        <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.42" stopColor={mix(pal.ink, pal.glow, 0.25)} />
          <stop offset="0.5" stopColor={mix(pal.ink, "#5a6070", 0.55)} />
          <stop offset="0.62" stopColor={mix(pal.ink, pal.accent, 0.2)} />
          <stop offset="1" stopColor="#ffffff" />
        </linearGradient>
        <linearGradient id={`${uid}-fadew`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.45" stopColor="#ffffff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id={`${uid}-flare`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2f8cff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#bfe3ff" stopOpacity="1" />
          <stop offset="1" stopColor="#2f8cff" stopOpacity="0" />
        </linearGradient>
        {/* Volume dos personagens: luz pela esquerda, sombra à direita (por peça). */}
        <linearGradient id={`${uid}-fshade`} gradientUnits="userSpaceOnUse" x1="-14" y1="-96" x2="22" y2="-20">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.38" stopColor="#ffffff" />
          <stop offset="0.7" stopColor="#9a96a6" />
          <stop offset="1" stopColor="#3e3a4c" />
        </linearGradient>
        <filter id={`${uid}-blur`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <filter id={`${uid}-streak`} x="-30%" y="-400%" width="160%" height="900%">
          <feGaussianBlur stdDeviation="1.8" />
        </filter>
        <filter id={`${uid}-soft`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        {/* Recorte "figurinha": contorno branco grosso + sombra suave. */}
        <filter id={`${uid}-sticker`} x="-15%" y="-15%" width="130%" height="130%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="2.2" result="d" />
          <feFlood floodColor="#ffffff" />
          <feComposite in2="d" operator="in" result="o" />
          <feDropShadow in="o" dx="0" dy="2" stdDeviation="2.4" floodColor="#000" floodOpacity="0.28" result="os" />
          <feMerge><feMergeNode in="os" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id={`${uid}-rimglow`} x="-40%" y="-20%" width="180%" height="140%">
          <feGaussianBlur stdDeviation="3.2" />
        </filter>
        <filter id={`${uid}-bokeh`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
        <filter id={`${uid}-rays`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.6" />
        </filter>
        {/* Título com relevo: luz especular do alto à esquerda + sombra projetada. */}
        <filter id={`${uid}-bevel`} x="-10%" y="-30%" width="120%" height="170%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="0.55" result="b" />
          <feSpecularLighting in="b" surfaceScale="2.6" specularConstant="0.9" specularExponent="18" lightingColor="#ffffff" result="s">
            <feDistantLight azimuth="235" elevation="42" />
          </feSpecularLighting>
          <feComposite in="s" in2="SourceAlpha" operator="in" result="si" />
          <feComposite in="SourceGraphic" in2="si" operator="arithmetic" k1="0" k2="1" k3="0.55" k4="0" result="lit" />
          <feDropShadow in="SourceAlpha" dx="0" dy="1.6" stdDeviation="1.6" floodColor="#000" floodOpacity="0.85" result="sh" />
          <feMerge><feMergeNode in="sh" /><feMergeNode in="lit" /></feMerge>
        </filter>
        <filter id={`${uid}-tshadow`} x="-10%" y="-30%" width="120%" height="160%">
          <feDropShadow dx="0" dy="1.2" stdDeviation="1.4" floodColor="#000" floodOpacity="0.7" />
        </filter>
        <linearGradient id={`${uid}-chrome`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4fbff" />
          <stop offset="0.45" stopColor="#bcd9ee" />
          <stop offset="0.5" stopColor="#2b4a66" />
          <stop offset="0.64" stopColor="#9cc7e6" />
          <stop offset="1" stopColor="#ffffff" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff6cf" />
          <stop offset="0.42" stopColor="#f2c75c" />
          <stop offset="0.52" stopColor="#9a6a12" />
          <stop offset="0.66" stopColor="#e9b949" />
          <stop offset="1" stopColor="#fff1b8" />
        </linearGradient>
        <linearGradient id={`${uid}-blood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff5a4f" />
          <stop offset="0.5" stopColor="#c1121f" />
          <stop offset="1" stopColor="#6a040f" />
        </linearGradient>
        <radialGradient id={`${uid}-leak`} cx={headFlip ? "0.08" : "0.92"} cy="0.02" r="0.7">
          <stop offset="0" stopColor={pal.glow} stopOpacity="0.32" />
          <stop offset="0.35" stopColor={pal.glow} stopOpacity="0.08" />
          <stop offset="1" stopColor={pal.glow} stopOpacity="0" />
        </radialGradient>
        {/* Acabamento: véus atrás dos créditos (base) e do elenco (topo). */}
        <linearGradient id={`${uid}-scrimB`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={lightBg ? "#ffffff" : "#000000"} stopOpacity="0" />
          <stop offset="0.55" stopColor={lightBg ? mix(pal.top, "#ffffff", 0.7) : mix(pal.sil, "#000000", 0.4)} stopOpacity={lightBg ? 0.55 : 0.72} />
          <stop offset="1" stopColor={lightBg ? mix(pal.top, "#ffffff", 0.8) : "#000000"} stopOpacity={lightBg ? 0.8 : 0.9} />
        </linearGradient>
        <linearGradient id={`${uid}-scrimT`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={lightBg ? "#ffffff" : "#000000"} stopOpacity={lightBg ? 0.45 : 0.55} />
          <stop offset="1" stopColor={lightBg ? "#ffffff" : "#000000"} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.07" />
          <stop offset="0.35" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.65" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.04" />
        </linearGradient>
        <linearGradient id={`${uid}-imaxedge`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0a5bd8" />
          <stop offset="0.5" stopColor="#5fd0ff" />
          <stop offset="1" stopColor="#0a5bd8" />
        </linearGradient>
        <linearGradient id={`${uid}-chrome3d`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.48" stopColor="#d9e4ee" />
          <stop offset="0.52" stopColor="#6d7c8c" />
          <stop offset="1" stopColor="#f2f6fa" />
        </linearGradient>
        <linearGradient id={`${uid}-wood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbe3b0" />
          <stop offset="0.55" stopColor="#d79a52" />
          <stop offset="1" stopColor="#8a4f1e" />
        </linearGradient>
        <filter id={`${uid}-neon`} x="-20%" y="-60%" width="140%" height="220%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="1.8" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        {/* Retratos: lado do rosto aceso, nuca e ombro de trás na sombra. */}
        <linearGradient id={`${uid}-bshade`} x1="0" y1="0" x2="1" y2="0.25">
          <stop offset="0" stopColor={mix(pal.sil, "#000000", 0.2)} />
          <stop offset="0.38" stopColor={mix(pal.haze, "#000000", 0.25)} />
          <stop offset="0.7" stopColor="#ffffff" />
          <stop offset="1" stopColor="#ffffff" />
        </linearGradient>
        <linearGradient id={`${uid}-topfadeG`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="300">
          <stop offset="0.42" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#000000" />
        </linearGradient>
        <mask id={`${uid}-topfade`} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="300">
          <rect width="200" height="300" fill={`url(#${uid}-topfadeG)`} />
        </mask>
        <clipPath id={`${uid}-head`}><path d={HEAD_PROFILE} transform={headTf} /></clipPath>
        {/* Céu/fumaça pintados: textura de nuvem nas cores da paleta (fundo). */}
        <filter id={`${uid}-clouds`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.011 0.024" numOctaves="4" seed={seed % 113} />
          <feColorMatrix type="matrix" values={`0 0 0 0 ${rgb01(pal.glow)[0]} 0 0 0 0 ${rgb01(pal.glow)[1]} 0 0 0 0 ${rgb01(pal.glow)[2]} 2.1 0 0 0 -0.82`} />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <filter id={`${uid}-ember`} x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="0.7" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id={`${uid}-grain`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed % 97} />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer><feFuncA type="table" tableValues="0 0.08" /></feComponentTransfer>
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
      </defs>
      {comp === "studio" ? (
        <g>
          <rect width="200" height="300" fill={`url(#${uid}-bg)`} />
          {!lightBg && <rect width="200" height="300" fill="#fff" filter={`url(#${uid}-clouds)`} opacity={0.3} style={{ mixBlendMode: "screen" }} />}
          {studioArt}
        </g>
      ) : comp === "exposure" ? (
        <g>
          <rect width="200" height="300" fill={lightBg ? mix(pal.top, "#ffffff", 0.55) : mix(pal.bot, "#000000", 0.45)} />
          {kwMotif && <g opacity={0.35}>{motifArt(kwMotif, headFlip ? 52 : 148, layout === 0 ? 40 : 262, 0.42, pal.glow, pal.accent, pal.bot, rng, "exm")}</g>}
          <g clipPath={`url(#${uid}-head)`}>
            <rect width="200" height="300" fill={`url(#${uid}-bg)`} />
            {art}
          </g>
          <path d={HEAD_PROFILE} transform={headTf} fill="none" stroke={pal.glow} strokeWidth={1.4} opacity={0.75} />
          {lightBg && full && <rect x={0} y={228} width={200} height={72} fill={`url(#${uid}-fadew)`} />}
        </g>
      ) : comp === "symbol" ? (
        <g>
          <rect width="200" height="300" fill={`url(#${uid}-bg)`} />
          {!lightBg && detail !== "art" && <rect width="200" height="300" fill="#fff" filter={`url(#${uid}-clouds)`} opacity={0.3} style={{ mixBlendMode: "screen" }} />}
          {shafts(100, symCy - 8, 18, Math.PI * 2, pal.glow, "symrays", 0.06)}
          <circle cx={100} cy={symCy} r={130} fill={`url(#${uid}-glow)`} />
          {[46, 62, 80, 100, 122].map((r) => <circle key={"ring" + r} cx={100} cy={symCy} r={r} fill="none" stroke={pal.glow} strokeWidth={0.6} opacity={0.14} />)}
          {motifArt(symMotif, 100, symCy - 8, 1.18, pal.accent, pal.glow, pal.bot, rng, "sym")}
          <rect x={0} y={symCy + 58} width={200} height={300 - symCy - 58} fill={lightBg ? mix(pal.top, "#000000", 0.06) : pal.sil} />
          <ellipse cx={100} cy={symCy + 58} rx={70} ry={3} fill={pal.glow} opacity={0.5} />
          {person({ x: 100, base: symCy + 60, h: 52, pose: pickOf(rng, ["stand", "walk", "back"] as const), prop: family === "western" || genreId === "slasher" ? "knife" : "none", flip: rng() < 0.5 }, pal.sil, pal.glow, pal.accent, pal.sil, "symfig")}
        </g>
      ) : (
        <g>
          <rect width="200" height="300" fill={`url(#${uid}-bg)`} />
          {!lightBg && !cartoon && detail !== "art" && <rect width="200" height="300" fill="#fff" filter={`url(#${uid}-clouds)`} opacity={0.34} style={{ mixBlendMode: "screen" }} />}
          {kwMotif && !cartoon && <g opacity={0.55}>{motifArt(kwMotif, 100, layout === 0 ? 92 : 140, 0.72, pal.glow, pal.accent, pal.top, rng, "kwm")}</g>}
          {art}
          {family === "comedia" && full && <g><rect x={0} y={246} width={200} height={8} fill="#ffffff" opacity={0.7} /><rect x={0} y={253} width={200} height={47} fill="#ffffff" /></g>}
        </g>
      )}
      {(style === "epic" || family === "noir") && <rect width="200" height="300" fill={`url(#${uid}-grade)`} style={{ mixBlendMode: "soft-light" }} />}
      {premium && !lightBg && full && (
        <g key="atmo">
          {/* Raios de luz volumétricos vindos do alto. */}
          <g filter={`url(#${uid}-rays)`} style={{ mixBlendMode: "screen" }}>
            {shafts(lightX, -30, 7, 0.9, pal.glow, "rays", 0.09)}
          </g>
          {/* Névoa rente ao chão. */}
          <g filter={`url(#${uid}-blur)`} opacity={0.55}>
            {Array.from({ length: 7 }, (_, i) => <ellipse key={i} cx={r1(-10 + prng() * 220)} cy={r1(226 + prng() * 34)} rx={r1(36 + prng() * 40)} ry={r1(7 + prng() * 7)} fill={mix(pal.haze, pal.glow, 0.25)} opacity={r1(0.25 + prng() * 0.3)} />)}
          </g>
        </g>
      )}
      <rect width="200" height="300" fill={`url(#${uid}-shade)`} />
      <rect width="200" height="300" fill={`url(#${uid}-vig)`} />
      {premium && !lightBg && full && (
        <g key="bokeh" style={{ mixBlendMode: "screen" }}>
          {/* Partículas desfocadas em primeiro plano (bokeh). */}
          <g filter={`url(#${uid}-bokeh)`}>
            {Array.from({ length: 14 }, (_, i) => { const r = 0.8 + prng() * 3.4; return <circle key={i} cx={r1(prng() * 200)} cy={r1(40 + prng() * 200)} r={r1(r)} fill={prng() < 0.6 ? pal.glow : pal.accent} opacity={r1(0.18 + prng() * 0.4)} />; })}
          </g>
          {Array.from({ length: 26 }, (_, i) => <circle key={"d" + i} cx={r1(prng() * 200)} cy={r1(prng() * 260)} r={r1(0.25 + prng() * 0.45)} fill="#ffffff" opacity={r1(0.2 + prng() * 0.5)} />)}
          {/* Brasas e faíscas subindo (gêneros de ação e evento). */}
          {["acao", "super", "fantasia", "aventura", "ficcao", "monstro", "western"].includes(family) && (
            <g filter={`url(#${uid}-ember)`}>
              {Array.from({ length: 30 }, (_, i) => {
                const x = r1(prng() * 200), y = r1(110 + prng() * 160), a = r1(-35 + prng() * 70);
                return <ellipse key={"em" + i} cx={x} cy={y} rx={r1(0.22 + prng() * 0.35)} ry={r1(0.8 + prng() * 2.2)} transform={`rotate(${a} ${x} ${y})`} fill={prng() < 0.65 ? pal.accent : pal.glow} opacity={r1(0.45 + prng() * 0.5)} />;
              })}
            </g>
          )}
          {/* Reflexo anamórfico na fonte de luz. */}
          {(() => { const fy = r1(18 + prng() * 30); return <g>
            <ellipse cx={r1(lightX)} cy={fy} rx={80} ry={2.4} fill={`url(#${uid}-flare)`} opacity={0.32} filter={`url(#${uid}-streak)`} />
            <rect x={r1(lightX - 55)} y={r1(fy - 0.25)} width={110} height={0.5} fill={`url(#${uid}-flare)`} opacity={0.6} />
          </g>; })()}
        </g>
      )}
      {!lightBg && <rect width="200" height="300" fill={`url(#${uid}-leak)`} style={{ mixBlendMode: "screen" }} />}
      {style === "epic" && full && <ellipse cx="100" cy={titleTop + 2} rx="70" ry="10" fill={pal.glow} opacity="0.12" />}
      {/* Títulos de letras abertas ganham um fio de luz anamórfico, como nos cartazes de estúdio. */}
      {showText && tt.ls >= 0.3 && !lightBg && (() => { const y = r1(titleTop + lineH * 0.55); return <g style={{ mixBlendMode: "screen" }}>
        <ellipse cx={100} cy={y} rx={96} ry={2.2} fill={`url(#${uid}-flare)`} opacity={0.45} filter={`url(#${uid}-streak)`} />
        <rect x={10} y={r1(y - 0.2)} width={180} height={0.4} fill={`url(#${uid}-flare)`} opacity={0.8} />
      </g>; })()}
      {full && <rect width="200" height="300" filter={`url(#${uid}-grain)`} fill="#fff" />}
      {showText && full && family !== "comedia" && <rect y={226} width="200" height="74" fill={`url(#${uid}-scrimB)`} />}
      {showText && full && <rect width="200" height="34" fill={`url(#${uid}-scrimT)`} />}
      {full && <rect width="200" height="300" fill={`url(#${uid}-sheen)`} style={{ mixBlendMode: "screen" }} />}
      {full && <rect x="3.5" y="3.5" width="193" height="293" fill="none" stroke={lightBg ? "rgba(0,0,0,.14)" : pal.glow} strokeOpacity={lightBg ? 1 : 0.16} strokeWidth="0.45" />}
      {detail !== "art" && !(family === "animacao" && studioComp) && genreDecor(family, pal, seededRand(seed + 7), uid, titleTop)}
      {showText && (
        <g>
          {full && cast.length > 0 && (() => {
            // Elenco em colunas, como nos pôsteres de cinema: nome de cada astro
            // centralizado sobre a sua "faixa" do pôster.
            const colW = 164 / cast.length;
            const fsN = cast.length >= 4 ? 5.2 : cast.length === 3 ? 5.8 : 6.6;
            return (
              <g fontFamily={CREDIT_FONTS.names} fontWeight={500} fill={lightBg && !darkInk ? pal.sil : pal.ink} opacity={0.95} textAnchor="middle">
                {cast.map((n, i) => {
                  const up = n.toUpperCase();
                  const w = up.length * fsN * 0.5 + up.length * 0.9;
                  return <text key={n + i} x={r1(18 + colW * (i + 0.5))} y={info.studio ? 20 : layout === 0 ? 16 : 13} fontSize={fsN} letterSpacing={0.9}
                    {...(w > colW - 4 ? { textLength: r1(colW - 4), lengthAdjust: "spacingAndGlyphs" as const } : {})}>{up}</text>;
                })}
              </g>
            );
          })()}
          {full && info.studio && (
            <text x="100" y="10.2" textAnchor="middle" fontSize="4.6" fontWeight={800} letterSpacing="2.2" fill={lightBg && !darkInk ? pal.sil : pal.ink} opacity="0.8"
              fontFamily={CREDIT_FONTS.names} style={{ textTransform: "uppercase" }}>{info.studio}</text>
          )}
          {full && info.auteur && info.director && layout === 0 && (
            <text x="100" y={cast.length ? 30 : 24} textAnchor="middle" fontSize="6.2" fontWeight={700} letterSpacing="1.8" fill={pal.accent} fontFamily={CREDIT_FONTS.names}
              {...((info.director.length + 12) * 4.6 > 180 ? { textLength: 180, lengthAdjust: "spacingAndGlyphs" as const } : {})}>{`UM FILME DE ${info.director.toUpperCase()}`}</text>
          )}
          {full && !(info.auteur && layout === 0) && (
            <text x="100" y={layout === 0 ? (info.studio && cast.length ? 30 : 27) : titleTop + blockH + 12} textAnchor="middle" fontSize={layout === 0 ? 6.4 : 7} fontStyle={layout === 0 ? "normal" : "italic"} letterSpacing={layout === 0 ? 1.4 : 0} fontWeight={layout === 0 ? 700 : 400}
              fill={pal.ink} opacity="0.85" style={layout === 0 ? { textTransform: "uppercase" } : undefined} fontFamily={layout === 0 ? CREDIT_FONTS.names : CREDIT_FONTS.serif}>{tagline}</text>
          )}
          <g transform={tt.rot ? `rotate(${tt.rot} 100 ${r1(titleCy)})` : undefined}>
            <g fontFamily={tt.font} fontWeight={tt.weight} fontStyle={tt.italic ? "italic" : undefined} textAnchor="middle" letterSpacing={r1(fs * tt.ls)}>
              {tt.fx === "comic" && lines.map((l, i) => (
                <text key={"sh" + i} transform={`translate(${r1(100 + fs * 0.06)} ${r1(lineY(i) + fs * 0.08)}) scale(1 ${scaleY})`} x="0" y="0" fontSize={fs} fill="#111111" stroke="#111111" strokeWidth={titleStrokeW} strokeLinejoin="round" {...lineFit(l)}>{l}</text>
              ))}
              {EXTRUDE[tt.fx] && [3, 2, 1].map((d) => lines.map((l, i) => (
                <text key={"ex" + d + "-" + i} transform={`translate(${r1(100 + d * fs * 0.012)} ${r1(lineY(i) + d * fs * 0.026)}) scale(1 ${scaleY})`} x="0" y="0" fontSize={fs}
                  fill={EXTRUDE[tt.fx]} opacity={1 - d * 0.12} {...lineFit(l)}>{l}</text>
              )))}
              <g fill={titleFill} filter={titleFilter}>
                {lines.map((l, i) => (
                  <text key={i} transform={`translate(100 ${lineY(i)}) scale(1 ${scaleY})`} x="0" y="0" fontSize={fs} style={{ paintOrder: "stroke" }} stroke={titleStroke} strokeWidth={titleStrokeW} strokeLinejoin="round" {...lineFit(l)}>{l}</text>
                ))}
              </g>
              {tt.fx === "blood" && lines.length > 0 && (() => {
                const last = lines[lines.length - 1];
                const half = Math.min(90, (last.length * cw * fs) / 2);
                const y0 = lineY(lines.length - 1) - fs * 0.06;
                return Array.from({ length: 3 + (last.length % 3) }, (_, i) => {
                  const x = 100 - half + ((i + 0.5) / (3 + (last.length % 3))) * half * 2 + Math.sin(i * 7.3 + fs) * 4;
                  const h = fs * (0.25 + ((i * 37 + last.length) % 10) / 14);
                  const w = Math.max(1.2, fs * 0.07);
                  return <g key={"drip" + i} fill="#9d0208"><rect x={r1(x - w / 2)} y={r1(y0)} width={r1(w)} height={r1(h)} rx={r1(w / 2)} /><circle cx={r1(x)} cy={r1(y0 + h)} r={r1(w * 0.85)} /></g>;
                });
              })()}
            </g>
            {subLines.map((l, i) => {
              const y = r1(titleTop + lines.length * lineH + 6 + (i + 0.85) * subFsFit * 1.18);
              const subFill = tt.fx === "blood" ? "#ff6b5e" : tt.fx === "gold" || tt.fx === "wood" ? "#f2c75c" : tt.fx === "chrome" ? "#cfe6ff" : tt.fx === "neon" ? pal.glow : pal.ink;
              const w = Math.min(150, l.length * subFsFit * (subSerif ? 0.74 : 0.64));
              const half = w / 2;
              const rules = subLines.length === 1 && half < 72;
              return (
                <g key={"sub" + i}>
                  {rules && <g fill={subFill} opacity={0.75}>
                    <rect x={r1(100 - half - 30)} y={r1(y - subFsFit * 0.36)} width={24} height={0.6} />
                    <rect x={r1(100 + half + 6)} y={r1(y - subFsFit * 0.36)} width={24} height={0.6} />
                    <rect x={r1(100 - half - 7.6)} y={r1(y - subFsFit * 0.36 - 0.9)} width={1.8} height={1.8} transform={`rotate(45 ${r1(100 - half - 6.7)} ${r1(y - subFsFit * 0.36)})`} />
                    <rect x={r1(100 + half + 5.8)} y={r1(y - subFsFit * 0.36 - 0.9)} width={1.8} height={1.8} transform={`rotate(45 ${r1(100 + half + 6.7)} ${r1(y - subFsFit * 0.36)})`} />
                  </g>}
                  <text x="100" y={y} textAnchor="middle" fontSize={subFsFit} fontWeight={subSerif ? 700 : 500} letterSpacing={r1(subFsFit * (subSerif ? 0.12 : 0.2))}
                    fontFamily={subSerif ? CREDIT_FONTS.epic : CREDIT_FONTS.names} fill={subFill} filter={`url(#${uid}-tshadow)`}
                    {...(w > 150 ? { textLength: 150, lengthAdjust: "spacingAndGlyphs" as const } : {})}>{l}</text>
                </g>
              );
            })}
          </g>
          {full && (
            <g fontFamily={CREDIT_FONTS.billing} fill={lightBg && !darkInk ? pal.sil : pal.ink} textAnchor="middle">
              {info.auteur && info.director && layout === 1 && <text x="100" y={252} fontSize="5.4" fontWeight={600} letterSpacing="1.4" opacity="0.85">{`UM FILME DE ${info.director.toUpperCase()}`}</text>}
              {billing && (
                <text transform={`translate(100 ${layout === 0 ? 266 : 264}) scale(1 2.1)`} x="0" y="0" fontSize="3.1" fontWeight={300} letterSpacing="0.15" opacity="0.7"
                  {...(billing.length > 60 ? { textLength: 176, lengthAdjust: "spacingAndGlyphs" } : {})}>{billing.slice(0, 160)}</text>
              )}
              <text x="100" y={(layout === 0 ? 281 : 279) - ((info.formats || []).length ? 2.5 : 0)} fontSize="8" fontWeight={800} letterSpacing="2.6" fill={pal.accent} fontFamily={style === "epic" && (family === "fantasia" || family === "aventura") ? CREDIT_FONTS.epic : CREDIT_FONTS.names}>{(info.dateLabel || (info.year ? String(info.year) : "EM BREVE")).toUpperCase()}<tspan fontSize="3.9" letterSpacing="1.4" fontWeight={700} fill={lightBg && !darkInk ? pal.sil : pal.ink} opacity={0.85}>{"  NOS CINEMAS"}</tspan></text>
            </g>
          )}
          {full && info.rating && (
            <g>
              {(() => {
                // Selo de classificação: bloco sólido + moldura dupla e sigla condensada alta.
                const r = String(info.rating);
                const w = Math.max(15, r.length * 3.9 + 6);
                // Cores das "faixas" de trailer dos EUA: verde (G/PG), amarelo (PG-13),
                // vermelho (R/NC-17).
                const band = /^(R|NC)/.test(r) ? "#c8102e" : r === "PG-13" ? "#e8b417" : "#1f8a3b";
                const fillC = band;
                const [cr, cg, cb] = rgb01(fillC);
                const inkDark = cr * 0.299 + cg * 0.587 + cb * 0.114 < 0.5;
                return <g>
                  <rect x="7.2" y="284.2" width={r1(w + 1.6)} height="12.2" rx="1.6" fill="none" stroke={band} strokeWidth="0.35" opacity="0.75" />
                  <rect x="8" y="285" width={r1(w)} height="10.6" rx="1" fill={fillC} />
                  <text x={r1(8 + w / 2)} y="293.7" textAnchor="middle" fontFamily="'PF Oswald', 'Arial Narrow', Impact, sans-serif" fontWeight={700} fontSize="8.4" letterSpacing="0.35"
                    fill={inkDark ? "#ffffff" : "#1a1405"} {...(r.length >= 4 ? { textLength: r1(w - 4), lengthAdjust: "spacingAndGlyphs" as const } : {})}>{r}</text>
                </g>;
              })()}
            </g>
          )}
          {full && (info.formats || []).length > 0 && formatLine(info.formats || [], uid, lightBg && !darkInk ? pal.sil : pal.ink, lightBg)}
        </g>
      )}
    </svg>
  );
}

/** Pôsteres são SVGs pesados: só redesenha quando os dados do pôster mudam. */
const sameInfo = (a: PosterInfo, b: PosterInfo) =>
  a.title === b.title && a.genreId === b.genreId && a.studio === b.studio && a.director === b.director && a.auteur === b.auteur && a.rating === b.rating &&
  a.year === b.year && a.dateLabel === b.dateLabel && a.leads === b.leads && (a.formats || []).join() === (b.formats || []).join() && (a.cast || []).join("|") === (b.cast || []).join("|");
/** Pôster em SVG "vivo" (tela cheia e download). */
export const PosterArtSvg = memo(PosterArtImpl, (p, n) => p.detail === n.detail && sameInfo(p.info, n.info));

/* ------------------------- cache em imagem ------------------------- */
/*
 * Desempenho (celular): o SVG do pôster tem dezenas de filtros e camadas, e o
 * WebView o redesenha a cada rolagem/animação. Cada pôster é desenhado uma vez
 * em SVG, convertido em imagem (WebP/PNG) em segundo plano e, dali em diante,
 * exibido como <img> — leve para rolar, animar e reabrir telas.
 */
const RASTER_W: Record<string, number> = { art: 240, title: 400, full: 600 };
const bitmapCache = new Map<string, string>();
const fontCssCache = new Map<string, Promise<string>>();
const jobs: (() => Promise<void>)[] = [];
let pumping = false;
const idle = () => new Promise<void>((res) => {
  const ric = (globalThis as any).requestIdleCallback as ((cb: () => void, o?: { timeout: number }) => void) | undefined;
  if (ric) ric(() => res(), { timeout: 400 }); else setTimeout(res, 24);
});
async function pump() {
  pumping = true;
  while (jobs.length) {
    await idle();
    const job = jobs.shift()!;
    try { await job(); } catch { /* mantém o SVG */ }
  }
  pumping = false;
}
function enqueue(job: () => Promise<void>) {
  jobs.push(job);
  if (!pumping) void pump();
}
const infoKey = (i: PosterInfo, d: string) => [d, i.title, i.genreId, i.studio, i.director, i.auteur ? 1 : 0, i.rating, i.year, i.dateLabel, i.leads, (i.formats || []).join(), (i.cast || []).join("|")].join("§");

function fontFaceCss(fam: string): Promise<string> {
  let p = fontCssCache.get(fam);
  if (!p) {
    p = (async () => {
      for (const sheet of Array.from(document.styleSheets)) {
        let rules: CSSRuleList;
        try { rules = sheet.cssRules; } catch { continue; }
        for (const r of Array.from(rules)) {
          if (!(r instanceof CSSFontFaceRule)) continue;
          if (r.style.getPropertyValue("font-family").replace(/["']/g, "").trim() !== fam) continue;
          const src = r.style.getPropertyValue("src").match(/url\(["']?([^"')]+)["']?\)/);
          if (!src) continue;
          const blob = await (await fetch(new URL(src[1], sheet.href || location.href).href)).blob();
          const data = await new Promise<string>((res) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.readAsDataURL(blob); });
          return `@font-face{font-family:'${fam}';font-style:${r.style.getPropertyValue("font-style") || "normal"};font-weight:${r.style.getPropertyValue("font-weight") || "400"};src:url(${data}) format('woff2');}`;
        }
      }
      return "";
    })().catch(() => "");
    fontCssCache.set(fam, p);
  }
  return p;
}

async function rasterize(svg: SVGSVGElement, w: number): Promise<string | null> {
  const h = Math.round(w * 1.5);
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("width", String(w));
  clone.setAttribute("height", String(h));
  const used = new Set<string>();
  clone.querySelectorAll("[font-family]").forEach((el) => {
    const f = el.getAttribute("font-family") || "";
    el.setAttribute("font-family", f.replace(/var\(--font-(display|ui)\),?\s*/g, "") || "Georgia, serif");
    const m = f.match(/'(PF [^']+)'/);
    if (m) used.add(m[1]);
  });
  const css = (await Promise.all([...used].map(fontFaceCss))).join("");
  if (css) {
    const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
    style.textContent = css;
    clone.insertBefore(style, clone.firstChild);
  }
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error("svg")); img.src = url; });
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(img, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/webp", 0.9));
    return blob ? URL.createObjectURL(blob) : null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Pôster com cache em imagem. \`live\` força o SVG (ex.: página do filme,
 * de onde o pôster é baixado).
 */
export function PosterArt({ info, detail = "full", live = false }: { info: PosterInfo; detail?: "full" | "title" | "art"; live?: boolean }) {
  const key = infoKey(info, detail);
  const [src, setSrc] = useState<string | null>(() => (live ? null : bitmapCache.get(key) || null));
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (live) return;
    const hit = bitmapCache.get(key);
    if (hit) { setSrc(hit); return; }
    setSrc(null);
    let alive = true;
    enqueue(async () => {
      if (!alive) return;
      if (document.fonts?.status !== "loaded") await document.fonts?.ready;
      const svg = box.current?.querySelector("svg.poster-art") as SVGSVGElement | null;
      if (!svg) return;
      const url = await rasterize(svg, RASTER_W[detail] || 400);
      if (!url) return;
      if (bitmapCache.size > 160) {
        const first = bitmapCache.keys().next().value as string;
        URL.revokeObjectURL(bitmapCache.get(first)!);
        bitmapCache.delete(first);
      }
      bitmapCache.set(key, url);
      if (alive) setSrc(url);
    });
    return () => { alive = false; };
  }, [key, live]); // eslint-disable-line react-hooks/exhaustive-deps
  if (src) return <img className="poster-art poster-bitmap" src={src} alt={info.title || ""} draggable={false} decoding="async" />;
  return <span ref={box} className="poster-live"><PosterArtSvg info={info} detail={detail} /></span>;
}

/* ---------------------------- download PNG ---------------------------- */

/** Exporta o pôster renderizado (elemento <svg>) como PNG 800×1200. */
export async function downloadPosterPng(svg: SVGSVGElement, fileName: string) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("width", "800");
  clone.setAttribute("height", "1200");
  // Fontes da página não são carregadas dentro da imagem: troca por fontes do sistema.
  clone.querySelectorAll("[font-family]").forEach((el) => {
    const f = el.getAttribute("font-family") || "";
    el.setAttribute("font-family", f.replace(/var\(--font-display\),?\s*/g, "").replace(/var\(--font-ui\),?\s*/g, "") || "Georgia, serif");
  });
  await embedPosterFonts(clone);
  const xml = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error("svg")); img.src = url; });
    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = 1200;
    canvas.getContext("2d")!.drawImage(img, 0, 0, 800, 1200);
    const png = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
    if (!png) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(png);
    a.download = fileName.replace(/[\\/:*?"<>|]+/g, "").trim() + ".png";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Embute as fontes de pôster usadas (como data URL) para o PNG sair igual à tela. */
async function embedPosterFonts(svg: SVGSVGElement) {
  try {
    const used = new Set<string>();
    svg.querySelectorAll("[font-family]").forEach((el) => {
      const m = (el.getAttribute("font-family") || "").match(/'(PF [^']+)'/);
      if (m) used.add(m[1]);
    });
    if (!used.size) return;
    let css = "";
    for (const sheet of Array.from(document.styleSheets)) {
      let rules: CSSRuleList;
      try { rules = sheet.cssRules; } catch { continue; }
      for (const r of Array.from(rules)) {
        if (!(r instanceof CSSFontFaceRule)) continue;
        const fam = r.style.getPropertyValue("font-family").replace(/["']/g, "").trim();
        if (!used.has(fam)) continue;
        const src = r.style.getPropertyValue("src").match(/url\(["']?([^"')]+)["']?\)/);
        if (!src) continue;
        const blob = await (await fetch(new URL(src[1], sheet.href || location.href).href)).blob();
        const data = await new Promise<string>((res) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.readAsDataURL(blob); });
        css += `@font-face{font-family:'${fam}';font-style:${r.style.getPropertyValue("font-style") || "normal"};font-weight:${r.style.getPropertyValue("font-weight") || "400"};src:url(${data}) format('woff2');}`;
      }
    }
    if (!css) return;
    const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
    style.textContent = css;
    svg.insertBefore(style, svg.firstChild);
  } catch {
    /* sem fontes embutidas: o navegador usa as alternativas */
  }
}
