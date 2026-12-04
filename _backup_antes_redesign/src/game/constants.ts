export const SAVE_KEY = "bos_save_react_v4";
export const SAVE_VERSION = 10;
export const SAVE_FILE_NAME = "box-office-studios-save.txt";

export const FILM_TYPES = [
  { id: "drama", nome: "Drama" },
  { id: "acao", nome: "Ação" },
  { id: "comedia", nome: "Comédia" },
  { id: "romance", nome: "Romance" },
  { id: "animacao", nome: "Animação" },
  { id: "terror", nome: "Terror" },
  { id: "documentario", nome: "Documentário" },
] as const;

export const STORY_STYLES = [
  { id: "rags-to-riches", nome: "Rags to riches", tendencia: 88 },
  { id: "riches-to-rags", nome: "Riches to rags", tendencia: 68 },
  { id: "man-in-a-hole", nome: "Man in a hole", tendencia: 82 },
  { id: "icarus", nome: "Icarus", tendencia: 76 },
  { id: "cinderela", nome: "Cinderela", tendencia: 91 },
  { id: "oedipus", nome: "Oedipus", tendencia: 63 },
] as const;

export const GENRE_SEASON_HINTS: Record<string, string> = {
  super: "fevereiro a agosto e outubro a dezembro",
  fantasia: "março a maio e novembro a dezembro",
  ficcao: "março a agosto e dezembro",
  acao: "março a agosto e dezembro",
  animacao: "janeiro a agosto e novembro a dezembro",
  aventura: "janeiro a agosto e novembro a dezembro",
  terror: "abril a julho e setembro a outubro",
  biografico: "março a maio e setembro a novembro",
  comedia: "março a maio e novembro",
  romance: "fevereiro a maio",
  drama: "setembro a novembro",
  suspense: "agosto a outubro",
  musical: "novembro a dezembro",
  thriller: "agosto a outubro",
  slasher: "setembro a outubro",
  crime: "agosto a novembro",
  horror: "setembro a outubro",
  monstro: "junho a agosto e outubro",
  western: "maio a julho",
  holiday: "novembro a dezembro",
};

export const G = [
  { id: "acao", nome: "Ação", icone: "💥" },
  { id: "super", nome: "Super-Herói", icone: "🦸" },
  { id: "comedia", nome: "Comédia", icone: "😂" },
  { id: "drama", nome: "Drama", icone: "🎭" },
  { id: "terror", nome: "Terror", icone: "👻" },
  { id: "romance", nome: "Romance", icone: "❤️" },
  { id: "ficcao", nome: "Ficção Científica", icone: "🚀" },
  { id: "animacao", nome: "Animação", icone: "🎨" },
  { id: "suspense", nome: "Suspense", icone: "🔪" },
  { id: "musical", nome: "Musical", icone: "🎵" },
  { id: "biografico", nome: "Biográfico", icone: "📖" },
  { id: "fantasia", nome: "Fantasia", icone: "🧙" },
  { id: "thriller", nome: "Thriller", icone: "🕶️" },
  { id: "slasher", nome: "Slasher", icone: "🩸" },
  { id: "crime", nome: "Crime", icone: "🕵️" },
  { id: "horror", nome: "Horror", icone: "🕯️" },
  { id: "monstro", nome: "Monstro", icone: "👹" },
  { id: "western", nome: "Western", icone: "🤠" },
  { id: "holiday", nome: "Holiday", icone: "🎄" },
  { id: "aventura", nome: "Aventura", icone: "🗺️" },
] as const;


export const BASE_GENRE_TRENDS: Record<string, number> = {
  super: 92, acao: 86, ficcao: 88, animacao: 84, aventura: 79, fantasia: 86, comedia: 78, terror: 76, thriller: 82, romance: 74, holiday: 73, drama: 72, suspense: 70, crime: 69, horror: 66, musical: 64, slasher: 62, monstro: 61, biografico: 58, western: 48, documentario: 54,
};

// Tendências de mercado são ciclos longos: não mudam de forma brusca a cada ano,
// mas também não ficam congeladas por uma década. Os gêneros de grande público
// oscilam entre 60% e 100%; os demais têm ciclos um pouco mais amplos.
export const GENRE_TREND_PROFILES: Record<string, { min: number; max: number; period: number; phase: number }> = {
  super: { min: 60, max: 100, period: 5.2, phase: 0.2 },
  acao: { min: 60, max: 100, period: 5.8, phase: 1.0 },
  animacao: { min: 60, max: 100, period: 6.1, phase: 2.0 },
  fantasia: { min: 60, max: 100, period: 5.8, phase: 1.0 },
  ficcao: { min: 60, max: 100, period: 5.6, phase: 3.5 },
  aventura: { min: 60, max: 100, period: 6.4, phase: 4.1 },
  comedia: { min: 60, max: 98, period: 5.4, phase: 4.8 },
  terror: { min: 60, max: 98, period: 4.8, phase: 5.4 },
  thriller: { min: 60, max: 98, period: 5.9, phase: 0.7 },
  romance: { min: 45, max: 94, period: 4.9, phase: 1.7 },
  drama: { min: 45, max: 94, period: 5.7, phase: 2.5 },
  suspense: { min: 45, max: 94, period: 4.6, phase: 3.3 },
  crime: { min: 42, max: 92, period: 5.3, phase: 4.0 },
  horror: { min: 42, max: 94, period: 4.4, phase: 4.7 },
  musical: { min: 40, max: 90, period: 6.8, phase: 5.5 },
  holiday: { min: 42, max: 92, period: 7.2, phase: 0.9 },
  monstro: { min: 40, max: 90, period: 6.2, phase: 1.9 },
  slasher: { min: 38, max: 88, period: 4.7, phase: 2.9 },
  biografico: { min: 38, max: 88, period: 7.1, phase: 3.8 },
  documentario: { min: 35, max: 84, period: 6.5, phase: 4.6 },
  western: { min: 35, max: 82, period: 8.0, phase: 5.3 },
};
export const PRESTIGE = ["drama", "biografico", "fantasia", "musical"];
export const POPCORN = ["acao", "super", "comedia", "terror", "animacao"];

export const ZONES = [
  { a: 1, b: 4, nome: "Baixa Temporada de Janeiro", icone: "❄️", fav: ["terror", "suspense"] },
  { a: 5, b: 13, nome: "Pré-Primavera Romântica", icone: "🌸", fav: ["comedia", "romance"] },
  { a: 14, b: 19, nome: "Feriados de Primavera", icone: "🌷", fav: ["acao", "fantasia"] },
  { a: 20, b: 32, nome: "Temporada de Verão", icone: "☀️", fav: ["acao", "super", "aventura", "fantasia"] },
  { a: 33, b: 39, nome: "Volta às Aulas", icone: "🎒", fav: ["drama", "suspense"] },
  { a: 40, b: 44, nome: "Outono de Terror", icone: "🎃", fav: ["terror", "horror", "slasher"] },
  { a: 45, b: 48, nome: "Ação de Graças e Premiações", icone: "🦃", fav: ["drama", "biografico"] },
  { a: 49, b: 52, nome: "Natal", icone: "🎄", fav: ["animacao", "musical", "fantasia", "holiday"] },
];

export const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
export const RATINGS = ["G", "PG", "PG-13", "R"];
export const DURATIONS = ["60", "75", "90", "105", "120", "135", "150", "165", "180", "195", "200"];
export const MONTH_WEEK_RANGES: [number, number][] = [
  [1, 4], [5, 8], [9, 13], [14, 17], [18, 22], [23, 26],
  [27, 30], [31, 35], [36, 39], [40, 44], [45, 48], [49, 52],
];

export const MARKETING_OPTIONS = [
  { id: "tv", nome: "TV Spots Nacionais", icone: "📺", valor: 12_000_000, impacto: 8 },
  { id: "digital", nome: "Digital Ads", icone: "▣", valor: 6_000_000, impacto: 5 },
  { id: "social", nome: "Social Media Push", icone: "◈", valor: 4_000_000, impacto: 4 },
  { id: "billboards", nome: "Outdoor & Mobiliário", icone: "▤", valor: 8_000_000, impacto: 5 },
  { id: "trailers-small", nome: "Trailer em Cinemas Pequenos", icone: "🎞️", valor: 2_000_000, impacto: 2 },
  { id: "trailers-medium", nome: "Trailer em Cinemas Médios", icone: "🎞️", valor: 5_000_000, impacto: 4 },
  { id: "trailers-large", nome: "Trailer em Grandes Cinemas", icone: "🎞️", valor: 9_000_000, impacto: 6 },
  { id: "premium-trailers", nome: "Trailer Premium Nacional", icone: "📽️", valor: 14_000_000, impacto: 8 },
  { id: "influencers", nome: "Influencer Campaign", icone: "✦", valor: 5_000_000, impacto: 5 },
  { id: "press", nome: "Press Tour", icone: "🎙️", valor: 7_000_000, impacto: 6 },
  { id: "premiere", nome: "Red Carpet Premiere", icone: "🎟️", valor: 9_000_000, impacto: 6 },
  { id: "international", nome: "International Campaign", icone: "◉", valor: 15_000_000, impacto: 9 },
  { id: "brand", nome: "Brand Partnerships", icone: "◆", valor: 11_000_000, impacto: 7 },
  { id: "viral", nome: "Viral Stunt", icone: "✹", valor: 13_000_000, impacto: 9 },
  { id: "imax", nome: "IMAX / Premium Format", icone: "▣", valor: 22_000_000, impacto: 10 },
];

export const SKIN_TONES = ["#f4c9a5", "#e0ac7f", "#c68a5f", "#a56b40", "#7d4e2c", "#5a3620"];
export const HAIR_COLORS = ["#1b1410", "#3b2417", "#6b4423", "#a8752f", "#c9a95b", "#4a4a4a", "#2c2c2c"];
export const GRAY_HAIR = "#c9c9d1";
export const STUDIO_ICONS = ["🎬", "🎞️", "📽️", "🎟️", "🎭", "🏆", "🎥", "🎞", "📽", "🎬", "🎟", "🏛️"];
export const BUDGET_TIERS = [100e6, 250e6, 500e6, 1e9];

export const STUDIOS = [
  { nome: "Titan Crown Pictures", tier: "gigante", icone: "🏛️", especialidade: ["super", "acao"] },
  { nome: "Meridian Paramount Films", tier: "gigante", icone: "📽️", especialidade: ["ficcao", "acao"] },
  { nome: "Universal Crest Studios", tier: "gigante", icone: "🎬", especialidade: ["super", "fantasia"] },
  { nome: "Zenith Entertainment Group", tier: "gigante", icone: "🏆", especialidade: ["animacao", "musical"] },
  { nome: "Continental Crown Pictures", tier: "gigante", icone: "🎭", especialidade: ["comedia", "acao"] },
  { nome: "Silverline Pictures", tier: "medio", icone: "🎞️", especialidade: ["drama", "suspense"] },
  { nome: "Northbridge Motion Pictures", tier: "medio", icone: "🎥", especialidade: ["terror", "suspense"] },
  { nome: "Cobalt Meridian Media", tier: "medio", icone: "📽️", especialidade: ["romance", "comedia"] },
  { nome: "Ashcroft Prestige Pictures", tier: "medio", icone: "🏆", especialidade: ["biografico", "drama"] },
  { nome: "Blue Harbor Studios", tier: "medio", icone: "🎬", especialidade: ["ficcao", "fantasia"] },
  { nome: "Lumen Independent", tier: "indie", icone: "🎞️", especialidade: ["drama", "terror"] },
  { nome: "Ember Independent Pictures", tier: "indie", icone: "📽️", especialidade: ["suspense", "drama"] },
  { nome: "Driftwood Art House", tier: "indie", icone: "🎭", especialidade: ["romance", "musical"] },
  { nome: "Paper Moon Pictures", tier: "indie", icone: "🎟️", especialidade: ["fantasia", "biografico"] },
  { nome: "Nightjar Independent Studios", tier: "indie", icone: "🎥", especialidade: ["terror", "suspense"] },
];

export const TIERS = {
  indie: { nome: "Independente", semanas: 4, contrato: 2e6, vod: 3e5 },
  medio: { nome: "Orçamento Médio", semanas: 6, contrato: 8e6, vod: 6e5, dvd: 5e5 },
  block: { nome: "Blockbuster", semanas: 7, contrato: 15e6, vod: 1e6, dvd: 1.2e6 },
} as const;

export const EVENTS = [
  { id: "normal", txt: "Mês tranquilo no mercado cinematográfico.", fx: {} as Record<string, number> },
  { id: "greve", txt: "✊ Greve no setor! Equipes caras rendem menos esse ciclo.", fx: { castPenalty: 8 } },
  { id: "viral", txt: "📱 Um trailer viralizou nas redes — marketing 30% mais barato.", fx: { mktDiscount: 0.3 } },
  { id: "economia", txt: "📉 Retração econômica reduz o público nos cinemas.", fx: { grossPenalty: 0.12 } },
  { id: "feriado", txt: "🎉 Feriado prolongado lota as salas de cinema no mundo todo.", fx: { grossBonus: 0.15 } },
];

export const FIRST_M = [
  "Robert", "Michael", "James", "Daniel", "Ryan", "Ethan", "Andrew", "Matthew", "Benjamin", "Alexander",
  "Christopher", "Jonathan", "Nicholas", "Nathan", "Lucas", "Logan", "Dylan", "Jacob", "Thomas", "Henry",
  "Jack", "Owen", "Caleb", "Noah", "Cameron", "Evan", "Connor", "Austin", "Mason", "Tyler",
];
export const FIRST_F = [
  "Emily", "Olivia", "Emma", "Sophia", "Ava", "Mia", "Charlotte", "Amelia", "Harper", "Ella",
  "Grace", "Chloe", "Lily", "Scarlett", "Madison", "Hannah", "Abigail", "Natalie", "Riley", "Samantha",
  "Victoria", "Zoe", "Audrey", "Claire", "Lucy", "Stella", "Nora", "Ellie", "Layla", "Brooklyn",
];
export const LAST = [
  "Afford", "Pattens", "Stonefield", "Clooneyer", "Hanksley", "Cruzan", "Robertsone", "Washingtoner", "Hemsworthy",
  "Johansseny", "Evansly", "Reynoldsby", "Gyllenhaler", "McConelly", "Damonett", "Harding", "Cooperly", "Lawrenson",
  "Pittmanor", "DiCaprioz", "Bluntwell", "Portmaner", "Goslinge", "Phoenixon", "Hathawaye", "Prattley", "Fassbenderi",
  "Driveron", "Redmayner", "Brolinett", "Hollandey", "Elbington", "Stoneham", "Winsletter", "Balehurst", "Dunstley",
  "Cumberlan", "Chalament", "Zegleron", "Pughman", "Florencey", "Robberton", "Butlerly", "Sweeneyton", "Mescaley",
  "Gladstonn", "Qualleyer", "Foyman", "Kravitzon", "Blakely", "Monaghan", "Keatley", "Goodmanor", "Freemont", "Gloverly",
];

export const RIVAL_TITLES = [
  "Sombras do Amanhã", "Última Fronteira", "O Peso do Silêncio", "Coração de Vidro", "Depois da Tempestade",
  "Fragmentos de Nós", "O Último Suspiro", "Entre Dois Mundos", "Raízes de Ferro", "A Hora Zero",
  "Luz Distante", "Véu Escarlate", "Maré Vermelha", "Eco de Inverno", "A Casa das Horas",
  "Névoa de Prata", "O Pacto Norte", "Cidades Invisíveis", "Fogo Lento", "O Outro Lado do Rio",
];
export const RIVAL_STUDIOS = ["Estúdios Fênix", "Cinemundo Pictures", "Aurora Filmes", "Nébula Studios"];

// Universos recorrentes dos grandes estúdios rivais. Eles têm presença constante
// no mercado para que o jogador enfrente concorrentes que também constroem franquias.
export const RIVAL_FRANCHISES = [
  { id: "aegis-vanguard", nome: "Aegis Vanguard", genre: "super", studio: "Universal Crest Studios", prefixos: ["Aegis Vanguard", "Aegis: Eclipse", "Aegis: Reign", "Aegis: Genesis", "Aegis: Endgame"] },
  { id: "nightfall-protocol", nome: "Nightfall Protocol", genre: "acao", studio: "Titan Crown Pictures", prefixos: ["Nightfall Protocol", "Nightfall: Blackout", "Nightfall: Redline", "Nightfall: Zero Hour", "Nightfall: Final Directive"] },
  { id: "meridian-frontier", nome: "Meridian Frontier", genre: "ficcao", studio: "Meridian Paramount Films", prefixos: ["Meridian Frontier", "Meridian: Beyond", "Meridian: Exodus", "Meridian: Dark Orbit", "Meridian: Ascension"] },
  { id: "hollow-kingdom", nome: "Hollow Kingdom", genre: "fantasia", studio: "Zenith Entertainment Group", prefixos: ["Hollow Kingdom", "Hollow Kingdom: The Crown", "Hollow Kingdom: Bloodline", "Hollow Kingdom: Reckoning"] },
  { id: "black-harbor", nome: "Black Harbor", genre: "thriller", studio: "Silverline Pictures", prefixos: ["Black Harbor", "Black Harbor: Cold Case", "Black Harbor: The Deep", "Black Harbor: Last Call"] },
  { id: "red-moon", nome: "Red Moon", genre: "terror", studio: "Northbridge Motion Pictures", prefixos: ["Red Moon", "Red Moon: After Dark", "Red Moon: Blood Tide", "Red Moon: Awakening"] },
] as const;
export const DEFAULT_FRANCHISES = [
  "Sem franquia", "Galaxy Wars", "Dark City", "Chronicles of Olympus", "Neon District", "Monsterverse",
];

export const CRITICS_NAME = "Golden Tomatoes";
export const CROWD_NAME = "CinemaTrend";

export const AUTHOR = {
  name: "Hugo Roberto Veras Mendes",
  linkedin: "https://www.linkedin.com/in/hugo-mendess",
  github: "https://github.com/HugoMendess",
};

export const AWARD_CATEGORIES = [
  { id: "filme", name: "Melhor Filme" },
  { id: "direcao", name: "Melhor Direção" },
  { id: "ator", name: "Melhor Ator" },
  { id: "atriz", name: "Melhor Atriz" },
  { id: "atorCoad", name: "Melhor Ator Coadjuvante" },
  { id: "atrizCoad", name: "Melhor Atriz Coadjuvante" },
  { id: "roteiroAdaptado", name: "Melhor Roteiro Adaptado" },
  { id: "roteiroOriginal", name: "Melhor Roteiro Original" },
  { id: "animacao", name: "Melhor Filme de Animação" },
  { id: "internacional", name: "Melhor Filme Internacional" },
  { id: "documentario", name: "Melhor Documentário" },
  { id: "fotografia", name: "Melhor Fotografia" },
  { id: "montagem", name: "Melhor Montagem" },
  { id: "producao", name: "Melhor Design de Produção" },
  { id: "figurino", name: "Melhor Figurino" },
  { id: "maquiagem", name: "Melhor Maquiagem e Penteado" },
  { id: "som", name: "Melhor Som" },
  { id: "trilha", name: "Melhor Trilha Sonora Original" },
  { id: "cancao", name: "Melhor Canção Original" },
  { id: "efeitos", name: "Melhores Efeitos Visuais" },
  { id: "casting", name: "Melhor Casting" },
  { id: "docCurta", name: "Melhor Documentário Curta-Metragem" },
  { id: "animCurta", name: "Melhor Curta-Metragem de Animação" },
  { id: "liveCurta", name: "Melhor Curta-Metragem em Live Action" },
] as const;
