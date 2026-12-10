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

/**
 * Temporadas ideais de cada gênero, em meses (0 = janeiro … 11 = dezembro).
 * FONTE ÚNICA DA VERDADE: o bônus de temporada da bilheteria e todos os textos
 * do jogo ("melhor de março a agosto…") são derivados desta tabela.
 */
export const GENRE_SEASONS: Record<string, number[]> = {
  super: [1, 2, 3, 4, 5, 6, 7, 9, 10, 11],
  fantasia: [2, 3, 4, 10, 11],
  ficcao: [2, 3, 4, 5, 6, 7, 11],
  acao: [2, 3, 4, 5, 6, 7, 11],
  animacao: [0, 1, 2, 3, 4, 5, 6, 7, 10, 11],
  aventura: [0, 1, 2, 3, 4, 5, 6, 7, 10, 11],
  terror: [3, 4, 5, 6, 8, 9],
  biografico: [2, 3, 4, 8, 9, 10],
  comedia: [2, 3, 4, 10],
  romance: [1, 2, 3, 4],
  drama: [8, 9, 10],
  suspense: [7, 8, 9],
  musical: [10, 11],
  thriller: [7, 8, 9],
  slasher: [8, 9],
  crime: [7, 8, 9, 10],
  horror: [8, 9],
  monstro: [5, 6, 7, 9],
  western: [4, 5, 6],
  holiday: [10, 11],
  documentario: [0, 1, 2],
};

const MONTHS_LONG = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** Texto legível da temporada: "março a agosto e dezembro". */
export function seasonHint(genreId: string) {
  const months = (GENRE_SEASONS[genreId] || []).slice().sort((a, b) => a - b);
  if (!months.length) return "o ano todo";
  const runs: [number, number][] = [];
  months.forEach((m) => {
    const last = runs[runs.length - 1];
    if (last && m === last[1] + 1) last[1] = m;
    else runs.push([m, m]);
  });
  const parts = runs.map(([a, b]) => (a === b ? MONTHS_LONG[a] : `${MONTHS_LONG[a]} a ${MONTHS_LONG[b]}`));
  return parts.length > 1 ? parts.slice(0, -1).join(", ") + " e " + parts[parts.length - 1] : parts[0];
}

export const GENRE_SEASON_HINTS: Record<string, string> = Object.fromEntries(Object.keys(GENRE_SEASONS).map((id) => [id, seasonHint(id)]));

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
  { id: "imax", nome: "IMAX / Premium Format", icone: "▣", valor: 22_000_000, impacto: 10, nota: "Telas gigantes: ingresso mais caro (melhor em filmes-evento)" },
  { id: "3d", nome: "Lançamento em 3D", icone: "👓", valor: 15_000_000, impacto: 6, nota: "Conversão 3D: ingresso 3D mais caro em ação, fantasia, animação e sci-fi" },
  { id: "plf", nome: "Salas PLF (Premium Large Format)", icone: "🎦", valor: 12_000_000, impacto: 6, nota: "Telas premium grandes com som imersivo: ingresso mais caro, rende mais em filmes-evento" },
  { id: "4dx", nome: "Lançamento em 4DX", icone: "💺", valor: 9_000_000, impacto: 5, nota: "Poltronas que se mexem, vento e água: ótimo para ação, aventura e terror" },
];

export const SKIN_TONES = ["#f4c9a5", "#e0ac7f", "#c68a5f", "#a56b40", "#7d4e2c", "#5a3620"];
export const HAIR_COLORS = ["#1b1410", "#3b2417", "#6b4423", "#a8752f", "#c9a95b", "#4a4a4a", "#2c2c2c"];
export const GRAY_HAIR = "#c9c9d1";
export const STUDIO_ICONS = ["🎬", "🎞️", "📽️", "🎟️", "🎭", "🏆", "🎥", "⭐", "🌙", "🦁", "🐉", "🏛️"];

/**
 * Instalações do estúdio — investimentos permanentes que evoluem o estúdio de
 * uma garagem indie até um gigante de Hollywood (inspirado no loop de
 * progressão de jogos como Box Office Sim).
 */
export const FACILITY_MAX = 5;
export const FACILITIES = [
  { id: "stages", nome: "Estúdios de Filmagem", icone: "🎥", base: 20e6, desc: "Sets, câmeras e equipe técnica de primeira linha.", efeito: (l: number) => `+${(l * 2).toFixed(0)} na crítica e +${(l * 1.5).toFixed(1).replace(".", ",")} no público` },
  { id: "vfx", nome: "Departamento de VFX", icone: "✨", base: 32e6, desc: "Efeitos visuais que transformam filmes de evento em espetáculo.", efeito: (l: number) => `+${l * 3}% na estreia de Ação, Super-Herói, Fantasia, Ficção, Aventura, Animação e Monstro` },
  { id: "marketing", nome: "Agência de Marketing", icone: "📣", base: 16e6, desc: "Campanhas mais inteligentes rendem mais com o mesmo investimento.", efeito: (l: number) => `+${l * 10}% no impacto de todas as campanhas` },
  { id: "distribution", nome: "Distribuição Internacional", icone: "🌍", base: 26e6, desc: "Escritórios no exterior levam seus filmes a mais salas pelo mundo.", efeito: (l: number) => `+${(l * 2.2).toFixed(1).replace(".", ",")} p.p. de participação internacional` },
  { id: "talent", nome: "Agência de Talentos", icone: "🤝", base: 14e6, desc: "Boas relações com agentes reduzem o cachê das estrelas.", efeito: (l: number) => `−${l * 5}% nos cachês de elenco, direção e roteiro` },
] as const;
export type FacilityId = (typeof FACILITIES)[number]["id"];
export const EVENT_GENRES = ["acao", "super", "fantasia", "ficcao", "aventura", "animacao", "monstro"];

export function facilityUpgradeCost(base: number, currentLevel: number) {
  return Math.round(base * Math.pow(2.3, currentLevel));
}

/** Semanas de obra para chegar ao nível informado (uma obra por vez). */
export function facilityBuildWeeks(toLevel: number) {
  return 2 + toLevel * 3;
}

/** Manutenção semanal de uma instalação no nível informado. */
export function facilityUpkeep(base: number, level: number) {
  return Math.round(base * 0.004 * level * (1 + level * 0.15));
}

/** Ranks de carreira: ver progression.ts (STUDIO_RANKS / RANK_PERKS). */

export const SCRIPT_TITLE_PARTS: Record<string, [string[], string[]]> = {
  acao: [["Operação", "Protocolo", "Alvo", "Código", "Missão", "Fúria"], ["Vermelho", "Final", "Sem Volta", "Fantasma", "Meia-Noite", "Ômega"]],
  super: [["O Despertar de", "A Liga de", "Guardiões de", "O Legado de", "Sentinela de"], ["Aço", "Titânio", "Aurora", "Eclipse", "Vanguarda"]],
  comedia: [["Um Casamento", "Férias", "Socorro,", "Dois Caras e", "Minha Sogra e"], ["Quase Perfeito", "em Família", "Virei Chefe!", "um Cachorro", "o Caos"]],
  drama: [["O Peso de", "Cartas para", "Depois de", "A Última Estação de", "Silêncio em"], ["Outono", "Maria", "Tudo", "Lisboa", "Casa"]],
  terror: [["A Maldição de", "O Chamado de", "Não Abra", "A Casa de", "Sussurros em"], ["Blackwood", "a Porta", "Hollow Creek", "Ravenmoor", "Silent Hill Road"]],
  romance: [["Amor em", "Um Verão em", "Cartas de", "Encontro em", "Tudo Por"], ["Paris", "Positano", "Você", "Nova York", "um Beijo"]],
  ficcao: [["Horizonte", "Projeto", "Órbita", "Colônia", "Fronteira"], ["Zero", "Kepler", "Europa", "Andrômeda", "Infinita"]],
  animacao: [["As Aventuras de", "O Pequeno", "Reino de", "A Jornada de", "Turma do"], ["Pipoca", "Dragão Azul", "Biscoito", "Luna", "Bosque Encantado"]],
  suspense: [["O Caso", "Testemunha", "Sombras em", "A Última", "Duplo"], ["Harlow", "Oculta", "Riverside", "Ligação", "Engano"]],
  musical: [["Ritmo de", "A Voz de", "Broadway", "Dançando em", "Canção de"], ["Verão", "Ouro", "Nights", "Havana", "Natal"]],
  biografico: [["A História de", "O Homem Que", "Lenda:", "Coragem:", "Gênio:"], ["um Campeão", "Mudou Tudo", "a Vida de Eva", "o Inventor", "a Rainha"]],
  fantasia: [["As Crônicas de", "O Reino de", "A Espada de", "Os Herdeiros de", "O Último Mago de"], ["Eldoria", "Valmyr", "Cristal", "Nórdica", "Avalon"]],
  thriller: [["Ponto", "Conspiração", "Identidade", "Contagem", "Infiltrado"], ["Cego", "Vertical", "Roubada", "Regressiva", "em Berlim"]],
  slasher: [["Acampamento", "Noite de", "O Mascarado de", "Grito em", "Sexta"], ["Sangrento", "Formatura", "Elm Valley", "Crystal Bay", "Sombria"]],
  crime: [["O Golpe", "Família", "Cidade de", "Os Intocáveis de", "Dívida de"], ["Perfeito", "Moretti", "Vidro", "Chicago", "Sangue"]],
  horror: [["O Ritual", "Possessão", "A Seita", "Exorcismo em", "O Convento"], ["Proibido", "de Clara", "do Lago", "Ashford", "Maldito"]],
  monstro: [["O Ataque de", "Kaiju:", "A Fera de", "Profundezas:", "Titãs:"], ["Tóquio", "Despertar", "Baía Negra", "O Abismo", "A Ilha"]],
  western: [["Sete Balas para", "O Xerife de", "Poeira e", "A Lei de", "Pôr do Sol em"], ["Laredo", "Dead Creek", "Sangue", "Tombstone", "Santa Fé"]],
  holiday: [["Um Natal", "O Presente de", "Neve em", "A Rena", "Feliz Natal,"], ["Muito Louco", "Noel", "Vermont", "Atrapalhada", "Família Miller"]],
  aventura: [["Em Busca de", "O Tesouro de", "Expedição", "A Cidade Perdida de", "Os Caçadores de"], ["El Dorado", "Atlântida", "Amazônia", "Zanzibar", "Relíquias"]],
};

export const SCRIPT_LOGLINES: Record<string, string[]> = {
  default: [
    "Uma premissa original que já chama atenção de agentes e produtores.",
    "Roteiro disputado nos bastidores, com personagens fortes e ritmo afiado.",
    "Um projeto com potencial de franquia e reviravoltas memoráveis.",
  ],
  acao: ["Um ex-agente precisa impedir um ataque em 24 horas.", "Uma equipe de elite é traída no meio de uma missão impossível."],
  super: ["Uma jovem descobre poderes no dia em que a cidade mais precisa.", "Heróis aposentados voltam para enfrentar o vilão que os separou."],
  fantasia: ["Uma aprendiz de feiticeira herda um reino à beira da guerra.", "Um mapa antigo une rivais em uma jornada por terras esquecidas."],
  terror: ["Uma família se muda para uma casa que não quer ser habitada.", "Um podcast investiga desaparecimentos e descobre que é o próximo alvo."],
  comedia: ["Dois irmãos opostos herdam uma pousada à beira da falência.", "Um noivo perde o anel — e a memória — na véspera do casamento."],
  drama: ["Uma maestrina reencontra o filho que abandonou décadas atrás.", "Um vilarejo enfrenta o fechamento da única fábrica da região."],
  animacao: ["Um dragão medroso precisa salvar a floresta encantada.", "Brinquedos esquecidos partem para reencontrar sua dona."],
  ficcao: ["A primeira colônia em Marte perde contato com a Terra.", "Um cientista recebe mensagens de si mesmo vindas do futuro."],
  romance: ["Dois rivais de trabalho fingem namorar durante uma viagem a Roma.", "Cartas perdidas há 40 anos reúnem um amor improvável."],
};
export const BUDGET_TIERS = [100e6, 250e6, 500e6, 1e9];

/**
 * Perfil de produção dos rivais (inspirados no mercado real):
 * - "universo": só faz o universo compartilhado de heróis (tipo Marvel Studios).
 * - "terror-barato": terror em série, orçamentos de US$ 4–20M, quantidade acima de
 *   qualidade, franquias de terror (tipo Blumhouse).
 * - "arthouse": terror/drama autoral, orçamento minúsculo, crítica alta e
 *   público dividido (tipo A24).
 */
export type RivalStudioProfile = "universo" | "terror-barato" | "arthouse";
export type RivalStudio = {
  nome: string;
  tier: "gigante" | "medio" | "indie";
  icone: string;
  especialidade: string[];
  perfil?: RivalStudioProfile;
  /** Peso no sorteio de lançamentos avulsos (padrão 1; 0 = só lança pelo calendário próprio). */
  peso?: number;
};

export const STUDIOS: RivalStudio[] = [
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
  { nome: "Paragon Comics Studios", tier: "gigante", icone: "🦸", especialidade: ["super"], perfil: "universo", peso: 0 },
  { nome: "Dreadhouse Productions", tier: "medio", icone: "🕯️", especialidade: ["terror", "horror", "slasher"], perfil: "terror-barato", peso: 5 },
  { nome: "Hollow Oak Films", tier: "indie", icone: "🌒", especialidade: ["horror", "drama", "suspense"], perfil: "arthouse", peso: 2.2 },
];

/**
 * Universo compartilhado de super-heróis de um rival (modelo MCU): filmes solo
 * de vários heróis num calendário fixo (~3 por ano: maio, julho e novembro),
 * e a cada N filmes um evento de equipe que fecha a "fase".
 */
export type RivalUniverse = {
  id: string;
  nome: string;
  studio: string;
  /** Semanas do ano em que o universo costuma lançar. */
  slots: number[];
  /** Quantos filmes solo entre um evento de equipe e outro. */
  equipeACada: number;
  herois: { id: string; nome: string; titulos: string[]; genre?: string; rating?: string }[];
  equipe: { nome: string; titulos: string[] };
};

export const RIVAL_UNIVERSES: RivalUniverse[] = [
  {
    id: "paragon",
    nome: "Universo Paragon",
    studio: "Paragon Comics Studios",
    slots: [18, 29, 45],
    equipeACada: 5,
    herois: [
      { id: "ironclad", nome: "Couraça", titulos: ["Couraça", "Couraça 2", "Couraça 3: Colapso"] },
      { id: "captain-valor", nome: "Capitão Valor", titulos: ["Capitão Valor: O Primeiro Escudo", "Capitão Valor: Frente Fria", "Capitão Valor: Lados Opostos"] },
      { id: "stormborn", nome: "Relâmpago", titulos: ["Relâmpago", "Relâmpago: O Reino Sombrio", "Relâmpago: O Crepúsculo dos Deuses", "Relâmpago: Trovão e Ruína"] },
      { id: "nova-viper", nome: "Víbora", titulos: ["Víbora", "Víbora: Dívida Vermelha"] },
      { id: "star-outlaws", nome: "Bandidos das Estrelas", titulos: ["Bandidos das Estrelas", "Bandidos das Estrelas Vol. 2", "Bandidos das Estrelas Vol. 3"] },
      { id: "doctor-arcanum", nome: "Doutor Arcano", titulos: ["Doutor Arcano", "Doutor Arcano: O Espelho da Loucura"] },
      { id: "obsidian-king", nome: "Rei de Obsidiana", titulos: ["Rei de Obsidiana", "Rei de Obsidiana: Vida Longa ao Rei"] },
      { id: "quantum-wasp", nome: "Vespa Quântica", titulos: ["Vespa Quântica", "Vespa Quântica e o Zangão", "Vespa Quântica: Subatômica"] },
      { id: "spider-kid", nome: "Aracno", titulos: ["Aracno", "Aracno: Turno da Noite", "Aracno: Mundos Emaranhados"] },
      { id: "blood-moon", nome: "Lâmina Lunar", titulos: ["Lâmina Lunar", "Lâmina Lunar: Caçador da Noite"], rating: "R" },
    ],
    equipe: { nome: "Os Paragons", titulos: ["Os Paragons", "Paragons: A Era das Sombras", "Paragons: Cerco Infinito", "Paragons: Juízo Final", "Paragons: Domínio Secreto", "Paragons: Guerra do Multiverso"] },
  },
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
export const RIVAL_FRANCHISES: { id: string; nome: string; genre: string; studio: string; prefixos: readonly string[] }[] = [
  { id: "aegis-vanguard", nome: "Égide", genre: "super", studio: "Universal Crest Studios", prefixos: ["Égide", "Égide: Sob Céu de Ferro", "Égide: O Juramento dos Sete", "Égide: Crepúsculo dos Deuses", "Égide: Herdeiros do Trovão", "Égide: A Queda de Valhalla Prime"] },
  { id: "nightfall-protocol", nome: "Protocolo Noturno", genre: "acao", studio: "Titan Crown Pictures", prefixos: ["Protocolo Noturno", "Protocolo Noturno: Apagão em Praga", "Protocolo Noturno: Código Escarlate", "Protocolo Noturno: A Hora do Lobo", "Protocolo Noturno: Sem Bandeira", "Protocolo Noturno: Diretriz Final"] },
  { id: "meridian-frontier", nome: "Meridiano", genre: "ficcao", studio: "Meridian Paramount Films", prefixos: ["Meridiano", "Meridiano: O Silêncio de Kepler", "Meridiano: Êxodo Solar", "Meridiano: A Órbita Sombria", "Meridiano: Filhos de Andrômeda", "Meridiano: O Último Horizonte"] },
  { id: "hollow-kingdom", nome: "O Reino Vazio", genre: "fantasia", studio: "Zenith Entertainment Group", prefixos: ["O Reino Vazio", "O Reino Vazio: A Coroa de Cinzas", "O Reino Vazio: A Rainha Sem Sombra", "O Reino Vazio: Sangue de Dragão", "O Reino Vazio: O Acerto de Contas"] },
  { id: "black-harbor", nome: "Porto Negro", genre: "thriller", studio: "Silverline Pictures", prefixos: ["Porto Negro", "Porto Negro: Águas Profundas", "Porto Negro: O Afogado de Dezembro", "Porto Negro: Maré Morta", "Porto Negro: Última Chamada"] },
  { id: "red-moon", nome: "Lua Vermelha", genre: "terror", studio: "Northbridge Motion Pictures", prefixos: ["Lua Vermelha", "Lua Vermelha: Depois do Anoitecer", "Lua Vermelha: Maré de Sangue", "Lua Vermelha: Os Filhos do Eclipse", "Lua Vermelha: O Despertar"] },
  // Franquias inspiradas no estilo das grandes séries de cada major (nomes originais).
  { id: "monarch-titans", nome: "Leviatã", genre: "monstro", studio: "Titan Crown Pictures", prefixos: ["Leviatã", "Leviatã: O Despertar das Profundezas", "Leviatã: Guerra dos Colossos", "Leviatã: A Terra Oca", "Leviatã: O Último Rugido"] },
  { id: "ghost-directive", nome: "Diretiva Fantasma", genre: "acao", studio: "Meridian Paramount Films", prefixos: ["Diretiva Fantasma", "Diretiva Fantasma: Operação Tempestade", "Diretiva Fantasma: O Homem de Vidro", "Diretiva Fantasma: Linha de Fogo", "Diretiva Fantasma: Zona Morta", "Diretiva Fantasma: A Última Missão"] },
  { id: "iron-colossus", nome: "Ferro Vivo", genre: "ficcao", studio: "Meridian Paramount Films", prefixos: ["Ferro Vivo", "Ferro Vivo: Núcleo Vermelho", "Ferro Vivo: Ferrugem", "Ferro Vivo: O Planeta Forja", "Ferro Vivo: Protocolo Ômega"] },
  { id: "primal-island", nome: "Ilha Primordial", genre: "aventura", studio: "Universal Crest Studios", prefixos: ["Ilha Primordial", "Ilha Primordial: O Vale das Garras", "Ilha Primordial: Terra de Ninguém", "Ilha Primordial: O Último Santuário", "Ilha Primordial: Predadores"] },
  { id: "pocket-pals", nome: "Turma do Sótão", genre: "animacao", studio: "Zenith Entertainment Group", prefixos: ["Turma do Sótão", "Turma do Sótão 2: Mudança de Casa", "Turma do Sótão 3: A Grande Fuga", "Turma do Sótão: Férias no Quintal"] },
  { id: "frostbound", nome: "Aurora Boreal", genre: "animacao", studio: "Zenith Entertainment Group", prefixos: ["Aurora Boreal", "Aurora Boreal 2: O Canto das Baleias", "Aurora Boreal: A Estrela do Norte"] },
  { id: "bad-partners", nome: "Parceiros do Perigo", genre: "comedia", studio: "Continental Crown Pictures", prefixos: ["Parceiros do Perigo", "Parceiros do Perigo 2: Agora é Pessoal", "Parceiros do Perigo 3: Lua de Mel Armada", "Parceiros do Perigo: Aposentadoria Forçada"] },
  { id: "last-bullet", nome: "Calibre", genre: "acao", studio: "Silverline Pictures", prefixos: ["Calibre", "Calibre II: Dívida de Sangue", "Calibre III: O Código dos Mortos", "Calibre IV: Réquiem", "Calibre: Bala de Prata"] },
  { id: "deadlock", nome: "Cativeiro", genre: "slasher", studio: "Northbridge Motion Pictures", prefixos: ["Cativeiro", "Cativeiro 2: Sem Saída", "Cativeiro 3: O Jogo Recomeça", "Cativeiro: Carne Fresca"] },
  { id: "ember-trials", nome: "Brasa", genre: "ficcao", studio: "Blue Harbor Studios", prefixos: ["Brasa", "Brasa: A Colheita", "Brasa: Cidade de Cinzas – Parte 1", "Brasa: Cidade de Cinzas – Parte 2", "Brasa: A Primeira Chama"] },
  { id: "summer-vows", nome: "Promessas de Verão", genre: "romance", studio: "Cobalt Meridian Media", prefixos: ["Promessas de Verão", "Promessas de Verão: Um Inverno em Lisboa", "Promessas de Verão: Para Sempre"] },
  // Dreadhouse: o terror barato que vira franquia em um fim de semana.
  { id: "the-cleansing", nome: "Doze Horas", genre: "terror", studio: "Dreadhouse Productions", prefixos: ["Doze Horas", "Doze Horas: Toque de Recolher", "Doze Horas: Voto de Sangue", "Doze Horas: Ano Um", "Doze Horas: Sem Amanhecer"] },
  { id: "static-night", nome: "Estática", genre: "horror", studio: "Dreadhouse Productions", prefixos: ["Estática", "Estática 2: Interferência", "Estática 3: Canal Morto", "Estática: A Primeira Transmissão", "Estática: A Última Gravação"] },
  { id: "hollowmask", nome: "Além da Porta", genre: "horror", studio: "Dreadhouse Productions", prefixos: ["Além da Porta", "Além da Porta: Capítulo 2", "Além da Porta: A Chave Perdida", "Além da Porta: O Quarto Vermelho"] },
  { id: "dollface", nome: "Bonequinha", genre: "slasher", studio: "Dreadhouse Productions", prefixos: ["Bonequinha", "Bonequinha 2.0", "Bonequinha: Reinicialização", "Bonequinha: Linha de Montagem"] },
];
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
