/**
 * Títulos de filmes por gênero, no estilo dos lançamentos brasileiros.
 * Cada lista tem títulos completos e coerentes com o gênero (nada de
 * "Fogo Lento: Queda"). Quando uma lista se esgota, montamos um título a
 * partir de pares que já combinam entre si; só em último caso numeramos.
 */

export const GENRE_TITLES: Record<string, string[]> = {
  acao: [
    "Ponto de Impacto", "Fogo Cruzado", "Operação Meia-Noite", "Alvo Duplo", "Sem Saída", "Zona de Risco",
    "Contra o Tempo", "Linha de Frente", "O Último Comando", "Força Bruta", "Resgate Impossível", "Código Vermelho",
    "Acelerado", "Ataque ao Comboio", "Território Inimigo", "Fuga em Alta Velocidade", "O Mercenário",
    "Missão Sem Volta", "Hora do Acerto", "Sob Fogo", "Instinto de Caçador", "A Extração", "Dívida de Sangue",
    "O Guarda-Costas", "Explosão Final",
  ],
  super: [
    "O Guardião Noturno", "Sentinela", "A Liga da Aurora", "Capitã Cometa", "O Vigilante de Bronze",
    "Punho de Titânio", "Mulher-Eclipse", "O Despertar do Falcão", "Esquadrão Ômega", "O Homem-Faísca",
    "Escudo de Cristal", "Patrulha Estelar", "A Origem do Corvo", "Os Defensores", "Fênix Rubra",
    "O Cavaleiro Prateado", "Garota Raio", "Legião Invisível", "O Colosso", "Máscara de Ferro",
  ],
  comedia: [
    "Socorro, Virei Chefe!", "Férias em Família", "Minha Sogra Mora Comigo", "Casamento às Avessas",
    "Os Vizinhos do Barulho", "Um Golpe Muito Atrapalhado", "Dois Caras e um Cachorro", "Quem Pegou Meu Carro?",
    "Despedida de Solteiro em Vegas", "O Estagiário de 60 Anos", "Tudo Errado no Natal", "Pais em Apuros",
    "A Reunião da Turma", "Promoção Relâmpago", "Muito Bem Casados", "O Pior Fim de Semana do Ano",
    "Encalhados", "Trocados na Maternidade", "Viagem Sem Rumo", "Mentira Tem Perna Curta",
    "O Rei do Churrasco", "Meu Chefe é um Cachorro",
  ],
  drama: [
    "O Peso do Silêncio", "Cartas Para Lisboa", "Depois da Tempestade", "A Última Estação", "Raízes",
    "O Outro Lado do Rio", "Tudo o Que Ficou", "Filhos do Inverno", "A Casa da Praia", "Coração de Vidro",
    "O Que Restou de Nós", "Entre Irmãos", "A Herança", "Luz de Outono", "O Professor", "Uma Vida Inteira",
    "Maré Baixa", "O Ano em Que Meu Pai Partiu", "Estrada de Terra", "As Mãos de Minha Mãe",
    "O Silêncio das Fábricas", "Volta Para Casa",
  ],
  terror: [
    "A Maldição de Blackwood", "Não Abra a Porta", "A Casa da Colina", "Sussurros no Porão", "O Chamado da Floresta",
    "A Boneca do Sótão", "O Último Hóspede", "Ela Está Atrás de Você", "Noite Sem Fim", "O Poço",
    "A Coisa no Quarto", "Hospedaria Ravenmoor", "Os Olhos na Janela", "Não Apague a Luz", "A Visita",
    "O Sino da Meia-Noite", "Hollow Creek", "Ninguém Sai Vivo", "O Corredor", "Vozes da Parede",
    "A Babá da Meia-Noite", "Pesadelo na Rua Doze",
  ],
  romance: [
    "Um Verão em Positano", "Amor em Paris", "Cartas de Você", "Encontro Marcado", "Tudo Por um Beijo",
    "Até o Último Pôr do Sol", "O Casamento da Minha Melhor Amiga", "Duas Passagens Para Roma", "Para Sempre Talvez",
    "Nosso Último Inverno", "O Livro dos Nossos Dias", "Amor de Primavera", "Um Café em Nova York",
    "A Lista de Desejos", "Quando Você Voltar", "Coração Fora de Rota", "Meu Primeiro Amor",
    "Simplesmente Destino", "Apaixonados em Lisboa", "Promessa de Verão",
  ],
  ficcao: [
    "Horizonte Zero", "Projeto Kepler", "Órbita Final", "Colônia Europa", "Andrômeda", "O Sinal",
    "Última Transmissão", "Fronteira Infinita", "Gravidade Zero", "Os Visitantes do Céu", "Ecos do Futuro",
    "Paradoxo", "Estação Lunar 9", "Os Replicantes", "Planeta Silencioso", "A Fenda", "Hibernação",
    "Missão Marte", "O Algoritmo", "Céu de Metal", "Tempo Emprestado",
  ],
  animacao: [
    "As Aventuras de Pipoca", "O Pequeno Dragão Azul", "Reino dos Biscoitos", "A Jornada de Luna",
    "Turma do Bosque Encantado", "O Polvo Que Queria Voar", "Bichos da Cidade", "A Ilha dos Brinquedos",
    "Meu Amigo Robô", "O Ursinho Perdido", "A Grande Corrida dos Caracóis", "Lili e o Vento",
    "Os Guardiões do Arco-Íris", "O Segredo da Floresta", "Pinguins em Férias", "Fada dos Dentes",
    "A Cidade dos Gatos", "O Último Unicórnio do Bairro", "Monstrinhos do Armário",
  ],
  suspense: [
    "O Caso Harlow", "A Testemunha", "Sombras em Riverside", "A Última Ligação", "Duplo Engano",
    "O Hóspede", "Atrás da Porta", "A Garota do Trem Noturno", "O Desaparecimento de Clara", "Vidas Trocadas",
    "A Vizinha", "Ninguém Está Seguro", "Sem Rastros", "A Confissão", "O Estranho no Lago",
    "Bem Debaixo do Nariz", "O Silêncio de Ana", "Mentiras Perfeitas",
  ],
  musical: [
    "Ritmo de Verão", "A Voz de Ouro", "Noites na Broadway", "Dançando em Havana", "Canção de Natal",
    "O Último Show", "Palco Iluminado", "Batida Perfeita", "Estrela de Bairro", "Sinfonia de Verão",
    "Tango em Buenos Aires", "A Banda", "O Coro da Escola", "Samba de Uma Noite",
  ],
  biografico: [
    "A História de um Campeão", "O Homem Que Mudou Tudo", "A Rainha do Rádio", "O Inventor",
    "Coragem: A Vida de Eva Moreno", "Gênio Incompreendido", "A Primeira Voz", "O Maestro",
    "Sem Medo de Voar", "A Juíza", "O Pugilista", "Contra Todos", "A Dama do Jornal", "O Último Discurso",
    "A Treinadora",
  ],
  fantasia: [
    "As Crônicas de Eldoria", "O Reino de Valmyr", "A Espada de Cristal", "Os Herdeiros de Avalon",
    "O Último Mago", "A Torre das Sombras", "O Livro dos Feitiços", "A Rainha do Gelo Eterno",
    "O Dragão de Âmbar", "A Floresta das Fadas", "O Anel do Rei Perdido", "Terra Encantada",
    "O Feiticeiro de Mirth", "As Brumas de Elora", "A Princesa e o Grifo",
  ],
  thriller: [
    "Ponto Cego", "Conspiração Vertical", "Identidade Roubada", "Contagem Regressiva", "Infiltrado em Berlim",
    "O Agente Duplo", "Protocolo Silencioso", "A Rede", "Operação Sombra", "Sem Identidade",
    "O Informante", "Alerta Máximo", "Chave Mestra", "O Último Dossiê", "Fronteira Fechada", "Código de Acesso",
  ],
  slasher: [
    "Acampamento Sangrento", "Noite de Formatura", "O Mascarado de Elm Valley", "Grito em Crystal Bay",
    "Sexta Sombria", "A Festa Termina à Meia-Noite", "Quem Matou o Último Calouro?", "O Açougueiro de Pine Lake",
    "Fim de Semana Mortal", "A Fraternidade", "O Palhaço do Parque", "Sorria, Você Vai Morrer",
    "Trilha da Morte", "Halloween em Ashford",
  ],
  crime: [
    "O Golpe Perfeito", "A Família Moretti", "Cidade de Vidro", "Os Reis de Chicago", "Dívida de Sangue",
    "O Assalto ao Banco Central", "O Guarda-Livros", "Rua Sem Lei", "O Último Chefão", "A Delação",
    "Os Irmãos Castillo", "Lavagem", "O Advogado do Crime", "Noite em Little Italy", "O Grande Roubo",
  ],
  horror: [
    "O Ritual", "A Possessão de Clara", "A Seita", "Exorcismo em Ashford", "O Convento Proibido",
    "O Lago Maldito", "Sangue do Meu Sangue", "A Bruxa do Pântano", "O Demônio de Saint Agnes", "Missa Negra",
    "O Culto do Solstício", "As Marcas", "A Oferenda", "O Que Habita a Casa", "Herança Maldita",
    "A Mãe", "O Pacto", "Os Dias Sem Sol", "A Aldeia", "Dente de Leite",
  ],
  monstro: [
    "O Ataque de Tóquio", "Kaiju: O Despertar", "A Fera da Baía Negra", "Profundezas", "A Ilha dos Titãs",
    "O Abismo", "A Criatura do Lago", "Gigantes de Pedra", "O Último Predador", "A Colmeia",
    "Tentáculos", "O Rugido",
  ],
  western: [
    "Sete Balas Para Laredo", "O Xerife de Dead Creek", "Poeira e Sangue", "A Lei de Tombstone",
    "Pôr do Sol em Santa Fé", "O Pistoleiro", "Cavalgada Final", "A Recompensa", "Terra de Ninguém",
    "Os Irmãos Dalton",
  ],
  holiday: [
    "Um Natal Muito Louco", "O Presente de Noel", "Neve em Vermont", "A Rena Atrapalhada",
    "Feliz Natal, Família Miller", "Esqueceram o Peru", "A Lista do Papai Noel", "Natal em Casa da Vovó",
    "O Duende Encrenqueiro", "Ceia Para Doze",
  ],
  aventura: [
    "Em Busca de El Dorado", "O Tesouro de Atlântida", "Expedição Amazônia", "A Cidade Perdida de Zanzibar",
    "Os Caçadores de Relíquias", "O Mapa do Capitão", "A Ilha do Crânio Dourado", "O Templo do Sol",
    "Rumo ao Polo", "O Olho do Faraó", "O Último Explorador",
  ],
  documentario: [
    "Por Trás da Música", "A Última Floresta", "Vozes da Periferia", "O Jogo da Vida", "Oceanos em Perigo",
    "Ídolo", "Os Bastidores", "Terra Arrasada",
  ],
};

/** Títulos avulsos que servem para quase qualquer drama/suspense/aventura. */
const GENERIC_TITLES = [
  "Sombras do Amanhã", "Última Fronteira", "Entre Dois Mundos", "Luz Distante", "Véu Escarlate", "Maré Vermelha",
  "Eco de Inverno", "A Casa das Horas", "Névoa de Prata", "O Pacto do Norte", "Cidades Invisíveis", "Fogo Lento",
  "A Hora Zero", "Fragmentos", "Raízes de Ferro", "O Último Suspiro", "Ponto de Ruptura", "Ao Cair da Noite",
];

/** Pares que combinam: [início, fins possíveis] — usados quando a lista do gênero acaba. */
const COMBOS: Record<string, [string[], string[]]> = {
  acao: [["Operação", "Protocolo", "Missão", "Código"], ["Meia-Noite", "Fantasma", "Ômega", "Vermelho", "Tempestade", "Cobra"]],
  thriller: [["Operação", "Protocolo", "Dossiê", "Agente"], ["Sombra", "Berlim", "Zero", "Fantasma", "Istambul"]],
  terror: [["A Maldição de", "A Casa de", "O Segredo de", "Os Mortos de"], ["Blackwood", "Ravenmoor", "Hollow Creek", "Ashford", "Saint Clair"]],
  horror: [["O Exorcismo de", "A Possessão de", "O Ritual de", "A Seita de"], ["Clara", "Saint Agnes", "Ashford", "Rose Hall", "Vale Escuro"]],
  slasher: [["O Mascarado de", "Noite de Terror em", "O Açougueiro de", "Massacre em"], ["Elm Valley", "Crystal Bay", "Pine Lake", "Ashford", "Camp Willow"]],
  romance: [["Um Verão em", "Amor em", "Encontro em", "Um Inverno em"], ["Positano", "Paris", "Lisboa", "Nova York", "Florença", "Santorini"]],
  ficcao: [["Projeto", "Colônia", "Estação", "Missão"], ["Kepler", "Europa", "Andrômeda", "Titã", "Órion", "Vega"]],
  fantasia: [["As Crônicas de", "O Reino de", "Os Herdeiros de", "A Lenda de"], ["Eldoria", "Valmyr", "Avalon", "Mirth", "Elora", "Drakmor"]],
  aventura: [["Em Busca de", "O Tesouro de", "Expedição", "Os Segredos de"], ["El Dorado", "Atlântida", "Amazônia", "Zanzibar", "Shangri-La"]],
  animacao: [["As Aventuras de", "A Jornada de", "O Mundo de", "A Turma de"], ["Pipoca", "Luna", "Biscoito", "Tito", "Lili", "Bolota"]],
  comedia: [["Socorro,", "Ai, Meu Deus,", "Pânico:", "Que Fria:"], ["Virei Pai!", "Casei!", "Fui Demitido!", "Ganhei na Loteria!", "Minha Sogra Chegou!"]],
  drama: [["Cartas Para", "Depois de", "Silêncio em", "Os Dias de"], ["Lisboa", "Maria", "Outono", "Sofia", "Nós Dois"]],
  suspense: [["O Caso", "O Mistério de", "A Testemunha de", "O Desaparecimento de"], ["Harlow", "Riverside", "Clara", "Blackmoor", "Ellen Park"]],
  crime: [["A Família", "O Golpe de", "Os Irmãos", "O Chefão de"], ["Moretti", "Castillo", "Chicago", "Nápoles", "Marselha"]],
  monstro: [["O Ataque de", "A Fera de", "O Despertar de", "A Criatura de"], ["Tóquio", "Baía Negra", "Kraken", "Ilha Negra", "Monte Fuji"]],
  western: [["O Xerife de", "A Lei de", "Duelo em", "Os Fora da Lei de"], ["Laredo", "Dead Creek", "Tombstone", "Santa Fé", "Rio Seco"]],
};

const FAMILY: Record<string, string> = { super: "acao", musical: "romance", biografico: "drama", holiday: "comedia", documentario: "drama" };

/**
 * Escolhe um título coerente com o gênero que ainda não esteja em uso.
 * `taken` recebe o título e diz se ele já existe no jogo.
 */
export function pickGenreTitle(genreId: string, rnd: () => number, taken: (t: string) => boolean): string {
  const pool = GENRE_TITLES[genreId] || GENRE_TITLES.drama;
  const start = Math.floor(rnd() * pool.length);
  for (let n = 0; n < pool.length; n++) {
    const t = pool[(start + n) % pool.length];
    if (!taken(t)) return t;
  }
  const combo = COMBOS[genreId] || COMBOS[FAMILY[genreId] || "drama"] || COMBOS.drama;
  for (let n = 0; n < 24; n++) {
    const t = `${combo[0][Math.floor(rnd() * combo[0].length)]} ${combo[1][Math.floor(rnd() * combo[1].length)]}`;
    if (!taken(t)) return t;
  }
  const gStart = Math.floor(rnd() * GENERIC_TITLES.length);
  for (let n = 0; n < GENERIC_TITLES.length; n++) {
    const t = GENERIC_TITLES[(gStart + n) % GENERIC_TITLES.length];
    if (!taken(t)) return t;
  }
  // Último recurso: refilmagem/nova versão de um título do gênero.
  const base = pool[start];
  for (let y = 2; y < 50; y++) {
    const t = y === 2 ? `${base}: A Nova Versão` : `${base} (${y})`;
    if (!taken(t)) return t;
  }
  return base;
}
