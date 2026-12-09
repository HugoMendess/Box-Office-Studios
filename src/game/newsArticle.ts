import { findAnyFilm, type AnyFilm } from "./lookup";
import { NEWS_CATS } from "./news";
import { fmt, gameDateLabel, genreById, hashStr, seededRand } from "./helpers";
import type { GameState, NewsItem } from "./types";

/* ------------------------------------------------------------------ */
/* Matéria completa de uma notícia: a manchete vira uma reportagem com  */
/* jornalista, citação de analista, números do filme e contexto.        */
/* Determinística: a mesma notícia sempre tem o mesmo texto.            */
/* ------------------------------------------------------------------ */

export type Article = {
  item: NewsItem;
  section: string;
  icon: string;
  author: string;
  role: string;
  readMin: number;
  dateLabel: string;
  paragraphs: string[];
  quote?: { text: string; who: string };
  stats: { label: string; value: string; tone?: "up" | "down" }[];
  film: AnyFilm | null;
  related: NewsItem[];
};

const AUTHORS: [string, string][] = [
  ["Marina Vasquez", "Editora de bilheteria"], ["Daniel Okoro", "Repórter de mercado"], ["Helena Brandt", "Crítica-chefe"],
  ["Rafael Monteiro", "Correspondente em Los Angeles"], ["Júlia Tanaka", "Repórter de bastidores"], ["Otávio Reis", "Colunista de negócios"],
  ["Clara Duarte", "Editora de prêmios"], ["Victor Lang", "Analista de Wall Street"],
];

const ANALYSTS = [
  "Paulo Gerardi, da BoxScope", "Tara Whitfield, da Exhibitor Watch", "Leo Martins, da CineData", "Priya Raman, da Screen Analytics",
  "Mark Ellison, da Marquee Research", "Sofia Albuquerque, da Bilheteria Brasil",
];

const QUOTES: Record<string, { up: string[]; down: string[]; neutral: string[] }> = {
  bilheteria: {
    up: ["O público respondeu exatamente como o estúdio esperava. O boca a boca está fazendo o trabalho pesado agora.", "É o tipo de resultado que muda o planejamento do ano inteiro para a concorrência."],
    down: ["A queda foi mais forte do que qualquer projeção. O mercado não perdoa filme que não entrega o que promete.", "O estúdio vai precisar repensar a estratégia da franquia depois deste fim de semana."],
    neutral: ["Um resultado dentro do esperado, nem mais, nem menos. As próximas semanas vão dizer muito.", "O calendário está apertado; cada fim de semana conta."],
  },
  recordes: {
    up: ["Estamos olhando para um daqueles momentos que entram para os livros de história do cinema.", "Há anos ninguém via filas assim. Isso redefine o que achávamos ser o teto do mercado."],
    down: ["Recordes existem para ser quebrados, mas este vai durar um bom tempo."],
    neutral: ["Os números falam por si. A indústria inteira está prestando atenção."],
  },
  estreias: {
    up: ["A expectativa é altíssima. As redes já estão reservando as maiores salas.", "Tudo indica uma estreia acima da média do gênero."],
    down: ["As primeiras reações acenderam um sinal amarelo no estúdio."],
    neutral: ["O lançamento chega num fim de semana disputado; a concorrência vai pesar."],
  },
  producao: {
    up: ["É uma aposta ousada, mas com o elenco certo e o orçamento certo.", "Os fãs vão enlouquecer quando virem quem está envolvido."],
    down: ["Produções assim costumam estourar prazo e orçamento."],
    neutral: ["Ainda é cedo para prever, mas o projeto tem todos os ingredientes."],
  },
  mercado: {
    up: ["O movimento reforça a posição do estúdio na disputa pelo topo.", "Negócio inteligente: pagou o preço certo pelo filme certo."],
    down: ["O mercado viu o movimento com desconfiança."],
    neutral: ["Hollywood está se reorganizando, e quem se mexe primeiro leva vantagem."],
  },
  bolsa: {
    up: ["Os investidores estão premiando a consistência do estúdio nas bilheterias.", "Wall Street gosta de franquias que entregam."],
    down: ["A ação sente cada tropeço nas bilheterias. Os acionistas querem respostas."],
    neutral: ["O papel deve seguir volátil até a próxima grande estreia."],
  },
  premios: {
    up: ["É o reconhecimento de uma temporada brilhante. A campanha foi impecável.", "A Academia raramente erra com filmes assim."],
    down: ["Ficar de fora doeu. Era um dos favoritos da crítica."],
    neutral: ["A temporada de prêmios está mais aberta do que nunca."],
  },
  estudio: {
    up: ["O estúdio vive o melhor momento da sua história.", "É uma virada impressionante para um estúdio desse porte."],
    down: ["Momento delicado. O próximo lançamento será decisivo."],
    neutral: ["O estúdio segue construindo seu catálogo com paciência."],
  },
};

const CONTEXT: Record<string, string[]> = {
  bilheteria: ["Os números consolidados de sexta a domingo foram divulgados nesta manhã pelas principais redes de exibição.", "O ranking do fim de semana reorganizou as apostas para as próximas semanas do calendário."],
  recordes: ["A marca foi confirmada pelos levantamentos oficiais de bilheteria e já é tratada como histórica pela imprensa especializada.", "O feito colocou a indústria inteira para revisar projeções e comparar com os grandes fenômenos do passado."],
  estreias: ["O lançamento é um dos mais aguardados do calendário, e as redes de cinema já reorganizam sessões para acomodar a procura.", "A campanha de divulgação entrou na reta final, com trailers, entrevistas e ações nas redes sociais."],
  producao: ["Segundo fontes ligadas à produção, o projeto vinha sendo desenvolvido há meses longe dos holofotes.", "O anúncio movimentou as redes sociais, com fãs especulando sobre elenco, enredo e data de estreia."],
  mercado: ["A movimentação faz parte de uma disputa cada vez mais acirrada entre os grandes estúdios pelo público dos cinemas e do streaming.", "Executivos de outros estúdios acompanham o caso de perto."],
  bolsa: ["O pregão refletiu a leitura dos investidores sobre o desempenho recente dos lançamentos.", "Analistas revisaram as recomendações para o papel depois dos últimos resultados."],
  premios: ["A temporada de premiações movimenta campanhas milionárias e pode render semanas extras de bilheteria aos vencedores.", "O resultado foi anunciado numa cerimônia acompanhada por milhões de pessoas."],
  estudio: ["O estúdio tem ampliado sua presença no mercado com uma estratégia agressiva de lançamentos.", "Nos bastidores, a direção comemora a fase e já planeja os próximos passos."],
};

function pickR<T>(r: () => number, a: T[]): T {
  return a[Math.floor(r() * a.length) % a.length];
}

function filmFacts(st: GameState, f: AnyFilm, r: () => number): string[] {
  const out: string[] = [];
  const g = genreById(f.genreId);
  const date = gameDateLabel(f.releaseYear, f.releaseWeek);
  const real = (n?: string) => !!n && n !== "—" && !/^(Equipe|Elenco)\s/i.test(n);
  const lead = (f.castNames || []).filter(real).slice(0, 3);
  const castTxt = lead.length > 1 ? `${lead.slice(0, -1).join(", ")} e ${lead[lead.length - 1]}` : lead[0];
  const who = [real(f.dirNome) ? `dirigido por ${f.dirNome}` : "", castTxt ? `com ${castTxt} no elenco` : ""].filter(Boolean).join(" e ");
  out.push(`"${f.titulo}" é ${g.nome === "Animação" ? "uma animação" : `um filme de ${g.nome.toLowerCase()}`} da ${f.studioNome}${who ? `, ${who}` : ""}. ${f.releaseYear ? `A estreia ${f.openingUS > 0 ? "aconteceu" : "está marcada para"} ${date}.` : ""}`);
  if (f.openingUS > 0) {
    const total = Number(f.theatrical || f.lifetimeGross || 0);
    const intl = Number(f.theatricalIntl || 0);
    out.push(`Até aqui, o filme soma ${fmt(total)} no mundo${intl > 0 ? `, dos quais ${fmt(intl)} vieram do mercado internacional` : ""}. A abertura nos EUA foi de ${fmt(f.openingUS)}${f.filmBudget > 0 ? `, para um orçamento de produção de ${fmt(f.filmBudget)}` : ""}.`);
  } else if (f.filmBudget > 0) {
    out.push(`O orçamento de produção é estimado em ${fmt(f.filmBudget)}${f.marketing > 0 ? `, com outros ${fmt(f.marketing)} reservados para a campanha de divulgação` : ""}.`);
  }
  if (f.critics != null) {
    const c = f.critics;
    out.push(c >= 85 ? `A crítica está em êxtase: ${c}% de aprovação no Golden Tomatoes, um dos melhores índices do ano.`
      : c >= 65 ? `A recepção da crítica é positiva, com ${c}% de aprovação no Golden Tomatoes.`
      : c >= 45 ? `A crítica ficou dividida (${c}% de aprovação), o que deixa o resultado nas mãos do boca a boca.`
      : `A crítica não perdoou: apenas ${c}% de aprovação no Golden Tomatoes.`);
  }
  if (f.franchise && f.franchise !== "Sem franquia" && r() < 0.8) out.push(`O longa faz parte da franquia ${f.franchise}, uma das apostas de longo prazo da ${f.studioNome}.`);
  return out;
}

export function buildArticle(st: GameState, item: NewsItem): Article {
  const r = seededRand(hashStr("art|" + item.id));
  const cat = NEWS_CATS[item.cat];
  const [author, role] = pickR(r, AUTHORS);
  const film = item.filmId ? findAnyFilm(st, item.filmId) : null;
  const paragraphs: string[] = [item.body];
  paragraphs.push(pickR(r, CONTEXT[item.cat] || CONTEXT.mercado));
  if (film) paragraphs.push(...filmFacts(st, film, r));
  const qpool = (QUOTES[item.cat] || QUOTES.mercado)[item.tone] || QUOTES.mercado.neutral;
  const quote = { text: pickR(r, qpool), who: pickR(r, ANALYSTS) };
  if (item.studio === st.studio) paragraphs.push(`Procurada pela reportagem, a ${st.studio} preferiu não comentar os números, mas pessoas próximas à direção do estúdio descrevem o clima como ${item.tone === "down" ? "de cautela" : "de otimismo"}.`);
  else paragraphs.push(`A ${item.studio} não respondeu aos pedidos de entrevista até a publicação desta reportagem.`);
  const stats: Article["stats"] = [];
  if (film) {
    if (film.openingUS > 0) stats.push({ label: "Estreia EUA", value: fmt(film.openingUS) });
    if (film.theatrical > 0) stats.push({ label: "Bilheteria mundial", value: fmt(film.theatrical) });
    if (film.filmBudget > 0) stats.push({ label: "Orçamento", value: fmt(film.filmBudget) });
    if (film.critics != null) stats.push({ label: "Crítica", value: `${film.critics}%`, tone: film.critics >= 60 ? "up" : "down" });
    if (film.cinemaScore && film.cinemaScore !== "—") stats.push({ label: "CinemaTrend", value: film.cinemaScore });
    if (film.openingUS > 0 && film.filmBudget > 0) {
      const ratio = film.theatrical / Math.max(1, film.filmBudget + film.marketing);
      stats.push({ label: "Retorno", value: `${ratio.toFixed(1)}x`, tone: ratio >= 2 ? "up" : ratio < 1 ? "down" : undefined });
    }
  }
  const words = paragraphs.join(" ").split(/\s+/).length + item.headline.split(/\s+/).length;
  const related = (st.newsFeed || []).filter((n) => n.id !== item.id && ((item.filmId && n.filmId === item.filmId) || (!item.filmId && n.studio === item.studio))).slice(0, 4);
  return {
    item, section: cat.label, icon: cat.icon, author, role, readMin: Math.max(1, Math.round(words / 180)),
    dateLabel: gameDateLabel(item.year, item.week), paragraphs, quote, stats: stats.slice(0, 6), film, related,
  };
}

/** Notícias que viram aviso na tela: as do seu estúdio e os recordes de bilheteria. */
export function isToastNews(st: GameState, n: NewsItem) {
  if (n.cat === "recordes") return true;
  return n.studio === st.studio && !!n.filmId && n.weight >= 3;
}
