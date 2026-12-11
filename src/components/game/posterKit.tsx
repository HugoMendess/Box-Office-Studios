import type { ReactNode } from "react";

/* ------------------------------------------------------------------ */
/* Kit do pôster: tipografia por gênero, motivos tirados do título e   */
/* composições alternativas (símbolo central, dupla exposição).        */
/* ------------------------------------------------------------------ */

type Rng = () => number;

export type TitleFx = "metal" | "chrome" | "gold" | "blood" | "neon" | "comic" | "bubble" | "script" | "ink" | "type" | "wood";

export type TitleType = {
  /** Família CSS (fontes embutidas em styles.css). */
  font: string;
  weight: number;
  upper: boolean;
  italic?: boolean;
  /** Largura média de um caractere em relação ao tamanho da fonte. */
  wf: number;
  /** Espaçamento entre letras (em, proporcional ao tamanho). */
  ls: number;
  /** Esticamento vertical. */
  sy: number;
  fx: TitleFx;
  maxFs: number;
  /** Rotação do bloco de título em graus. */
  rot?: number;
};

const F = {
  bebas: "'PF Bebas', 'Arial Narrow', Impact, sans-serif",
  anton: "'PF Anton', Impact, 'Arial Black', sans-serif",
  creep: "'PF Creep', Impact, fantasy",
  bangers: "'PF Bangers', Impact, 'Comic Sans MS', sans-serif",
  orbitron: "'PF Orbitron', 'Arial Black', sans-serif",
  cinzel: "'PF Cinzel', 'Trajan Pro', Georgia, serif",
  vibes: "'PF Vibes', 'Brush Script MT', cursive",
  rye: "'PF Rye', Georgia, serif",
  monoton: "'PF Monoton', 'Arial Black', sans-serif",
  elite: "'PF Elite', 'Courier New', monospace",
  fredoka: "'PF Fredoka', 'Arial Rounded MT Bold', sans-serif",
  playfair: "'PF Playfair', Georgia, serif",
  abril: "'PF Abril', Georgia, serif",
  cinzelPro: "'PF Cinzel Pro', 'Trajan Pro', Georgia, serif",
  cormorant: "'PF Cormorant', Garamond, Georgia, serif",
  oswald: "'PF Oswald', 'Arial Narrow', Impact, sans-serif",
};

/** Fontes dos créditos (elenco, frase, billing block). */
export const CREDIT_FONTS = {
  names: "'PF Oswald', 'Arial Narrow', Arial, sans-serif",
  billing: "'PF Barlow', 'Arial Narrow', Arial, sans-serif",
  serif: "'PF Cormorant', Garamond, Georgia, serif",
  epic: "'PF Cinzel Pro', 'Trajan Pro', Georgia, serif",
};

const t = (font: string, weight: number, upper: boolean, wf: number, ls: number, sy: number, fx: TitleFx, maxFs: number, extra: Partial<TitleType> = {}): TitleType =>
  ({ font, weight, upper, wf, ls, sy, fx, maxFs, ...extra });

const TYPE_BY_GENRE: Record<string, TitleType[]> = {
  acao: [t(F.bebas, 400, true, 0.42, 0.5, 1, "metal", 40), t(F.anton, 400, true, 0.52, 0.02, 1.12, "metal", 44), t(F.oswald, 700, true, 0.5, 0.1, 1.1, "metal", 44), t(F.bebas, 400, true, 0.42, 0.06, 1.05, "chrome", 52)],
  super: [t(F.cinzelPro, 700, true, 0.76, 0.42, 1, "chrome", 28), t(F.oswald, 700, true, 0.5, 0.55, 1, "chrome", 34), t(F.anton, 400, true, 0.52, 0.03, 1.15, "metal", 46), t(F.oswald, 700, true, 0.5, 0.08, 1.12, "chrome", 46), t(F.orbitron, 700, true, 0.86, 0.04, 1.08, "chrome", 34)],
  ficcao: [t(F.oswald, 700, true, 0.5, 0.6, 1, "chrome", 30), t(F.orbitron, 700, true, 0.86, 0.08, 1, "chrome", 32), t(F.orbitron, 700, true, 0.86, 0.1, 1, "neon", 30), t(F.bebas, 400, true, 0.42, 0.2, 1, "neon", 46)],
  fantasia: [t(F.cinzelPro, 700, true, 0.76, 0.3, 1, "gold", 28), t(F.cinzelPro, 900, true, 0.78, 0.05, 1.04, "gold", 34), t(F.cinzel, 700, true, 0.8, 0.02, 1.05, "gold", 32), t(F.cinzelPro, 700, true, 0.76, 0.08, 1, "metal", 32)],
  aventura: [t(F.cinzelPro, 900, true, 0.78, 0.04, 1.05, "gold", 34), t(F.anton, 400, true, 0.52, 0.04, 1.1, "gold", 42)],
  terror: [t(F.bebas, 400, true, 0.42, 0.7, 1, "ink", 34), t(F.creep, 400, true, 0.62, 0.02, 1.08, "blood", 40), t(F.elite, 400, true, 0.68, 0.14, 1, "type", 26), t(F.bebas, 400, true, 0.42, 0.24, 1, "blood", 44)],
  horror: [t(F.creep, 400, true, 0.62, 0.02, 1.08, "blood", 40), t(F.cinzel, 700, true, 0.8, 0.08, 1, "ink", 28), t(F.elite, 400, true, 0.68, 0.12, 1, "type", 26)],
  slasher: [t(F.creep, 400, true, 0.62, 0.02, 1.1, "blood", 42), t(F.bebas, 400, true, 0.42, 0.1, 1.08, "blood", 50)],
  monstro: [t(F.anton, 400, true, 0.52, 0.04, 1.18, "metal", 46), t(F.creep, 400, true, 0.62, 0.02, 1.08, "blood", 40)],
  thriller: [t(F.cinzelPro, 700, true, 0.76, 0.4, 1, "chrome", 24), t(F.oswald, 700, true, 0.5, 0.16, 1.04, "ink", 42), t(F.bebas, 400, true, 0.42, 0.22, 1, "ink", 46), t(F.anton, 400, true, 0.52, 0.06, 1.05, "chrome", 40), t(F.elite, 400, true, 0.68, 0.1, 1, "type", 26)],
  suspense: [t(F.bebas, 400, true, 0.42, 0.2, 1, "ink", 46), t(F.elite, 400, false, 0.58, 0.02, 1, "type", 30), t(F.playfair, 700, true, 0.72, 0.08, 1, "ink", 28)],
  crime: [t(F.elite, 400, true, 0.68, 0.08, 1, "type", 28), t(F.abril, 400, false, 0.56, 0, 1, "ink", 36), t(F.bebas, 400, true, 0.42, 0.14, 1.05, "gold", 48)],
  drama: [t(F.cinzelPro, 700, true, 0.76, 0.36, 1, "ink", 24), t(F.cormorant, 600, false, 0.5, 0, 1, "ink", 40), t(F.cinzelPro, 700, true, 0.76, 0.1, 1, "ink", 28), t(F.playfair, 700, false, 0.54, -0.01, 1, "ink", 34, { italic: true }), t(F.abril, 400, false, 0.56, 0, 1, "ink", 36), t(F.playfair, 700, true, 0.72, 0.1, 1, "ink", 26)],
  biografico: [t(F.cinzelPro, 700, true, 0.76, 0.1, 1, "gold", 28), t(F.playfair, 700, true, 0.72, 0.08, 1, "gold", 28), t(F.abril, 400, false, 0.56, 0, 1, "ink", 36), t(F.playfair, 700, false, 0.54, 0, 1, "ink", 34, { italic: true })],
  documentario: [t(F.bebas, 400, true, 0.42, 0.16, 1, "ink", 46), t(F.playfair, 700, false, 0.54, 0, 1, "ink", 34)],
  romance: [t(F.vibes, 400, false, 0.4, 0, 1, "script", 50), t(F.cormorant, 600, false, 0.5, 0, 1, "ink", 40), t(F.playfair, 700, false, 0.54, 0, 1, "ink", 34, { italic: true })],
  musical: [t(F.monoton, 400, true, 0.96, 0.02, 1, "neon", 30), t(F.vibes, 400, false, 0.4, 0, 1, "neon", 48), t(F.abril, 400, false, 0.56, 0, 1, "gold", 36)],
  comedia: [t(F.bangers, 400, true, 0.54, 0.03, 1.05, "comic", 42, { rot: -4 }), t(F.fredoka, 700, true, 0.66, 0, 1, "bubble", 34, { rot: -3 })],
  holiday: [t(F.fredoka, 700, true, 0.66, 0, 1, "bubble", 34, { rot: -3 }), t(F.vibes, 400, false, 0.4, 0, 1, "script", 48)],
  animacao: [t(F.fredoka, 700, true, 0.66, 0, 1, "bubble", 36, { rot: -3 }), t(F.bangers, 400, true, 0.54, 0.03, 1.05, "comic", 42, { rot: -4 })],
  western: [t(F.rye, 400, true, 0.8, 0.02, 1.05, "wood", 30), t(F.rye, 400, true, 0.8, 0.02, 1, "gold", 30)],
  noir: [t(F.elite, 400, true, 0.68, 0.08, 1, "type", 28), t(F.bebas, 400, true, 0.42, 0.2, 1, "ink", 46)],
};

/** Escolhe a tipografia pelo gênero e ajusta pelo clima do título. */
export function pickTitleType(genreId: string, family: string, rng: Rng, title: string): TitleType {
  const opts = TYPE_BY_GENRE[genreId] || TYPE_BY_GENRE[family] || TYPE_BY_GENRE.drama;
  let tt = opts[Math.floor(rng() * opts.length)];
  const n = norm(title);
  // Títulos muito longos ficam ilegíveis em fontes ornamentais largas.
  if (title.length > 26 && (tt.wf > 0.8 || tt.fx === "script")) tt = opts.find((o) => o.wf <= 0.7 && o.fx !== "script") || t(F.bebas, 400, true, 0.42, 0.1, 1, tt.fx === "script" ? "ink" : tt.fx, 44);
  // Clima do título: sangue/morte puxam o vermelho; ouro/coroa puxam o dourado.
  if (/sangue|morte|mortal|massacre|vinganca/.test(n) && ["ink", "type", "metal"].includes(tt.fx) && family !== "comedia") tt = { ...tt, fx: "blood" };
  else if (/ouro|dourad|coroa|rei\b|rainha|trono|tesouro/.test(n) && ["ink", "metal"].includes(tt.fx)) tt = { ...tt, fx: "gold" };
  else if (/gelo|neve|inverno|frio|artico/.test(n) && tt.fx === "metal") tt = { ...tt, fx: "chrome" };
  return tt;
}

export function norm(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/* ------------------------------ motivos ------------------------------ */

export type Motif = "moon" | "sun" | "fire" | "ice" | "sea" | "crown" | "skull" | "heart" | "star" | "eye" | "key" | "clock" | "house" | "sword" | "city" | "mountain" | "flower" | "planet" | "target" | "mask";

const MOTIF_WORDS: [Motif, RegExp][] = [
  ["moon", /\blua\b|lunar|eclipse|meia-noite|noturn|\bnoite\b|lobo/],
  ["fire", /fogo|chama|incend|brasa|inferno|fenix|cinza|magma|explos|detonador|nitro|faisca/],
  ["ice", /gelo|neve|inverno|frio|artico|polo\b|dezembro/],
  ["sea", /\bmar\b|mares|\bmare\b|oceano|praia|\bilha\b|lago|\brio\b|baia|profundeza|abismo|naufr|navio|piratas?|baleia|positano|capri|porto/],
  ["crown", /coroa|\brei\b|\breis\b|rainha|reino|trono|princesa|imperio|herdeiro|dama/],
  ["skull", /morte|morto|mortal|caveira|cranio|massacre|sai vivo|sai daqui|morrer|ultimo grito/],
  ["heart", /amor|coracao|beijo|apaixon|casamento|noiv|paixao|sogra|para sempre|com voce/],
  ["sun", /\bsol\b|solstic|verao|aurora|amanhecer|deserto|el dorado|templo|faraó|farao|santa fe/],
  ["star", /estrela|cometa|estelar|astro|\bshow\b|diva|broadway|palco|ribalta|campe|idolo|lenda/],
  ["planet", /planeta|orbita|marte|netuno|tita\b|galaxia|andromeda|kepler|colonia|europa|lunar 9/],
  ["eye", /olho|testemunha|vigia|sentinela|espia|camera|janela|vizinh|sinal|visitante|olhando/],
  ["key", /chave|porta|segredo|cofre|trancad|codigo|senha|misterio|diario|caso\b|dossie|arquivo/],
  ["clock", /\bhora|horas|tempo|minuto|contagem|relogio|dia zero|72|ultimo trem|sexta/],
  ["house", /\bcasa\b|\blar\b|hospedaria|hotel|quarto|porao|sotao|mansao|convento|capela|sanatorio|farol|inquilino|parede|corredor/],
  ["sword", /espada|lamina|faca|guerreir|cavaleiro|duelo|samurai|gladiad|pistoleiro|bala|xerife/],
  ["target", /alvo|atirador|missao|operacao|resgate|agente|extracao|comando|protocolo|mercenario|cerco|ataque/],
  ["city", /cidade|\bruas?\b|nova york|chicago|bairro|vegas|metropole|berlim|istambul|hong kong|paris|lisboa|roma/],
  ["mountain", /montanha|\bmonte\b|pico|everest|vale\b|expedic|trilha/],
  ["flower", /rosa\b|\bflor|jardim|primavera|cerejas|orquidea/],
  ["mask", /mascara|mascarado|palhaco|baile|cabare|teatro|carnaval/],
];

/** Motivo sugerido pelas palavras do título (ou nenhum). */
export function titleMotif(title: string): Motif | null {
  const n = norm(title);
  for (const [m, re] of MOTIF_WORDS) if (re.test(n)) return m;
  return null;
}

/** Símbolo padrão do gênero, para pôsteres minimalistas sem palavra-chave. */
export const GENRE_MOTIF: Record<string, Motif> = {
  acao: "target", super: "star", ficcao: "planet", fantasia: "crown", aventura: "mountain",
  terror: "house", horror: "eye", slasher: "mask", monstro: "eye", thriller: "target", suspense: "key",
  crime: "city", drama: "flower", biografico: "star", documentario: "eye", romance: "heart", musical: "star",
  western: "sun", noir: "city",
};

/**
 * Desenha um motivo centrado em (cx, cy); `s` = 1 ocupa ~100 unidades.
 * `fill` é a cor principal, `hi` o realce e `hole` a cor dos vazados.
 */
export function motifArt(m: Motif, cx: number, cy: number, s: number, fill: string, hi: string, hole: string, rng: Rng, k: string): ReactNode {
  const tf = `translate(${cx} ${cy}) scale(${s})`;
  switch (m) {
    case "moon":
      return <g key={k} transform={tf}><circle r={62} fill={hi} opacity={0.12} /><path d="M10 -49 A50 50 0 1 0 10 49 A60 60 0 0 1 10 -49Z" fill={fill} /><circle cx={-22} cy={-12} r={6} fill={hole} opacity={0.18} /><circle cx={-30} cy={14} r={4} fill={hole} opacity={0.15} /></g>;
    case "sun":
      return <g key={k} transform={tf}>{Array.from({ length: 16 }, (_, i) => <polygon key={i} points="-4,-38 4,-38 0,-62" fill={fill} opacity={0.85} transform={`rotate(${i * 22.5})`} />)}<circle r={32} fill={fill} /><circle r={24} fill={hi} opacity={0.55} /></g>;
    case "fire":
      return <g key={k} transform={tf}><path d="M0 50 C-30 50 -40 22 -28 -4 C-22 10 -14 14 -12 4 C-16 -18 -4 -36 8 -52 C8 -30 32 -20 34 8 C36 32 24 50 0 50Z" fill={fill} /><path d="M0 50 C-30 50 -40 22 -28 -4 C-22 10 -14 14 -12 4 C-16 -18 -4 -36 8 -52 C8 -30 32 -20 34 8 C36 32 24 50 0 50Z" fill={hi} transform="translate(0 22) scale(0.55)" /></g>;
    case "ice":
      return <g key={k} transform={tf} stroke={fill} strokeWidth={5} strokeLinecap="round" fill="none">{Array.from({ length: 6 }, (_, i) => <g key={i} transform={`rotate(${i * 60})`}><line x1={0} y1={0} x2={0} y2={-50} /><polyline points="-12,-38 0,-28 12,-38" /><polyline points="-9,-52 0,-44 9,-52" /></g>)}<circle r={8} fill={hi} stroke="none" /></g>;
    case "sea":
      return <g key={k} transform={tf} fill="none" strokeLinecap="round">{[0, 1, 2, 3].map((i) => <path key={i} d={`M-60 ${i * 16 - 18} q15 -14 30 0 t30 0 t30 0 t30 0`} stroke={i % 2 ? hi : fill} strokeWidth={6 - i} opacity={1 - i * 0.18} />)}<circle cx={0} cy={-42} r={16} fill={hi} opacity={0.8} /></g>;
    case "crown":
      return <g key={k} transform={tf}><path d="M-44 18 L-50 -26 L-22 -2 L0 -40 L22 -2 L50 -26 L44 18 Z" fill={fill} /><rect x={-46} y={18} width={92} height={14} rx={2} fill={fill} /><rect x={-46} y={22} width={92} height={3} fill={hole} opacity={0.35} />{[-50, 0, 50].map((x, i) => <circle key={i} cx={x} cy={i === 1 ? -40 : -26} r={6} fill={hi} />)}<circle cx={0} cy={6} r={7} fill={hi} /></g>;
    case "skull":
      return <g key={k} transform={tf}><circle cx={0} cy={-12} r={38} fill={fill} /><rect x={-22} y={10} width={44} height={28} rx={6} fill={fill} /><ellipse cx={-14} cy={-10} rx={11} ry={13} fill={hole} /><ellipse cx={14} cy={-10} rx={11} ry={13} fill={hole} /><polygon points="0,4 -6,16 6,16" fill={hole} />{[-12, -4, 4, 12].map((x) => <rect key={x} x={x - 1.2} y={26} width={2.4} height={12} fill={hole} />)}<circle cx={-12} cy={-12} r={3} fill={hi} opacity={0.9} /><circle cx={16} cy={-12} r={3} fill={hi} opacity={0.9} /></g>;
    case "heart":
      return <g key={k} transform={tf}><path d="M0 44 C-58 6 -46 -46 0 -20 C46 -46 58 6 0 44Z" fill={fill} /><path d="M-22 -22 C-34 -18 -36 -4 -30 4" stroke={hi} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.7} /></g>;
    case "star":
      return <g key={k} transform={tf}><circle r={64} fill={hi} opacity={0.12} /><polygon points="0,-56 13,-18 53,-17 21,7 33,46 0,23 -33,46 -21,7 -53,-17 -13,-18" fill={fill} /><polygon points="0,-36 8,-12 0,8 -8,-12" fill={hi} opacity={0.6} /></g>;
    case "planet":
      return <g key={k} transform={tf}><circle r={40} fill={fill} /><path d="M-40 0 A40 40 0 0 0 40 0 A40 18 0 0 1 -40 0Z" fill={hole} opacity={0.35} /><ellipse rx={70} ry={14} fill="none" stroke={hi} strokeWidth={4} transform="rotate(-16)" /><path d="M-38 -10 A40 40 0 0 1 38 -10" stroke={fill} strokeWidth={4} fill="none" transform="rotate(-16)" /></g>;
    case "eye":
      return <g key={k} transform={tf}><path d="M-58 0 Q0 -44 58 0 Q0 44 -58 0Z" fill={fill} /><circle r={22} fill={hi} /><circle r={10} fill={hole} /><circle cx={-6} cy={-7} r={4} fill="#ffffff" opacity={0.85} />{Array.from({ length: 7 }, (_, i) => <line key={i} x1={(i - 3) * 14} y1={-30 + Math.abs(i - 3) * 4} x2={(i - 3) * 18} y2={-44 + Math.abs(i - 3) * 6} stroke={fill} strokeWidth={3} strokeLinecap="round" />)}</g>;
    case "key":
      return <g key={k} transform={`${tf} rotate(-30)`}><circle cx={-34} cy={0} r={18} fill="none" stroke={fill} strokeWidth={9} /><rect x={-17} y={-4.5} width={70} height={9} fill={fill} /><rect x={36} y={4} width={7} height={16} fill={fill} /><rect x={22} y={4} width={7} height={11} fill={fill} /><circle cx={-34} cy={0} r={6} fill={hi} /></g>;
    case "clock":
      return <g key={k} transform={tf}><circle r={46} fill={hole} opacity={0.4} /><circle r={46} fill="none" stroke={fill} strokeWidth={6} />{Array.from({ length: 12 }, (_, i) => <rect key={i} x={-1.5} y={-42} width={3} height={i % 3 ? 6 : 11} fill={fill} transform={`rotate(${i * 30})`} />)}<line x1={0} y1={0} x2={0} y2={-34} stroke={hi} strokeWidth={4} strokeLinecap="round" transform="rotate(-8)" /><line x1={0} y1={0} x2={0} y2={-22} stroke={fill} strokeWidth={5} strokeLinecap="round" transform="rotate(118)" /><circle r={5} fill={hi} /></g>;
    case "house":
      return <g key={k} transform={tf}><path d="M-46 46 L-46 -2 L-54 -2 L-14 -38 L-14 -56 L-4 -56 L-4 -46 L6 -54 L54 -2 L46 -2 L46 46 Z" fill={fill} /><rect x={-30} y={4} width={14} height={18} fill={hi} /><rect x={14} y={4} width={14} height={18} fill={hi} opacity={0.55} /><rect x={-8} y={22} width={16} height={24} fill={hole} /><polygon points="0,-30 -9,-18 9,-18" fill={hi} opacity={0.85} /></g>;
    case "sword":
      return <g key={k} transform={`${tf} rotate(${rng() < 0.5 ? 0 : 12})`}><polygon points="0,-62 7,-50 7,30 -7,30 -7,-50" fill={fill} /><line x1={0} y1={-50} x2={0} y2={28} stroke={hi} strokeWidth={1.6} opacity={0.8} /><rect x={-26} y={30} width={52} height={7} rx={3} fill={fill} /><rect x={-4} y={37} width={8} height={20} fill={fill} /><circle cx={0} cy={61} r={6} fill={hi} /></g>;
    case "target":
      return <g key={k} transform={tf} fill="none" stroke={fill}><circle r={46} strokeWidth={4} /><circle r={30} strokeWidth={2.5} opacity={0.8} /><circle r={6} fill={hi} stroke="none" /><line x1={-62} y1={0} x2={-14} y2={0} strokeWidth={3} /><line x1={14} y1={0} x2={62} y2={0} strokeWidth={3} /><line x1={0} y1={-62} x2={0} y2={-14} strokeWidth={3} /><line x1={0} y1={14} x2={0} y2={62} strokeWidth={3} /></g>;
    case "city": {
      const rects: ReactNode[] = [];
      let x = -60;
      while (x < 58) {
        const w = 9 + rng() * 12, h = 24 + rng() * 62;
        rects.push(<rect key={"b" + x} x={x} y={40 - h} width={w} height={h} fill={fill} />);
        for (let wy = 46 - h; wy < 36; wy += 7) if (rng() < 0.35) rects.push(<rect key={"w" + x + wy} x={x + 2 + rng() * (w - 5)} y={wy} width={2} height={3} fill={hi} />);
        x += w + 1;
      }
      return <g key={k} transform={tf}><circle cx={0} cy={-20} r={44} fill={hi} opacity={0.25} />{rects}</g>;
    }
    case "mountain":
      return <g key={k} transform={tf}><circle cx={18} cy={-30} r={14} fill={hi} opacity={0.8} /><polygon points="-62,44 -18,-44 26,44" fill={fill} /><polygon points="-6,44 30,-18 66,44" fill={fill} opacity={0.8} /><polygon points="-18,-44 -28,-24 -20,-28 -12,-22 -8,-24" fill={hi} /></g>;
    case "flower":
      return <g key={k} transform={tf}><path d="M0 18 C4 40 -4 52 2 62" stroke={fill} strokeWidth={4} fill="none" /><path d="M2 42 C16 34 24 38 28 44 C18 50 8 48 2 42Z" fill={fill} />{Array.from({ length: 6 }, (_, i) => <ellipse key={i} cx={0} cy={-20} rx={12} ry={22} fill={fill} transform={`rotate(${i * 60})`} opacity={0.92} />)}<circle r={11} fill={hi} /></g>;
    case "mask":
      return <g key={k} transform={tf}><path d="M-50 -14 C-40 -30 -14 -26 0 -14 C14 -26 40 -30 50 -14 C48 10 26 24 0 10 C-26 24 -48 10 -50 -14Z" fill={fill} /><ellipse cx={-20} cy={-8} rx={11} ry={7} fill={hole} /><ellipse cx={20} cy={-8} rx={11} ry={7} fill={hole} /><path d="M50 -14 C60 -20 66 -32 62 -46" stroke={hi} strokeWidth={3} fill="none" /></g>;
  }
}

/** Perfil de cabeça (de lado, olhando para a direita) para a dupla exposição. */
export const HEAD_PROFILE = "M52 300 L54 252 C34 238 26 206 38 180 C22 150 30 96 66 70 C98 46 150 52 168 90 C178 112 172 128 174 140 L186 162 C188 167 183 169 178 169 L178 180 C181 184 177 187 174 189 C178 193 176 199 171 201 C174 214 162 222 142 218 L140 252 C154 262 166 276 172 300 Z";

/* ------------------------- elenco em meio-corpo ------------------------- */

export type BustOpts = {
  skin: string; hair: string; style: 0 | 1 | 2 | 3 | 4; shirt: string; jacket?: string;
  expr: 0 | 1 | 2 | 3; gesture: 0 | 1 | 2 | 3 | 4; beard?: boolean; look?: number; hat?: string;
};

function shade(c: string, t: number) {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(t < 0 ? v * (1 + t) : v + (255 - v) * t)));
  return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => ch(v).toString(16).padStart(2, "0")).join("");
}

/**
 * Personagem de comédia em meio-corpo, estilo "recorte" de pôster: proporções
 * reais, rosto expressivo, roupa com gola/paletó, mãos e sombra de recorte.
 * Coordenadas locais: base do recorte em y = 0, topo da cabeça em ~ y = -146.
 */
export function bustArt(o: BustOpts, x: number, base: number, s: number, flip: boolean, k: string): ReactNode {
  const skinD = shade(o.skin, -0.18), shirtD = shade(o.shirt, -0.2);
  const jack = o.jacket, jackD = jack ? shade(jack, -0.22) : "";
  const hairD = shade(o.hair, -0.25);
  const hx = 0, hy = -118;
  const arm = (d: string, col: string, w = 15) => <path d={d} stroke={col} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
  const hand = (cx: number, cy: number, r = 7.5) => <g><circle cx={cx} cy={cy} r={r} fill={o.skin} /><circle cx={cx + 1.5} cy={cy + 1.5} r={r * 0.6} fill={skinD} opacity={0.25} /></g>;
  const sleeve = jack || o.shirt;
  const sleeveD = jack ? jackD : shirtD;
  const body = (
    <g>
      {/* cabelo comprido fica atrás da cabeça */}
      {o.style === 2 && <path d={`M${hx - 22} ${hy - 6} Q${hx - 26} ${hy + 30} ${hx - 28} ${hy + 40} L${hx + 28} ${hy + 40} Q${hx + 26} ${hy + 30} ${hx + 22} ${hy - 6} Z`} fill={o.hair} transform="translate(0 -100) scale(1.2) translate(0 100)" />}
      {/* tronco */}
      <path d="M-34 -82 Q-46 -78 -47 -54 L-49 0 L49 0 L47 -54 Q46 -78 34 -82 Q18 -88 0 -88 Q-18 -88 -34 -82Z" fill={o.shirt} />
      <path d="M18 -86 Q38 -82 45 -66 L49 0 L26 0 Z" fill={shirtD} opacity={0.35} />
      {/* gola em V e pescoço */}
      <rect x={-8} y={-100} width={16} height={18} rx={4} fill={skinD} />
      <path d="M-11 -86 L0 -66 L11 -86 Z" fill={skinD} />
      {jack && <g>
        <path d="M-34 -82 Q-46 -78 -47 -54 L-49 0 L-11 0 L-13 -40 L-12 -86 Q-24 -86 -34 -82Z" fill={jack} />
        <path d="M34 -82 Q46 -78 47 -54 L49 0 L11 0 L13 -40 L12 -86 Q24 -86 34 -82Z" fill={jackD} />
        <path d="M-12 -86 L-22 -62 L-13 -54 L-6 -70 Z" fill={shade(jack, 0.12)} />
        <path d="M12 -86 L22 -62 L13 -54 L6 -70 Z" fill={jackD} />
      </g>}
      {/* braços por gesto */}
      {o.gesture === 0 && <g>{/* braços cruzados */}
        {arm("M-41 -72 Q-50 -42 -26 -36 L24 -42", sleeve, 14)}{arm("M41 -72 Q50 -48 26 -48 L-22 -52", sleeveD, 14)}{hand(26, -43, 7)}{hand(-24, -52, 7)}
      </g>}
      {(o.gesture === 1 || o.gesture === 4) && <g>{/* mãos na cintura */}
        {arm("M-41 -72 Q-64 -46 -44 -18", sleeve, 14)}{arm("M41 -72 Q64 -46 44 -18", sleeveD, 14)}{hand(-42, -16, 7)}{hand(42, -16, 7)}
      </g>}
      {o.gesture === 2 && <g>{/* dar de ombros, palmas para cima */}
        {arm("M-41 -72 Q-62 -60 -66 -82", sleeve, 14)}{arm("M41 -72 Q62 -60 66 -82", sleeveD, 14)}
        <ellipse cx={-67} cy={-88} rx={9} ry={5} fill={o.skin} /><ellipse cx={67} cy={-88} rx={9} ry={5} fill={o.skin} />
      </g>}
      {o.gesture === 3 && <g>{/* apontando para o lado */}
        {arm("M-41 -72 Q-50 -40 -44 -6", sleeve, 14)}{arm("M41 -72 Q66 -70 82 -80", sleeveD, 14)}
        <g><circle cx={84} cy={-81} r={6.5} fill={o.skin} /><rect x={86} y={-85} width={14} height={4.5} rx={2.2} fill={o.skin} /></g>
      </g>}
      <g transform="translate(0 -100) scale(1.2) translate(0 100)">
      {/* cabeça */}
      <ellipse cx={hx - 19} cy={hy + 4} rx={4.5} ry={6.5} fill={skinD} />
      <ellipse cx={hx + 19} cy={hy + 4} rx={4.5} ry={6.5} fill={skinD} />
      <ellipse cx={hx} cy={hy} rx={19} ry={23} fill={o.skin} />
      <path d={`M${hx + 6} ${hy - 22} Q${hx + 22} ${hy - 8} ${hx + 17} ${hy + 12} Q${hx + 10} ${hy + 24} ${hx} ${hy + 23} Q${hx + 14} ${hy + 10} ${hx + 6} ${hy - 22}Z`} fill={skinD} opacity={0.35} />
      {o.beard && <path d={`M${hx - 17} ${hy + 4} Q${hx - 14} ${hy + 26} ${hx} ${hy + 27} Q${hx + 14} ${hy + 26} ${hx + 17} ${hy + 4} Q${hx + 10} ${hy + 14} ${hx} ${hy + 13} Q${hx - 10} ${hy + 14} ${hx - 17} ${hy + 4}Z`} fill={o.hair} />}
      {/* cabelo */}
      {o.style === 0 && <path d={`M${hx - 19} ${hy - 2} Q${hx - 22} ${hy - 26} ${hx} ${hy - 26} Q${hx + 22} ${hy - 26} ${hx + 19} ${hy - 2} Q${hx + 14} ${hy - 16} ${hx} ${hy - 17} Q${hx - 12} ${hy - 16} ${hx - 19} ${hy - 2}Z`} fill={o.hair} />}
      {o.style === 1 && <g fill={o.hair}>{[-16, -8, 0, 8, 16, -12, 12, -4, 4].map((dx, i) => <circle key={i} cx={hx + dx} cy={hy - 18 - (i > 4 ? 6 : 0) + Math.abs(dx) * 0.3} r={8} />)}</g>}
      {o.style === 2 && <path d={`M${hx - 20} ${hy + 6} Q${hx - 24} ${hy - 28} ${hx + 2} ${hy - 26} Q${hx + 24} ${hy - 24} ${hx + 20} ${hy + 6} Q${hx + 16} ${hy - 10} ${hx + 4} ${hy - 16} Q${hx - 8} ${hy - 8} ${hx - 20} ${hy + 6}Z`} fill={o.hair} />}
      {o.style === 3 && <g fill={o.hair}><circle cx={hx} cy={hy - 30} r={9} /><path d={`M${hx - 19} ${hy - 2} Q${hx - 21} ${hy - 25} ${hx} ${hy - 24} Q${hx + 21} ${hy - 25} ${hx + 19} ${hy - 2} Q${hx} ${hy - 14} ${hx - 19} ${hy - 2}Z`} /></g>}
      {o.style === 4 && <path d={`M${hx - 18} ${hy - 4} Q${hx - 16} ${hy - 16} ${hx - 10} ${hy - 18} L${hx - 12} ${hy - 8} Z M${hx + 18} ${hy - 4} Q${hx + 16} ${hy - 16} ${hx + 10} ${hy - 18} L${hx + 12} ${hy - 8} Z`} fill={hairD} />}
      {o.hat && <g><ellipse cx={hx} cy={hy - 16} rx={27} ry={5} fill={o.hat} /><path d={`M${hx - 16} ${hy - 16} Q${hx - 16} ${hy - 38} ${hx} ${hy - 38} Q${hx + 16} ${hy - 38} ${hx + 16} ${hy - 16}Z`} fill={o.hat} /></g>}
      {/* rosto */}
      <g transform={`translate(${o.look || 0} 0)`}>
        <path d={o.expr === 3 ? `M${hx - 13} ${hy - 11} L${hx - 4} ${hy - 9} M${hx + 4} ${hy - 9} L${hx + 13} ${hy - 11}` : `M${hx - 13} ${hy - 9 - (o.expr === 2 ? 4 : 0)} Q${hx - 8} ${hy - 13 - (o.expr === 2 ? 4 : 0)} ${hx - 3} ${hy - 10 - (o.expr === 2 ? 3 : 0)} M${hx + 3} ${hy - 10 - (o.expr === 1 ? 4 : 0)} Q${hx + 8} ${hy - 14 - (o.expr === 1 ? 4 : 0)} ${hx + 13} ${hy - 9 - (o.expr === 1 ? 3 : 0)}`} stroke={hairD} strokeWidth={2.4} strokeLinecap="round" fill="none" />
        <ellipse cx={hx - 7.5} cy={hy - 2} rx={o.expr === 2 ? 4.2 : 3.6} ry={o.expr === 2 ? 4.6 : 3.2} fill="#ffffff" />
        <ellipse cx={hx + 7.5} cy={hy - 2} rx={o.expr === 2 ? 4.2 : 3.6} ry={o.expr === 2 ? 4.6 : 3.2} fill="#ffffff" />
        <circle cx={hx - 7} cy={hy - 1.6} r={2} fill="#2a1a12" /><circle cx={hx + 8} cy={hy - 1.6} r={2} fill="#2a1a12" />
        <path d={`M${hx + 1} ${hy + 1} Q${hx + 4} ${hy + 8} ${hx} ${hy + 9}`} stroke={skinD} strokeWidth={1.8} fill="none" strokeLinecap="round" />
        {o.expr === 0 && <path d={`M${hx - 9} ${hy + 12} Q${hx} ${hy + 22} ${hx + 9} ${hy + 12} Z`} fill="#5a1a1a" />}
        {o.expr === 0 && <path d={`M${hx - 8} ${hy + 12.4} Q${hx} ${hy + 15} ${hx + 8} ${hy + 12.4} L${hx + 7} ${hy + 14} Q${hx} ${hy + 16} ${hx - 7} ${hy + 14} Z`} fill="#ffffff" />}
        {o.expr === 1 && <path d={`M${hx - 7} ${hy + 14} Q${hx + 2} ${hy + 18} ${hx + 9} ${hy + 11}`} stroke="#5a1a1a" strokeWidth={2.4} fill="none" strokeLinecap="round" />}
        {o.expr === 2 && <ellipse cx={hx} cy={hy + 15} rx={4.2} ry={5.5} fill="#5a1a1a" />}
        {o.expr === 3 && <path d={`M${hx - 8} ${hy + 15} Q${hx} ${hy + 12} ${hx + 8} ${hy + 15}`} stroke="#5a1a1a" strokeWidth={2.4} fill="none" strokeLinecap="round" />}
        <ellipse cx={hx - 12} cy={hy + 7} rx={4} ry={2.4} fill="#ff6b6b" opacity={0.18} /><ellipse cx={hx + 12} cy={hy + 7} rx={4} ry={2.4} fill="#ff6b6b" opacity={0.18} />
      </g>
      </g>
    </g>
  );
  return (
    <g key={k} transform={`translate(${x} ${base}) scale(${flip ? -s : s} ${s})`}>
      <g transform="translate(3.5 4)" opacity={0.13}>{body}</g>
      {body}
    </g>
  );
}
