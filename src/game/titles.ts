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
    "O Sino da Meia-Noite", "O Riacho dos Ossos", "Ninguém Sai Daqui", "O Corredor", "Vozes da Parede",
    "A Babá da Meia-Noite", "Pesadelo na Rua Doze",
  ],
  romance: [
    "Um Verão em Positano", "Amor em Paris", "Cartas de Você", "Encontro Marcado", "Tudo Por um Beijo",
    "Até o Último Pôr do Sol", "A Madrinha Arrependida", "Duas Passagens Para Roma", "Para Sempre Talvez",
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

/** Mais títulos por gênero: ampliam o repertório antes de recorrer a modelos. */
const MORE_TITLES: Record<string, string[]> = {
  acao: [
    "Velocidade Terminal", "O Último Cartucho", "Ruas em Chamas", "Esquadrão de Elite", "Queda Livre", "O Protocolo Kronos",
    "Cerco a Istambul", "Chumbo Grosso", "O Atirador do Telhado", "Fuga de Alcatraz Norte", "Nitro", "Ferro e Fúria",
    "Asfalto Quente", "Sem Misericórdia", "A Retaliação", "Ponte Aérea", "O Comboio Blindado", "Detonador",
    "Missão Cobra Negra", "Vingança a Sangue Frio", "Linha Inimiga", "72 Horas Para Morrer", "Tempestade de Aço", "O Resgate de Kabul",
  ],
  super: [
    "Aurora: A Primeira Luz", "O Homem de Cobalto", "Tempestade Escarlate", "A Vingadora Noturna", "Kid Trovão",
    "Os Imbatíveis", "Liga dos Sete Céus", "O Sentinela de Néon", "Valquíria", "O Retorno do Titã", "Doutor Vórtex",
    "Lâmina Prateada", "Supernova", "A Ascensão de Onyx", "Esquadrão Quântico", "O Arqueiro Fantasma", "Mulher-Magma",
  ],
  comedia: [
    "Meu Vizinho é um Espião", "Casamento à Brasileira", "Socorro, os Sogros Chegaram!", "Tá Todo Mundo Doido",
    "Herança Para Dois Idiotas", "O Pior Garçom do Mundo", "Cruzeiro do Barulho", "Até Que a Fofoca Nos Separe",
    "Um Morto Muito Animado", "Dois Tiras Muito Loucos", "A Babá é um Pirata", "Quem Vai Ficar Com a Vovó?",
    "Volta Pra Casa, Papai!", "Bagunça no Resort", "Agentes de Shopping", "Noivo Por Acidente", "O Grande Mico",
    "Cuidado, Marido Novo!", "Os Penetras do Casamento", "Faça o Que Eu Digo",
  ],
  drama: [
    "O Som do Mar", "Quando as Andorinhas Voltam", "Os Invisíveis", "Pão e Sal", "A Filha do Pescador",
    "O Último Verão de Rosa", "Terra Prometida", "Um Lugar à Mesa", "As Horas Sem Você", "O Pianista do Asilo",
    "Linha de Montagem", "Céu Aberto", "A Costureira", "Os Anos de Chumbo", "Quintal de Infância", "Inverno em Agosto",
    "A Fábrica de Sonhos", "Margem", "O Que o Rio Levou", "O Tempo das Cerejas",
  ],
  terror: [
    "Não Diga o Nome Dela", "Algo no Sótão", "O Inquilino da Rua Sete", "Ela Ainda Está Aqui", "Fique no Escuro",
    "A Última Vela", "O Espelho de Ashgrove", "Batidas na Parede", "Quarto 13", "A Coisa Que Sorri",
    "Ninguém Mora Ali", "O Assobio", "Sono Profundo", "Debaixo da Cama", "Ruídos", "A Hora Morta",
    "Os Que Voltaram", "Quem Bate à Porta?", "A Menina do Poço", "Sangue na Neve",
  ],
  romance: [
    "Tudo Que Eu Nunca Te Disse", "Cartas de Veneza", "Depois do Pôr do Sol", "O Último Trem Para Viena",
    "Doce Acaso", "Te Encontro em Dezembro", "Nas Asas do Vento", "Amor à Segunda Vista", "Cem Dias Com Você",
    "O Jardim de Inverno", "Bilhete Para Dois", "A Livraria da Esquina", "Corações em Trânsito", "Quase Para Sempre",
    "Música Para Nós Dois", "Amor de Verão em Capri", "Mapa Para Te Achar", "O Ano em Que Nos Conhecemos",
  ],
  ficcao: [
    "Estrela Zero", "Horizonte de Eventos", "Neon Eterno", "A Colônia Perdida", "Nave Sombra", "Os Sintéticos",
    "Protocolo Lázaro", "Singularidade", "Cidade Holograma", "Eclipse Total", "O Sétimo Planeta", "Matéria Escura",
    "Despertar em Titã", "A Última Geração", "Quantum", "Fuga de Netuno", "Memória Artificial", "O Dia do Contato",
  ],
  animacao: [
    "Bolota e o Cometa", "O Grande Sonho de Tico", "Chef Bigode", "A Baleia Que Cantava", "Super Pets da Vila",
    "O Mistério do Pirulito Gigante", "Dino Escola", "A Fábrica de Nuvens", "Os Robôs do Ferro-Velho", "Teco e o Tesouro",
    "Zé Formiga", "A Vila das Abóboras", "O Pinguim Detetive", "Tartarugas Turbo", "Luna e as Estrelas Cadentes",
    "O Dragão Que Tinha Medo do Escuro", "Floresta Encantada 3D", "A Princesa Pirata",
  ],
  suspense: [
    "A Mulher na Janela de Cima", "Doze Minutos", "O Último Convidado", "Visita Inesperada", "Sinais", "O Diário de Helena",
    "Sono Leve", "A Babá", "Câmera Escondida", "O Quarto Trancado", "Tudo Que Ela Escondeu", "A Ilha", "Sem Sinal",
    "A Hóspede do 302", "Pegadas na Neve", "O Que Aconteceu em Lake Moor",
  ],
  musical: [
    "Luzes da Ribalta", "Coração de Vinil", "A Garota do Jukebox", "Bailando", "O Rei do Swing", "Os Acordes de Ana",
    "Diva", "Neon Disco", "Na Batida do Coração", "Uma Noite no Cabaré", "Sapatilhas Vermelhas", "Rádio Estrela",
    "Clube da Meia-Noite", "Voz e Violão",
  ],
  biografico: [
    "O Camisa 10", "A Cientista", "Asas do Brasil", "A Voz da Liberdade", "O Bilionário Solitário", "A Química",
    "O Comandante", "A Primeira Dama", "Ritmo de Uma Vida", "O Mestre de Ouro Preto", "Sangue de Campeã",
    "O Jornalista", "Mãos de Ouro", "A Lenda do Cais",
  ],
  fantasia: [
    "O Trono de Espinhos", "A Guardiã das Runas", "Sangue de Dragão", "O Cálice de Ébano", "A Feiticeira de Prata",
    "Os Sete Reinos", "O Lobo de Inverno", "A Coroa Partida", "O Bosque dos Sussurros", "A Última Fada",
    "Asas de Fogo", "O Portal de Âmbar", "O Rei Sem Sombra", "A Cidade Sob o Lago", "Elfos do Norte",
  ],
  thriller: [
    "Ameaça Invisível", "Dia Zero", "A Lista Negra", "Fogo Amigo", "Senha Mortal", "O Negociador", "Interceptado",
    "Jogo Duplo", "Agente Sem Nome", "Plano de Fuga", "O Arquivo Viena", "Missão de Risco em Hong Kong", "Zona Morta",
    "A Toupeira",
  ],
  slasher: [
    "Pânico na Fraternidade", "O Retorno do Mascarado", "Noite das Abóboras", "Massacre no Shopping", "Faca Cega",
    "Acampamento Lago Negro", "O Último Grito", "Hora do Recreio", "Baile de Máscaras Mortal", "O Zelador",
    "Não Atenda o Telefone", "Corra Enquanto Pode",
  ],
  crime: [
    "Dinheiro Sujo", "O Contador da Máfia", "Dois Lados da Lei", "O Grande Golpe de Monte Carlo", "Fronteira do Crime",
    "A Rainha do Tráfico", "Os Intocáveis do Porto", "O Último Trabalho", "Ladrões de Elite", "O Juiz Corrupto",
    "Cofre", "Noites de Las Vegas", "O Caso Valentina",
  ],
  horror: [
    "A Freira Sem Rosto", "Possuída", "O Livro dos Mortos", "A Invocação de Ashford", "A Última Missa",
    "O Sétimo Selo", "Encarnação", "O Diabo Mora ao Lado", "Linhagem Maldita", "A Noiva do Pântano",
    "Os Filhos do Milharal", "O Sacrifício", "A Marca da Besta", "Sussurro Profano",
  ],
  monstro: [
    "Rei dos Mares", "O Despertar do Leviatã", "Garras", "A Ilha Proibida", "Mandíbulas", "Colosso de Fogo",
    "O Ninho", "Fúria Jurássica", "A Serpente do Ártico", "Titãs em Guerra",
  ],
  western: [
    "Sangue no Deserto", "A Balada de Jack Moreno", "O Último Trem de Yuma", "Forasteiro", "Cinco Cavaleiros",
    "Ouro Maldito", "Duelo ao Meio-Dia", "Pradaria Sem Lei", "O Caçador de Recompensas", "Vale da Vingança",
  ],
  holiday: [
    "O Natal Que Quase Não Aconteceu", "Papai Noel Está de Férias", "Ceia de Natal em Família", "Sinos de Dezembro",
    "Natal no Polo Norte", "O Pinheiro Encantado", "Um Duende em Apuros", "O Trenó Desgovernado",
  ],
  aventura: [
    "A Coroa de Jade", "O Navio Fantasma", "Os Segredos de Petra", "A Lenda do Rio Negro", "O Cálice Dourado",
    "Na Trilha do Jaguar", "A Montanha Proibida", "O Diário do Explorador", "Ilha do Tesouro Perdido", "Os Piratas de Coral",
  ],
  documentario: [
    "A Copa Que Ninguém Viu", "Amazônia Viva", "Planeta Plástico", "O Preço do Ouro", "A Rede", "Corpo e Alma",
    "Marte: A Próxima Casa", "Os Últimos Tigres",
  ],
};
for (const [g, list] of Object.entries(MORE_TITLES)) GENRE_TITLES[g] = [...(GENRE_TITLES[g] || []), ...list];

/** Modelos de título por gênero: {A} e {B} vêm das listas de palavras. */
const TEMPLATES: Record<string, { t: string[]; A: string[]; B: string[] }> = {
  acao: { t: ["Operação {A}", "{A}: Contra-Ataque", "Código {A}", "Alvo: {B}", "Fuga de {B}", "Missão {A}", "Cerco a {B}"], A: ["Trovão", "Cobra Negra", "Fênix", "Tempestade", "Lobo Cinzento", "Medusa", "Falcão", "Ônix"], B: ["Istambul", "Hong Kong", "Berlim", "Cairo", "Moscou", "Lagos", "Bangkok", "Rio"] },
  super: { t: ["{A}", "{A}: Origens", "A Ascensão de {A}", "{A} e a Liga {B}", "O Retorno de {A}"], A: ["Capitão Vento", "Lady Lux", "O Falcão Rubro", "Mulher-Ônix", "Kid Cometa", "Doutor Prisma", "Trovoada", "Sombra Azul"], B: ["Estelar", "Ômega", "Aurora", "Escarlate", "de Prata"] },
  comedia: { t: ["Socorro, {A}!", "{B} do Barulho", "Ai, Meu Deus, {A}!", "Quem Chamou {B}?"], A: ["Virei Babá", "Casei de Novo", "Herdei um Hotel", "Meu Pai Voltou", "Troquei de Corpo", "Perdi a Noiva"], B: ["Os Sogros", "O Cachorro", "A Vovó", "Os Primos", "O Estagiário", "A Tia Rica"] },
  drama: { t: ["{A} em {B}", "As Cartas de {B}", "Depois de {B}", "O Último {A}"], A: ["Inverno", "Outono", "Verão", "Domingo", "Silêncio", "Adeus"], B: ["Lisboa", "Sofia", "Maria", "Valparaíso", "Nápoles", "Ouro Preto"] },
  terror: { t: ["A Maldição de {B}", "{A} de {B}", "Não Entre em {B}", "Os Mortos de {B}"], A: ["A Casa", "O Sótão", "O Poço", "A Capela", "O Sanatório", "O Farol"], B: ["Blackwood", "Ravenmoor", "Hollow Creek", "Ashgrove", "Saint Clair", "Graymoor"] },
  horror: { t: ["O Exorcismo de {B}", "A Possessão de {B}", "{A} de {B}", "O Ritual de {B}"], A: ["A Seita", "A Bruxa", "O Demônio", "A Freira", "O Pacto"], B: ["Clara", "Saint Agnes", "Rose Hall", "Vale Escuro", "Emily Rose", "Salem Norte"] },
  slasher: { t: ["O Mascarado de {B}", "Massacre em {B}", "Noite de Terror em {B}", "{A} em {B}"], A: ["Sexta-Feira Sangrenta", "Grito", "Baile Mortal", "Acampamento"], B: ["Elm Valley", "Crystal Bay", "Pine Lake", "Camp Willow", "Ashford"] },
  romance: { t: ["Um {A} em {B}", "Amor em {B}", "Encontro em {B}", "{B}, Com Amor"], A: ["Verão", "Inverno", "Outono", "Natal", "Domingo"], B: ["Positano", "Paris", "Lisboa", "Florença", "Santorini", "Buenos Aires", "Kyoto"] },
  ficcao: { t: ["Projeto {A}", "Estação {A}", "{A}: O Despertar", "Colônia {A}", "Missão {B}"], A: ["Kepler", "Órion", "Vega", "Titã", "Andrômeda", "Ícaro", "Lázaro"], B: ["Marte", "Europa", "Netuno", "Proxima", "Encélado"] },
  fantasia: { t: ["As Crônicas de {B}", "A Lenda de {B}", "{A} de {B}", "Os Herdeiros de {B}"], A: ["O Trono", "A Espada", "O Dragão", "A Rainha", "A Coroa", "O Mago"], B: ["Eldoria", "Valmyr", "Avalon", "Drakmor", "Elora", "Nimbria"] },
  aventura: { t: ["Em Busca de {B}", "O Tesouro de {B}", "{A} de {B}", "Expedição {B}"], A: ["O Templo", "A Cidade Perdida", "O Ídolo", "A Coroa", "O Mapa"], B: ["El Dorado", "Atlântida", "Zanzibar", "Shangri-La", "Petra", "Lemúria"] },
  animacao: { t: ["As Aventuras de {B}", "{B} e {A}", "A Jornada de {B}", "O Mundo de {B}"], A: ["o Dragão", "a Lua Mágica", "o Robô Perdido", "a Floresta", "os Piratas"], B: ["Pipoca", "Luna", "Tito", "Bolota", "Lili", "Nino", "Fufa"] },
  suspense: { t: ["O Caso {B}", "O Mistério de {B}", "O Desaparecimento de {B}", "A Testemunha de {B}"], A: [""], B: ["Harlow", "Riverside", "Clara", "Blackmoor", "Helena", "Lake Moor"] },
  thriller: { t: ["Operação {A}", "Protocolo {A}", "Dossiê {B}", "Infiltrado em {B}"], A: ["Sombra", "Zero", "Fantasma", "Vidro", "Silêncio"], B: ["Berlim", "Istambul", "Viena", "Praga", "Lisboa", "Seul"] },
  crime: { t: ["A Família {A}", "Os Irmãos {A}", "O Golpe de {B}", "O Chefão de {B}"], A: ["Moretti", "Castillo", "Varga", "Lombardi", "Salazar"], B: ["Chicago", "Nápoles", "Marselha", "Monte Carlo", "Miami"] },
  monstro: { t: ["O Ataque de {B}", "A Fera de {B}", "{A}: O Despertar", "A Criatura de {B}"], A: ["Kaiju", "Leviatã", "Behemoth", "Kraken"], B: ["Tóquio", "Baía Negra", "Ilha Negra", "Monte Fuji", "Fossa Abissal"] },
  western: { t: ["O Xerife de {B}", "Duelo em {B}", "A Lei de {B}", "{A} em {B}"], A: ["Sangue", "Poeira", "Pólvora", "Ouro"], B: ["Laredo", "Dead Creek", "Tombstone", "Santa Fé", "Rio Seco", "El Paso"] },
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
  const tpl = TEMPLATES[genreId] || TEMPLATES[FAMILY[genreId] || "drama"];
  if (tpl) for (let n = 0; n < 30; n++) {
    const pick = (a: string[]) => a[Math.floor(rnd() * a.length)];
    const t = pick(tpl.t).replace("{A}", pick(tpl.A)).replace("{B}", pick(tpl.B)).trim();
    if (t && !taken(t)) return t;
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

/* ------------------------------------------------------------------ */
/* Assinatura de cada estúdio rival: cada um tem um "jeito" de batizar  */
/* filmes, inspirado no estilo dos grandes estúdios reais (sem copiar   */
/* títulos reais). Padrões com {A}/{B} são combinados a cada sorteio.  */
/* ------------------------------------------------------------------ */

type Signature = { genres: string[]; t: string[]; A: string[]; B: string[] };

const SIGNATURES: Record<string, Signature[]> = {
  // Épicos sombrios de herói e ação, títulos curtos e graves.
  "Titan Crown Pictures": [
    { genres: ["super", "acao"], t: ["O Cavaleiro das Cinzas", "Vigília: Ano Um", "A Noite do Corvo", "O Silêncio do Guardião", "Carrasco", "O Último Vigia", "Máscara de Ferro", "O Juízo do Corvo", "Sentinela Sombria", "A Cidade Sem Sol", "O Peso da Capa", "Réquiem para um Herói"], A: [], B: [] },
    { genres: ["monstro", "ficcao", "fantasia"], t: ["O Rei Abissal", "Fendas", "A Terra dos Colossos", "Rugido Sob o Gelo", "Abismo Vivo"], A: [], B: [] },
  ],
  // Espionagem, aviação e robôs gigantes: ação de alta octanagem.
  "Meridian Paramount Films": [
    { genres: ["acao", "ficcao", "thriller"], t: ["Esquadrão Horizonte", "Ases do Ártico", "Protocolo Vértice", "Ponto Zero", "Cerco Final", "Operação Ômega", "Voo Cego", "Nação Sombra", "Altitude Máxima", "Agente Duplo Zero", "Missão: Linha Fantasma", "Corredor Aéreo 7"], A: [], B: [] },
  ],
  // Monstros, dinossauros e velocidade: cinema-pipoca de parque temático.
  "Universal Crest Studios": [
    { genres: ["aventura", "monstro", "acao", "fantasia", "ficcao", "super"], t: ["Ilha dos Raptores", "O Retorno dos Mamutes", "Reserva Cretácea", "A Era das Garras", "Rugido Selvagem", "Motor e Sangue", "Turbo: Laços de Família", "Vale Jurássico", "O Último Predador", "Instinto Primitivo", "Corrida Contra o Tempo"], A: [], B: [] },
    { genres: ["terror", "horror"], t: ["A Noiva do Pântano", "O Homem Sem Rosto", "A Múmia de Cobre", "O Lobo de Ashgrove"], A: [], B: [] },
  ],
  // Fábulas musicais e animação para a família inteira.
  "Zenith Entertainment Group": [
    { genres: ["animacao", "musical", "fantasia"], t: ["Lumina", "Coralina e o Vulcão", "O Reino de Nimbo", "Tikki e o Segredo do Cometa", "Kalani: A Canção do Recife", "Os Guardiões da Lanterna", "Pipo, o Pequeno Dragão", "Aurelina", "Mabelê e a Floresta Cantante", "O Farol das Estrelas", "A Princesa das Marés", "Bicho-Papão de Estimação"], A: [], B: [] },
  ],
  // Comédias de ação barulhentas e aventuras com astro de carisma.
  "Continental Crown Pictures": [
    { genres: ["comedia", "acao", "aventura"], t: ["Parceiros do Caos", "Furacão em Dobro", "Jogo Sem Regras", "Meu Parceiro é um Desastre", "Bem-Vindos à Zona Vermelha", "Dois Tiras e um Papagaio", "Férias Explosivas", "Sequestro em Família", "O Guarda-Costas da Vovó", "Caos em Las Vegas"], A: [], B: [] },
  ],
  // Thrillers de reviravolta e mágicos, golpistas e jogos mentais.
  "Silverline Pictures": [
    { genres: ["suspense", "drama", "thriller", "crime"], t: ["A Ilusão Perfeita", "O Jogo do Espelho", "Crime Perfeito", "Quem Enganou o Juiz?", "A Última Cartada", "O Herdeiro", "Dupla Face", "O Truque Final", "Aposta Mortal", "O Silêncio do Mágico", "Xeque-Mate"], A: [], B: [] },
  ],
  // Casos sobrenaturais 'baseados em fatos reais'.
  "Northbridge Motion Pictures": [
    { genres: ["terror", "horror", "suspense", "slasher"], t: ["Os Casos de Harrow", "Arquivos Proibidos", "O Sussurro de Santa Inês", "Selados: O Despertar", "A Abadessa de Rosário", "A Casa de Vale Sombrio", "Exorcismo em Ashgrove", "A Boneca de Porcelana", "O Demônio de Blackwood", "Os Arquivos Malditos"], A: [], B: [] },
  ],
  // Comédias românticas e dramas jovens.
  "Cobalt Meridian Media": [
    { genres: ["romance", "comedia"], t: ["Só Mais um Encontro", "Noivado e Outras Catástrofes", "O Caderno de Julieta", "Amor à Moda Antiga", "Como Desmarcar um Casamento", "Destino em Lisboa", "Três Dias Para o Sim", "O Ex da Minha Melhor Amiga", "Quase Para Sempre", "Cupido Desempregado"], A: [], B: [] },
  ],
  // Cinebiografias de prestígio e dramas de época.
  "Ashcroft Prestige Pictures": [
    { genres: ["biografico", "drama"], t: ["A Equação de Helena", "O Maestro de Varsóvia", "Florence: Uma Vida", "As Cartas de Amadeu", "A Voz do Exílio", "Rosalind", "O Relojoeiro do Império", "Valentina no Front", "A Rainha de Papel", "O Último Discurso"], A: [], B: [] },
  ],
  // Ficção científica épica e monstros colossais.
  "Blue Harbor Studios": [
    { genres: ["ficcao", "fantasia", "monstro", "acao"], t: ["Muralha de Fogo", "Rei do Abismo", "Areias de Kharon", "Titãs de Coral", "A Fenda do Pacífico", "Planeta Ferrugem", "Os Herdeiros de Vega", "Duna Vermelha de Zarah", "Cristal Negro", "Maré de Aço"], A: [], B: [] },
  ],
  // Terror e drama autoral de títulos enigmáticos.
  "Lumen Independent": [
    { genres: ["drama", "terror", "horror", "suspense"], t: ["Solstício", "Fiandeira", "Vigília", "Herança.", "O Faroleiro", "A Benzedeira", "Sob a Neblina", "Depois do Sol", "Luz de Março", "Quaresma"], A: [], B: [] },
  ],
  // Dramas de cidade pequena e mistérios humanos.
  "Ember Independent Pictures": [
    { genres: ["suspense", "drama", "crime"], t: ["Segredos em Inishmara", "Os Inocentes de Porto Velho", "Lamentos", "Vila Esquecida", "Vidas Paralelas", "Os Fantasmas de Twin Falls", "Três Invernos", "A Balsa"], A: [], B: [] },
  ],
  // Romances musicais e melancólicos.
  "Driftwood Art House": [
    { genres: ["romance", "musical", "drama"], t: ["Me Chame Quando Chover", "Valsa em Dó Menor", "Antes do Último Trem", "Retrato de Verão", "Carmela", "Duas Estações", "Canção Para Ninguém", "Bossa ao Entardecer"], A: [], B: [] },
  ],
  // Fábulas excêntricas e simétricas.
  "Paper Moon Pictures": [
    { genres: ["fantasia", "biografico", "drama"], t: ["O Labirinto das Mariposas", "A Forma da Neblina", "Corujas: Uma Fábula", "O Grande Hotel Sereia", "O Museu das Coisas Perdidas", "A Ilha das Marionetes", "O Colecionador de Chuva"], A: [], B: [] },
  ],
  // Terror social de premissa forte.
  "Nightjar Independent Studios": [
    { genres: ["terror", "suspense", "horror"], t: ["Fuja, Clara!", "Não Pisque", "Abigail no Porão", "Eles Sabem", "Nós Somos a Casa", "O Convite", "Feriado em Família", "Não Atenda", "A Visita"], A: [], B: [] },
  ],
  // Terror barato de premissa simples — e franquia instantânea.
  "Dreadhouse Productions": [
    { genres: ["terror", "horror", "slasher", "suspense"], t: ["Atividade Sinistra", "O Rádio Oculto", "Além do Véu", "A Entidade", "A Babá Eletrônica", "Não Desligue a Luz", "Toque de Recolher", "Inquilino 13", "Noite de Visitas", "O Jogo do Copo", "Sinal de Ocupado"], A: [], B: [] },
  ],
  // Horror elevado e dramas estranhos, aclamados pela crítica.
  "Hollow Oak Films": [
    { genres: ["horror", "drama", "suspense", "terror"], t: ["Comunhão", "Santa Agnes", "Maré Alta", "A Feiticeira do Bosque", "O Rebanho", "Sol da Meia-Noite", "Cântico", "A Coroa de Flores", "Herege", "Os Desaparecidos de Clara"], A: [], B: [] },
  ],
};

/** Título no "estilo da casa" do estúdio rival (ou null se não combinar com o gênero). */
export function studioSignatureTitle(studio: string | undefined, genreId: string, rnd: () => number, taken: (t: string) => boolean): string | null {
  const sigs = (studio && SIGNATURES[studio]) || [];
  const sig = sigs.find((s) => s.genres.includes(genreId));
  if (!sig) return null;
  const pick = (a: string[]) => a[Math.floor(rnd() * a.length) % a.length];
  for (let n = 0; n < 24; n++) {
    const t = pick(sig.t).replace("{A}", sig.A.length ? pick(sig.A) : "").replace("{B}", sig.B.length ? pick(sig.B) : "").replace("{C}", sig.A.length ? pick(sig.A) : "").replace(/\s+/g, " ").trim();
    if (t && !taken(t)) return t;
  }
  return null;
}
