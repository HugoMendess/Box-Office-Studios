import type { Language } from "./ui";
import { EN_STATIC, ES_STATIC, TEMPLATES, TITLE_PARTS } from "./i18nData";

/**
 * The game historically rendered most copy directly from React components.
 * This translator keeps that existing game logic intact while making the
 * language setting apply to the entire rendered interface, including toasts,
 * modals, option labels and dynamically-created market cards.
 */

type Dict = Record<string, string>;

const EN: Dict = {
  "Novo Jogo": "New Game", "Continuar Jogo": "Continue Game", "Configurações": "Settings", "Sobre": "About", "Sair": "Exit",
  "Funde um estúdio do zero": "Build a studio from scratch", "Retomar seu estúdio salvo": "Resume your saved studio", "Tema e idioma": "Theme and language", "Conheça o jogo": "Learn about the game", "Encerrar a sessão": "End the session", "Nenhum jogo salvo ainda": "No saved game yet",
  "Funde seu próprio estúdio de Hollywood.": "Build your own Hollywood studio.", "Nome do seu estúdio": "Your studio name", "Nome do estúdio": "Studio name", "Ano inicial da simulação": "Simulation start year", "Ícone do estúdio": "Studio icon", "Orçamento inicial": "Initial budget", "Fundar Estúdio": "Found Studio", "Fundar estúdio": "Found Studio", "Voltar": "Back", "Voltar ao menu": "Back to menu", "Salvar configurações": "Save settings", "Tema Black": "Black theme", "Tema Claro": "Light theme", "Idioma": "Language",
  "🎬 Produzir": "🎬 Produce", "Produzir": "Produce", "🎟️ Em Cartaz": "🎟️ Now Playing", "Em Cartaz": "Now Playing", "🌍 Box Office Global": "🌍 Global Box Office", "Box Office Global": "Global Box Office", "Estúdios": "Studios", "Premiações": "Awards", "Relançar": "Re-release", "Encerrar": "End Career", "Zerar": "Reset", "Paradas": "Charts", "Cinemas": "Cinemas", "Catálogo": "Catalog",
  "Avançar 1 Semana": "Advance 1 Week", "Avançar 4 Semanas": "Advance 4 Weeks", "Avançar 10 Semanas": "Advance 10 Weeks", "Calendário": "Calendar", "Atualizando lançamentos, mercado, tendências e bilheterias.": "Updating releases, market, trends and box office.",
  "Avançando": "Advancing", "semana": "week", "semanas": "weeks", "semana(s)": "week(s)", "Faltam": "Remaining", "Esta semana": "This week", "Próximos": "Upcoming", "Anteriores": "Previous",
  "🎞️ Criar Novo Filme": "🎞️ Create New Film", "🎬 Criar Novo Filme": "🎬 Create New Film", "Nome do filme": "Film title", "Título do filme": "Film title", "Digite o nome do filme.": "Enter the film title.", "Ex.: O Último Horizonte": "e.g. The Last Horizon", "Duração (minutos)": "Runtime (minutes)", "Duração": "Runtime", "Classificação indicativa": "Rating", "Classificação": "Rating", "Franquia": "Franchise", "Sem franquia": "No franchise", "Sem franquia — filme único": "No franchise — standalone film", "Nova franquia": "New franchise", "＋ Criar nova franquia": "＋ Create new franchise", "Nome da nova franquia": "New franchise name", "Continuar para escolher o roteirista": "Continue to choose the writer",
  "🎞️ Tipo de Filme": "🎞️ Film Type", "Tipo de Filme": "Film Type", "🎭 Gênero": "🎭 Genre", "Gênero": "Genre", "Ordenados da maior para a menor tendência.": "Sorted from highest to lowest trend.", "✍️ Estilo do roteiro": "✍️ Story Structure", "Escolha o Roteirista": "Choose the Writer", "✍️ Escolha o Roteirista": "✍️ Choose the Writer", "Escolher roteirista": "Choose writer", "🎬 Escolha o Diretor(a)": "🎬 Choose the Director", "Escolher diretor(a)": "Choose director", "Agora escolha o papel no elenco.": "Now choose the cast role.",
  "🌟 Elenco": "🌟 Cast", "Elenco": "Cast", "Nenhum ator/atriz adicionado ainda.": "No actors/actresses added yet.", "+ Adicionar ao Elenco": "+ Add to Cast", "Remover": "Remove", "Protagonista": "Lead", "Coadjuvante": "Supporting", "Apoio": "Supporting Cast", "⭐ Protagonista": "⭐ Lead", "🎭 Coadjuvante": "🎭 Supporting", "🎬 Apoio": "🎬 Supporting Cast", "Falta protagonista e/ou coadjuvante": "A lead and/or supporting actor is missing", "🎥 Fechar Elenco e Iniciar Filmagem (10 semanas)": "🎥 Lock Cast & Start Filming (10 weeks)",
  "ORÇAMENTO DE PRODUÇÃO": "PRODUCTION BUDGET", "ORÇAMENTO FINAL": "FINAL BUDGET", "MARKETING": "MARKETING", "Marketing": "Marketing", "Cachês": "Cast fees", "Produção física/equipe": "Physical production/crew", "Impacto": "Impact", "Orçamento de produção": "Production budget", "Orçamento final (produção + marketing)": "Final budget (production + marketing)", "O orçamento é calculado automaticamente pelos cachês e pelo marketing.": "The budget is calculated automatically from cast fees and marketing.",
  "Plataforma de streaming": "Streaming platform", "demanda": "demand", "Data de lançamento — obrigatoriamente futura": "Release date — must be in the future", "📅 Agendar e Lançar na Data Escolhida": "📅 Schedule Release on Selected Date", "Pronto — escolha a data de lançamento": "Ready — choose the release date", "🎬 Filmagem concluída!": "🎬 Filming complete!", "produção líquida": "net production", "após cachês": "after cast fees", "crítica estimada": "estimated critic score", "Crítica": "Critics", "Público": "Audience", "Pronto para lançar!": "Ready to release!", "✓ Disponível": "✓ Available", "🎬 Em produção": "🎬 In Production", "🎥 Filmagem em andamento.": "🎥 Filming in progress.", "✍️ Roteiro em produção por": "✍️ Script in production by", "Roteiro em andamento": "Script in progress", "Aguardando escolha de roteirista": "Waiting for writer selection", "Aguardando escolha de diretor(a)": "Waiting for director selection",
  "🎬 Filmes em Produção": "🎬 Films in Production", "🎬 Filmes em Circulação": "🎬 Films in Circulation", "Nenhum filme registrado ainda.": "No films registered yet.", "🎟️ Cinemas": "🎟️ Cinemas", "Nenhum filme em cartaz.": "No films currently playing.", "🏢 Estúdios de Hollywood": "🏢 Hollywood Studios", "📋 Dossiê do Estúdio": "📋 Studio Dossier", "📊 Histórico de Filmes": "📊 Film History", "🏆 Recordes de bilheteria": "🏆 Box Office Records", "🏅 Prêmios e reconhecimento": "🏅 Awards & Recognition", "🏅 Conquistas": "🏅 Achievements",
  "Filme": "Film", "Título": "Title", "Receita Total": "Total Revenue", "Lucro": "Profit", "Status": "Status", "SUCESSO": "HIT", "FRACASSO": "FLOP", "MEDIANO": "AVERAGE", "Ano": "Year", "Data": "Date", "Direção": "Direction", "Roteiro": "Screenplay", "Estúdio": "Studio", "Lançamento": "Release", "Bilheteria EUA": "U.S. Box Office", "Bilheteria internacional": "International Box Office", "Bilheteria global": "Worldwide Box Office", "Global": "Worldwide", "EUA": "U.S.", "Internacional": "International", "Pré-estreia EUA": "U.S. Preview", "Pré-estreias": "Previews", "Estreia nos EUA": "U.S. Opening", "Estreia global": "Worldwide Opening", "Receita VOD": "VOD Revenue", "Blu-ray / DVD": "Blu-ray / DVD", "Streaming": "Streaming", "Lucro do estúdio": "Studio Profit", "Receita bruta": "Gross Revenue", "Total acumulado": "Cumulative Total", "Total Global": "Worldwide Total", "Total EUA": "U.S. Total",
  "📊 Bilheteria por semana": "📊 Box Office by Weekend", "Semana": "Weekend", "Fins de semana": "Weekends", "Queda vs. anterior": "Drop vs. previous", "pré-estreia + estreia": "preview + opening", "📺 Histórico de streaming": "📺 Streaming History", "🤝 Ofertas de streaming": "🤝 Streaming Offers", "Nenhuma oferta no momento — avance uma semana para renovar a mesa.": "No offers right now — advance one week to refresh the market.", "Aceitar": "Accept", "Janela de": "Window of", "semanas. Aceite uma oferta para colocar o filme na plataforma.": "weeks. Accept an offer to put the film on the platform.",
  "🎬 Próximo capítulo": "🎬 Next Chapter", "🎬 Nova sequência": "🎬 New Sequel", "Crie uma sequência usando gênero, franquia, duração e, quando houver contrato disponível, o mesmo diretor, roteirista e elenco.": "Create a sequel using the genre, franchise, runtime and, when a contract is available, the same director, writer and cast.", "Escolha o título, duração e classificação antes de criar.": "Choose the title, runtime and rating before creating.", "Criar sequência": "Create sequel", "🎬 Configurar sequência": "🎬 Configure Sequel", "Cancelar": "Cancel", "Confirmar": "Confirm", "Cancelar esta produção? O progresso será perdido.": "Cancel this production? Progress will be lost.",
  "Contrato único": "Single-film contract", "Contrato de 3 filmes": "3-film contract", "Contrato de 6 filmes": "6-film contract", "📄 Tipo de contrato": "📄 Contract Type", "Sequência de": "Sequel of", "criada com o time contratado do original.": "created with the original's contracted team.",
  "🔁 Relançamento": "🔁 Re-release", "🔁 Relançar um Filme do Catálogo": "🔁 Re-release a Film from the Catalog", "🔁 Relançamentos e lançamento original": "🔁 Re-releases & Original Release", "Escolha a data e 1, 2 ou 3 fins de semana. O próximo relançamento do mesmo filme exige 3 anos.": "Choose the date and 1, 2 or 3 weekends. The same film can be re-released again after 3 years.", "Nenhum filme elegível no catálogo ainda.": "No eligible films in the catalog yet.", "Agendar relançamento": "Schedule re-release", "Relançamento agendado": "Re-release scheduled", "Histórico de relançamentos:": "Re-release history:", "Lançamento original EUA": "Original U.S. release", "Lançamento original internacional": "Original international release", "Lançamento original global": "Original worldwide release", "mundo": "worldwide", "RELANÇAMENTO": "RE-RELEASE", "Global do relançamento": "Re-release worldwide",
  "🎟️ Leilão de filmes prontos": "🎟️ Finished Film Auction", "Estúdios independentes colocam filmes finalizados à venda para distribuição. Dê seu lance ou aguarde o fechamento do leilão.": "Independent studios put finished films up for distribution. Place a bid or wait for the auction to close.", "Nenhum filme em leilão nesta semana. Novas oportunidades entram ao longo do calendário.": "No films at auction this week. New opportunities appear throughout the calendar.", "Dar lance": "Bid", "Comprar agora": "Buy Now", "Clique para abrir o catálogo": "Click to open the catalog",
  "📊 Paradas de Mercado": "📊 Market Charts", "Plataforma": "Platform", "Semanas": "Weeks", "Plataforma não encontrada.": "Platform not found.", "🏆 Top 10": "🏆 Top 10", "20 maiores aberturas EUA": "20 Biggest U.S. Openings", "20 maiores aberturas mundo": "20 Biggest Worldwide Openings", "Maiores bilheterias EUA": "Biggest U.S. Box Office", "Maiores bilheterias internacionais": "Biggest International Box Office", "20 maiores pré-estreias EUA": "20 Biggest U.S. Previews", "20 maiores bilheterias da história — EUA": "20 Biggest Box Office Totals of All Time — U.S.", "20 maiores bilheterias da história — Internacional": "20 Biggest Box Office Totals of All Time — International", "Top 20 por ano": "Top 20 by Year", "Multiplicador": "Multiplier", "Multiplicador interno": "Internal Multiplier", "Ainda não há dados suficientes para este ranking.": "There is not enough data for this ranking yet.",
  "🏆 Temporada de Premiações": "🏆 Awards Season", "A cerimônia do Ano": "The Year", "será no encerramento do calendário (semana 52).": "ceremony will take place at the end of the calendar (week 52).", "🎞️ Todos os filmes premiados": "🎞️ All Awarded Films", "Categoria": "Category", "Prêmios:": "Awards:", "Indicações:": "Nominations:", "Nenhum prêmio registrado ainda.": "No awards recorded yet.", "Nenhum prêmio registrado até o momento.": "No awards recorded so far.", "🏆 Vencedor de Melhor Filme.": "🏆 Best Picture winner.",
  "🎯 Melhores janelas por gênero": "🎯 Best Release Windows by Genre", "Tendência global:": "Global trend:", "Janela de mercado:": "Market window:", "Escolha conforme a tendência do calendário": "Choose according to the calendar trend", "Ação de Graças": "Thanksgiving", "Volta às Aulas": "Back to School", "Feriados de Primavera": "Spring Holidays", "Outono de Terror": "Halloween Horror Season", "Temporada de Premiações": "Awards Season", "Baixa Temporada de Janeiro": "January Slow Season", "Pré-Primavera Romântica": "Romantic Pre-Spring", "Natal": "Christmas",
  "🍅 Críticas: disponíveis duas semanas antes da estreia.": "🍅 Critics: available two weeks before release.", "🎟️ CinemaTrend e nota do público: disponíveis na sexta-feira, após a pré-estreia de quinta.": "🎟️ CinemaTrend and audience score: available Friday, after Thursday's preview.", "CRÍTICO": "CRITICS", "PÚBLICO": "AUDIENCE", "Tomatômetro": "Tomatometer", "Críticas": "Critics",
  "🎬 Encerramento do Ano": "🎬 End of Year", "Fim de Carreira": "End of Career", "Meu Estúdio": "My Studio", "Reputação": "Reputation", "⭐ Reputação Máxima": "⭐ Maximum Reputation", "Lucro médio mensal": "Average Monthly Profit", "Maior bilheteria global": "Highest Worldwide Gross", "Maior bilheteria nos EUA": "Highest U.S. Gross", "Maior pré-estreia global": "Highest Worldwide Preview", "Maior pré-estreia nos EUA": "Highest U.S. Preview", "Menor bilheteria": "Lowest Gross", "🏆 Primeiro Sucesso de Bilheteria": "🏆 First Box Office Hit", "🎯 5 Sucessos de Bilheteria": "🎯 5 Box Office Hits", "💰 Fenômeno de Bilheteria (500M+)": "💰 Box Office Phenomenon (500M+)",
  "Filme não encontrado.": "Film not found.", "Filme original não encontrado.": "Original film not found.", "Pessoa não encontrada.": "Person not found.", "Essa pessoa não está disponível.": "This person is not available.", "Essa pessoa já está contratada e filmando outro projeto.": "This person is already contracted and filming another project.", "Você não tem esse dinheiro em caixa.": "You do not have enough cash.", "Dinheiro insuficiente para esse relançamento.": "Not enough money for this re-release.", "Dinheiro insuficiente para estender a exibição.": "Not enough money to extend the theatrical run.", "Dinheiro insuficiente para reservar o lançamento.": "Not enough money to reserve the release.", "Escolha uma data futura.": "Choose a future date.", "Escolha uma data de lançamento antes de agendar o filme.": "Choose a release date before scheduling the film.", "A duração deve estar entre 60 e 200 minutos.": "Runtime must be between 60 and 200 minutes.", "Esse filme já tem um relançamento agendado.": "This film already has a re-release scheduled.", "Esse filme só poderá ser relançado novamente após 3 anos.": "This film can only be re-released again after 3 years.", "Isso vai apagar seu progresso atual. Continuar?": "This will erase your current progress. Continue?", "Fundando seu estúdio...": "Founding your studio...", "👋 Até a próxima!": "👋 See you next time!", "ℹ️ Sobre o Jogo": "ℹ️ About the Game", "Construa o próximo grande império de Hollywood": "Build Hollywood's next great empire", "Simulador de estúdio de cinema: produza filmes, dispute a bilheteria e construa um império em Hollywood.": "Movie studio simulator: produce films, compete at the box office and build a Hollywood empire.",
  "Normal": "Normal", "Independente": "Independent", "Orçamento Médio": "Mid-Budget", "Blockbuster": "Blockbuster", "Mês tranquilo no mercado cinematográfico.": "A quiet month in the movie market.", "✊ Greve no setor! Equipes caras rendem menos esse ciclo.": "✊ Industry strike! Expensive crews are less productive this cycle.", "📱 Um trailer viralizou nas redes — marketing 30% mais barato.": "📱 A trailer went viral — marketing is 30% cheaper.", "📉 Retração econômica reduz o público nos cinemas.": "📉 An economic downturn reduces cinema attendance.", "🎉 Feriado prolongado lota as salas de cinema no mundo todo.": "🎉 A long holiday fills theaters worldwide.",
  "Ação": "Action", "Super-Herói": "Superhero", "Comédia": "Comedy", "Drama": "Drama", "Terror": "Horror", "Romance": "Romance", "Ficção Científica": "Science Fiction", "Animação": "Animation", "Suspense": "Suspense", "Musical": "Musical", "Biográfico": "Biographical", "Fantasia": "Fantasy", "Thriller": "Thriller", "Slasher": "Slasher", "Crime": "Crime", "Horror": "Horror", "Monstro": "Monster", "Western": "Western", "Holiday": "Holiday", "Aventura": "Adventure", "Documentário": "Documentary",
  "Rags to riches": "Rags to riches", "Riches to rags": "Riches to rags", "Man in a hole": "Man in a hole", "Icarus": "Icarus", "Cinderela": "Cinderella", "Oedipus": "Oedipus",
  "Melhor Filme": "Best Picture", "Melhor Direção": "Best Director", "Melhor Ator": "Best Actor", "Melhor Atriz": "Best Actress", "Melhor Ator Coadjuvante": "Best Supporting Actor", "Melhor Atriz Coadjuvante": "Best Supporting Actress", "Melhor Roteiro Adaptado": "Best Adapted Screenplay", "Melhor Roteiro Original": "Best Original Screenplay", "Melhor Filme de Animação": "Best Animated Feature", "Melhor Filme Internacional": "Best International Feature", "Melhor Documentário": "Best Documentary", "Melhor Fotografia": "Best Cinematography", "Melhor Montagem": "Best Film Editing", "Melhor Design de Produção": "Best Production Design", "Melhor Figurino": "Best Costume Design", "Melhor Maquiagem e Penteado": "Best Makeup and Hairstyling", "Melhor Som": "Best Sound", "Melhor Trilha Sonora Original": "Best Original Score", "Melhor Canção Original": "Best Original Song", "Melhores Efeitos Visuais": "Best Visual Effects", "Melhor Casting": "Best Casting", "Melhor Documentário Curta-Metragem": "Best Documentary Short", "Melhor Curta-Metragem de Animação": "Best Animated Short", "Melhor Curta-Metragem em Live Action": "Best Live Action Short",
  "TV Spots Nacionais": "National TV Spots", "Outdoor & Mobiliário": "Outdoor & Billboards", "Trailer em Cinemas Pequenos": "Small-Cinema Trailer", "Trailer em Cinemas Médios": "Mid-Cinema Trailer", "Trailer em Grandes Cinemas": "Large-Cinema Trailer", "Trailer Premium Nacional": "National Premium Trailer",
  "Independentes": "Independents", "Maior bilheteria": "Highest Gross", "Orçamento": "Budget", "Desempenho": "Performance", "Histórico global": "Worldwide History", "Histórico EUA": "U.S. History", "Prêmios e reconhecimento": "Awards & Recognition", "Premiações do Ano": "Year Awards", "Recordes de bilheteria": "Box Office Records",
  "Lança esta semana": "Releases this week", "🎬 Aguardando escolha de diretor(a)": "🎬 Waiting for director selection", "✍️ Aguardando escolha de roteirista": "✍️ Waiting for writer selection", "🌟 Montando elenco (": "🌟 Building cast (", "· pré-estreia + estreia": "· preview + opening",
  "📺 Em Streaming": "📺 Streaming", "📀 Em Blu-ray/DVD": "📀 On Blu-ray/DVD", "💳 Em VOD": "💳 On VOD", "🎬 Em cartaz": "🎬 In theaters", "· RELANÇAMENTO": "· RE-RELEASE", "FRANQUIA": "FRANCHISE", "Tendência": "Trend",
  "Receita bruta (60% EUA + 50% INT. + 65% VOD + 80% DVD + 85% streaming)": "Gross revenue (60% U.S. + 50% INT. + 65% VOD + 80% DVD + 85% streaming)",
  "O calendário do jogo começa nesse ano; lançamentos acontecem sempre às quintas-feiras.": "The game calendar starts in this year; releases always happen on Thursdays.",
  "Notícia:": "News:", "Prév. EUA": "U.S. Preview", "🎞️ Catálogo": "🎞️ Catalog", "Idade máxima": "Maximum age", "Idade mínima": "Minimum age", "Todos os gêneros": "All genres", "Total do período": "Period total", "Gênero de especialidade": "Specialty genre", "Pré-estreia EUA · quinta-feira": "U.S. preview · Thursday", "Pré-estreia global · quinta-feira": "Worldwide preview · Thursday", "Preparando o mercado cinematográfico...": "Preparing the movie market...", "A preferência fica salva neste dispositivo e também prepara o idioma da interface para as próximas telas.": "This preference is saved on this device and applies the interface language to all game screens.", "🇧🇷 Português Brasil": "🇧🇷 Brazilian Portuguese", "Jan": "Jan", "Fev": "Feb", "Mar": "Mar", "Abr": "Apr", "Mai": "May", "Jun": "Jun", "Jul": "Jul", "Ago": "Aug", "Set": "Sep", "Out": "Oct", "Nov": "Nov", "Dez": "Dec", "🎞️ Filmes em Circulação": "🎞️ Films in Circulation", "Filmes da franquia": "Franchise films",
};

const ES: Dict = {
  "Novo Jogo": "Nueva partida", "Continuar Jogo": "Continuar partida", "Configurações": "Configuración", "Sobre": "Acerca del juego", "Sair": "Salir",
  "Funde um estúdio do zero": "Construye un estudio desde cero", "Retomar seu estúdio salvo": "Reanuda tu estudio guardado", "Tema e idioma": "Tema e idioma", "Conheça o jogo": "Conoce el juego", "Encerrar a sessão": "Finalizar sesión", "Nenhum jogo salvo ainda": "Aún no hay una partida guardada",
  "Funde seu próprio estúdio de Hollywood.": "Construye tu propio estudio de Hollywood.", "Nome do seu estúdio": "Nombre de tu estudio", "Nome do estúdio": "Nombre del estudio", "Ano inicial da simulação": "Año inicial de la simulación", "Ícone do estúdio": "Icono del estudio", "Orçamento inicial": "Presupuesto inicial", "Fundar Estúdio": "Fundar estudio", "Fundar estúdio": "Fundar estudio", "Voltar": "Volver", "Voltar ao menu": "Volver al menú", "Salvar configurações": "Guardar configuración", "Tema Black": "Tema negro", "Tema Claro": "Tema claro", "Idioma": "Idioma",
  "Produzir": "Producir", "Em Cartaz": "En cartelera", "Box Office Global": "Taquilla global", "Estúdios": "Estudios", "Premiações": "Premios", "Relançar": "Reestreno", "Encerrar": "Terminar carrera", "Zerar": "Reiniciar", "Paradas": "Listas", "Cinemas": "Cines", "Catálogo": "Catálogo",
  "Avançar 1 Semana": "Avanzar 1 semana", "Avançar 4 Semanas": "Avanzar 4 semanas", "Avançar 10 Semanas": "Avanzar 10 semanas", "Calendário": "Calendario", "Atualizando lançamentos, mercado, tendências e bilheterias.": "Actualizando estrenos, mercado, tendencias y taquilla.",
  "Avançando": "Avanzando", "semana": "semana", "semanas": "semanas", "semana(s)": "semana(s)", "Faltam": "Faltan", "Esta semana": "Esta semana", "Próximos": "Próximos", "Anteriores": "Anteriores",
  "🎞️ Criar Novo Filme": "🎞️ Crear nueva película", "🎬 Criar Novo Filme": "🎬 Crear nueva película", "Nome do filme": "Nombre de la película", "Título do filme": "Título de la película", "Digite o nome do filme.": "Escribe el nombre de la película.", "Ex.: O Último Horizonte": "Ej.: El Último Horizonte", "Duração (minutos)": "Duración (minutos)", "Duração": "Duración", "Classificação indicativa": "Clasificación", "Classificação": "Clasificación", "Franquia": "Franquicia", "Sem franquia": "Sin franquicia", "Sem franquia — filme único": "Sin franquicia — película independiente", "Nova franquia": "Nueva franquicia", "＋ Criar nova franquia": "＋ Crear nueva franquicia", "Nome da nova franquia": "Nombre de la nueva franquicia", "Continuar para escolher o roteirista": "Continuar para elegir al guionista",
  "🎞️ Tipo de Filme": "🎞️ Tipo de película", "Tipo de Filme": "Tipo de película", "🎭 Gênero": "🎭 Género", "Gênero": "Género", "Ordenados da maior para a menor tendência.": "Ordenados de mayor a menor tendencia.", "✍️ Estilo do roteiro": "✍️ Estructura del guion", "Escolha o Roteirista": "Elegir guionista", "✍️ Escolha o Roteirista": "✍️ Elegir guionista", "Escolher roteirista": "Elegir guionista", "🎬 Escolha o Diretor(a)": "🎬 Elegir director(a)", "Escolher diretor(a)": "Elegir director(a)", "Agora escolha o papel no elenco.": "Ahora elige el papel del reparto.",
  "🌟 Elenco": "🌟 Reparto", "Elenco": "Reparto", "Nenhum ator/atriz adicionado ainda.": "Aún no hay actores/actrices añadidos.", "+ Adicionar ao Elenco": "+ Añadir al reparto", "Remover": "Eliminar", "Protagonista": "Protagonista", "Coadjuvante": "Secundario", "Apoio": "Reparto", "⭐ Protagonista": "⭐ Protagonista", "🎭 Coadjuvante": "🎭 Secundario", "🎬 Apoio": "🎬 Reparto", "Falta protagonista e/ou coadjuvante": "Falta protagonista y/o secundario", "🎥 Fechar Elenco e Iniciar Filmagem (10 semanas)": "🎥 Cerrar reparto e iniciar rodaje (10 semanas)",
  "ORÇAMENTO DE PRODUÇÃO": "PRESUPUESTO DE PRODUCCIÓN", "ORÇAMENTO FINAL": "PRESUPUESTO FINAL", "MARKETING": "MARKETING", "Marketing": "Marketing", "Cachês": "Honorarios", "Produção física/equipe": "Producción física/equipo", "Impacto": "Impacto", "Orçamento de produção": "Presupuesto de producción", "Orçamento final (produção + marketing)": "Presupuesto final (producción + marketing)", "O orçamento é calculado automaticamente pelos cachês e pelo marketing.": "El presupuesto se calcula automáticamente con los honorarios y el marketing.",
  "Plataforma de streaming": "Plataforma de streaming", "demanda": "demanda", "Data de lançamento — obrigatoriamente futura": "Fecha de estreno — debe ser futura", "📅 Agendar e Lançar na Data Escolhida": "📅 Programar estreno en la fecha elegida", "Pronto — escolha a data de lançamento": "Listo — elige la fecha de estreno", "🎬 Filmagem concluída!": "🎬 ¡Rodaje terminado!", "produção líquida": "producción neta", "após cachês": "después de honorarios", "crítica estimada": "crítica estimada", "Crítica": "Crítica", "Público": "Público", "🎬 Em produção": "🎬 En producción", "🎥 Filmagem em andamento.": "🎥 Rodaje en curso.", "✍️ Roteiro em produção por": "✍️ Guion en producción por", "Roteiro em andamento": "Guion en curso", "Aguardando escolha de roteirista": "Esperando elección de guionista", "Aguardando escolha de diretor(a)": "Esperando elección de director(a)",
  "🎬 Filmes em Produção": "🎬 Películas en producción", "🎬 Filmes em Circulação": "🎬 Películas en circulación", "Nenhum filme registrado ainda.": "Aún no hay películas registradas.", "🎟️ Cinemas": "🎟️ Cines", "Nenhum filme em cartaz.": "No hay películas en cartelera.", "🏢 Estúdios de Hollywood": "🏢 Estudios de Hollywood", "📋 Dossiê do Estúdio": "📋 Dossier del estudio", "📊 Histórico de Filmes": "📊 Historial de películas", "🏆 Recordes de bilheteria": "🏆 Récords de taquilla", "🏅 Prêmios e reconhecimento": "🏅 Premios y reconocimiento", "🏅 Conquistas": "🏅 Logros",
  "Filme": "Película", "Título": "Título", "Receita Total": "Ingresos totales", "Lucro": "Beneficio", "Status": "Estado", "SUCESSO": "ÉXITO", "FRACASSO": "FRACASO", "MEDIANO": "MEDIOCRE", "Ano": "Año", "Data": "Fecha", "Direção": "Dirección", "Roteiro": "Guion", "Estúdio": "Estudio", "Lançamento": "Estreno", "Bilheteria EUA": "Taquilla EE. UU.", "Bilheteria internacional": "Taquilla internacional", "Bilheteria global": "Taquilla mundial", "Global": "Mundial", "EUA": "EE. UU.", "Internacional": "Internacional", "Pré-estreia EUA": "Preestreno EE. UU.", "Pré-estreias": "Preestrenos", "Estreia nos EUA": "Estreno en EE. UU.", "Estreia global": "Estreno mundial", "Receita VOD": "Ingresos VOD", "Blu-ray / DVD": "Blu-ray / DVD", "Streaming": "Streaming", "Lucro do estúdio": "Beneficio del estudio", "Total acumulado": "Total acumulado", "Total Global": "Total mundial", "Total EUA": "Total EE. UU.",
  "📊 Bilheteria por semana": "📊 Taquilla por fin de semana", "Semana": "Fin de semana", "Fins de semana": "Fines de semana", "Queda vs. anterior": "Caída vs. anterior", "pré-estreia + estreia": "preestreno + estreno", "📺 Histórico de streaming": "📺 Historial de streaming", "🤝 Ofertas de streaming": "🤝 Ofertas de streaming", "Nenhuma oferta no momento — avance uma semana para renovar a mesa.": "No hay ofertas ahora — avanza una semana para actualizar el mercado.", "Aceitar": "Aceptar", "Janela de": "Ventana de", "semanas. Aceite uma oferta para colocar o filme na plataforma.": "semanas. Acepta una oferta para colocar la película en la plataforma.",
  "🎬 Próximo capítulo": "🎬 Próximo capítulo", "🎬 Nova sequência": "🎬 Nueva secuela", "Crie uma sequência usando gênero, franquia, duração e, quando houver contrato disponível, o mesmo diretor, roteirista e elenco.": "Crea una secuela usando género, franquicia, duración y, cuando haya contrato disponible, el mismo director, guionista y reparto.", "Escolha o título, duração e classificação antes de criar.": "Elige el título, duración y clasificación antes de crear.", "Criar sequência": "Crear secuela", "🎬 Configurar sequência": "🎬 Configurar secuela", "Cancelar": "Cancelar", "Confirmar": "Confirmar", "Cancelar esta produção? O progresso será perdido.": "¿Cancelar esta producción? Se perderá el progreso.",
  "Contrato único": "Contrato de una película", "Contrato de 3 filmes": "Contrato de 3 películas", "Contrato de 6 filmes": "Contrato de 6 películas", "📄 Tipo de contrato": "📄 Tipo de contrato", "Sequência de": "Secuela de", "criada com o time contratado do original.": "creada con el equipo contratado de la original.",
  "🔁 Relançamento": "🔁 Reestreno", "🔁 Relançar um Filme do Catálogo": "🔁 Reestrenar una película del catálogo", "🔁 Relançamentos e lançamento original": "🔁 Reestrenos y estreno original", "Escolha a data e 1, 2 ou 3 fins de semana. O próximo relançamento do mesmo filme exige 3 anos.": "Elige la fecha y 1, 2 o 3 fines de semana. La misma película puede volver a estrenarse después de 3 años.", "Nenhum filme elegível no catálogo ainda.": "Aún no hay películas elegibles en el catálogo.", "Agendar relançamento": "Programar reestreno", "Relançamento agendado": "Reestreno programado", "Histórico de relançamentos:": "Historial de reestrenos:", "Lançamento original EUA": "Estreno original EE. UU.", "Lançamento original internacional": "Estreno original internacional", "Lançamento original global": "Estreno original mundial", "mundo": "mundo", "RELANÇAMENTO": "REESTRENO", "Global do relançamento": "Taquilla mundial del reestreno",
  "🎟️ Leilão de filmes prontos": "🎟️ Subasta de películas terminadas", "Estúdios independentes colocam filmes finalizados à venda para distribuição. Dê seu lance ou aguarde o fechamento do leilão.": "Los estudios independientes ponen películas terminadas a la venta para distribución. Haz una oferta o espera al cierre de la subasta.", "Nenhum filme em leilão nesta semana. Novas oportunidades entram ao longo do calendário.": "No hay películas en subasta esta semana. Aparecerán nuevas oportunidades durante el calendario.", "Dar lance": "Pujar", "Comprar agora": "Comprar ahora", "Clique para abrir o catálogo": "Haz clic para abrir el catálogo",
  "📊 Paradas de Mercado": "📊 Listas del mercado", "Plataforma": "Plataforma", "Semanas": "Semanas", "Plataforma não encontrada.": "Plataforma no encontrada.", "🏆 Top 10": "🏆 Top 10", "20 maiores aberturas EUA": "20 mayores estrenos en EE. UU.", "20 maiores aberturas mundo": "20 mayores estrenos mundiales", "Maiores bilheterias EUA": "Mayores taquillas de EE. UU.", "Maiores bilheterias internacionais": "Mayores taquillas internacionales", "20 maiores pré-estreias EUA": "20 mayores preestrenos de EE. UU.", "20 maiores bilheterias da história — EUA": "20 mayores taquillas de la historia — EE. UU.", "20 maiores bilheterias da história — Internacional": "20 mayores taquillas de la historia — Internacional", "Top 20 por ano": "Top 20 por año", "Multiplicador": "Multiplicador", "Multiplicador interno": "Multiplicador interno", "Ainda não há dados suficientes para este ranking.": "Aún no hay datos suficientes para este ranking.",
  "🏆 Temporada de Premiações": "🏆 Temporada de premios", "A cerimônia do Ano": "La ceremonia del Año", "será no encerramento do calendário (semana 52).": "será al cierre del calendario (semana 52).", "🎞️ Todos os filmes premiados": "🎞️ Todas las películas premiadas", "Categoria": "Categoría", "Prêmios:": "Premios:", "Indicações:": "Nominaciones:", "Nenhum prêmio registrado ainda.": "Aún no hay premios registrados.", "Nenhum prêmio registrado até o momento.": "No hay premios registrados hasta el momento.", "🏆 Vencedor de Melhor Filme.": "🏆 Ganadora de Mejor Película.",
  "🎯 Melhores janelas por gênero": "🎯 Mejores ventanas de estreno por género", "Tendência global:": "Tendencia global:", "Janela de mercado:": "Ventana de mercado:", "Escolha conforme a tendência do calendário": "Elige según la tendencia del calendario", "Ação de Graças": "Acción de Gracias", "Volta às Aulas": "Vuelta a clases", "Feriados de Primavera": "Festivos de primavera", "Outono de Terror": "Temporada de terror de otoño", "Temporada de Premiações": "Temporada de premios", "Baixa Temporada de Janeiro": "Temporada baja de enero", "Pré-Primavera Romântica": "Preprimavera romántica", "Natal": "Navidad",
  "🍅 Críticas: disponíveis duas semanas antes da estreia.": "🍅 Críticas: disponibles dos semanas antes del estreno.", "🎟️ CinemaTrend e nota do público: disponíveis na sexta-feira, após a pré-estreia de quinta.": "🎟️ CinemaTrend y puntuación del público: disponibles el viernes, después del preestreno del jueves.", "CRÍTICO": "CRÍTICOS", "PÚBLICO": "PÚBLICO", "Tomatômetro": "Tomatómetro", "Críticas": "Críticas",
  "🎬 Encerramento do Ano": "🎬 Cierre del Año", "Fim de Carreira": "Fin de carrera", "Meu Estúdio": "Mi estudio", "Reputação": "Reputación", "⭐ Reputação Máxima": "⭐ Reputación máxima", "Lucro médio mensal": "Beneficio mensual medio", "Maior bilheteria global": "Mayor taquilla mundial", "Maior bilheteria nos EUA": "Mayor taquilla en EE. UU.", "Maior pré-estreia global": "Mayor preestreno mundial", "Maior pré-estreia nos EUA": "Mayor preestreno en EE. UU.", "Menor bilheteria": "Menor taquilla", "🏆 Primeiro Sucesso de Bilheteria": "🏆 Primer éxito de taquilla", "🎯 5 Sucessos de Bilheteria": "🎯 5 éxitos de taquilla", "💰 Fenômeno de Bilheteria (500M+)": "💰 Fenómeno de taquilla (500M+)",
  "Filme não encontrado.": "Película no encontrada.", "Filme original não encontrado.": "Película original no encontrada.", "Pessoa não encontrada.": "Persona no encontrada.", "Essa pessoa não está disponível.": "Esta persona no está disponible.", "Essa pessoa já está contratada e filmando outro projeto.": "Esta persona ya está contratada y rodando otro proyecto.", "Você não tem esse dinheiro em caixa.": "No tienes suficiente dinero en caja.", "Dinheiro insuficiente para esse relançamento.": "Dinero insuficiente para este reestreno.", "Dinheiro insuficiente para estender a exibição.": "Dinero insuficiente para ampliar la exhibición.", "Dinheiro insuficiente para reservar o lançamento.": "Dinero insuficiente para reservar el estreno.", "Escolha uma data futura.": "Elige una fecha futura.", "Escolha uma data de lançamento antes de agendar o filme.": "Elige una fecha de estreno antes de programar la película.", "A duração deve estar entre 60 e 200 minutos.": "La duración debe estar entre 60 y 200 minutos.", "Esse filme já tem um relançamento agendado.": "Esta película ya tiene un reestreno programado.", "Esse filme só poderá ser relançado novamente após 3 anos.": "Esta película solo podrá volver a estrenarse después de 3 años.", "Isso vai apagar seu progresso atual. Continuar?": "Esto borrará tu progreso actual. ¿Continuar?",
  "Fundando seu estúdio...": "Fundando tu estudio...", "👋 Até a próxima!": "👋 ¡Hasta la próxima!", "ℹ️ Sobre o Jogo": "ℹ️ Sobre el juego", "Construa o próximo grande império de Hollywood": "Construye el próximo gran imperio de Hollywood", "Simulador de estúdio de cinema: produza filmes, dispute a bilheteria e construa um império em Hollywood.": "Simulador de estudio cinematográfico: produce películas, compite en taquilla y construye un imperio en Hollywood.",
  "Mês tranquilo no mercado cinematográfico.": "Mes tranquilo en el mercado cinematográfico.", "✊ Greve no setor! Equipes caras rendem menos esse ciclo.": "✊ ¡Huelga en el sector! Los equipos caros rinden menos este ciclo.", "📱 Um trailer viralizou nas redes — marketing 30% mais barato.": "📱 Un tráiler se volvió viral — marketing 30% más barato.", "📉 Retração econômica reduz o público nos cinemas.": "📉 La recesión reduce el público en los cines.", "🎉 Feriado prolongado lota as salas de cinema no mundo todo.": "🎉 Un feriado largo llena los cines de todo el mundo.",
  "Ação": "Acción", "Super-Herói": "Superhéroe", "Comédia": "Comedia", "Drama": "Drama", "Terror": "Terror", "Romance": "Romance", "Ficção Científica": "Ciencia ficción", "Animação": "Animación", "Suspense": "Suspense", "Musical": "Musical", "Biográfico": "Biográfico", "Fantasia": "Fantasía", "Thriller": "Thriller", "Slasher": "Slasher", "Crime": "Crimen", "Horror": "Horror", "Monstro": "Monstruo", "Western": "Western", "Holiday": "Navideño", "Aventura": "Aventura", "Documentário": "Documental", "Cinderela": "Cenicienta",
  "Melhor Filme": "Mejor película", "Melhor Direção": "Mejor dirección", "Melhor Ator": "Mejor actor", "Melhor Atriz": "Mejor actriz", "Melhor Ator Coadjuvante": "Mejor actor de reparto", "Melhor Atriz Coadjuvante": "Mejor actriz de reparto", "Melhor Roteiro Adaptado": "Mejor guion adaptado", "Melhor Roteiro Original": "Mejor guion original", "Melhor Filme de Animação": "Mejor película de animación", "Melhor Filme Internacional": "Mejor película internacional", "Melhor Documentário": "Mejor documental", "Melhor Fotografia": "Mejor fotografía", "Melhor Montagem": "Mejor montaje", "Melhor Design de Produção": "Mejor diseño de producción", "Melhor Figurino": "Mejor vestuario", "Melhor Maquiagem e Penteado": "Mejor maquillaje y peluquería", "Melhor Som": "Mejor sonido", "Melhor Trilha Sonora Original": "Mejor banda sonora original", "Melhor Canção Original": "Mejor canción original", "Melhores Efeitos Visuais": "Mejores efectos visuales", "Melhor Casting": "Mejor reparto", "Melhor Documentário Curta-Metragem": "Mejor cortometraje documental", "Melhor Curta-Metragem de Animação": "Mejor cortometraje de animación", "Melhor Curta-Metragem em Live Action": "Mejor cortometraje de acción real",
  "TV Spots Nacionais": "Spots de TV nacionales", "Outdoor & Mobiliário": "Publicidad exterior y mobiliario", "Trailer em Cinemas Pequenos": "Tráiler en cines pequeños", "Trailer em Cinemas Médios": "Tráiler en cines medianos", "Trailer em Grandes Cinemas": "Tráiler en grandes cines", "Trailer Premium Nacional": "Tráiler premium nacional", "Lança esta semana": "Se estrena esta semana", "· pré-estreia + estreia": "· preestreno + estreno", "FRANQUIA": "FRANQUICIA",
  "Receita bruta (60% EUA + 50% INT. + 65% VOD + 80% DVD + 85% streaming)": "Ingresos brutos (60% EE. UU. + 50% INT. + 65% VOD + 80% DVD + 85% streaming)",
  "O calendário do jogo começa nesse ano; lançamentos acontecem sempre às quintas-feiras.": "El calendario del juego comienza en este año; los estrenos siempre son los jueves.",
  "Notícia:": "Noticia:", "Prév. EUA": "Preestreno EE. UU.", "🎞️ Catálogo": "🎞️ Catálogo", "Idade máxima": "Edad máxima", "Idade mínima": "Edad mínima", "Todos os gêneros": "Todos los géneros", "Total do período": "Total del período", "Gênero de especialidade": "Género de especialidad", "Pré-estreia EUA · quinta-feira": "Preestreno EE. UU. · jueves", "Pré-estreia global · quinta-feira": "Preestreno mundial · jueves", "Preparando o mercado cinematográfico...": "Preparando el mercado cinematográfico...", "A preferência fica salva neste dispositivo e também prepara o idioma da interface para as próximas telas.": "Esta preferencia se guarda en este dispositivo y aplica el idioma a todas las pantallas del juego.", "🇧🇷 Português Brasil": "🇧🇷 Portugués de Brasil", "Jan": "Ene", "Fev": "Feb", "Mar": "Mar", "Abr": "Abr", "Mai": "May", "Jun": "Jun", "Jul": "Jul", "Ago": "Ago", "Set": "Sep", "Out": "Oct", "Nov": "Nov", "Dez": "Dic", "🎞️ Filmes em Circulação": "🎞️ Películas en circulación", "Filmes da franquia": "Películas de la franquicia", "A preferência fica salva neste dispositivo e também prepara o idioma da interface para todas as telas do jogo.": "Esta preferencia se guarda en este dispositivo y aplica el idioma a todas las pantallas del juego.",
};


function dynamicTranslate(text: string, language: Language): string | null {
  if (language === "pt-BR") return null;
  const en = language === "en";
  let m: RegExpMatchArray | null;

  if ((m = text.match(/^Avançando (\d+) semana(s)?\.\.\.$/))) return en ? `Advancing ${m[1]} ${m[1] === "1" ? "week" : "weeks"}...` : `Avanzando ${m[1]} ${m[1] === "1" ? "semana" : "semanas"}...`;
  if ((m = text.match(/^(\d+) semana\(s\) de roteiro$/))) return en ? `${m[1]} week(s) of scriptwriting` : `${m[1]} semana(s) de guion`;
  if ((m = text.match(/^(\d+) semana\(s\) de filmagem$/))) return en ? `${m[1]} week(s) of filming` : `${m[1]} semana(s) de rodaje`;
  if ((m = text.match(/^(\d+) semana\(s\) para o lançamento$/))) return en ? `${m[1]} week(s) until release` : `${m[1]} semana(s) para el estreno`;
  if (text === "Lança esta semana") return en ? "Releases this week" : "Se estrena esta semana";
  if ((m = text.match(/^Semana (\d+) de (\d+) — (.+)$/))) return en ? `Week ${m[1]} of ${m[2]} — ${dynamicTranslate(m[3], language) || m[3]}` : `Semana ${m[1]} de ${m[2]} — ${dynamicTranslate(m[3], language) || m[3]}`;
  if ((m = text.match(/^Streaming: (.+) \((\d+) sem\.\)$/))) return en ? `Streaming: ${m[1]} (${m[2]} wks.)` : `Streaming: ${m[1]} (${m[2]} sem.)`;
  if ((m = text.match(/^(.+) bateu (.+) bilhões (.+) neste ano\.?$/))) return en ? `${m[1]} reached ${m[2]} billion ${m[3]} this year.` : `${m[1]} alcanzó ${m[2]} mil millones ${m[3]} este año.`;
  if ((m = text.match(/^Lançamento agendado para (.+) \(quinta-feira\)$/))) return en ? `Release scheduled for ${m[1]} (Thursday)` : `Estreno programado para ${m[1]} (jueves)`;
  if ((m = text.match(/^agendado para (\d+), semana (\d+), por (\d+) fim de semana\(s\)\.$/))) return en ? `scheduled for ${m[1]}, week ${m[2]}, for ${m[3]} weekend(s).` : `programado para ${m[1]}, semana ${m[2]}, por ${m[3]} fin de semana(s).`;
  if ((m = text.match(/^🎬 Em cartaz \((\d+)º fim de semana de (\d+)\)$/))) return en ? `🎬 In theaters (${m[1]}th weekend of ${m[2]})` : `🎬 En cartelera (${m[1]}º fin de semana de ${m[2]})`;
  if ((m = text.match(/^📺 Em Streaming — (.+) \(semana (\d+)\/(\d+) deste contrato · (\d+)\/(\d+) semanas totais\)$/))) return en ? `📺 Streaming — ${m[1]} (week ${m[2]}/${m[3]} of this deal · ${m[4]}/${m[5]} total weeks)` : `📺 Streaming — ${m[1]} (semana ${m[2]}/${m[3]} de este contrato · ${m[4]}/${m[5]} semanas totales)`;
  if ((m = text.match(/^📀 Em Blu-ray\/DVD \(semana (\d+)\/(\d+)\)$/))) return en ? `📀 On Blu-ray/DVD (week ${m[1]}/${m[2]})` : `📀 En Blu-ray/DVD (semana ${m[1]}/${m[2]})`;
  if ((m = text.match(/^💳 Em VOD \(semana (\d+)\/(\d+)\)$/))) return en ? `💳 On VOD (week ${m[1]}/${m[2]})` : `💳 En VOD (semana ${m[1]}/${m[2]})`;
  if ((m = text.match(/^🎬 Em cartaz \((\d+)º fim de semana de (\d+)\)$/))) return en ? `🎬 In theaters (${m[1]}th weekend of ${m[2]})` : `🎬 En cartelera (${m[1]}º fin de semana de ${m[2]})`;
  if ((m = text.match(/^\d+ · (\d+) fim de semana\(s\) · EUA (.+) · mundo (.+)$/))) return en ? text.replace(/fim de semana\(s\)/, "weekend(s)").replace("mundo", "worldwide") : text.replace("fim de semana(s)", "fin de semana(s)").replace("mundo", "mundial");
  if ((m = text.match(/^Filme pronto de (.+) adquirido por (.+)\. Escolha o marketing e a data de lançamento\.$/))) return en ? `Finished film from ${m[1]} acquired for ${m[2]}. Choose marketing and release date.` : `Película terminada de ${m[1]} adquirida por ${m[2]}. Elige el marketing y la fecha de estreno.`;
  if ((m = text.match(/^Leilão vencido: (.+) está pronto para distribuição\.$/))) return en ? `Auction won: ${m[1]} is ready for distribution.` : `Subasta ganada: ${m[1]} está lista para distribución.`;
  if ((m = text.match(/^\$?\{?/))) { /* keep dynamic user/data strings untouched */ }
  return null;
}


// ---------------------------------------------------------------------------
// Motor de tradução: dicionário exato → datas → modelos gerados do código
// (com tradução recursiva dos trechos dinâmicos) → regras antigas → frases
// compostas separadas por " · ".
// ---------------------------------------------------------------------------
const EXTRA_EN: Dict = { "Box Office Global": "Global Box Office", "Holiday": "Holiday", "Status": "Status" };
const EXTRA_ES: Dict = { "Box Office Global": "Taquilla global", "Holiday": "Festiva", "Status": "Estado", "Suspense": "Suspenso", "Horror": "Horror", "Global": "Global" };
const EN_ALL: Dict = { ...EN, ...EN_STATIC, ...EXTRA_EN };
const ES_ALL: Dict = { ...ES, ...ES_STATIC, ...EXTRA_ES };

const PT_MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const PT_MON = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const ES_MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const monthIdx = (w: string) => {
  const s = w.toLowerCase().replace(/\.$/, "");
  const i = PT_MONTHS.indexOf(s);
  return i >= 0 ? i : PT_MON.indexOf(s);
};
const MONTH_RE = `(${PT_MONTHS.join("|")}|${PT_MON.join("|")})\\.?`;
const reFull = new RegExp(`^(\\d{1,2}) de ${MONTH_RE} de (\\d{4})$`, "i");
const reDayMonth = new RegExp(`^(\\d{1,2})(?: de)? ${MONTH_RE}$`, "i");
const reMonthYear = new RegExp(`^${MONTH_RE} de (\\d{4})$`, "i");
const reMonthList = new RegExp(`^${MONTH_RE}((?:,| a| e) ${MONTH_RE})*$`, "i");

function translateDate(text: string, en: boolean): string | null {
  let m: RegExpMatchArray | null;
  const mon = (w: string, short: boolean) => {
    const i = monthIdx(w);
    if (i < 0) return w;
    const full = en ? EN_MONTHS[i] : ES_MONTHS[i];
    return short ? full.slice(0, 3) : full;
  };
  const isShort = (w: string) => PT_MON.includes(w.toLowerCase().replace(/\.$/, "")) && !PT_MONTHS.includes(w.toLowerCase());
  if ((m = text.match(reFull))) return en ? `${mon(m[2], false)} ${Number(m[1])}, ${m[3]}` : `${m[1]} de ${mon(m[2], false)} de ${m[3]}`;
  if ((m = text.match(reMonthYear))) return en ? `${mon(m[1], false)} ${m[2]}` : `${mon(m[1], false)} de ${m[2]}`;
  if ((m = text.match(reDayMonth))) {
    const short = isShort(m[2]);
    return en ? `${mon(m[2], short)} ${Number(m[1])}` : `${m[1]} ${short ? "" : "de "}${mon(m[2], short)}`;
  }
  if (reMonthList.test(text)) {
    return text.replace(new RegExp(MONTH_RE, "gi"), (w) => mon(w, isShort(w)))
      .replace(/ a /g, en ? " to " : " a ").replace(/ e /g, en ? " and " : " y ");
  }
  return null;
}


// Títulos gerados pelo jogo (rivais, roteiros do mercado, subtítulos de sequência).
// Títulos digitados pelo jogador não batem com os fragmentos e ficam intactos.
type TitleMaps = { P: Map<string, string>; S: Map<string, string>; W: Map<string, string> };
const titleMaps: Record<string, TitleMaps> = {};
function tmaps(en: boolean): TitleMaps {
  const k = en ? "en" : "es";
  if (titleMaps[k]) return titleMaps[k];
  const pick = (rows: [string, string, string][]) => new Map(rows.map(([pt, e, s]) => [pt, en ? e : s] as [string, string]));
  const W = new Map([...pick(TITLE_PARTS.B), ...pick(TITLE_PARTS.X)]);
  return (titleMaps[k] = { P: pick(TITLE_PARTS.P), S: pick(TITLE_PARTS.S), W });
}
function titlePart(part: string, m: TitleMaps): string | null {
  const whole = m.W.get(part);
  if (whole) return whole;
  for (const [pt, tr] of m.P) {
    if (part.startsWith(pt + " ")) {
      const suf = m.S.get(part.slice(pt.length + 1));
      if (suf) return tr + " " + suf;
    }
  }
  return null;
}
function translateTitle(t: string, en: boolean): string | null {
  const m = tmaps(en);
  const seq = t.match(/^(.*?)( \d{1,2})$/);
  const core = seq ? seq[1] : t;
  const tail = seq ? seq[2] : "";
  const direct = titlePart(core, m);
  if (direct) return direct + tail;
  const parts = core.split(": ");
  if (parts.length < 2) return null;
  const tr = parts.map((x) => titlePart(x, m));
  return tr.every(Boolean) ? tr.join(": ") + tail : null;
}

type Compiled = { re: RegExp; en: string; es: string; quoted: boolean[] };
let compiled: Compiled[] | null = null;
function templates(): Compiled[] {
  if (compiled) return compiled;
  compiled = TEMPLATES
    .map(([pt, en, es]) => {
      const quoted: boolean[] = [];
      let src = "^";
      let last = 0;
      pt.replace(/\{(\d+)\}/g, (all, n: string, at: number) => {
        src += pt.slice(last, at).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(.+?)";
        quoted[Number(n)] = pt[at - 1] === '"' && pt[at + all.length] === '"';
        last = at + all.length;
        return all;
      });
      src += pt.slice(last).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$";
      return { re: new RegExp(src, "s"), en, es, quoted, lit: pt.replace(/\{\d+\}/g, "").length };
    })
    .sort((a, b) => b.lit - a.lit)
    .map(({ re, en, es, quoted }) => ({ re, en, es, quoted }));
  return compiled;
}

function fillTemplate(tpl: string, caps: string[], quoted: boolean[], language: Language, depth: number) {
  const en = language === "en";
  return tpl.replace(/\{(\d+)\}/g, (_, n: string) => {
    const i = Number(n);
    let v = caps[i] ?? "";
    if (!quoted[i] && depth < 6) v = translateText(v, language, depth + 1);
    else if (quoted[i]) v = translateTitle(v, en) ?? v;
    if (en && /^\d{1,4},\d{1,2}$/.test(v)) v = v.replace(",", ".");
    return v;
  });
}

const cache: Record<string, Map<string, string>> = { en: new Map(), es: new Map() };

function translateText(text: string, language: Language, depth = 0): string {
  if (language === "pt-BR") return text;
  const trimmed = text.trim();
  if (!trimmed || !/[A-Za-zÀ-ÿ]/.test(trimmed)) return text;
  const store = cache[language];
  const hit = store?.get(trimmed);
  if (hit !== undefined) return hit === trimmed ? text : text.replace(trimmed, hit);
  const out = translateCore(trimmed, language, depth);
  if (store && depth === 0) {
    if (store.size > 6000) store.clear();
    store.set(trimmed, out);
  }
  return out === trimmed ? text : text.replace(trimmed, out);
}

function translateCore(t: string, language: Language, depth: number): string {
  const en = language === "en";
  const dict = en ? EN_ALL : ES_ALL;
  const exactHit = dict[t];
  if (exactHit) return exactHit;
  const date = translateDate(t, en);
  if (date) return date;
  const title = translateTitle(t, en);
  if (title) return title;
  for (const c of templates()) {
    const m = t.match(c.re);
    if (m) return fillTemplate(en ? c.en : c.es, m.slice(1), c.quoted, language, depth);
  }
  const dyn = dynamicTranslate(t, language);
  if (dyn) return dyn;
  // Frases compostas: "Drama · Cinema", "Ação — 18 de março de 2027"…
  for (const sep of [" · ", " — ", " | "]) {
    if (t.includes(sep) && depth < 6) {
      const parts = t.split(sep);
      const tr = parts.map((p) => translateText(p, language, depth + 1));
      if (tr.some((p, i) => p !== parts[i])) return tr.join(sep);
    }
  }
  // Textos com várias frases: traduz frase por frase.
  if (depth < 6 && /[.!?] [A-ZÀ-Ú"“É]/.test(t)) {
    const parts = t.split(/(?<=[.!?]) (?=[A-ZÀ-Ú"“É])/);
    if (parts.length > 1) {
      const tr = parts.map((p) => translateText(p, language, depth + 1));
      if (tr.some((p, i) => p !== parts[i])) return tr.join(" ");
    }
  }
  // Listas: "Super-Herói, Animação e Romance".
  if (depth < 6 && /, /.test(t) && t.length < 140) {
    const parts = t.split(/(, | e )/);
    const tr = parts.map((p) => (p === ", " ? p : p === " e " ? (en ? " and " : " y ") : translateText(p, language, depth + 1)));
    if (tr.some((p, i) => p !== parts[i] && parts[i] !== " e ")) return tr.join("");
  }
  // Sufixo numérico: "Ação 95%", "Drama +12%".
  const num = t.match(/^(.+?) ([+−-]?[\d.,]+%?)$/);
  if (num && depth < 6) {
    const head = translateText(num[1], language, depth + 1);
    if (head !== num[1]) return head + " " + num[2];
  }
  // Prefixo de emoji/ícone: "🎬 Cinema" → traduz o resto.
  const em = t.match(/^([^\p{L}\p{N}"“(#+−-]+)(.+)$/u);
  if (em && depth < 6) {
    const rest = translateText(em[2], language, depth + 1);
    if (rest !== em[2]) return em[1] + rest;
  }
  return t;
}

function translateNode(text: string, language: Language): string {
  return translateText(text, language);
}

/** Tradução direta de uma string (útil fora do DOM, ex.: título da aba). */
export function translateString(text: string, language: Language): string {
  return translateText(text, language);
}

const originalText = new WeakMap<Text, string>();
const translatedText = new WeakMap<Text, string>();
const originalAttrs = new WeakMap<Element, Map<string, string>>();
const translatingDom = { value: false };

function translateAttributes(el: Element, language: Language) {
  let originals = originalAttrs.get(el);
  if (!originals) {
    originals = new Map();
    originalAttrs.set(el, originals);
  }
  for (const attr of ["placeholder", "title", "aria-label"]) {
    const value = el.getAttribute(attr);
    if (value == null) continue;
    // Se o React trocou o valor (não fomos nós), ele vira o novo original.
    const lastSet = originals.get("__set:" + attr);
    if (!originals.has(attr) || (value !== lastSet && value !== originals.get(attr))) originals.set(attr, value);
    const source = originals.get(attr)!;
    const translated = language === "pt-BR" ? source : translateNode(source, language);
    originals.set("__set:" + attr, translated);
    if (translated !== value) el.setAttribute(attr, translated);
  }
}

function translateTree(root: Node, language: Language) {
  if (typeof document === "undefined") return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let n: Node | null;
  while ((n = walker.nextNode())) nodes.push(n as Text);
  if (root.nodeType === Node.TEXT_NODE) nodes.push(root as Text);
  for (const node of nodes) {
    const parent = node.parentElement;
    if (!parent || ["SCRIPT", "STYLE", "NOSCRIPT"].includes(parent.tagName) || parent.closest("[contenteditable='true']")) continue;
    if (!originalText.has(node)) originalText.set(node, node.nodeValue || "");
    const current = node.nodeValue || "";
    const knownSource = originalText.get(node);
    const knownTranslation = translatedText.get(node);
    // React legitimately changes text nodes in place (film title, budget,
    // marketing total, counters, etc.). If the value is neither the source nor
    // the translation produced by us, it is a fresh application value and must
    // become the new source instead of being overwritten with stale text.
    if (knownSource !== undefined && knownTranslation !== undefined && current !== knownSource && current !== knownTranslation) {
      originalText.set(node, current);
    }
    const source = originalText.get(node) ?? current;
    const translated = language === "pt-BR" ? source : translateNode(source, language);
    translatedText.set(node, translated);
    if (translated !== node.nodeValue) {
      translatingDom.value = true;
      node.nodeValue = translated;
      translatingDom.value = false;
    }
  }
  const elements = root.nodeType === Node.ELEMENT_NODE
    ? [root as Element, ...Array.from((root as Element).querySelectorAll("*"))]
    : root.parentElement ? [root.parentElement, ...Array.from(root.parentElement.querySelectorAll("*"))] : [];
  elements.forEach((el) => translateAttributes(el, language));
}

export function translateDocument(language: Language) {
  if (typeof document === "undefined" || !document.body) return;
  translateTree(document.body, language);
}

let observer: MutationObserver | null = null;
let activeLanguage: Language = "pt-BR";
let translationFrame: number | null = null;
const pendingRoots = new Set<Node>();

function scheduleTreeTranslation() {
  if (translationFrame !== null || typeof window === "undefined") return;
  translationFrame = window.requestAnimationFrame(() => {
    translationFrame = null;
    const roots = Array.from(pendingRoots);
    pendingRoots.clear();
    if (!roots.length) return;
    // De-duplicate nested roots: translating a parent already covers its children.
    const compact = roots.filter((root) => !roots.some((other) => other !== root && other.contains(root)));
    compact.forEach((root) => translateTree(root, activeLanguage));
  });
}

export function installDocumentTranslator(language: Language) {
  activeLanguage = language;
  translateDocument(language);
  if (typeof document === "undefined" || !document.body || observer) return;
  observer = new MutationObserver((mutations) => {
    if (translatingDom.value) return;
    for (const mutation of mutations) {
      if (mutation.type === "characterData") {
        // Do not immediately translate a React-updated text node using the old
        // WeakMap source. translateTree will recognize the new value as a fresh
        // source and preserve it.
        if (mutation.target.parentElement) pendingRoots.add(mutation.target.parentElement);
      } else {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE) pendingRoots.add(node);
        });
        if (mutation.target.nodeType === Node.ELEMENT_NODE) pendingRoots.add(mutation.target);
      }
    }
    scheduleTreeTranslation();
  });
  observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "title", "aria-label"] });
}
