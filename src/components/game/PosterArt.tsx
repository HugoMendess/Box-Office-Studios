import { useId, type ReactNode } from "react";
import { hashStr, seededRand } from "@/game/helpers";

/* ------------------------------------------------------------------ */
/* Pôsteres procedurais                                                */
/* Cada filme ganha um pôster único e estável (mesmo título → mesmo    */
/* pôster), desenhado em SVG a partir do gênero, título, elenco,       */
/* direção, estúdio e classificação. Não depende de imagens externas.  */
/* ------------------------------------------------------------------ */

export type PosterInfo = {
  title?: string;
  genreId?: string;
  studio?: string;
  cast?: string[];
  director?: string;
  rating?: string;
  year?: number | string;
  /** Texto do rodapé (ex.: "Em breve", "18 de março"). */
  dateLabel?: string;
};

type Rng = () => number;
type Pal = { top: string; bot: string; accent: string; sil: string; ink: string; glow: string };

/** Paletas por família de gênero (cada filme sorteia uma). */
const PALETTES: Record<string, Pal[]> = {
  acao: [
    { top: "#1b2a3a", bot: "#e2572b", accent: "#ffb347", sil: "#0b0f16", ink: "#fff4e0", glow: "#ff8a3d" },
    { top: "#0e1c2b", bot: "#2b6d8c", accent: "#ff9a3c", sil: "#05090e", ink: "#ffffff", glow: "#ffb066" },
    { top: "#2a0f0a", bot: "#b8361c", accent: "#ffd27a", sil: "#120604", ink: "#fff1d6", glow: "#ff6a2b" },
  ],
  super: [
    { top: "#0a1230", bot: "#2346a8", accent: "#ffd23f", sil: "#050916", ink: "#ffffff", glow: "#6aa8ff" },
    { top: "#1a0610", bot: "#a3162e", accent: "#ffd76a", sil: "#0b0306", ink: "#fff2e0", glow: "#ff4d5e" },
    { top: "#081a16", bot: "#13806a", accent: "#c9ff6a", sil: "#030b09", ink: "#eafff6", glow: "#3ff0b8" },
  ],
  comedia: [
    { top: "#ffd93b", bot: "#ff9f1c", accent: "#e63946", sil: "#2b1a05", ink: "#1d1205", glow: "#fff3a8" },
    { top: "#7bdff2", bot: "#2ec4b6", accent: "#ff3c7e", sil: "#062a2a", ink: "#08201f", glow: "#ffffff" },
    { top: "#ff8fab", bot: "#fb6f92", accent: "#ffe66d", sil: "#3b0918", ink: "#2a0611", glow: "#fff0f5" },
  ],
  holiday: [
    { top: "#0b3d2e", bot: "#14532d", accent: "#e63946", sil: "#04170f", ink: "#fff8ec", glow: "#ffd166" },
    { top: "#1d2b5c", bot: "#3b5aa8", accent: "#ffd166", sil: "#0b1230", ink: "#ffffff", glow: "#fff4c2" },
  ],
  drama: [
    { top: "#2b2620", bot: "#8a6a45", accent: "#f2d3a0", sil: "#120e0a", ink: "#fbf1e1", glow: "#ffdca8" },
    { top: "#1b2330", bot: "#5b6e86", accent: "#e8eef6", sil: "#0b0f15", ink: "#f4f7fb", glow: "#c9d7ea" },
    { top: "#2a1a1f", bot: "#7d4b52", accent: "#f6c7b6", sil: "#12090b", ink: "#fff0ea", glow: "#f4b39d" },
  ],
  terror: [
    { top: "#050506", bot: "#3b0a10", accent: "#e0102e", sil: "#000000", ink: "#f2e9e9", glow: "#ff2d4a" },
    { top: "#04080a", bot: "#1d3a33", accent: "#b8f5d0", sil: "#000203", ink: "#e9fff4", glow: "#7affc1" },
    { top: "#0a0710", bot: "#3a2457", accent: "#e8d7ff", sil: "#030106", ink: "#f4edff", glow: "#b98bff" },
  ],
  romance: [
    { top: "#2d1b4e", bot: "#f08a8a", accent: "#ffe0c2", sil: "#1a0d24", ink: "#fff5f0", glow: "#ffc4b0" },
    { top: "#4a1d3a", bot: "#ff9e7a", accent: "#fff1c9", sil: "#200b19", ink: "#fff8f2", glow: "#ffd6a8" },
    { top: "#13294b", bot: "#e58fb1", accent: "#fff0f6", sil: "#08121f", ink: "#ffffff", glow: "#ffc2da" },
  ],
  ficcao: [
    { top: "#030617", bot: "#1b1f5e", accent: "#5ff6ff", sil: "#01020a", ink: "#e8fdff", glow: "#4de3ff" },
    { top: "#0d0221", bot: "#5b1a75", accent: "#ff4fd8", sil: "#05010d", ink: "#ffeefe", glow: "#ff7ae6" },
    { top: "#02110f", bot: "#0f4c4a", accent: "#ffb84d", sil: "#010605", ink: "#eafffb", glow: "#ffd08a" },
  ],
  fantasia: [
    { top: "#0a1a2f", bot: "#3f6f8f", accent: "#ffe9a8", sil: "#06101c", ink: "#fff9e6", glow: "#ffe08a" },
    { top: "#1a0b2e", bot: "#6a3d9a", accent: "#ffd6ff", sil: "#0b0414", ink: "#fbf0ff", glow: "#e5b3ff" },
    { top: "#0b2016", bot: "#2f7a52", accent: "#f7ffb0", sil: "#04100a", ink: "#f2fff2", glow: "#d6ff8a" },
  ],
  noir: [
    { top: "#07090d", bot: "#2b3440", accent: "#e23b3b", sil: "#020304", ink: "#f2f2f2", glow: "#ff5a5a" },
    { top: "#0d0b07", bot: "#4a3b22", accent: "#f2c14e", sil: "#050402", ink: "#fbf3df", glow: "#ffd36b" },
    { top: "#050b12", bot: "#173a52", accent: "#9ad7ff", sil: "#010407", ink: "#eef8ff", glow: "#7cc8ff" },
  ],
  western: [
    { top: "#3a1c0b", bot: "#f08a2c", accent: "#ffe3a3", sil: "#1a0b03", ink: "#fff3dc", glow: "#ffc266" },
    { top: "#2b1408", bot: "#c4532a", accent: "#ffd08a", sil: "#140802", ink: "#fff0dc", glow: "#ff9b52" },
  ],
  animacao: [
    { top: "#5ec8ff", bot: "#b8f0ff", accent: "#ff6b9a", sil: "#2a5d3a", ink: "#ffffff", glow: "#fff7c2" },
    { top: "#ffb3d1", bot: "#ffe3a3", accent: "#6c63ff", sil: "#5a3e8c", ink: "#ffffff", glow: "#ffffff" },
    { top: "#7b6cff", bot: "#ffb86b", accent: "#3df2c5", sil: "#2b2266", ink: "#ffffff", glow: "#fff2b3" },
  ],
  musical: [
    { top: "#12061f", bot: "#7a1f5c", accent: "#ffd66b", sil: "#07020d", ink: "#fff6e0", glow: "#ffe08a" },
    { top: "#0a0f2b", bot: "#c2185b", accent: "#80ffea", sil: "#04061a", ink: "#ffffff", glow: "#ff8ac0" },
  ],
  biografico: [
    { top: "#1f1a14", bot: "#6b5a40", accent: "#e9d8b4", sil: "#0d0b08", ink: "#f8f0dd", glow: "#f1dfb6" },
    { top: "#15191f", bot: "#4a5563", accent: "#f3e3c3", sil: "#07090c", ink: "#f6f1e7", glow: "#e6d3ad" },
  ],
  aventura: [
    { top: "#0f2a3a", bot: "#e0a458", accent: "#fff1c1", sil: "#081620", ink: "#fffaf0", glow: "#ffd98a" },
    { top: "#12301f", bot: "#87b15f", accent: "#ffe9a8", sil: "#071a10", ink: "#fbfff2", glow: "#f6ff9e" },
  ],
};
const FAMILY: Record<string, string> = {
  acao: "acao", super: "super", comedia: "comedia", holiday: "holiday", drama: "drama", biografico: "biografico",
  terror: "terror", horror: "terror", slasher: "terror", monstro: "terror", romance: "romance", musical: "musical",
  ficcao: "ficcao", fantasia: "fantasia", aventura: "aventura", thriller: "noir", suspense: "noir", crime: "noir",
  western: "western", animacao: "animacao",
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

/* ------------------------------ formas ------------------------------ */

function figure(x: number, base: number, h: number, fill: string, key: string, coat = true) {
  const w = h * (coat ? 0.14 : 0.11);
  return (
    <g key={key} fill={fill}>
      <circle cx={x} cy={base - h * 0.9} r={h * 0.075} />
      <path d={`M${x - w} ${base} L${x - w * 0.7} ${base - h * 0.45} L${x - w * 1.05} ${base - h * 0.78} Q${x} ${base - h * 0.84} ${x + w * 1.05} ${base - h * 0.78} L${x + w * 0.7} ${base - h * 0.45} L${x + w} ${base} Z`} />
    </g>
  );
}

function skyline(rng: Rng, base: number, fill: string, win: string, key: string, maxH = 120) {
  const out: ReactNode[] = [];
  let x = -6;
  let i = 0;
  while (x < 206) {
    const w = 12 + rng() * 22;
    const h = maxH * (0.35 + rng() * 0.65);
    out.push(<rect key={`${key}b${i}`} x={x} y={base - h} width={w} height={h + 2} fill={fill} />);
    if (rng() < 0.55) {
      for (let wy = base - h + 6; wy < base - 6; wy += 9) {
        for (let wx = x + 3; wx < x + w - 4; wx += 6) {
          if (rng() < 0.28) out.push(<rect key={`${key}w${i}-${wx}-${wy}`} x={wx} y={wy} width={2.4} height={3.2} fill={win} opacity={0.7} />);
        }
      }
    }
    x += w - 1;
    i++;
  }
  return <g key={key}>{out}</g>;
}

function mountains(rng: Rng, base: number, fill: string, key: string, peakMin = 60, peakMax = 130, opacity = 1) {
  const pts: string[] = [`-10,${base + 10}`];
  let x = -10;
  while (x < 210) {
    const pw = 30 + rng() * 45;
    const ph = peakMin + rng() * (peakMax - peakMin);
    pts.push(`${x + pw / 2},${base - ph}`);
    x += pw;
    pts.push(`${x},${base - ph * (0.2 + rng() * 0.3)}`);
  }
  pts.push(`210,${base + 10}`);
  return <polygon key={key} points={pts.join(" ")} fill={fill} opacity={opacity} />;
}

function stars(rng: Rng, n: number, fill: string, key: string, maxY = 180) {
  return (
    <g key={key} fill={fill}>
      {Array.from({ length: n }, (_, i) => <circle key={i} cx={rng() * 200} cy={rng() * maxY} r={0.4 + rng() * 1.1} opacity={0.4 + rng() * 0.6} />)}
    </g>
  );
}

function rays(cx: number, cy: number, n: number, fill: string, key: string, opacity = 0.18) {
  return (
    <g key={key} fill={fill} opacity={opacity}>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        const b = a + Math.PI / n;
        return <polygon key={i} points={`${cx},${cy} ${cx + Math.cos(a) * 400},${cy + Math.sin(a) * 400} ${cx + Math.cos(b) * 400},${cy + Math.sin(b) * 400}`} />;
      })}
    </g>
  );
}

function deadTree(x: number, base: number, h: number, stroke: string, key: string) {
  return (
    <g key={key} stroke={stroke} strokeLinecap="round" fill="none">
      <path d={`M${x} ${base} L${x + 2} ${base - h}`} strokeWidth={5} />
      <path d={`M${x + 1} ${base - h * 0.55} L${x - h * 0.3} ${base - h * 0.85} M${x + 1} ${base - h * 0.7} L${x + h * 0.32} ${base - h * 0.98} M${x + 2} ${base - h * 0.85} L${x + h * 0.12} ${base - h * 1.1} M${x - h * 0.18} ${base - h * 0.72} L${x - h * 0.36} ${base - h * 0.7}`} strokeWidth={2.2} />
    </g>
  );
}

function house(x: number, base: number, s: number, fill: string, win: string, key: string) {
  return (
    <g key={key}>
      <polygon points={`${x - s},${base} ${x - s},${base - s * 1.1} ${x},${base - s * 1.9} ${x + s},${base - s * 1.1} ${x + s},${base}`} fill={fill} />
      <rect x={x + s * 0.35} y={base - s * 2.05} width={s * 0.25} height={s * 0.55} fill={fill} />
      <rect x={x - s * 0.25} y={base - s * 1.25} width={s * 0.5} height={s * 0.42} fill={win} opacity={0.85} />
      <rect x={x - s * 0.7} y={base - s * 0.7} width={s * 0.35} height={s * 0.3} fill={win} opacity={0.45} />
    </g>
  );
}

function castle(x: number, base: number, s: number, fill: string, win: string, key: string) {
  const t = (cx: number, w: number, h: number, k: string) => (
    <g key={k}>
      <rect x={cx - w / 2} y={base - h} width={w} height={h} fill={fill} />
      <polygon points={`${cx - w / 2 - 2},${base - h} ${cx},${base - h - w * 1.3} ${cx + w / 2 + 2},${base - h}`} fill={fill} />
      <rect x={cx - 1.2} y={base - h + w * 0.6} width={2.4} height={4} fill={win} opacity={0.8} />
    </g>
  );
  return (
    <g key={key}>
      <rect x={x - s * 1.4} y={base - s * 1.1} width={s * 2.8} height={s * 1.1} fill={fill} />
      {t(x - s * 1.4, s * 0.45, s * 1.8, "t1")}
      {t(x + s * 1.4, s * 0.45, s * 1.7, "t2")}
      {t(x, s * 0.6, s * 2.6, "t3")}
      {t(x - s * 0.7, s * 0.35, s * 1.5, "t4")}
      {t(x + s * 0.7, s * 0.35, s * 1.45, "t5")}
    </g>
  );
}

function heart(cx: number, cy: number, s: number, fill: string, key: string, opacity = 1) {
  return <path key={key} opacity={opacity} fill={fill} d={`M${cx} ${cy + s * 0.9} C${cx - s * 1.6} ${cy - s * 0.1} ${cx - s * 0.9} ${cy - s * 1.3} ${cx} ${cy - s * 0.45} C${cx + s * 0.9} ${cy - s * 1.3} ${cx + s * 1.6} ${cy - s * 0.1} ${cx} ${cy + s * 0.9} Z`} />;
}

function cactus(x: number, base: number, h: number, fill: string, key: string) {
  const w = h * 0.16;
  return (
    <g key={key} fill={fill}>
      <rect x={x - w / 2} y={base - h} width={w} height={h} rx={w / 2} />
      <rect x={x - w * 1.9} y={base - h * 0.62} width={w * 0.8} height={h * 0.3} rx={w * 0.4} />
      <rect x={x - w * 1.9} y={base - h * 0.42} width={w * 1.6} height={w * 0.7} rx={w * 0.35} />
      <rect x={x + w * 1.1} y={base - h * 0.78} width={w * 0.8} height={h * 0.32} rx={w * 0.4} />
      <rect x={x + w * 0.3} y={base - h * 0.52} width={w * 1.6} height={w * 0.7} rx={w * 0.35} />
    </g>
  );
}

/* ----------------------------- ilustração ----------------------------- */

function illustration(family: string, genreId: string, rng: Rng, pal: Pal, uid: string, initial: string): ReactNode[] {
  const art: ReactNode[] = [];
  const horizon = 210 + rng() * 25;
  switch (family) {
    case "acao": {
      const cx = 60 + rng() * 80;
      art.push(rays(cx, horizon - 40, 18, pal.accent, "r", 0.16));
      art.push(<circle key="boom" cx={cx} cy={horizon - 40} r={55} fill={`url(#${uid}-glow)`} />);
      art.push(skyline(rng, horizon + 12, pal.sil, pal.accent, "sky", 70));
      for (let i = 0; i < 14; i++) art.push(<circle key={"sp" + i} cx={cx + (rng() - 0.5) * 140} cy={horizon - 40 + (rng() - 0.5) * 120} r={0.6 + rng() * 1.4} fill={pal.glow} opacity={0.8} />);
      art.push(<g key="heroRim" stroke={pal.glow} strokeWidth={1.4} strokeOpacity={0.7}>{figure(100 + (rng() - 0.5) * 40, 300, 150, pal.sil, "hero")}</g>);
      break;
    }
    case "super": {
      art.push(rays(100, 70, 14, pal.glow, "beams", 0.12));
      art.push(skyline(rng, 300, pal.sil, pal.accent, "city", 150));
      const ey = 110;
      art.push(
        <g key="emblem">
          <polygon points={`100,${ey - 34} 132,${ey - 18} 124,${ey + 22} 100,${ey + 40} 76,${ey + 22} 68,${ey - 18}`} fill={pal.accent} opacity={0.95} />
          <polygon points={`100,${ey - 26} 125,${ey - 13} 118,${ey + 18} 100,${ey + 32} 82,${ey + 18} 75,${ey - 13}`} fill={pal.bot} />
          <text x={100} y={ey + 13} textAnchor="middle" fontSize={34} fontWeight={900} fill={pal.accent} fontFamily="var(--font-display), Georgia, serif">{initial}</text>
        </g>,
      );
      break;
    }
    case "comedia":
    case "holiday": {
      art.push(<circle key="spot" cx={100} cy={150} r={88} fill={pal.glow} opacity={0.35} />);
      art.push(<circle key="spot2" cx={100} cy={150} r={60} fill={pal.glow} opacity={0.35} />);
      const colors = [pal.accent, pal.ink, pal.glow, pal.sil];
      if (family === "holiday") {
        art.push(stars(rng, 40, "#ffffff", "snow", 300));
        art.push(<polygon key="tree" points="100,85 142,215 58,215" fill={pal.sil} />);
        art.push(<polygon key="tree2" points="100,70 106,82 94,82" fill={pal.glow} />);
        for (let i = 0; i < 9; i++) art.push(<circle key={"orn" + i} cx={80 + rng() * 40} cy={120 + rng() * 85} r={3} fill={colors[i % 3]} />);
      } else {
        for (let i = 0; i < 34; i++) {
          const x = rng() * 200, y = rng() * 300;
          art.push(<rect key={"cf" + i} x={x} y={y} width={3 + rng() * 4} height={2 + rng() * 2} fill={colors[i % colors.length]} transform={`rotate(${rng() * 180} ${x} ${y})`} opacity={0.85} />);
        }
        art.push(figure(78, 300, 120, pal.sil, "f1", false));
        art.push(figure(122, 300, 132, pal.sil, "f2", false));
      }
      break;
    }
    case "drama":
    case "biografico": {
      art.push(<rect key="light" x={0} y={0} width={200} height={300} fill={`url(#${uid}-glow)`} opacity={0.9} />);
      for (let i = 0; i < 5; i++) art.push(<rect key={"bl" + i} x={-40 + i * 34} y={-20} width={14} height={360} fill={pal.glow} opacity={0.06} transform="rotate(18 100 150)" />);
      const fx = 70 + rng() * 60;
      art.push(
        <path key="profile" fill={pal.sil} opacity={0.92}
          d={`M${fx - 70} 300 C${fx - 70} 240 ${fx - 40} 215 ${fx - 15} 205 C${fx - 30} 190 ${fx - 34} 160 ${fx - 28} 135 C${fx - 22} 105 ${fx + 5} 88 ${fx + 30} 92 C${fx + 52} 96 ${fx + 62} 116 ${fx + 60} 138 L${fx + 70} 156 L${fx + 60} 160 C${fx + 62} 172 ${fx + 58} 182 ${fx + 48} 184 C${fx + 46} 196 ${fx + 42} 204 ${fx + 32} 208 C${fx + 60} 218 ${fx + 90} 240 ${fx + 95} 300 Z`} />,
      );
      break;
    }
    case "terror": {
      const mx = 40 + rng() * 120, my = 60 + rng() * 40;
      art.push(<circle key="mglow" cx={mx} cy={my} r={70} fill={`url(#${uid}-glow)`} />);
      art.push(<circle key="moon" cx={mx} cy={my} r={30} fill={pal.ink} opacity={0.92} />);
      art.push(stars(rng, 18, pal.ink, "st", 140));
      if (genreId === "monstro") {
        art.push(mountains(rng, 300, pal.sil, "hills", 30, 70));
        art.push(<g key="eyes"><ellipse cx={82} cy={185} rx={9} ry={5} fill={pal.glow} /><ellipse cx={118} cy={185} rx={9} ry={5} fill={pal.glow} /><ellipse cx={82} cy={185} rx={3} ry={4.5} fill={pal.sil} /><ellipse cx={118} cy={185} rx={3} ry={4.5} fill={pal.sil} /></g>);
      } else {
        art.push(mountains(rng, 300, pal.sil, "hills", 20, 45));
        art.push(house(130 - rng() * 60, 262, 24, pal.sil, pal.glow, "house"));
        art.push(deadTree(28 + rng() * 14, 270, 80, pal.sil, "t1"));
        art.push(deadTree(170 - rng() * 10, 275, 60, pal.sil, "t2"));
      }
      art.push(<rect key="fog" x={0} y={230} width={200} height={70} fill={`url(#${uid}-fog)`} />);
      if (genreId === "slasher") {
        const drips = Array.from({ length: 9 }, (_, i) => { const x = i * 25 + rng() * 10; const l = 10 + rng() * 32; return `L${x} 0 L${x + 3} ${l} Q${x + 6} ${l + 6} ${x + 9} ${l} L${x + 11} 0`; }).join(" ");
        art.push(<path key="drip" d={`M0 0 ${drips} L200 0 Z`} fill={pal.accent} />);
      }
      if (genreId === "horror") art.push(<g key="candle"><rect x={96} y={220} width={8} height={30} fill={pal.ink} opacity={0.9} /><ellipse cx={100} cy={214} rx={3} ry={7} fill={pal.glow} /><circle cx={100} cy={214} r={20} fill={pal.glow} opacity={0.18} /></g>);
      break;
    }
    case "romance": {
      const sy = 170 + rng() * 20;
      art.push(<circle key="sun" cx={100} cy={sy} r={48} fill={pal.glow} opacity={0.85} />);
      for (let i = 0; i < 12; i++) art.push(<circle key={"bk" + i} cx={rng() * 200} cy={rng() * 200} r={4 + rng() * 10} fill={pal.accent} opacity={0.12 + rng() * 0.15} />);
      art.push(<rect key="sea" x={0} y={sy + 20} width={200} height={140} fill={pal.sil} opacity={0.55} />);
      art.push(figure(90, 300, 128, pal.sil, "a", false));
      art.push(figure(112, 300, 118, pal.sil, "b", false));
      art.push(heart(150, 70, 10, pal.accent, "h1", 0.55));
      art.push(heart(48, 100, 7, pal.accent, "h2", 0.4));
      break;
    }
    case "musical": {
      art.push(<polygon key="spot" points="100,-10 40,300 160,300" fill={pal.glow} opacity={0.16} />);
      art.push(<polygon key="spot2" points="20,-10 0,300 70,300" fill={pal.accent} opacity={0.1} />);
      art.push(<polygon key="spot3" points="180,-10 130,300 200,300" fill={pal.accent} opacity={0.1} />);
      for (let i = 0; i < 9; i++) art.push(<text key={"n" + i} x={20 + rng() * 160} y={40 + rng() * 170} fontSize={12 + rng() * 16} fill={pal.accent} opacity={0.75}>{rng() < 0.5 ? "♪" : "♫"}</text>);
      art.push(<ellipse key="stage" cx={100} cy={292} rx={110} ry={24} fill={pal.sil} />);
      art.push(figure(100, 282, 120, pal.sil, "singer", false));
      break;
    }
    case "ficcao": {
      art.push(stars(rng, 70, pal.ink, "st", 220));
      const px = 50 + rng() * 100, py = 80 + rng() * 40, pr = 34 + rng() * 22;
      art.push(<circle key="pglow" cx={px} cy={py} r={pr * 1.8} fill={`url(#${uid}-glow)`} />);
      art.push(<circle key="planet" cx={px} cy={py} r={pr} fill={pal.bot} stroke={pal.accent} strokeWidth={1.4} />);
      art.push(<ellipse key="ring" cx={px} cy={py} rx={pr * 1.7} ry={pr * 0.35} fill="none" stroke={pal.accent} strokeWidth={2} opacity={0.8} transform={`rotate(-18 ${px} ${py})`} />);
      const g: ReactNode[] = [];
      for (let i = -10; i <= 10; i++) g.push(<line key={"v" + i} x1={100} y1={215} x2={100 + i * 40} y2={300} stroke={pal.accent} strokeWidth={0.6} opacity={0.5} />);
      for (let j = 0; j < 7; j++) { const y = 215 + Math.pow(j / 6, 1.8) * 85; g.push(<line key={"h" + j} x1={0} y1={y} x2={200} y2={y} stroke={pal.accent} strokeWidth={0.6} opacity={0.5} />); }
      art.push(<rect key="ground" x={0} y={215} width={200} height={85} fill={pal.sil} />);
      art.push(<g key="grid">{g}</g>);
      art.push(figure(100, 262, 60, pal.sil, "astro", false));
      break;
    }
    case "fantasia": {
      art.push(stars(rng, 40, pal.ink, "st", 170));
      const mx = 140 - rng() * 80;
      art.push(<circle key="mglow" cx={mx} cy={70} r={60} fill={`url(#${uid}-glow)`} />);
      art.push(<circle key="moon" cx={mx} cy={70} r={22} fill={pal.accent} opacity={0.95} />);
      art.push(mountains(rng, 250, pal.sil, "m1", 60, 120, 0.55));
      art.push(castle(100 + (rng() - 0.5) * 40, 240, 22, pal.sil, pal.glow, "castle"));
      art.push(mountains(rng, 300, pal.sil, "m2", 20, 60));
      for (let i = 0; i < 16; i++) art.push(<circle key={"sp" + i} cx={rng() * 200} cy={150 + rng() * 140} r={0.8 + rng()} fill={pal.glow} opacity={0.8} />);
      break;
    }
    case "aventura": {
      art.push(<circle key="sun" cx={60 + rng() * 80} cy={95} r={30} fill={pal.accent} opacity={0.85} />);
      art.push(mountains(rng, 230, pal.sil, "m1", 70, 140, 0.45));
      art.push(mountains(rng, 300, pal.sil, "m2", 30, 80));
      art.push(<path key="trail" d={`M30 290 C 70 250, 40 220, 100 205 S 150 170, 165 150`} stroke={pal.accent} strokeWidth={2} strokeDasharray="4 4" fill="none" />);
      art.push(<text key="x" x={161} y={153} fontSize={14} fontWeight={900} fill={pal.accent}>✕</text>);
      art.push(figure(60, 296, 90, pal.sil, "exp"));
      break;
    }
    case "noir": {
      for (let i = 0; i < 9; i++) art.push(<rect key={"bl" + i} x={0} y={30 + i * 18} width={200} height={8} fill={pal.glow} opacity={0.07} transform="skewY(-12)" />);
      art.push(skyline(rng, 300, pal.sil, pal.accent, "city", 110));
      for (let i = 0; i < 60; i++) { const x = rng() * 220 - 10, y = rng() * 300; art.push(<line key={"rn" + i} x1={x} y1={y} x2={x - 4} y2={y + 14} stroke={pal.ink} strokeWidth={0.5} opacity={0.25} />); }
      const fx = 70 + rng() * 60;
      art.push(<g key="hat">{figure(fx, 300, 170, pal.sil, "det")}<rect x={fx - 22} y={300 - 170 * 0.97} width={44} height={4} rx={2} fill={pal.sil} /><rect x={fx - 13} y={300 - 170 * 1.06} width={26} height={16} rx={3} fill={pal.sil} /></g>);
      art.push(<rect key="redline" x={0} y={208} width={200} height={3} fill={pal.accent} opacity={0.85} />);
      break;
    }
    case "western": {
      art.push(<circle key="sun" cx={100} cy={170} r={62} fill={pal.accent} opacity={0.9} />);
      art.push(<g key="mesa" fill={pal.sil} opacity={0.6}><polygon points="-10,230 20,180 70,180 90,230" /><polygon points="120,230 140,190 190,190 215,230" /></g>);
      art.push(<rect key="ground" x={0} y={228} width={200} height={72} fill={pal.sil} />);
      art.push(cactus(35, 240, 60, pal.sil, "c1"));
      art.push(cactus(168, 236, 46, pal.sil, "c2"));
      art.push(<g key="cowboy">{figure(100, 232, 110, pal.sil, "cb")}<ellipse cx={100} cy={232 - 110 * 0.96} rx={18} ry={3.5} fill={pal.sil} /><rect x={91} y={232 - 110 * 1.07} width={18} height={11} rx={4} fill={pal.sil} /></g>);
      break;
    }
    case "animacao": {
      art.push(<g key="clouds" fill="#ffffff" opacity={0.85}><ellipse cx={45} cy={60} rx={26} ry={11} /><ellipse cx={60} cy={53} rx={16} ry={11} /><ellipse cx={158} cy={92} rx={22} ry={9} /><ellipse cx={170} cy={86} rx={13} ry={9} /></g>);
      art.push(<ellipse key="hill1" cx={40} cy={300} rx={120} ry={70} fill={pal.sil} opacity={0.75} />);
      art.push(<ellipse key="hill2" cx={170} cy={310} rx={110} ry={80} fill={pal.sil} />);
      const cx = 100, cy = 205;
      art.push(
        <g key="char">
          <ellipse cx={cx} cy={cy + 6} rx={38} ry={44} fill={pal.accent} />
          <ellipse cx={cx - 13} cy={cy - 8} rx={11} ry={13} fill="#ffffff" />
          <ellipse cx={cx + 13} cy={cy - 8} rx={11} ry={13} fill="#ffffff" />
          <circle cx={cx - 11} cy={cy - 5} r={5} fill="#1b1b2f" />
          <circle cx={cx + 15} cy={cy - 5} r={5} fill="#1b1b2f" />
          <circle cx={cx - 9} cy={cy - 7} r={1.6} fill="#ffffff" />
          <circle cx={cx + 17} cy={cy - 7} r={1.6} fill="#ffffff" />
          <path d={`M${cx - 12} ${cy + 16} Q${cx} ${cy + 28} ${cx + 12} ${cy + 16}`} stroke="#1b1b2f" strokeWidth={3} fill="none" strokeLinecap="round" />
        </g>,
      );
      for (let i = 0; i < 10; i++) art.push(<text key={"sp" + i} x={rng() * 190} y={110 + rng() * 80} fontSize={8 + rng() * 6} fill={pal.glow}>✦</text>);
      break;
    }
  }
  return art;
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
function fitTitle(title: string, upper: boolean) {
  const widthFactor = upper ? 0.72 : 0.55;
  for (let fs = 34; fs >= 13; fs -= 1) {
    const maxChars = Math.max(4, Math.floor(184 / (fs * widthFactor)));
    const lines = wrap(title, maxChars);
    if (lines.length <= 3 && lines.every((l) => l.length <= maxChars)) return { fs, lines };
  }
  return { fs: 13, lines: wrap(title, 22).slice(0, 4) };
}

const TITLE_STYLE: Record<string, "serif" | "block" | "wide"> = {
  acao: "block", super: "block", comedia: "block", holiday: "serif", drama: "serif", biografico: "serif",
  terror: "wide", romance: "serif", musical: "serif", ficcao: "wide", fantasia: "serif", aventura: "block",
  noir: "wide", western: "block", animacao: "block",
};

/* ------------------------------ pôster ------------------------------ */

export function PosterArt({ info, detail = "full" }: { info: PosterInfo; detail?: "full" | "title" | "art" }) {
  const rawId = useId();
  const uid = "pa" + rawId.replace(/[^a-zA-Z0-9]/g, "");
  const genreId = info.genreId || "drama";
  const family = FAMILY[genreId] || "drama";
  const seed = hashOf(info);
  const rng = seededRand(seed);
  const pals = PALETTES[family] || PALETTES.drama;
  const pal = pals[Math.floor(rng() * pals.length)];
  const title = (info.title || "Sem título").trim();
  const initial = (title.replace(/[^A-Za-zÀ-ÿ0-9]/g, "")[0] || "S").toUpperCase();
  const art = illustration(family, genreId, rng, pal, uid, initial);
  const style = TITLE_STYLE[family] || "serif";
  const upper = style !== "serif";
  // 0 = título embaixo, 1 = título no alto. Gêneros com silhuetas grandes embaixo
  // (comédia, animação, musical) sempre colocam o título no alto, para ficar legível.
  const layout = ["comedia", "animacao", "musical"].includes(family) ? 1 : Math.floor(rng() * 2);
  const tags = TAGLINES[genreId] || TAGLINES[family] || TAGLINES.drama;
  const tagline = tags[Math.floor(rng() * tags.length)];
  const { fs, lines } = fitTitle(upper ? title.toUpperCase() : title, upper);
  const lineH = fs * (upper ? 0.98 : 1.04);
  const blockH = lines.length * lineH;
  const titleTop = layout === 0 ? 236 - blockH : 34;
  const titleFont = style === "serif" ? "var(--font-display), Georgia, 'Times New Roman', serif" : "var(--font-ui), 'Arial Black', Impact, sans-serif";
  const cast = (info.cast || [])
    .map((n) => String(n || "").replace(/\s*\([^)]*\)\s*/g, " ").trim())
    .filter((n) => n && n !== "—")
    .slice(0, 3);
  const castLine = cast.map((n) => n.toUpperCase()).join("   ");
  const castFit = castLine.length * 6.4 * 0.62 + castLine.length * 1.6 > 184;
  const billing = [
    info.studio ? `${info.studio.toUpperCase()} APRESENTA` : "",
    ...cast.map((c) => c.toUpperCase()),
    info.director ? `DIREÇÃO ${info.director.toUpperCase()}` : "",
  ].filter(Boolean).join(" · ");
  const darkInk = parseInt(pal.ink.slice(1, 3), 16) < 128;
  const showText = detail !== "art";
  const full = detail === "full";
  return (
    <svg className="poster-art" viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label={title}>
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={pal.top} />
          <stop offset="1" stopColor={pal.bot} />
        </linearGradient>
        <radialGradient id={`${uid}-glow`}>
          <stop offset="0" stopColor={pal.glow} stopOpacity="0.75" />
          <stop offset="1" stopColor={pal.glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-fog`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={pal.ink} stopOpacity="0" />
          <stop offset="1" stopColor={pal.ink} stopOpacity="0.22" />
        </linearGradient>
        <linearGradient id={`${uid}-shade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity={layout === 1 ? 0.55 : 0} />
          <stop offset="0.35" stopColor="#000" stopOpacity="0" />
          <stop offset="0.6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity={layout === 0 ? 0.75 : 0.45} />
        </linearGradient>
        <filter id={`${uid}-grain`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed % 97} />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer><feFuncA type="table" tableValues="0 0.07" /></feComponentTransfer>
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
      </defs>
      <rect width="200" height="300" fill={`url(#${uid}-bg)`} />
      {art}
      <rect width="200" height="300" fill={`url(#${uid}-shade)`} />
      {full && <rect width="200" height="300" filter={`url(#${uid}-grain)`} fill="#fff" />}
      {showText && (
        <g>
          {full && cast.length > 0 && (
            <text x="100" y={layout === 0 ? 20 : 24} textAnchor="middle" fontSize="6.4" letterSpacing={castFit ? 0 : 1.6} fontWeight="800" fill={pal.ink} opacity="0.9" fontFamily="var(--font-ui), Arial, sans-serif"
              {...(castFit ? { textLength: 176, lengthAdjust: "spacingAndGlyphs" } : {})}>
              {castLine}
            </text>
          )}
          <g fontFamily={titleFont} fontWeight={style === "serif" ? 800 : 900} fill={pal.ink} textAnchor="middle" letterSpacing={style === "wide" ? fs * 0.12 : style === "block" ? -0.3 : -0.4}>
            {lines.map((l, i) => (
              <text key={i} x="100" y={titleTop + (i + 0.82) * lineH} fontSize={fs} style={{ paintOrder: "stroke" }} stroke={darkInk ? "rgba(255,255,255,.55)" : "rgba(0,0,0,.35)"} strokeWidth={fs * 0.07}>{l}</text>
            ))}
          </g>
          {full && (
            <text x="100" y={layout === 0 ? titleTop - 8 : titleTop + blockH + 12} textAnchor="middle" fontSize="7" fontStyle="italic" fill={pal.ink} opacity="0.85" fontFamily="var(--font-display), Georgia, serif">{tagline}</text>
          )}
          {full && (
            <g fontFamily="var(--font-ui), Arial Narrow, Arial, sans-serif" fill={pal.ink} textAnchor="middle">
              {info.director && <text x="100" y={layout === 0 ? 252 : 258} fontSize="5.2" letterSpacing="1.2" opacity="0.8">{`UM FILME DE ${info.director.toUpperCase()}`}</text>}
              {billing && <text x="100" y={layout === 0 ? 262 : 268} fontSize="3.4" letterSpacing="0.3" opacity="0.45" {...(billing.length > 70 ? { textLength: 176, lengthAdjust: "spacingAndGlyphs" } : {})}>{billing.slice(0, 140)}</text>}
              <text x="100" y={layout === 0 ? 280 : 276} fontSize="7.4" fontWeight="900" letterSpacing="2.2" fill={pal.accent}>{(info.dateLabel || (info.year ? String(info.year) : "EM BREVE")).toUpperCase()}</text>
            </g>
          )}
          {full && info.rating && (
            <g>
              <rect x="8" y="284" width="20" height="10" rx="1.5" fill="none" stroke={pal.ink} strokeWidth="0.8" opacity="0.8" />
              <text x="18" y="291.6" textAnchor="middle" fontSize="5.6" fontWeight="900" fill={pal.ink} opacity="0.85" fontFamily="var(--font-ui), Arial, sans-serif">{info.rating}</text>
            </g>
          )}
          {full && info.studio && (
            <text x="192" y="291.6" textAnchor="end" fontSize="5.4" fontWeight="900" letterSpacing="0.8" fill={pal.ink} opacity="0.75" fontFamily="var(--font-display), Georgia, serif">{info.studio}</text>
          )}
        </g>
      )}
    </svg>
  );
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
