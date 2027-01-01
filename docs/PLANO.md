# Plano do Sirene

A [visão fundadora](VISAO.md) descreve a direção de longo prazo. Este plano registra o que foi aprovado para a fase atual.

## Objetivo

Dar ao João um espaço offline para ouvir, cantar, praticar percepção e perceber o que já domina, no celular e no próprio ritmo.

## Métodos

- **Repetição espaçada.** Retomar habilidades no momento em que a revisão ajuda a lembrar.
- **Recuperação.** Reconhecer de ouvido, reproduzir ritmos e cantar ou tocar de memória.
- **Input compreensível.** Ouvir bastante, com repetição e velocidade ajustáveis para perceber detalhes.
- **Produção com feedback.** Ver ou ouvir um retorno e tentar novamente sem punição.
- **Prática variada e intercalada.** Misturar habilidades e formatos em sessões curtas.

## Módulos da v1

| Ordem | Módulo | Entrega | Métodos |
| --- | --- | --- | --- |
| A | Acervo | Importação individual ou em lote, armazenamento no aparelho, player e Media Session. Depois, loop A–B e velocidade de 0,5× a 1,25× com tom preservado. | Input compreensível. Repetir um trecho também prepara a recuperação de memória. |
| B | Voz | Afinador por microfone com nota, frequência e cents usando YIN ou MPM testado com senoides e ruído. Sustentar uma referência, registrar extremos confortáveis e usá-los nos exercícios. Aquecimento com sirene, vibração de lábios, escalas de cinco notas e orientações curtas. | Produção com feedback, recuperação e prática variada. |
| C | Estudo | Intervalos e depois acordes maiores e menores com áudio gerado. Leitura em clave de sol em SVG original, reprodução de ritmos por toque e espaço local para letras ou cifras coladas pelo João. | Recuperação, input compreensível, produção com feedback e prática intercalada. |
| D | Progresso | Tentativas por habilidade, domínio de 0 a 1 e revisão espaçada por Leitner, com testes. Mapa em “Minhas habilidades” no Início e sugestão de sessão curta com revisões pendentes misturadas. | Repetição espaçada e prática intercalada. |

## Roadmap

A estrutura inicial e o Acervo foram publicados em PRs próprios. A próxima fase segue esta ordem:

0. Publicação automática e atualizações do PWA.
1. Visão fundadora consolidada.
2. Motor de aprendizado, revisão espaçada, conteúdo tipado e sons gerados.
3. Entrada de notas na tela e via MIDI USB como etapa 2.5.
4. Etapa 3, trilha Fundamentos em grupos de duas ou três lições.
5. Etapa 3.5, Tocar e Acordes no teclado, com detecção de pitch compartilhada como pré-requisito.
6. Etapa 3.6, visualização Cascata como alternativa à Pauta.
7. Etapa 4, Voz em PRs pequenos. Afinador, sustentação, extensão e trilha guiada.
8. Etapa 5, Início com sessão sugerida, boas-vindas e mapa de habilidades.

## Etapa 3.5 — Tocar e Acordes no teclado

- **Recuperação e produção com feedback.** Pauta SVG com cursor e modo espera inicial para avançar após cada nota certa. O modo com tempo acrescenta metrônomo, andamento ajustável e tolerância rítmica.
- **Entrada MIDI e microfone.** MIDI verifica notas simultâneas. A detecção monofônica por microfone, compartilhada com Voz, verifica linhas individuais e arpejos. A detecção precisa entrar antes da tela Tocar. O afinador continua na etapa Voz.
- **Repetição espaçada e prática variada.** Cada trecho é uma habilidade. Pratique mão direita, mão esquerda e juntas quando a entrada permitir validar a execução. Feedback qualitativo identifica notas e tempos a rever.
- **Escuta e acompanhamento.** Web Audio gera acordes, baixo e percussão com volume ajustável. A trilha Acordes no teclado pratica tríades e as progressões I–IV–V–I e I–V–vi–IV com canções.
- **Repertório e beta.** Arranjos próprios em níveis, a partir de melodias de domínio público com a fonte verificada e registrada aqui antes de incluir cada melodia. Todo recurso da etapa passa pelo catálogo beta. A comparação com a pauta, a tolerância e o avanço em espera ficam em funções puras com testes.

## Etapa 3.6 — Cascata

O modo Tocar oferece Cascata, Pauta e as duas juntas. As visualizações usam a mesma partitura e verificam as mesmas entradas. Em espera, o cursor para no ataque. Um acorde requer todas as alturas pressionadas em uma janela de 160 ms. Após duas execuções completas sem ajustes em espera para a mão escolhida, o trecho libera metrônomo e modo com tempo. Duas execuções assim na Cascata sugerem revisar na Pauta. As tentativas registram a visualização, a mão, o modo e a fonte de entrada.

O microfone oferece detecção monofônica no aparelho. Use a mão direita nos trechos iniciais para escutar uma nota por vez. Tela multitoque e MIDI atendem trechos com acordes. O catálogo usa melodias de domínio público, em arranjos próprios e sem gravação ou letra de terceiros.

- **Ode à Alegria.** Tema da Nona Sinfonia de Ludwig van Beethoven, publicada em 1826. O acervo consultado identifica partituras de domínio público. [IMSLP — Nona Sinfonia](https://imslp.org/wiki/Symphony_No.9,_Op.125_(Beethoven,_Ludwig_van))
- **Brilha, brilha, estrelinha.** Melodia tradicional francesa do século XVIII, documentada no tema das variações K. 265 de Mozart. A fonte lista as partituras de domínio público. [IMSLP — Ah, vous dirai-je maman](https://imslp.org/wiki/12_Variations_on_%22Ah%2C_vous_dirai-je_maman%22%2C_K.265%2F300e_(Mozart%2C_Wolfgang_Amadeus))
- **Frère Jacques.** Melodia francesa do século XVIII, presente em manuscritos da década de 1770. [IMSLP — Frère Jacques](https://imslp.org/wiki/Fr%C3%A8re_Jacques_(Rameau%2C_Jean-Philippe))
- **Noite feliz.** Melodia de Franz Xaver Gruber, de 1818. [IMSLP — Stille Nacht](https://imslp.org/wiki/Stille_Nacht,_heilige_Nacht,_H.145_(Gruber,_Franz_Xaver))
- **Minueto em Sol.** Christian Petzold, copiado no caderno de Anna Magdalena Bach em 1725. [IMSLP — BWV Anh. 114](https://imslp.org/wiki/Minuet_in_G_major,_BWV_Anh.114_(Pezold,_Christian))
- **Cânone em Ré.** Johann Pachelbel, século XVII. [IMSLP — P. 37](https://imslp.org/wiki/Canon_and_Gigue_in_D_major,_P.37_(Pachelbel,_Johann))
- **Für Elise.** Ludwig van Beethoven, publicada em 1867. [IMSLP — WoO 59](https://imslp.org/wiki/F%C3%BCr_Elise,_WoO_59_(Beethoven,_Ludwig_van))

As progressões I–IV–V–I, I–V–vi–IV e ii–V–I são exercícios gerados pelo app em Dó, Sol e Fá, em blocos e arpejos. Cada tom e formato é uma habilidade com revisão própria.

## Etapa 6 — App Android e tablet

O APK abre o mesmo app da web, com o Galaxy Tab S6 Lite como referência. Os plugins próprios cobrem o que a WebView não oferece: teclado MIDI USB sem pedido de permissão, reprodução com a tela apagada e controles na tela bloqueada, arquivos recebidos por Compartilhar ou Abrir com, backup pelo seletor do sistema e tela acesa durante a prática. No tablet, a navegação fica na lateral e a prática ocupa a tela inteira.

## Etapa 7 — Percursos, prática livre e repertório

O Sirene passa a fazer parte do ecossistema Renaissance, com a identidade oficial. O Estudo ganha percursos independentes de teclado, violão e teoria. A Prática reúne as ferramentas sem metas. O Repertório registra composições, partes, andamento e dificuldades. A progressão está em [PEDAGOGIA.md](PEDAGOGIA.md), e a preparação para o Serenity, em [REFERENCIAS-SERENITY.md](REFERENCIAS-SERENITY.md).

## Histórico de decisões

- **PWA em vez de app nativo nesta fase.** Um único build cobre iPhone e Android, pode ser instalado pela tela inicial e funciona offline depois do primeiro carregamento. O GitHub Pages publica os arquivos estáticos sem exigir backend.
- **Dados no aparelho.** IndexedDB guarda os áudios em arquivos binários. LocalStorage guarda o progresso e os ajustes em formato versionado, com exportação manual para JSON.

- **Player do Acervo com áudio HTML nativo.** O navegador decodifica e reproduz arquivos do aparelho. A Media Session integra o player aos controles do sistema, com suporte que depende do navegador. Web Audio fica reservado à geração de exercícios e à análise de microfone.
- **Ferramentas de escuta.** O loop A–B repete um trecho da faixa atual. A velocidade varia de 0,5× a 1,25× e usa a preservação de tom do navegador. A marcação fica na sessão e é limpa ao trocar de faixa.
- **Caminhos relativos no build do Pages.** A base configurada no Vite é `/sirene/`. O build usa URLs relativas para funcionar também quando o Pages usa a grafia `/Sirene/` do repositório.
- **Publicação a cada merge.** O Deploy publica a `main` no GitHub Pages. O service worker instala o build automaticamente. Durante reprodução ou alterações em curso, a interface usa a nova versão na próxima abertura.
- **Tentativas preparadas para mesclagem.** Cada tentativa guarda UUID, horário, instalação, habilidade, resultado, modalidade e fonte. A importação une por UUID, preserva dados legados e aplica os ajustes presentes no backup. Domínio e revisão são derivados do histórico. Uma tentativa com ajuda aproxima a revisão e mantém o domínio conquistado.
- **Síntese local.** Web Audio gera notas e pulsos a partir de descrições tipadas. A trilha usa esse modelo para exemplos e exercícios, com tempo de início disponível para comparar batidas.
- **Entrada comum de notas.** Tela e MIDI produzem os mesmos eventos de ataque e soltura, com fonte, intensidade e tempo. O teclado USB é opcional, depende da Web MIDI e só pede permissão após o comando em Ajustes. A conexão acompanha dispositivos adicionados ou removidos.
- **Primeiro grupo de Fundamentos.** Som e notas, pauta em clave de sol e pulso e ritmo. As práticas alimentam as revisões com fontes e modalidades separadas nos registros. A execução rítmica admite variação de até um quarto de pulso, limitada entre 110 e 200 ms.
- **Segundo grupo de Fundamentos.** Tons e semitons, intervalos e escala maior. Três intervalos iniciam o treino. Depois de duas recuperações espaçadas em cada um, a trilha amplia o repertório. A escala inclui exemplo mais lento para cantar junto e sequência tocável na tela ou via MIDI.
- **Grupo final de Fundamentos.** Reconhecimento de tríades maiores e menores, montagem de acordes no teclado e escuta guiada com uma faixa do próprio Acervo. A sessão de Estudo fica disponível durante a troca de abas, e a autoavaliação da escuta registra o que o aluno conseguiu perceber.
- **Timbre do teclado.** As notas e os exemplos usam piano sintetizado localmente, com ataque rápido, parciais que decaem em ritmos diferentes e cauda de soltura. As teclas podem sobrepor o som, e o metrônomo conserva um clique distinto.
- **Importação de áudios.** O seletor do Acervo combina os tipos de áudio com extensões conhecidas e oferece busca sem filtro. O PWA instalado registra um destino de compartilhamento em navegadores compatíveis. O service worker recebe os arquivos localmente e armazena uma fila em IndexedDB. A importação valida a mídia e move cada item da fila para a biblioteca numa transação.
- **Reprodutor do Acervo.** A faixa em reprodução fica em destaque com capa, nome, artista e posição. Fila, aleatório, repetição e minirreprodutor facilitam a escuta contínua do repertório. Dados incorporados à faixa são lidos localmente e as capas ficam no aparelho. A Media Session fornece título, artista, arte e ações ao sistema, e as faixas vizinhas são preparadas para as trocas. A disponibilidade na tela bloqueada depende do navegador e do sistema operacional.
- **Repertório MIDI local.** Em Estudo → Tocar, arquivos MIDI padrão dos tipos 0 e 1 entram no mesmo motor do catálogo. A leitura ocorre em um worker, preserva a pulsação do arquivo em andamento fixo ajustável e sugere faixas para as duas mãos. O usuário pode escolher pistas ou separar uma pista no Dó 4. A música é dividida a cada quatro compassos a partir da primeira fórmula indicada. As partituras ficam no IndexedDB do aparelho. O backup JSON carrega as tentativas, e reimportar o mesmo MIDI com a mesma escolha de pistas preserva os identificadores dos trechos.
- **MusicXML no repertório local.** O seletor em Estudo → Tocar recebe também MusicXML por instrumento (`score-partwise`) em `.musicxml`, `.xml` e `.mxl`. A partitura vira trechos praticáveis com feedback e revisão espaçada. O leitor aproveita as pautas para sugerir as duas mãos e usa o primeiro andamento e compasso indicados. O app percorre os compassos escritos em ordem. A leitura e a extração do `.mxl` acontecem offline no worker e só a partitura preparada fica no aparelho. O MusicXML compactado e o XML de conteúdo idêntico compartilham o mesmo progresso para a mesma escolha de pautas.
- **Auditoria dos Fundamentos.** Novas tentativas de altura, tom e semitom, acordes e intervalos mudam as notas e embaralham as alternativas. O domínio completo de um intervalo libera a possibilidade de ouvir o par descendente ou simultâneo. A correção explica e repete as notas da questão. No repertório inicial, a troca de harmonia pode ocorrer a cada dois tempos e as durações longas das melodias foram restauradas.
- **Foco e domínio no Estudo.** O título continua recebendo foco para tecnologias assistivas. Na lista de Fundamentos, o histórico de prática gera um resumo por lição em linguagem qualitativa, com revisão disponível quando há uma habilidade no prazo.
- **Afinador de Voz.** Reaproveita a detecção monofônica local para mostrar nota, frequência e desvio em tempo real. A entrada em Voz pausa o Acervo. A tela explica a captura e os cuidados vocais antes de pedir o microfone, e a captura é encerrada ao sair.
- **Sustentação e extensão vocal.** As tentativas de sustentação usam uma referência tocada antes da escuta e registram apenas resultados observáveis. O retorno é qualitativo. A extensão confortável é medida em duas notas separadas, pode ser confirmada e fica no progresso e no backup. Na mesclagem, uma extensão já salva no aparelho tem prioridade. As referências ficam próximas do centro da faixa salva.
- **Cantar e Eco.** Cantar reaproveita as melodias do Tocar e as partituras importadas, transpostas para a extensão salva ou para uma faixa inicial. A linha da voz aparece sobre as notas. Em espera, a melodia avança quando a nota é encontrada. O modo com tempo abre depois de duas vezes completas e o canto de memória, depois de duas com tempo. O Eco toca frases de duas a cinco notas para cantar de ouvido. A oitava é livre, a tolerância é de meio caminho até a nota vizinha e a escuta para enquanto o app toca referências. O acompanhamento só soa quando a pessoa informa que está de fones. O app avalia altura e tempo e não julga técnica nem timbre.
- **Trilha de Voz.** Os guias cobrem respiração, postura, aquecimento, afinação e saúde vocal. Sirene, vibração de lábios e escala soam com referências geradas no aparelho e adaptadas à extensão vocal salva. A trilha é beta e pode ser usada sem abrir o microfone.
- **Início guiado.** A primeira abertura oferece pontos de partida. Uma sessão curta combina a revisão mais antiga, a próxima lição com prática inédita e uma atividade de voz quando habilitada. O mapa separa reconhecimento de execução e mantém resultados próprios à Pauta e à Cascata. As descrições indicam domínio e revisão sem usar pontos ou percentuais.
- **App Android com Capacitor.** O João pediu um APK para o tablet. O Capacitor reaproveita todo o app da web e mantém o PWA nos celulares. A versão 8 acompanha o Node 22 do projeto. Os plugins são próprios e pequenos porque os existentes não juntam MIDI, segundo plano e arquivos do jeito que o Sirene precisa.
- **Dados do app Android.** O APK e o PWA guardam dados separados no mesmo aparelho. O backup JSON leva o progresso de um para o outro. A assinatura do APK precisa ser sempre a mesma, porque o Android só atualiza por cima quando ela confere.
- **Atualização do APK.** Ajustes consulta a versão publicada no GitHub só quando o João pede, e a instalação passa pelo Android.
- **Caderno.** Letras e cifras coladas pelo João ficam no IndexedDB do aparelho e fora do backup. A transposição muda só as linhas formadas por acordes.
- **Cinco lugares na barra.** Início, Estudo, Prática, Repertório e Ajustes. Voz e Tocar ficam em Prática, Caderno e Acervo ficam em Repertório, e no tablet os quatro continuam na lateral. Os endereços antigos abrem as mesmas telas. Com um dos recursos novos desligado, Voz ou Acervo volta à barra.
- **Repertório dentro do progresso.** As fichas são texto e cabem no backup. Os arquivos ligados a elas continuam no IndexedDB e fora dele. A edição mais recente de uma ficha vence na mesclagem, as anotações se somam e o que foi apagado permanece apagado.
- **Laço de áudio.** Metrônomo e improviso agendam um compasso por vez no relógio do Web Audio. O andamento novo vale no compasso seguinte.
- **Identidade por cópia.** Os arquivos do Renaissance ficam em `public/renaissance/`, com os hashes conferidos em teste. O app não depende da rede nem do outro repositório para abrir.
