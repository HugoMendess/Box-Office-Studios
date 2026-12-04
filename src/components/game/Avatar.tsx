import { memo } from "react";
import { SKIN_TONES } from "@/game/constants";
import { avatarHue, hashStr } from "@/game/helpers";
import type { Person } from "@/game/types";

/* ------------------------------------------------------------------ */
/* Retratos ilustrados em SVG.                                          */
/* Todo detalhe é determinístico (hash do id/nome), então a mesma pessoa */
/* tem sempre o mesmo rosto, roupa e penteado em qualquer tela.         */
/* ------------------------------------------------------------------ */

function hexToRgb(hex: string) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
/** amt > 0 clareia, amt < 0 escurece. */
function shade(hex: string, amt: number) {
  const [r, g, b] = hexToRgb(hex);
  const t = amt < 0 ? 0 : 255;
  const k = Math.abs(amt);
  const mix = (c: number) => Math.round(c + (t - c) * k);
  return `rgb(${mix(r)},${mix(g)},${mix(b)})`;
}

const EYE_COLORS = ["#4a2c16", "#3a2312", "#6e4f24", "#3f6b3a", "#3a5f86", "#5e6672"];
const CLOTHES = ["#1d2230", "#2a2f40", "#3d2328", "#1d3a33", "#352a4d", "#4a3a20", "#203245", "#5a1f2b", "#2c3d58", "#d9d4c8", "#6b2d3e", "#1f4d4a"];
const FRAMES = ["#15151a", "#6b3f20", "#c9a24a"];
const ROLE_RING: Record<string, string> = { elenco: "#e9c37c", diretores: "#6ea8ff", roteiristas: "#3ddc97" };

type Look = {
  hairIdx: number;
  outfit: number;
  clothes: string;
  eye: string;
  facialHair: number;
  earrings: boolean;
  frame: string;
  lip: string;
};

function lookFor(p: Person): Look {
  const h = hashStr(p.id || p.nome);
  const darkSkin = SKIN_TONES.indexOf(p.skin) >= 3;
  return {
    hairIdx: ((p.hairstyle || 0) + ((h >>> 3) % 2) * 3) % 6,
    outfit: (h >>> 5) % 5,
    clothes: CLOTHES[(h >>> 8) % CLOTHES.length],
    eye: EYE_COLORS[darkSkin ? (h >>> 11) % 3 : (h >>> 11) % EYE_COLORS.length],
    facialHair: p.genero === "M" && p.idade >= 22 ? (h >>> 14) % 5 : 0,
    earrings: p.genero === "F" && (h >>> 17) % 3 === 0,
    frame: FRAMES[(h >>> 19) % FRAMES.length],
    lip: ["#b5545e", "#9c3f4c", "#c46a6a", "#a14a5c"][(h >>> 21) % 4],
  };
}

/* --------------------------- Cabelos ------------------------------ */

function HairBack({ p, look, fill }: { p: Person; look: Look; fill: string }) {
  if (p.bald) return null;
  if (p.genero === "F") {
    switch (look.hairIdx) {
      case 0: // longo liso
        return <path d="M28,46 C27,23 38,15 50,15 C62,15 73,23 72,46 L73,84 Q65,89 58,82 L58,58 L42,58 L42,82 Q35,89 27,84 Z" fill={fill} />;
      case 1: // chanel
        return <path d="M28.5,44 C28,24 39,16 50,16 C61,16 72,24 71.5,44 L71.5,66 Q66,71 60.5,66 L60.5,54 L39.5,54 L39.5,66 Q34,71 28.5,66 Z" fill={fill} />;
      case 2: // coque
        return <><circle cx="50" cy="15" r="8.5" fill={fill} /><path d="M31,44 C30,27 39,19 50,19 C61,19 70,27 69,44 Z" fill={fill} /></>;
      case 3: // cacheado volumoso
        return <path d="M24,50 C20,30 31,12 50,12 C69,12 80,30 76,50 C79,62 76,74 70,80 C66,72 63,66 61,60 L39,60 C37,66 34,72 30,80 C24,74 21,62 24,50 Z" fill={fill} />;
      case 5: // rabo de cavalo
        return <path d="M64,30 C76,34 78,52 72,70 C70,76 66,78 64,74 C68,60 68,44 62,36 Z" fill={fill} />;
      default:
        return null;
    }
  }
  if (look.hairIdx === 5) return <path d="M30,46 C29,26 39,17 50,17 C61,17 71,26 70,46 L70,62 Q65,66 61,60 L61,50 L39,50 L39,60 Q35,66 30,62 Z" fill={fill} />;
  return null;
}

function HairFront({ p, look, fill, dark }: { p: Person; look: Look; fill: string; dark: string }) {
  if (p.bald) {
    return (
      <>
        <path d="M33.2,49 C33,42 34.5,38 37,36 C36.5,40 36.5,45 37.2,50 Z" fill={fill} opacity=".9" />
        <path d="M66.8,49 C67,42 65.5,38 63,36 C63.5,40 63.5,45 62.8,50 Z" fill={fill} opacity=".9" />
        <ellipse cx="44" cy="28" rx="7" ry="3.2" fill="#fff" opacity=".18" transform="rotate(-18 44 28)" />
      </>
    );
  }
  if (p.genero === "F") {
    switch (look.hairIdx) {
      case 0: return <path d="M33,47 C31,28 40,19.5 51,19.5 C62,19.5 69.5,28 67.5,47 C66,37 61,31 55,29.5 C49,35 41,37.5 35,41 C34,43 33.4,45 33,47 Z" fill={fill} />;
      case 1: return <path d="M32.5,43 C32.5,27 40,20 50,20 C60,20 67.5,27 67.5,43 C64,37.5 58,36 50,36.5 C42,36 36,37.5 32.5,43 Z" fill={fill} />;
      case 2: return <path d="M33,45 C32,28 40,20.5 50,20.5 C60,20.5 68,28 67,45 C65.5,35 59,30 50,30 C41,30 34.5,35 33,45 Z" fill={fill} />;
      case 3:
        return (
          <g fill={fill}>
            {[[34, 34, 6], [40, 26, 6.5], [49, 22, 7], [58, 25, 6.5], [65, 32, 6], [67, 40, 4.5], [33, 41, 4.5]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}
            <path d="M38,33 Q50,28 62,33" stroke={dark} strokeWidth=".8" fill="none" opacity=".4" />
          </g>
        );
      case 4: return <path d="M33,44 C31,26 41,18.5 52,19 C63,19.5 70,28 67,42 C64,34 60,31 54,30.5 C47,32.5 40,36 33,44 Z" fill={fill} />;
      default: return <path d="M33,45 C32,28 40,20.5 50,20.5 C60,20.5 68,28 67,45 C65,35 58,31 51,31 C43,31 35.5,35 33,45 Z" fill={fill} />;
    }
  }
  switch (look.hairIdx) {
    case 0: return <path d="M33,43 C32,28 40,20.5 50,20.5 C60,20.5 68,28 67,43 C66,36.5 63,31.5 58,30 C52,32 44,32 38,30.5 C35.5,33.5 34,37.5 33,43 Z" fill={fill} />;
    case 1:
      return (
        <>
          <path d="M32.5,45 C31,27 40,19 51,19.5 C62,20 69,28 67.5,45 C66.5,37 64,32 60,30 C53,33 44,32.5 40,27.5 C37,31.5 34,37 32.5,45 Z" fill={fill} />
          <path d="M40,27.5 C44,24.5 50,23.5 56,24" stroke={dark} strokeWidth=".7" fill="none" opacity=".45" />
        </>
      );
    case 2: return <path d="M33,42 C32,25 41,15.5 52,16 C63,16.5 69.5,25 67,42 C65.5,35 62,31 57,30 C50,31 41,31 37,32 C35,34.5 33.8,38 33,42 Z" fill={fill} />;
    case 3:
      return (
        <g fill={fill}>
          {[[36, 33, 4.5], [41, 27, 5], [48, 24, 5.2], [55, 24, 5.2], [61, 27.5, 5], [65, 34, 4.5], [34, 39, 3.2], [66.5, 40, 3.2]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}
        </g>
      );
    case 4: return <path d="M33.5,41 C33.5,28 41,22.5 50,22.5 C59,22.5 66.5,28 66.5,41 C64,33.5 58,30.5 50,30.5 C42,30.5 36,33.5 33.5,41 Z" fill={fill} opacity=".92" />;
    default: return <path d="M32.5,46 C31,27 40,18.5 50,18.5 C60,18.5 69,27 67.5,46 C66,37 61,31.5 55,31 C49,33 42,33 37,31 C34.5,35 33,40 32.5,46 Z" fill={fill} />;
  }
}

/* --------------------------- Roupas ------------------------------- */

function Outfit({ p, look, gid }: { p: Person; look: Look; gid: string }) {
  const c = look.clothes;
  const light = c === "#d9d4c8";
  const body = <path d="M10,100 C12,84 25,75.5 40,73.5 L50,79 L60,73.5 C75,75.5 88,84 90,100 Z" fill={`url(#${gid}-cloth)`} />;
  switch (look.outfit) {
    case 0: // terno
      return (
        <>
          {body}
          <path d="M42,74 L50,93 L58,74 Z" fill={light ? "#2a2f40" : "#eef0f4"} />
          {p.genero === "M" && <path d="M48.4,79.5 L51.6,79.5 L52.8,92 L50,96 L47.2,92 Z" fill={shade(c, 0.35)} />}
          <path d="M40,73.6 L50,93 L43,100 L28,100 C30,88 34,79 40,73.6 Z" fill={shade(c, -0.18)} />
          <path d="M60,73.6 L50,93 L57,100 L72,100 C70,88 66,79 60,73.6 Z" fill={shade(c, -0.18)} />
        </>
      );
    case 1: // gola alta
      return (
        <>
          {body}
          <path d="M40.5,69 Q50,73.5 59.5,69 L60,79 Q50,84 40,79 Z" fill={shade(c, 0.08)} />
          <path d="M41,73 Q50,77 59,73 M41,76 Q50,80 59,76" stroke={shade(c, -0.25)} strokeWidth=".6" fill="none" />
        </>
      );
    case 2: // camisa aberta
      return (
        <>
          {body}
          <path d="M43,74 L50,86 L57,74 Z" fill={`url(#${gid}-skin)`} />
          <path d="M41,73 L46,84 L50,79 Z" fill={shade(c, 0.22)} />
          <path d="M59,73 L54,84 L50,79 Z" fill={shade(c, 0.22)} />
        </>
      );
    case 3: // blazer feminino / casaco
      return (
        <>
          {body}
          <path d="M44,74 Q50,83 56,74 Z" fill={`url(#${gid}-skin)`} />
          <path d="M40,73.6 L48,88 L42,100 L28,100 C30,88 34,79 40,73.6 Z" fill={shade(c, -0.22)} />
          <path d="M60,73.6 L52,88 L58,100 L72,100 C70,88 66,79 60,73.6 Z" fill={shade(c, -0.22)} />
        </>
      );
    default: // camiseta
      return (
        <>
          {body}
          <path d="M42,74.5 Q50,82 58,74.5" stroke={shade(c, -0.3)} strokeWidth="1.2" fill="none" />
        </>
      );
  }
}

/* --------------------------- Retrato ------------------------------ */

function AvatarImpl({ p, size = 44 }: { p: Person; size?: number }) {
  const look = lookFor(p);
  const hue = avatarHue(p.nome);
  const gid = "av" + hashStr((p.id || p.nome) + ":" + look.outfit).toString(36);
  const skin = p.skin || "#e0ac7f";
  const hair = p.hair || "#3b2417";
  const hairDark = shade(hair, -0.35);
  const skinShadow = shade(skin, -0.22);
  const isF = p.genero === "F";
  const ring = ROLE_RING[p.roleKey] || "#e9c37c";
  const old = p.idade >= 50;
  const veryOld = p.idade >= 62;
  const face = isF
    ? "M34,44 C34,30 41,23 50,23 C59,23 66,30 66,44 C66,53 63,60.5 57,65.5 C54,68 52,69 50,69 C48,69 46,68 43,65.5 C37,60.5 34,53 34,44 Z"
    : "M33,44 C33,30 40,23 50,23 C60,23 67,30 67,44 C67,54.5 64.5,61 58.5,65.5 C55.5,67.8 52.5,68.6 50,68.6 C47.5,68.6 44.5,67.8 41.5,65.5 C35.5,61 33,54.5 33,44 Z";
  const eye = (cx: number, flip: number) => (
    <g>
      <path d={`M${cx - 4.6},48 Q${cx},${44.6} ${cx + 4.6},48 Q${cx},${50.6} ${cx - 4.6},48 Z`} fill="#fbf8f3" />
      <circle cx={cx} cy="47.9" r="2.35" fill={look.eye} />
      <circle cx={cx} cy="47.9" r="1.15" fill="#0d0907" />
      <circle cx={cx + 0.8} cy="47.1" r=".65" fill="#fff" />
      <path d={`M${cx - 4.8},47.8 Q${cx},${43.9} ${cx + 4.8},47.8`} stroke="#2a1a12" strokeWidth={isF ? 1.25 : 1} fill="none" strokeLinecap="round" />
      {isF && <path d={`M${cx + 4.6 * flip},47.6 l${1.4 * flip},-1.3 M${cx + 3.6 * flip},46.6 l${1.1 * flip},-1.4`} stroke="#2a1a12" strokeWidth=".7" strokeLinecap="round" />}
      {veryOld && <path d={`M${cx + 5.4 * flip},48.6 l${1.6 * flip},.4 M${cx + 5.2 * flip},49.8 l${1.5 * flip},1`} stroke={skinShadow} strokeWidth=".55" opacity=".7" />}
    </g>
  );
  return (
    <div className="avatar avatar-v2" style={{ width: size, height: size }} aria-hidden>
      <svg viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id={`${gid}-bg`} cx="35%" cy="25%" r="85%">
            <stop offset="0%" stopColor={`hsl(${hue},42%,36%)`} />
            <stop offset="100%" stopColor={`hsl(${(hue + 35) % 360},48%,11%)`} />
          </radialGradient>
          <linearGradient id={`${gid}-skin`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={shade(skin, 0.1)} />
            <stop offset="65%" stopColor={skin} />
            <stop offset="100%" stopColor={skinShadow} />
          </linearGradient>
          <linearGradient id={`${gid}-hair`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={shade(hair, 0.18)} />
            <stop offset="100%" stopColor={hairDark} />
          </linearGradient>
          <linearGradient id={`${gid}-cloth`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={shade(look.clothes, 0.12)} />
            <stop offset="100%" stopColor={shade(look.clothes, -0.35)} />
          </linearGradient>
          <clipPath id={`${gid}-clip`}><circle cx="50" cy="50" r="47" /></clipPath>
        </defs>

        <circle cx="50" cy="50" r="49" fill={`url(#${gid}-bg)`} />
        <g clipPath={`url(#${gid}-clip)`}>
          <ellipse cx="32" cy="18" rx="30" ry="18" fill="#fff" opacity=".07" />
          <HairBack p={p} look={look} fill={`url(#${gid}-hair)`} />
          <Outfit p={p} look={look} gid={gid} />
          {/* pescoço */}
          <path d="M42.5,61 L42.5,75 Q50,80 57.5,75 L57.5,61 Z" fill={`url(#${gid}-skin)`} />
          <path d="M42.5,64 Q50,71 57.5,64 L57.5,68 Q50,74 42.5,68 Z" fill={skinShadow} opacity=".55" />
          {/* orelhas */}
          <ellipse cx={isF ? 34 : 33} cy="48" rx="3.3" ry="5.2" fill={skin} />
          <ellipse cx={isF ? 66 : 67} cy="48" rx="3.3" ry="5.2" fill={skinShadow} />
          {look.earrings && <><circle cx="34" cy="54.3" r="1.3" fill="#e9c37c" /><circle cx="66" cy="54.3" r="1.3" fill="#e9c37c" /></>}
          {/* rosto */}
          <path d={face} fill={`url(#${gid}-skin)`} />
          <path d={face} fill="none" stroke={skinShadow} strokeWidth=".6" opacity=".5" />
          <path d="M60,34 C66,40 66,54 59,63" stroke={skinShadow} strokeWidth="5" fill="none" opacity=".18" strokeLinecap="round" />
          {/* barba */}
          {look.facialHair === 1 && <path d="M34.5,52 C35,62 41,69 50,69.5 C59,69 65,62 65.5,52 C63,59.5 58,62.5 55,62.5 Q50,64.5 45,62.5 C42,62.5 37,59.5 34.5,52 Z" fill={hair} opacity=".28" />}
          {look.facialHair === 2 && <path d="M34,51 C34,63 40.5,71.5 50,72 C59.5,71.5 66,63 66,51 C64,59.5 58.5,63.5 55,63.3 Q50,65.6 45,63.3 C41.5,63.5 36,59.5 34,51 Z" fill={`url(#${gid}-hair)`} opacity=".95" />}
          {look.facialHair === 3 && <path d="M46.5,64.5 Q50,67.8 53.5,64.5 L53,68.5 Q50,70.5 47,68.5 Z" fill={hair} opacity=".9" />}
          {/* blush e linhas de expressão */}
          <ellipse cx="39.5" cy="55.5" rx="4" ry="2.3" fill="#e06b6b" opacity={isF ? 0.2 : 0.08} />
          <ellipse cx="60.5" cy="55.5" rx="4" ry="2.3" fill="#e06b6b" opacity={isF ? 0.2 : 0.08} />
          {old && <path d="M42,35.5 Q50,33.6 58,35.5 M43.5,38 Q50,36.4 56.5,38" stroke={skinShadow} strokeWidth=".55" fill="none" opacity=".55" />}
          {veryOld && <path d="M44.5,56 Q42.6,59.5 44,62.5 M55.5,56 Q57.4,59.5 56,62.5" stroke={skinShadow} strokeWidth=".6" fill="none" opacity=".55" />}
          {/* sobrancelhas */}
          <path d={isF ? "M37.3,42.6 Q42,39.6 46.6,41.6" : "M36.8,42.4 Q42,39.9 47,41.8"} stroke={p.bald || hair === "#c9c9d1" ? shade(hair, -0.25) : hairDark} strokeWidth={isF ? 1.3 : 2.1} fill="none" strokeLinecap="round" />
          <path d={isF ? "M53.4,41.6 Q58,39.6 62.7,42.6" : "M53,41.8 Q58,39.9 63.2,42.4"} stroke={p.bald || hair === "#c9c9d1" ? shade(hair, -0.25) : hairDark} strokeWidth={isF ? 1.3 : 2.1} fill="none" strokeLinecap="round" />
          {/* olhos */}
          {eye(42, -1)}
          {eye(58, 1)}
          {/* nariz */}
          <path d="M50.5,49.5 Q49.2,54.6 47.8,56.3 Q49.8,57.6 52.4,56.4" stroke={skinShadow} strokeWidth="1" fill="none" strokeLinecap="round" opacity=".75" />
          <ellipse cx="51.5" cy="53" rx="1" ry="2.6" fill="#fff" opacity=".12" />
          {/* boca */}
          {isF ? (
            <>
              <path d="M44.6,61 Q47.4,59.4 50,60.5 Q52.6,59.4 55.4,61 Q50,62.3 44.6,61 Z" fill={shade(look.lip, -0.1)} />
              <path d="M44.6,61 Q50,65.6 55.4,61 Q50,62.6 44.6,61 Z" fill={look.lip} />
              <ellipse cx="51.2" cy="62.6" rx="1.8" ry=".55" fill="#fff" opacity=".3" />
            </>
          ) : (
            <>
              {look.facialHair >= 2 && look.facialHair <= 3 && <path d="M43.8,59.4 Q50,56.9 56.2,59.4 Q50,61 43.8,59.4 Z" fill={hair} opacity=".95" />}
              <path d="M45.2,61.3 Q50,63.6 54.8,61.3" stroke={shade(skin, -0.42)} strokeWidth="1.5" fill="none" strokeLinecap="round" />
              <path d="M46.5,63.4 Q50,64.9 53.5,63.4" stroke={skinShadow} strokeWidth=".8" fill="none" opacity=".45" strokeLinecap="round" />
            </>
          )}
          {/* cabelo da frente */}
          <HairFront p={p} look={look} fill={`url(#${gid}-hair)`} dark={hairDark} />
          {/* óculos */}
          {p.accessory === "oculos" && (
            <g stroke={look.frame} strokeWidth="1.5" fill="rgba(255,255,255,.08)">
              <rect x="35.6" y="44" width="12.6" height="8.6" rx="3.2" />
              <rect x="51.8" y="44" width="12.6" height="8.6" rx="3.2" />
              <path d="M48.2,47.4 Q50,46.3 51.8,47.4 M35.6,47 L32.8,46.2 M64.4,47 L67.2,46.2" fill="none" />
            </g>
          )}
        </g>
        <circle cx="50" cy="50" r="48" fill="none" stroke={ring} strokeWidth="2.6" opacity=".9" />
        <circle cx="50" cy="50" r="45.6" fill="none" stroke="#000" strokeWidth="1" opacity=".25" />
      </svg>
    </div>
  );
}

export const Avatar = memo(AvatarImpl, (a, b) => a.size === b.size && a.p.id === b.p.id && a.p.idade === b.p.idade && a.p.hair === b.p.hair && a.p.accessory === b.p.accessory);
