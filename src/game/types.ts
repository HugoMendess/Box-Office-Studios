export type RoleKey = "elenco" | "diretores" | "roteiristas";
export type CastRole = "protagonista" | "coadjuvante" | "apoio";
export type PersonStatus = "ativo" | "aposentado";
export type ProdStage =
  | "setup"
  | "writer"
  | "writing"
  | "director"
  | "cast"
  | "filming"
  | "ready"
  | "scheduled";
export type ReleaseStage = "cinema" | "vod" | "bluray" | "negotiate" | "streaming";
export type MarketStage = "upcoming" | "cinema" | "vod" | "bluray" | "streaming" | "catalog";
export type FilmStatus = "hit" | "flop" | "ok";
export type BudgetTier = "indie" | "medio" | "block";

export interface Person {
  id: string;
  nome: string;
  genero: "M" | "F";
  idade: number;
  fama: number;
  status: PersonStatus;
  roleKey: RoleKey;
  affin: Record<string, number>;
  skin: string;
  hair: string;
  bald: boolean;
  hairstyle: number;
  accessory: string | null;
}

export interface CastSlot {
  id: string;
  cache: number;
  role: CastRole;
}

export interface CrewSlot {
  id: string;
  cache: number;
}

export interface Reviews {
  critics: number;
  audience: number;
  cinema: string;
  tomato: string;
}

export interface StreamDeal {
  platform: string;
  weeks: number;
  bid: number;
  weekInDeal?: number;
}

export interface Offer {
  platform: string;
  bid: number;
}

export interface StreamRun {
  platform: string;
  /** Adiantamento pago na estreia. */
  upfront: number;
  /** Visualizações (milhões) na 1ª semana; as seguintes decaem. */
  baseViews: number;
  decay: number;
  week: number;
  weeks: number;
  /** Visualizações (milhões) e royalties de cada semana já paga. */
  views: number[];
  royalties: number[];
  /** Pagamento por visualização (US$). */
  rate: number;
  done?: boolean;
}

export interface Production {
  id: string;
  title: string;
  titulo: string;
  duration: string;
  rating: string;
  franchiseId?: string;
  franchise: string;
  customFranchise: string;
  tipoFilme: string;
  roteiroEstilo: string;
  genre: string;
  modo: "cinema" | "streaming";
  stage: ProdStage;
  weekInStage: number;
  writer: CrewSlot | null;
  dir: CrewSlot | null;
  cast: CastSlot[];
  filmBudget: number;
  marketing: number;
  marketingSelections: string[];
  producao: number;
  sequel: boolean;
  sequelOfId?: string;
  /** Filme-reunião: franquias do jogador reunidas num só filme. */
  crossover?: string[];
  /** Filme-reunião de uma franquia sua: nome da franquia reunida. */
  reunion?: string;
  platform: string;
  releaseYear: number;
  releaseWeek: number;
  releaseDateSelected?: boolean;
  reviews: Reviews | null;
  /** Sessão-teste paga: faixa aproximada da recepção, antes do embargo cair. */
  testScreening?: { critLo: number; critHi: number; audLo: number; audHi: number; cost: number; year: number; week: number };
  /** Refilmagens feitas depois da sessão-teste: tipo, custo e quanto a recepção mudou. */
  /** Estreia mundial num festival antes do lançamento: crítica revelada e buzz. */
  festival?: FestivalRun;
  /** Licenciamento de produtos e parceria promocional. */
  merch?: MerchDeal;
  /** Lançamento limitado: estreia em poucas salas e expande com o boca a boca. */
  limitedRelease?: boolean;
  reshoot?: { kind: "pontual" | "grande"; cost: number; weeks: number; done?: boolean; dCrit: number; dAud: number; trouble: boolean };
  /** Trailer oficial lançado na internet: views em 24h, recepção e efeito na estreia. */
  trailer?: { views: number; likes: number; reception: "love" | "ok" | "hate"; boost: number; weeksLeft: number; year: number; week: number };
  /** Trailers lançados (oficial/final/único) e o calendário previsto. */
  trailers?: TrailerDrop[];
  trailerPlan?: { kind: TrailerKind; at: number }[];
  trailerFeel?: number;
  trailerViral?: boolean;
  presale?: PresaleState;
  totalCost?: number;
  /** Dinheiro já comprometido/gasto durante a montagem da produção. */
  cashSpent?: number;
  quality?: number;
  dirName?: string;
  writerName?: string;
  castNames?: string[];
  acquisitionCost?: number;
  acquiredReady?: boolean;
  /** Filme comprado pronto: custo de produção pago ao estúdio vendedor. */
  acquisitionProdCost?: number;
  acquiredFrom?: string;
  /** Relatórios de tracking já emitidos (semanas antes da estreia). */
  trackingDone?: number[];
  trackingHistory?: TrackingPoint[];
  /** Verba livre de mídia escolhida pelo jogador (além dos canais). */
  customMarketing?: number;
  /** Qualidade do roteiro comprado no Mercado de Roteiros (0–100). */
  scriptQuality?: number;
}

export interface ScriptOffer {
  id: string;
  titulo: string;
  genreId: string;
  roteiroEstilo: string;
  logline: string;
  quality: number;
  price: number;
  writerId: string;
  writerNome: string;
  weeksLeft: number;
  rating: string;
  duration: string;
}

export interface RecordEntry {
  v: number;
  titulo: string;
  studio: string;
  year: number;
  filmId?: string;
  legacy?: boolean;
}

export interface BoxOfficeRecords {
  openingUS: RecordEntry;
  openingGlobal: RecordEntry;
  totalGlobal: RecordEntry;
  /** Maior fim de semana do mercado (todos os filmes somados). */
  weekendUS?: RecordEntry;
  weekendGlobal?: RecordEntry;
  /** Semana (absoluta) em que o recorde de fim de semana começou a ser medido. */
  weekendSeed?: number;
  /** Maior estreia (EUA) por gênero. */
  genreOpen?: Record<string, RecordEntry>;
  /** Histórico de quem já segurou cada recorde (mais recente primeiro). */
  history: { kind: "openingUS" | "openingGlobal" | "totalGlobal"; entry: RecordEntry }[];
}

export interface RivalUniverseState {
  filmes: number;
  equipes: number;
  desdeEquipe: number;
  fase: number;
  /** Empolgação do público com o universo (0,55–1,4): sobe com notas A, cai com B- para baixo. */
  hype: number;
  heroi: Record<string, number>;
  ultimo?: string;
  /** Próxima data de lançamento, em semana absoluta (ano * 52 + semana). */
  prox: number;
}

export type TrailerKind = "teaser" | "oficial" | "final" | "unico" | "comiccon";
export interface TrailerLogEntry { filmId: string; titulo: string; studio: string; genre: string; kind: TrailerKind; views: number; likes: number; reception: "love" | "ok" | "hate"; year: number; week: number; player: boolean; viral?: boolean; /** Views acumuladas (milhões) até a estreia. */ total?: number }
export interface TrailerDrop { kind: TrailerKind; views: number; likes: number; reception: "love" | "ok" | "hate"; boost: number; weeksLeft: number; year: number; week: number; /** Views acumuladas (milhões) até a estreia. */ total?: number }

export interface NewsItem {
  id: string;
  year: number;
  week: number;
  cat: "bilheteria" | "estreias" | "producao" | "mercado" | "bolsa" | "premios" | "estudio" | "recordes";
  studio: string;
  filmId?: string;
  tone: "up" | "down" | "neutral";
  /** Importância (capa do jornal = maior peso). */
  weight: number;
  headline: string;
  body: string;
}

export interface TrackingPoint {
  weeksLeft: number;
  low: number;
  mid: number;
  high: number;
  global: number;
  total: number;
  year: number;
  week: number;
}

export interface TrackingReport extends TrackingPoint {
  filmId: string;
  titulo: string;
  genreId: string;
  prevMid: number | null;
  inSeason: boolean;
  bestMonths: string;
  pressure: string;
  releaseYear: number;
  releaseWeek: number;
  critics?: number;
  competitors: { titulo: string; studioNome: string; openingUS: number; genreId: string }[];
}

export interface StockEvent {
  year: number;
  week: number;
  text: string;
  pct: number;
}

export interface PlayerStock {
  ticker: string;
  price: number;
  ipoPrice: number;
  /** Total de ações em circulação. */
  shares: number;
  /** Ações que pertencem ao fundador (jogador). */
  ownerShares: number;
  /** Preço no fechamento de cada semana. */
  history: number[];
  events: StockEvent[];
  lastIssueAbs: number | null;
  lastBuybackAbs: number | null;
  lowAlertAbs: number | null;
  /** Semana absoluta do último lançamento do jogador (cinema ou streaming). */
  lastReleaseAbs?: number;
  /** Maior cotação já atingida — base do risco de falência. */
  peakPrice?: number;
  /** Semanas seguidas com a ação abaixo da linha de falência. */
  distressWeeks?: number;
  idleAlertAbs?: number | null;
}

export interface BankruptcyInfo {
  year: number;
  week: number;
  price: number;
  peakPrice: number;
  idleWeeks: number;
  money: number;
}

export interface RivalStock {
  ticker: string;
  price: number;
  shares: number;
  history: number[];
}

export interface WeekendChartRow {
  id: string;
  titulo: string;
  studioNome: string;
  isPlayer: boolean;
  weekend: number;
  us: number;
  global: number;
  totalGlobal: number;
  change: number | null;
  isNew: boolean;
}

/** Resumo enxuto de um filme do jogador no fim de semana. */
export interface MyWeekendRow {
  id: string;
  titulo: string;
  us: number;
  global: number;
  totalGlobal: number;
  /** Posição no ranking dos EUA (null = saiu dos cinemas). */
  rank: number | null;
  prevRank: number | null;
  weekend: number;
  weeksAtTop: number;
  weeksInTop10: number;
  isNew: boolean;
}

export interface WeekendChart {
  year: number;
  week: number;
  rows: WeekendChartRow[];
  mine?: MyWeekendRow[];
  totalUS: number;
  totalGlobal?: number;
  playerGross: number;
  cashDelta: number;
}

/** Pré-venda de um filme: acumulado semana a semana até a estreia. */
export interface PresaleState { open?: number; final?: number; acc?: number; target?: number; window?: number; weeks?: number; open_news?: boolean; /** Global ÷ EUA da pré-venda. */ gmult?: number }

export interface PresaleEntry {
  filmId: string;
  /** Pré-venda somando todos os mercados. */
  global?: number;
  titulo: string;
  studio: string;
  genre: string;
  value: number;
  open?: number;
  projected: number;
  year: number;
  week: number;
  player: boolean;
}

export interface ActiveRelease {
  /** Teto de carreira mundial (sequências): as quedas aceleram perto dele. */
  globalCap?: number;
  satBoost?: number;
  id: string;
  titulo: string;
  /** Posição atual no ranking semanal dos EUA. */
  chartRank?: number | null;
  prevChartRank?: number | null;
  weeksAtTop?: number;
  weeksInTop10?: number;
  /** Já foi exibido como "saiu dos cinemas" no resumo semanal. */
  chartGone?: boolean;
  title: string;
  genreId: string;
  genreNome: string;
  franchise: string;
  duration: string;
  rating: string;
  franchiseId?: string;
  filmBudget: number;
  marketing: number;
  tier: string;
  cost: number;
  actorNome: string;
  dirNome: string;
  writerNome: string;
  castNames: string[];
  castIds: { id: string; role: CastRole }[];
  dirId: string;
  writerId: string;
  stage: ReleaseStage;
  trailers?: TrailerDrop[];
  reunion?: string;
  crossover?: string[];
  weekInStage: number;
  extWeeks: number;
  cinemaWeeksTotal: number;
  /** Janela ajustada automaticamente: encurtada (fracasso) ou estendida (sucesso). */
  runAdjust?: "short" | "long";
  /** Custo extra pago para manter o filme mais semanas em cartaz. */
  runCost?: number;
  /** Formatos de exibição (IMAX, 3D). */
  formats?: string[];
  vodWeeksTotal: number;
  blurayWeeksTotal: number;
  streamingWeeksNeeded: number;
  streamingWeeksDone: number;
  streamHistory: StreamDeal[];
  streamingRecord?: { rank: number; year: number; platform: string };
  offers: Offer[] | null;
  currentDeal: StreamDeal | null;
  weeklyUS: number[];
  weeklyIntl: number[];
  weeklyGlobal: number[];
  weeklyCinemaGross: number[];
  weekdayUS?: number[];
  weekdayIntl?: number[];
  weekdayGlobal?: number[];
  dropFactor: number;
  /** Fenômeno de boca a boca (terror barato com nota A+): cresce nas primeiras semanas. */
  sleeper?: boolean;
  /** Fôlego do boca a boca (terror bem avaliado): achata as quedas semanais. */
  hold?: number;
  festivalPrize?: string;
  festivalBuzz?: number;
  merch?: MerchDeal;
  limitedRelease?: boolean;
  /** Versão do diretor / edição estendida para o home video. */
  extendedCut?: { cost: number; boost: number };
  intlMult: number;
  intlLegs?: number;
  quality: number;
  critics: number;
  audience: number;
  cinemaScore: string;
  studioRevenueTotal: number;
  vodRevenue: number;
  blurayRevenue: number;
  theatrical: number;
  theatricalUS: number;
  theatricalIntl: number;
  theatricalGlobal: number;
  previewUS: number;
  previewIntl: number;
  previewGlobal: number;
  openingUS?: number;
  openingGlobal?: number;
  releaseDate?: string;
  week: number;
  ano: number;
  releaseWeek: number;
  releaseYear: number;
  justReleased?: boolean;
  finished?: boolean;
  won?: boolean;
  nominations?: string[];
  awards?: string[];
  profit?: number;
  grossRevenue?: number;
  productionBudget?: number;
  rereleaseHistory?: { year: number; week: number; weekends: number; cost: number; us: number; intl: number; global: number; weeklyUS?: number[]; weeklyIntl?: number[]; weeklyGlobal?: number[] }[];
  lastRereleaseYear?: number;
  lifetimeGross?: number;
  studioNome?: string;
  isPlayer?: boolean;
  sequelOfId?: string;
}

export type MerchTier = "local" | "global";
export interface MerchDeal { tier: MerchTier; partner: string; advance: number; rate: number; appeal: number; promo: number; earned?: number; paid?: number }

export type FestivalId = "cannes" | "sundance" | "toronto";
export interface FestivalRun { id: FestivalId; name: string; year: number; week: number; score: number; buzz: number; reaction: string; prize?: string }

export interface HistoryFilm {
  /** Prêmio conquistado em festival antes da estreia (pesa nas premiações). */
  festivalPrize?: string;
  festivalBuzz?: number;
  /** Receita de produtos licenciados (adiantamento + royalties). */
  merchRevenue?: number;
  limitedRelease?: boolean;
  id: string;
  titulo: string;
  title: string;
  genre: string;
  genreId: string;
  franchise?: string;
  duration?: string;
  rating?: string;
  filmBudget?: number;
  marketing?: number;
  tier: string;
  cost: number;
  theatrical: number;
  theatricalUS?: number;
  theatricalIntl?: number;
  theatricalGlobal?: number;
  previewUS?: number;
  previewIntl?: number;
  previewGlobal?: number;
  openingUS?: number;
  openingGlobal?: number;
  releaseDate?: string;
  lifetimeGross: number;
  studioRevenue: number;
  profit: number;
  critics: number;
  audience: number;
  cinemaScore?: string;
  status: FilmStatus;
  actorNome: string;
  dirNome: string;
  writerNome: string;
  castNames: string[];
  castIds?: { id: string; role: CastRole }[];
  dirId?: string;
  writerId?: string;
  phases: { n: string; v: number }[];
  grossWeeks: number[];
  weeklyUS?: number[];
  weeklyIntl?: number[];
  weeklyGlobal?: number[];
  streamHistory?: StreamDeal[];
  /** Filme original de streaming: royalties semanais por visualização (100% do estúdio). */
  streamRun?: StreamRun;
  /** Filme-reunião: os protagonistas da franquia num só filme. */
  reunion?: string;
  crossover?: string[];
  formats?: string[];
  /** Trailers lançados antes da estreia. */
  trailers?: TrailerDrop[];
  boxOfficeRecords?: { category: string; rank: number; year: number }[];
  streamingRecord?: { rank: number; year: number; platform: string };
  rivalNome: string;
  rivalGross: number;
  rivalTitle: string;
  rereleases: number;
  week: number;
  ano: number;
  releaseWeek?: number;
  releaseYear?: number;
  won: boolean;
  nominations?: string[];
  awards?: string[];
  acquired?: boolean;
  studioNome?: string;
  vodRevenue?: number;
  blurayRevenue?: number;
  originalTheatricalUS?: number;
  originalTheatricalIntl?: number;
  originalTheatricalGlobal?: number;
  lastRereleaseYear?: number;
  lastRereleaseWeek?: number;
  rereleaseEligibilityNotified?: boolean;
  pendingRerelease?: { year: number; week: number; weekends: number; cost: number };
  rereleaseActive?: { year: number; startWeek: number; weekends: number; currentWeekend: number; us: number; intl: number; global: number; weeklyUS?: number[]; weeklyIntl?: number[]; weeklyGlobal?: number[]; dropFactor?: number; targetGlobal?: number };
  rereleaseHistory?: { year: number; week: number; weekends: number; cost: number; us: number; intl: number; global: number; weeklyUS?: number[]; weeklyIntl?: number[]; weeklyGlobal?: number[] }[];
  grossRevenue?: number;
  isPlayer?: boolean;
  sequelOfId?: string;
}

export interface MarketFilm {
  trailers?: TrailerDrop[];
  trailerPlan?: { kind: TrailerKind; at: number }[];
  trailerFeel?: number;
  trailerViral?: boolean;
  presale?: PresaleState;
  id: string;
  titulo: string;
  title: string;
  studioNome: string;
  genreId: string;
  genre: string;
  franchise: string;
  duration: string;
  rating: string;
  franchiseId?: string;
  filmBudget: number;
  marketing: number;
  critics: number;
  audience: number;
  cinemaScore: string;
  tomato: string;
  releaseYear: number;
  releaseWeek: number;
  stage: MarketStage;
  weekInStage: number;
  cinemaWeeksTotal: number;
  weeklyUS: number[];
  weeklyIntl: number[];
  weeklyGlobal: number[];
  weekdayUS?: number[];
  weekdayIntl?: number[];
  weekdayGlobal?: number[];
  intlMult?: number;
  intlLegs?: number;
  dropFactor?: number;
  sleeper?: boolean;
  hold?: number;
  theatrical: number;
  theatricalUS?: number;
  theatricalIntl?: number;
  theatricalGlobal?: number;
  previewUS?: number;
  previewIntl?: number;
  previewGlobal?: number;
  openingUS?: number;
  openingGlobal?: number;
  releaseDate?: string;
  lifetimeGross: number;
  opening: number;
  isPlayer: boolean;
  won: boolean;
  nominations?: string[];
  awards?: string[];
  dirNome: string;
  writerNome: string;
  castNames: string[];
  vodRevenue?: number;
  blurayRevenue?: number;
  originalTheatricalUS?: number;
  originalTheatricalIntl?: number;
  originalTheatricalGlobal?: number;
  lastRereleaseYear?: number;
  lastRereleaseWeek?: number;
  pendingRerelease?: { year: number; week: number; weekends: number; cost: number };
  rereleaseActive?: { year: number; startWeek: number; weekends: number; currentWeekend: number; us: number; intl: number; global: number; weeklyUS?: number[]; weeklyIntl?: number[]; weeklyGlobal?: number[]; dropFactor?: number; targetGlobal?: number };
  rereleaseHistory?: { year: number; week: number; weekends: number; cost: number; us: number; intl: number; global: number; weeklyUS?: number[]; weeklyIntl?: number[]; weeklyGlobal?: number[] }[];
  grossRevenue?: number;
  streamHistory?: StreamDeal[];
  currentDeal?: StreamDeal | null;
}

export interface ChartEntry {
  titulo: string;
  plataforma?: string;
  viewScore: number;
  semanas: number;
  isPlayer: boolean;
  filmId?: string;
  studioNome?: string;
}

export interface Auction {
  id: string;
  studioNome: string;
  titulo: string;
  genreId: string;
  weeksLeft: number;
  bid: number;
  bidder: string | null;
  duration?: string;
  rating?: string;
  critics?: number;
  audience?: number;
  cinemaScore?: string;
  tomato?: string;
  /** Quanto o filme custou para ser feito (reembolsado pelo comprador). */
  productionCost?: number;
  /** Preço para levar na hora, sem esperar o fechamento. */
  buyNow?: number;
  /** Estúdios interessados e seus tetos secretos. */
  rivals?: { studio: string; max: number }[];
  bids?: { who: string; val: number; year: number; week: number }[];
}

export interface WeekReport {
  week: number;
  ano: number;
  us: number;
  intl: number;
  global: number;
  filmId?: string;
  titulo?: string;
  rerelease?: boolean;
}

export interface StudioBooks {
  nome: string;
  icone: string;
  tier: string;
  cash: number;
  lifetimeUS: number;
  lifetimeGlobal: number;
  yearUS: number;
  yearGlobal: number;
}

export interface NewsFlash {
  id: string;
  kind: "milestone" | "yearend" | "awards";
  title: string;
  text: string;
}

export interface YearEndReport {
  year: number;
  us: number;
  global: number;
  lastUs: number;
  lastGlobal: number;
}

export interface AwardNominee {
  filmId: string;
  titulo: string;
  studioNome: string;
  isPlayer: boolean;
  critics: number;
  audience: number;
  personNome?: string;
}

export interface AwardCategory {
  id: string;
  name: string;
  nominees: AwardNominee[];
  winnerId: string;
}

export interface AwardSeason {
  year: number;
  categories: AwardCategory[];
}

export interface GameAction {
  type: string;
  [key: string]: unknown;
}

export interface GameState {
  /** Campanhas de premiação por filme do jogador: 1 = focada, 2 = agressiva. */
  awardsCampaigns?: Record<string, number>;
  studio: string;
  icon: string;
  startYear: number;
  money: number;
  startBudget: number;
  rep: number;
  filme: number;
  ano: number;
  week: number;
  history: HistoryFilm[];
  achievements: { id: string; txt: string }[];
  people: { elenco: Person[]; diretores: Person[]; roteiristas: Person[] };
  contracts: Record<string, { cache: number; remaining: number; type: number }>;
  productions: Production[];
  managingProduction: string | null;
  newProd: {
    genre: string;
    modo: "cinema" | "streaming";
    title: string;
    duration: string;
    rating: string;
    franchise: string;
    customFranchise: string;
    tipoFilme: string;
    roteiroEstilo: string;
    filmBudget: number;
    marketing: number;
    marketingSelections: string[];
  };
  auctions: Auction[];
  studioTab: string;
  activeReleases: ActiveRelease[];
  scheduledReleases: Production[];
  viewingRelease: string | null;
  viewingFilm: string | null;
  viewingFranchise: string | null;
  viewingStudio: string | null;
  vodCharts: ChartEntry[];
  chartsTab: string;
  viewingPlatform: string | null;
  viewingPerson: { id: string; role: "elenco" } | null;
  navHistory?: Array<{ view: string; viewingFilm: string | null; viewingFranchise: string | null; viewingStudio: string | null; viewingPlatform: string | null; viewingPerson: { id: string; role: "elenco" } | null }>;
  platformCatalog: Record<string, ChartEntry[]>;
  genreTrends: Record<string, number>;
  event: string;
  lastResult: HistoryFilm | null;
  ended: boolean;
  /** Estúdio faliu: fim de jogo. */
  bankrupt?: BankruptcyInfo | null;
  view: string;
  picker: {
    role: RoleKey;
    gtab: string;
    q: string;
    detail: string | null;
    roleChoice?: boolean;
    pendingCache?: number;
    pendingContractType?: number;
    ageMin?: number;
    ageMax?: number;
    genre?: string;
    page?: number;
    /** Vaga do elenco já definida ao abrir (pula o passo "qual papel?"). */
    castRole?: CastRole;
    sort?: "rec" | "fit" | "fama" | "cheap";
    onlyAvail?: boolean;
  } | null;
  streamCharts: ChartEntry[];
  showCalendar: boolean;
  showAwards: boolean;
  awardsResult: {
    none?: boolean;
    player?: boolean;
    titulo?: string;
    dirNome?: string;
    writerNome?: string;
    actorNome?: string;
    bonus?: number;
    yourBest?: string | null;
  } | null;
  awardsHistory: AwardSeason[];
  boxOfficeModal: WeekReport[] | null;
  boxOfficeSelectedYear?: number;
  boxOfficeSelectedWeek?: number;
  boxOfficeRanking?: string;
  listSearchContext?: { tomatoesTab?: "all" | "mine"; tomatoesQuery?: string; crowdQuery?: string };
  weekReports: WeekReport[];
  toast: { msg: string; kind: string; key: number } | null;
  confirm: { msg: string; action: GameAction } | null;
  rivals: { nome: string; total: number }[];
  marketFilms: MarketFilm[];
  releasedFilms: HistoryFilm[];
  nowPlayingTab: "cartaz" | "proximos";
  studioBooks: Record<string, StudioBooks>;
  newsQueue: NewsFlash[];
  activeFlash: NewsFlash | null;
  /** Notícia aberta para leitura (página da matéria). */
  viewingNews?: string | null;
  /** Notícias que aparecem como aviso (seu estúdio e recordes). */
  newsToasts?: string[];
  yearBoxOfficeUS: number;
  yearBoxOfficeGlobal: number;
  lastYearBoxOfficeUS: number;
  lastYearBoxOfficeGlobal: number;
  yearEndReport: YearEndReport | null;
  milestonesHit: string[];
  /** Nível de cada instalação do estúdio (ver FACILITIES em constants). */
  facilities?: Record<string, number>;
  /** Roteiros prontos à venda (Mercado de Roteiros). */
  scriptMarket?: ScriptOffer[];
  /** Ranking do último fim de semana (exibido após avançar a semana). */
  lastWeekend?: WeekendChart | null;
  /** Caixa no fim de cada semana (últimas 52) — usado nos gráficos da Sede. */
  cashHistory?: number[];
  /** Obra de instalação em andamento (só uma por vez). */
  construction?: { id: string; toLevel: number; weeksLeft: number; total: number; cost: number } | null;
  /** Jornal do jogo (The Hollywood Ledger). */
  newsFeed?: NewsItem[];
  /** Trailer mais visto em 24h (milhões de views). */
  trailerRecord?: { views: number; titulo: string; studio: string; year?: number };
  /** Ano da última Comic Con realizada (evita repetir). */
  comicConYear?: number;
  /** Painéis da Comic Con por ano (seus filmes e os dos rivais). */
  comicCon?: { year: number; week: number; panels: { filmId?: string; titulo: string; studio: string; genre: string; views: number; likes: number; player: boolean; hall: string }[] }[];
  /** Histórico de trailers lançados (para rankings e recordes). */
  trailerLog?: TrailerLogEntry[];
  /** Maior pré-venda de ingressos do ano (US$). */
  presaleBest?: { year: number; value: number; titulo: string; studio: string };
  /** Histórico de pré-vendas (balanço final), para o ranking de todos os tempos. */
  presaleLog?: PresaleEntry[];
  newsFlags?: string[];
  records?: BoxOfficeRecords;
  /** Estado dos universos compartilhados de heróis dos rivais (calendário, fase, hype). */
  rivalUniverses?: Record<string, RivalUniverseState>;
  /** Relatórios de tracking aguardando exibição. */
  pendingTracking?: TrackingReport[];
  /** Carreira do produtor: XP, nível e marcos concluídos. */
  career?: {
    xp: number;
    level: number;
    done: Record<string, { year: number; week: number }>;
    stats: { no1Weekends: number; no1Streak: number; bestNo1Streak: number; yearsNo1: number };
    pendingLevelUp: { level: number; rewards: string[]; from?: number; cash?: number; rep?: number; perks?: string[] } | null;
  };
  /** Ação do estúdio do jogador na Bolsa de Hollywood. */
  stock?: PlayerStock;
  /** Cotações dos estúdios rivais. */
  stockMarket?: Record<string, RivalStock>;
  /** Rank de carreira alcançado (nunca regride). Ver progression.ts. */
  rankIdx?: number;
  /** Rank recém-alcançado, aguardando a tela de promoção. */
  pendingPromotion?: number | null;
  version?: number;
}
