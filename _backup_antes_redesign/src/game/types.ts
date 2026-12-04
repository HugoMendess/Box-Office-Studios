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
  platform: string;
  releaseYear: number;
  releaseWeek: number;
  releaseDateSelected?: boolean;
  reviews: Reviews | null;
  totalCost?: number;
  /** Dinheiro já comprometido/gasto durante a montagem da produção. */
  cashSpent?: number;
  quality?: number;
  dirName?: string;
  writerName?: string;
  castNames?: string[];
  acquisitionCost?: number;
  acquiredReady?: boolean;
}

export interface ActiveRelease {
  id: string;
  titulo: string;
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
  weekInStage: number;
  extWeeks: number;
  cinemaWeeksTotal: number;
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
  intlMult: number;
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

export interface HistoryFilm {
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
}

export interface MarketFilm {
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
  yearBoxOfficeUS: number;
  yearBoxOfficeGlobal: number;
  lastYearBoxOfficeUS: number;
  lastYearBoxOfficeGlobal: number;
  yearEndReport: YearEndReport | null;
  milestonesHit: string[];
  version?: number;
}
