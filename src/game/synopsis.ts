import { hashStr, seededRand } from "./helpers";
import type { GameState } from "./types";

/* ------------------------------------------------------------------ */
/* Sinopses: geradas a partir do título, do gênero e da franquia.      */
/* Em franquias, cada capítulo continua a história do anterior e todos  */
/* caminham para a mesma trama principal (a "bíblia" da saga).          */
/* ------------------------------------------------------------------ */

type Rng = () => number;
const pick = <T,>(r: Rng, a: T[]): T => a[Math.floor(r() * a.length) % a.length];

type Name = { n: string; f: boolean };
const HEROES: Name[] = [
  { n: "Ana Valente", f: true }, { n: "Leo Duarte", f: false }, { n: "Marina Rocha", f: true }, { n: "Rafael Moreau", f: false },
  { n: "Clara Vargas", f: true }, { n: "Davi Castro", f: false }, { n: "Helena Ferraz", f: true }, { n: "Tomás Reyes", f: false },
  { n: "Íris Sato", f: true }, { n: "Caio Lins", f: false }, { n: "Lívia Kane", f: true }, { n: "Gael Albuquerque", f: false },
  { n: "Nina Torres", f: true }, { n: "Bruno Kessler", f: false }, { n: "Elisa Monteiro", f: true }, { n: "Theo Navarro", f: false },
  { n: "Júlia Brandt", f: true }, { n: "Miguel Okafor", f: false }, { n: "Sofia Lacerda", f: true }, { n: "Arthur Vance", f: false },
];
const ALLIES: Name[] = [
  { n: "a hacker Zoe", f: true }, { n: "o veterano Gus", f: false }, { n: "a capitã Reyes", f: true }, { n: "o jovem Pip", f: false },
  { n: "a doutora Amara", f: true }, { n: "o mentor Elias", f: false }, { n: "a irmã Bia", f: true }, { n: "o piloto Dante", f: false },
  { n: "a ladra Mika", f: true }, { n: "o fiel Otto", f: false },
];
const CODENAMES = ["Aurora", "Vigia", "Centelha", "Falcão Negro", "Tempestade", "Sentinela", "Égide", "Cometa", "Lâmina Rubra", "Eclipse", "Titã de Aço", "Fênix"];

type Group = "super" | "acao" | "ficcao" | "fantasia" | "terror" | "comedia" | "romance" | "drama" | "animacao";
function groupOf(genre: string): Group {
  const g = String(genre || "").toLowerCase();
  if (g === "super") return "super";
  if (["acao", "thriller", "suspense", "crime", "western"].includes(g)) return "acao";
  if (g === "ficcao") return "ficcao";
  if (["fantasia", "aventura"].includes(g)) return "fantasia";
  if (["terror", "horror", "slasher", "monstro"].includes(g)) return "terror";
  if (["comedia", "holiday"].includes(g)) return "comedia";
  if (["romance", "musical"].includes(g)) return "romance";
  if (g === "animacao") return "animacao";
  return "drama";
}

/** Vocabulário de cada grupo de gêneros. */
const VOCAB: Record<Group, { role: [string, string][]; incident: string[]; setting: string[]; villain: string[]; threat: string[]; finale: string[] }> = {
  super: {
    role: [["um entregador comum", "uma entregadora comum"], ["um policial veterano", "uma policial veterana"], ["um cientista brilhante", "uma cientista brilhante"], ["um jornalista teimoso", "uma jornalista teimosa"], ["um ex-soldado", "uma ex-soldado"]],
    incident: ["um acidente num laboratório secreto lhe dá poderes que não consegue controlar", "um meteoro cai sobre a cidade e desperta algo adormecido em seu sangue", "descobre ser herdeiro de um legado heroico escondido há gerações", "sobrevive a um ataque impossível e acorda mudado para sempre"],
    setting: ["uma metrópole à beira do colapso", "Nova Aurora, a cidade que nunca dorme", "uma capital tomada pelo crime", "o coração de uma Nova York futurista"],
    villain: ["o Arquiteto", "Malek, o Devorador", "a Dama Cinzenta", "Vorag", "Doutora Nyx", "o Conde Vesper", "Seraphis", "o Coletor"],
    threat: ["um culto que pretende abrir uma fenda entre dimensões", "uma corporação que fabrica super-soldados em segredo", "uma entidade cósmica que se alimenta de mundos inteiros", "um plano para apagar todos os heróis da história"],
    finale: ["a batalha que vai decidir o destino do planeta", "o confronto final que todos temiam", "a guerra que vai unir — ou destruir — os maiores heróis do mundo"],
  },
  acao: {
    role: [["um ex-agente aposentado", "uma ex-agente aposentada"], ["um motorista de fuga", "uma motorista de fuga"], ["um detetive caído em desgraça", "uma detetive caída em desgraça"], ["um mercenário cansado", "uma mercenária cansada"], ["um negociador de reféns", "uma negociadora de reféns"]],
    incident: ["a filha de um velho amigo é sequestrada diante de seus olhos", "uma missão de rotina termina numa emboscada mortal", "recebe um dossiê que ninguém deveria ter visto", "é acusado de um crime que não cometeu"],
    setting: ["as ruas de Lisboa", "os portos de Marselha", "uma Hong Kong encharcada de chuva", "o deserto entre o México e o Texas", "os telhados de Istambul"],
    villain: ["o traficante Ruiz", "Kael Morrow", "o Barão", "a operadora conhecida como Corvo", "Sergei Volkov", "o Fantasma de Praga"],
    threat: ["uma rede de corrupção que controla metade da polícia", "um sindicato internacional que vende segredos de Estado", "uma conspiração para derrubar o governo", "um cartel que nunca deixa testemunhas"],
    finale: ["o último trabalho antes de pendurar as armas", "o acerto de contas que vem sendo adiado há anos", "a missão da qual não há como voltar"],
  },
  ficcao: {
    role: [["um engenheiro de bordo", "uma engenheira de bordo"], ["um piloto de carga", "uma piloto de carga"], ["um linguista", "uma linguista"], ["um soldado colonial", "uma soldado colonial"], ["uma androide recém-ativada", "uma androide recém-ativada"]],
    incident: ["capta um sinal vindo de onde nada deveria existir", "acorda do sono criogênico décadas antes do previsto", "encontra uma nave abandonada à deriva no cinturão", "descobre que a Terra escondeu uma verdade sobre as colônias"],
    setting: ["a estação orbital Hélios", "uma colônia em Marte", "os confins da galáxia", "uma Terra devastada pela seca", "a nave-geração Arca IX"],
    villain: ["a inteligência artificial ÉDEN", "o almirante Krayt", "os Sem-Rosto", "a Corporação Halden", "a colmeia alienígena"],
    threat: ["uma invasão que começou séculos atrás", "uma IA que decidiu que a humanidade é o problema", "a guerra entre a Terra e as colônias", "um portal que leva a outro tempo"],
    finale: ["a última chance de salvar a espécie humana", "a viagem sem retorno ao centro do mistério", "o confronto que vai decidir quem herda as estrelas"],
  },
  fantasia: {
    role: [["um jovem ferreiro", "uma jovem ferreira"], ["um príncipe exilado", "uma princesa exilada"], ["um aprendiz de mago", "uma aprendiz de feiticeira"], ["um caçador de relíquias", "uma caçadora de relíquias"], ["um órfão do porto", "uma órfã do porto"]],
    incident: ["herda um mapa que leva a terras esquecidas", "desperta um poder ancestral numa noite de lua vermelha", "vê sua aldeia ser queimada por criaturas das sombras", "recebe a visita de um dragão que fala"],
    setting: ["o reino de Eldoria", "as Ilhas de Valmyr", "a floresta de Avalon", "as montanhas nórdicas de Hrafn", "a cidade flutuante de Lumen"],
    villain: ["o Rei Pálido", "a bruxa Morgause", "o necromante Vael", "o Senhor das Cinzas", "a Rainha do Gelo Eterno"],
    threat: ["uma profecia que anuncia o fim da era dos reis", "um exército de mortos que desperta a cada eclipse", "a guerra entre os reinos dos homens e das fadas", "uma antiga magia que está morrendo"],
    finale: ["a batalha final pelo destino de todos os reinos", "a última jornada até o trono das sombras", "o cumprimento da profecia"],
  },
  terror: {
    role: [["um pai recém-viúvo", "uma mãe recém-viúva"], ["um estudante de medicina", "uma estudante de medicina"], ["um padre em crise de fé", "uma enfermeira do plantão noturno"], ["um investigador paranormal", "uma investigadora paranormal"]],
    incident: ["se muda para uma casa barata demais para ser verdade", "encontra uma fita gravada que ninguém deveria assistir", "ouve passos no sótão de uma casa onde mora sozinho", "volta à cidade natal para o enterro de um irmão"],
    setting: ["uma cidadezinha isolada no inverno", "um hospital psiquiátrico desativado", "uma fazenda no meio do nada", "um acampamento à beira do lago"],
    villain: ["a entidade chamada Marrow", "o Homem do Sorriso", "a Noiva da Ponte", "o que vive no porão", "a família Harrow"],
    threat: ["uma maldição que passa de geração em geração", "um pacto feito há cem anos", "algo que desperta toda vez que alguém diz seu nome", "um ritual que ainda não terminou"],
    finale: ["a última noite antes que a maldição se complete", "o retorno ao lugar onde tudo começou"],
  },
  comedia: {
    role: [["um vendedor fracassado", "uma vendedora fracassada"], ["um padrinho de casamento", "uma madrinha de casamento"], ["um professor de autoescola", "uma professora de autoescola"], ["um ex-astro mirim", "uma ex-estrela mirim"]],
    incident: ["herda uma fortuna com uma condição absurda no testamento", "precisa fingir ser outra pessoa durante um fim de semana", "é obrigado a dividir a casa com o sogro", "aposta tudo numa ideia genial e terrivelmente ruim"],
    setting: ["uma viagem de carro até a Flórida", "um resort que já viu dias melhores", "o casamento mais caótico do ano", "uma pequena cidade do interior"],
    villain: ["o cunhado perfeito", "a chefe impossível", "o vizinho rival", "um ganso extremamente territorial"],
    threat: ["uma confusão que só cresce a cada mentira", "um segredo de família que todo mundo já sabe", "a pior semana de férias da história"],
    finale: ["a última grande confusão da família", "o reencontro que ninguém pediu"],
  },
  romance: {
    role: [["um chef em início de carreira", "uma chef em início de carreira"], ["um músico de bar", "uma pianista de bar"], ["um arquiteto viúvo", "uma livreira sonhadora"], ["um fotógrafo de viagem", "uma tradutora"]],
    incident: ["reencontra o primeiro amor num aeroporto em Paris", "troca de apartamento por um verão com um desconhecido", "recebe cartas antigas endereçadas a outra pessoa", "é obrigado a dividir uma mesa de trabalho com o rival"],
    setting: ["uma Paris chuvosa", "um vilarejo na costa italiana", "o Rio de Janeiro em pleno carnaval", "uma Nova York coberta de neve"],
    villain: ["o noivo perfeito demais", "uma família contra o casamento", "o tempo e a distância", "uma promessa feita no passado"],
    threat: ["um amor que nunca teve o momento certo", "uma escolha entre o coração e a carreira", "segredos que podem separar os dois para sempre"],
    finale: ["o último verão para decidir o futuro", "o dia do casamento"],
  },
  drama: {
    role: [["um professor de escola pública", "uma professora de escola pública"], ["um ex-boxeador", "uma ex-atleta olímpica"], ["um advogado de causas perdidas", "uma advogada de causas perdidas"], ["um imigrante recém-chegado", "uma imigrante recém-chegada"]],
    incident: ["descobre que tem pouco tempo para consertar os erros da vida", "aceita o caso que ninguém mais quer", "volta para a casa da família depois de vinte anos", "precisa criar sozinho os filhos do irmão"],
    setting: ["uma cidade operária em crise", "o interior de Minas Gerais nos anos 1970", "um tribunal de Chicago", "uma comunidade de pescadores"],
    villain: ["um sistema que não perdoa", "o próprio passado", "uma empresa poderosa", "o luto"],
    threat: ["uma história de redenção", "a luta por justiça", "o peso das escolhas de uma família inteira"],
    finale: ["o capítulo final de uma vida extraordinária", "o reencontro que todos esperavam"],
  },
  animacao: {
    role: [["um ratinho cozinheiro", "uma raposinha inventora"], ["um robô de limpeza", "uma nuvem curiosa"], ["um dragãozinho medroso", "uma tartaruga aventureira"], ["um brinquedo esquecido", "uma boneca corajosa"]],
    incident: ["se perde da família no primeiro dia de viagem", "descobre um mundo secreto debaixo da cidade", "decide provar que até os pequenos podem ser heróis", "faz amizade com o maior inimigo da sua espécie"],
    setting: ["uma floresta mágica", "o fundo do oceano", "uma cidade de brinquedos", "as nuvens acima do mundo"],
    villain: ["o Barão Ferrugem", "a gata Madame Unha", "o Rei dos Ratos", "a Tempestade Cinzenta"],
    threat: ["um plano para acabar com a magia do mundo", "uma tempestade que ameaça o lar de todos", "o segredo que une todos os bichos da floresta"],
    finale: ["a maior aventura de todas", "a despedida que vai fazer todo mundo chorar"],
  },
};

/** Elementos inspirados por palavras do título. */
const TITLE_HOOKS: [RegExp, string][] = [
  [/coroa|crown/i, "uma coroa perdida que dá poder sobre todos os reinos"],
  [/espada|lâmina|blade|sword/i, "uma lâmina forjada para matar um único inimigo"],
  [/cristal|crystal/i, "um cristal antigo capaz de reescrever o destino"],
  [/noite|night/i, "uma noite que parece não ter fim"],
  [/sangue|sangrent|blood/i, "um rastro de sangue que leva a um segredo de família"],
  [/reino|império|kingdom|empire/i, "um império que se ergue das ruínas"],
  [/amanhã|futuro|tomorrow|future/i, "uma mensagem enviada do futuro"],
  [/verão|summer/i, "um verão que vai mudar tudo"],
  [/inverno|gelo|neve|winter|ice|frozen/i, "um inverno eterno que avança sobre o mundo"],
  [/fogo|chama|inferno|fire|flame/i, "um incêndio que não pode ser apagado"],
  [/sombra|shadow|treva|dark/i, "uma sombra que se espalha onde a luz não alcança"],
  [/lua|moon/i, "a lua que se tinge de vermelho a cada século"],
  [/sol|sun|aurora/i, "o último amanhecer antes do fim"],
  [/família|family|irmã|irmão|pai|mãe/i, "os laços de uma família à beira de se partir"],
  [/vingança|revenge|acerto/i, "uma vingança planejada durante anos"],
  [/guerra|war|batalha|battle/i, "uma guerra que ninguém pode vencer sozinho"],
  [/retorno|volta|return|returns/i, "o retorno de alguém que todos acreditavam morto"],
  [/legado|herança|legacy/i, "o legado deixado por quem veio antes"],
  [/origem|gênese|origin|begins/i, "a verdade sobre a própria origem"],
  [/despertar|awakening|rise|ascens/i, "um poder que finalmente desperta"],
  [/último|última|final|fim|endgame|last/i, "a última chance de pôr um fim a tudo"],
  [/código|protocolo|code|protocol/i, "um código capaz de derrubar todos os sistemas do planeta"],
  [/cidade|city|metrópole/i, "uma cidade que guarda segredos em cada esquina"],
  [/mar|oceano|ocean|sea|abismo/i, "algo antigo que desperta no fundo do oceano"],
  [/estrela|star|galáxia|galaxy|cosmos/i, "uma estrela que está prestes a se apagar"],
  [/casa|house|lar|home/i, "uma casa onde ninguém consegue ficar por muito tempo"],
  [/amor|love|coração|heart/i, "um amor capaz de desafiar o tempo"],
  [/dragão|dragon/i, "o último dragão vivo"],
  [/robô|robo|máquina|machine|transform/i, "máquinas gigantes que escondem uma guerra antiga"],
];

const FINAL_RE = /\b(final|fim|último|última|endgame|conclus|the end|last)\b/i;

function bareTitle(t: string) {
  return String(t || "").split(":")[0].replace(/\s+(\d+|[IVX]+)\s*$/i, "").trim();
}

const SECRETS = ["um segredo que pode mudar tudo", "uma pista que ninguém esperava", "uma arma esquecida há décadas", "uma testemunha que sabe demais", "uma verdade enterrada há anos"];
function hookFor(title: string, r: Rng) {
  const found = TITLE_HOOKS.find(([re]) => re.test(title));
  return found ? found[1] : pick(r, SECRETS);
}

const CLOSERS: Record<Group, string[]> = {
  super: ["Nada será como antes.", "O mundo precisa de um herói — mesmo que seja o mais improvável.", "Todo poder tem um preço."],
  acao: ["O tempo está acabando.", "Não há mais em quem confiar.", "Desta vez, é pessoal."],
  ficcao: ["O futuro da humanidade depende disso.", "Lá fora, não estamos sozinhos.", "Algumas portas, uma vez abertas, não se fecham mais."],
  fantasia: ["A lenda está apenas começando.", "Toda profecia cobra o seu preço.", "O destino de um reino inteiro está em jogo."],
  terror: ["Algumas portas não deveriam ser abertas.", "Não apague a luz.", "Ninguém sai inteiro desta noite."],
  comedia: ["O que pode dar errado?", "Vai ser inesquecível — para o bem ou para o mal.", "Ninguém disse que seria fácil (nem normal)."],
  romance: ["Às vezes, o amor chega na hora errada.", "Algumas histórias merecem uma segunda chance.", "O coração não segue roteiro."],
  drama: ["Uma história sobre recomeços.", "Às vezes, a coragem é simplesmente continuar.", "Algumas feridas só o tempo cura."],
  animacao: ["Uma aventura para toda a família.", "Até os menores podem mudar o mundo.", "A amizade é a maior magia de todas."],
};

/** Contrações do português (de + o = do, em + a = na...). */
function polish(t: string) {
  return t
    .replace(/(?<![\p{L}])de (o|a|os|as) /gu, (_, a) => "d" + a + " ")
    .replace(/(?<![\p{L}])em (o|a|os|as) /gu, (_, a) => "n" + a + " ")
    .replace(/(?<![\p{L}])em uma /gu, "numa ").replace(/(?<![\p{L}])em um /gu, "num ")
    .replace(/(?<![\p{L}])Em (o|a|os|as) /gu, (_, a) => "N" + a + " ")
    .replace(/\s+/g, " ").trim();
}

type FilmLike = { id: string; titulo?: string; title?: string; genre?: string; genreId?: string; franchise?: string; customFranchise?: string; releaseYear?: number; releaseWeek?: number; ano?: number; week?: number; reunion?: string; sequel?: boolean };

/** Filmes da mesma franquia (todos os estúdios), em ordem de lançamento. */
function franchiseChain(st: GameState, name: string): FilmLike[] {
  const seen = new Set<string>();
  const all = ([...st.history, ...st.activeReleases, ...st.scheduledReleases, ...st.productions, ...st.marketFilms] as any[])
    .filter((f) => {
      const fr = f.franchise === "Nova franquia" ? f.customFranchise : f.franchise;
      if (fr !== name) return false;
      const key = String(f.titulo || f.title || f.id).trim().toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  const when = (f: any) => (Number(f.releaseYear || f.ano || 9999) * 60 + Number(f.releaseWeek || f.week || 0)) + (f.stage && ["setup", "writer", "writing", "director", "cast", "filming", "ready"].includes(f.stage) ? 1e6 : 0);
  return all.sort((a, b) => when(a) - when(b));
}

/** Herói de uma "linha" da franquia (cada título-base tem seu protagonista). */
function heroOf(seedKey: string, g: Group) {
  const r = seededRand(hashStr("hero|" + seedKey));
  const h = pick(r, HEROES);
  const roleIdx = Math.floor(r() * VOCAB[g].role.length);
  const code = pick(r, CODENAMES);
  return { name: h.n, f: h.f, role: VOCAB[g].role[roleIdx][h.f ? 1 : 0], code };
}

function firstName(full: string) { return full.split(" ")[0]; }

/**
 * Sinopse de um filme. Determinística: o mesmo filme sempre tem a mesma
 * sinopse, e os capítulos de uma franquia formam uma história contínua.
 */
export function synopsisOf(st: GameState, film: FilmLike): string {
  return polish(rawSynopsis(st, film));
}

function rawSynopsis(st: GameState, film: FilmLike): string {
  const title = String(film.titulo || film.title || "").trim() || "Sem título";
  const g = groupOf(String(film.genreId || film.genre || "drama"));
  const fr = film.franchise === "Nova franquia" ? film.customFranchise : film.franchise;
  const inFranchise = !!fr && fr !== "Sem franquia" && fr !== "Nova franquia";
  const sagaKey = inFranchise ? "fr|" + fr : "t|" + title.toLowerCase();
  const sr = seededRand(hashStr("saga|" + sagaKey + "|" + g));
  const V = VOCAB[g];
  const mainVillain = pick(sr, V.villain);
  const threat = pick(sr, V.threat);
  const ally = pick(sr, ALLIES);
  const firstSetting = pick(sr, V.setting);

  const chain = inFranchise ? franchiseChain(st, fr!) : [film];
  let idx = chain.findIndex((x) => x.id === film.id);
  if (idx < 0) { chain.push(film); idx = chain.length - 1; }
  const chapter = idx + 1;
  const lines = Array.from(new Set(chain.slice(0, idx + 1).map((x) => bareTitle(String(x.titulo || x.title || "")))));
  const line = bareTitle(title);
  const hero = heroOf(inFranchise ? fr + "|" + line : sagaKey, g);
  const r = seededRand(hashStr("ch|" + sagaKey + "|" + chapter + "|" + title));
  const hook = hookFor(title, r);
  const titleHook = TITLE_HOOKS.find(([re]) => re.test(title))?.[1];
  const closer = pick(r, CLOSERS[g]);
  const lineChapter = chain.slice(0, idx + 1).filter((x) => bareTitle(String(x.titulo || x.title || "")) === line).length;
  const prev = idx > 0 ? chain[idx - 1] : null;
  const prevTitle = prev ? String(prev.titulo || prev.title || "") : "";
  const villainNow = chapter === 1 ? pick(r, V.villain.filter((v) => v !== mainVillain)) : pick(r, V.villain);
  const code = line !== fr && !/s$/i.test(line) && line.split(" ").length <= 2 ? line : hero.code;
  // Sujeito com aposto (super-herói ganha o codinome entre vírgulas).
  const heroLabel = g === "super" ? `${hero.name}, ${hero.f ? "conhecida" : "conhecido"} como ${code},` : hero.name;
  const heroRole = g === "super" ? `${hero.name}, ${hero.role} que o mundo conhece como ${code},` : `${hero.name}, ${hero.role},`;
  const isFinale = !!film.reunion || (inFranchise && chapter >= 3 && FINAL_RE.test(title));

  // Reunião / capítulo final: todos os protagonistas da saga.
  if (isFinale) {
    const heroes = Array.from(new Set(lines.map((l) => heroOf(fr + "|" + l, g).name)));
    const who = heroes.length > 1 ? `${heroes.slice(0, -1).join(", ")} e ${heroes[heroes.length - 1]}` : heroLabel;
    const first = chain[0] ? String(chain[0].titulo || chain[0].title || "") : title;
    return `${who} ${heroes.length > 1 ? "se unem pela primeira vez" : "volta uma última vez"} para enfrentar ${mainVillain}, a mente por trás de ${threat}. `
      + `Depois de tudo o que aconteceu desde "${first}", começa ${pick(r, V.finale)}${titleHook ? `, e no centro de tudo está ${titleHook}` : ""}. `
      + `${g === "super" || g === "fantasia" || g === "ficcao" ? "Nem todos vão voltar para casa." : "Desta vez, não há como fugir do passado."}`;
  }

  if (!inFranchise || chapter === 1) {
    const s1 = `${heroRole} vê a vida virar do avesso quando ${pick(r, V.incident)}.`;
    const s2 = g === "comedia" || g === "romance" || g === "drama" || g === "animacao"
      ? ` Ao lado de ${ally.n}, ${firstName(hero.name)} parte para ${firstSetting}, onde precisa lidar com ${villainNow} e com ${hook}.`
      : ` Com a ajuda de ${ally.n}, ${firstName(hero.name)} enfrenta ${villainNow} em ${firstSetting} e encontra pistas de ${hook}.`;
    const s3 = inFranchise && !["comedia", "romance", "drama", "animacao"].includes(g) ? ` Mas o que parecia um caso isolado é só o começo de ${threat}.` : ` ${closer}`;
    return s1 + s2 + s3;
  }

  const setting = pick(r, V.setting);
  // Novo protagonista entrando na saga (título-base diferente).
  if (lineChapter === 1) {
    return `Enquanto os acontecimentos de "${prevTitle}" ainda ecoam, ${heroRole} ${pick(r, V.incident).replace(/^descobre/, "descobre")}. `
      + `Em ${setting}, ${firstName(hero.name)} cruza o caminho de ${villainNow} e encontra ${hook} — mais uma peça de ${threat}. `
      + `Os destinos dos heróis da saga começam a se cruzar.`;
  }
  if (lineChapter === 2) {
    return `Depois de "${prevTitle}", ${heroLabel} acreditava ter deixado o pior para trás. Mas ${villainNow} reaparece atrás de ${hook}, e a trilha leva até ${setting}. `
      + `Ao lado de ${ally.n}, ${firstName(hero.name)} descobre que ${mainVillain} está por trás de ${threat} — e que alguém próximo jogou o tempo todo do lado errado.`;
  }
  if (lineChapter === 3) {
    const fate = ally.f ? pick(r, ["capturada", "desaparecida", "gravemente ferida"]) : pick(r, ["capturado", "desaparecido", "gravemente ferido"]);
    return `Com ${ally.n} ${fate} e ${mainVillain} mais forte do que nunca, ${heroLabel} precisa fazer o impensável. `
      + `${hook.charAt(0).toUpperCase() + hook.slice(1)} é a única chance de virar o jogo, e a busca leva até ${setting}. O capítulo mais sombrio da saga.`;
  }
  return `Anos depois de "${prevTitle}", ${heroLabel} é ${hero.f ? "chamada" : "chamado"} de volta quando ${hook} reacende ${threat}. `
    + `Em ${setting}, ${villainNow} ocupa o lugar deixado por ${mainVillain}, e ${firstName(hero.name)} vai descobrir que a guerra nunca terminou de verdade.`;
}
