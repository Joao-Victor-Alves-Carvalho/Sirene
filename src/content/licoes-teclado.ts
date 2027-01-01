import type { Habilidade, Licao } from './modelo'

export const habilidadesTeclado: readonly Habilidade[] = [
  { id: 'teclado.mapa', nome: 'Mapa do teclado' },
  { id: 'teclado.cinco-dedos', nome: 'Posição de cinco dedos' },
  { id: 'teclado.clave-fa', nome: 'Leitura na clave de fá' },
  { id: 'teclado.coordenacao', nome: 'Coordenação das mãos' },
  { id: 'teclado.inversoes', nome: 'Inversões de acordes' },
  { id: 'teclado.acompanhamento', nome: 'Acompanhamento' },
  { id: 'criacao.teclado', nome: 'Criação no teclado' },
]

export const licoesTeclado: readonly Licao[] = [
  {
    id: 'teclado-mapa', titulo: 'O mapa do teclado', habilidade: 'teclado.mapa',
    paginas: [
      {
        titulo: 'Grupos de duas e de três',
        texto: 'As teclas pretas formam grupos de duas e de três. O dó é a branca logo à esquerda de cada grupo de duas. O fá é a branca logo à esquerda de cada grupo de três. Com esses dois pontos, você acha qualquer nota sem contar desde a ponta.',
        exemplos: [{ rotulo: 'Ouvir três dós', passos: [{ notas: [48] }, { notas: [60] }, { notas: [72] }] }],
      },
      {
        titulo: 'Sente-se e solte os ombros',
        texto: 'Ajuste o banco para o antebraço ficar na altura das teclas. Deixe os dedos curvos, como se segurassem uma bola pequena, e os ombros soltos. Se algo doer ou formigar, pare e descanse.',
      },
    ],
    praticas: [
      {
        id: 'teclado-mapa-do', tipo: 'notas', habilidade: 'teclado.mapa', resposta: [60],
        pergunta: 'Toque o dó 4, o dó mais perto do meio do teclado.',
        explicacao: 'Procure o grupo de duas pretas no centro. O dó 4 é a branca à esquerda dele.',
      },
      {
        id: 'teclado-mapa-fa', tipo: 'notas', habilidade: 'teclado.mapa', resposta: [65],
        pergunta: 'Toque o fá 4, à esquerda do grupo de três pretas.',
        explicacao: 'O fá 4 é a branca à esquerda do grupo de três, logo acima do dó 4.',
      },
      {
        id: 'teclado-mapa-oitavas', tipo: 'notas', habilidade: 'teclado.mapa', resposta: [48, 60, 72],
        pergunta: 'Toque três dós, do mais grave ao mais agudo: dó 3, dó 4 e dó 5.',
        explicacao: 'O desenho das pretas se repete a cada oitava, e o dó fica sempre no mesmo lugar dele.',
      },
    ],
    continuar: [{ rotulo: 'Ler notas na pauta', destino: '#pratica/leitura' }],
  },
  {
    id: 'teclado-cinco-dedos', titulo: 'Cinco dedos, cinco teclas', habilidade: 'teclado.cinco-dedos',
    paginas: [
      {
        titulo: 'Um número para cada dedo',
        texto: 'Nas duas mãos, o polegar é 1 e o mínimo é 5. Ponha o polegar direito no dó 4 e deixe cada dedo cair na tecla seguinte: dó, ré, mi, fá e sol. Essa é a posição de dó.',
        exemplos: [{ rotulo: 'Ouvir os cinco dedos subindo', passos: [60, 62, 64, 65, 67].map((nota) => ({ notas: [nota] })) }],
      },
      {
        titulo: 'Peso no lugar de força',
        texto: 'Deixe o peso do braço chegar à tecla pelo dedo. Um dedo desce enquanto o anterior solta. Toque devagar o bastante para todos soarem com o mesmo volume.',
      },
    ],
    praticas: [
      {
        id: 'cinco-dedos-subir', tipo: 'notas', habilidade: 'teclado.cinco-dedos', resposta: [60, 62, 64, 65, 67],
        pergunta: 'Com a mão direita, toque os dedos 1, 2, 3, 4 e 5 a partir do dó 4.',
        explicacao: 'Dó, ré, mi, fá, sol. Cada dedo cuida da própria tecla.',
      },
      {
        id: 'cinco-dedos-saltar', tipo: 'notas', habilidade: 'teclado.cinco-dedos', resposta: [60, 64, 62, 65, 67],
        pergunta: 'Na mesma posição, toque os dedos 1, 3, 2, 4 e 5.',
        explicacao: 'Dó, mi, ré, fá, sol. A mão fica parada e só os dedos mudam.',
      },
      {
        id: 'cinco-dedos-esquerda', tipo: 'notas', habilidade: 'teclado.cinco-dedos', resposta: [48, 50, 52, 53, 55],
        pergunta: 'Com a mão esquerda, comece com o mínimo no dó 3 e suba: dedos 5, 4, 3, 2 e 1.',
        explicacao: 'Na esquerda, subir vai do mínimo ao polegar. As notas têm os mesmos nomes, uma oitava abaixo.',
      },
    ],
    continuar: [{ rotulo: 'Tocar uma melodia', destino: '#tocar' }, { rotulo: 'Tirar frases de ouvido', destino: '#pratica/ouvido' }],
  },
  {
    id: 'teclado-clave-de-fa', titulo: 'A mão esquerda e a clave de fá', habilidade: 'teclado.clave-fa',
    paginas: [
      {
        titulo: 'Os dois pontos mostram o fá',
        texto: 'A clave de fá escreve os sons graves. Os dois pontos dela ficam em volta da quarta linha, contada de baixo para cima. Ali está o fá 3.',
        exemplos: [{ rotulo: 'Ouvir o fá 3', passos: [{ notas: [53] }] }],
      },
      {
        titulo: 'O dó que une as duas pautas',
        texto: 'O dó 4 fica numa linha extra, acima da clave de fá e abaixo da clave de sol. Descendo dele na clave de fá, vêm si, lá, sol e fá.',
        exemplos: [{ rotulo: 'Ouvir do dó 4 ao fá 3', passos: [60, 59, 57, 55, 53].map((nota) => ({ notas: [nota] })) }],
      },
    ],
    praticas: [
      {
        id: 'clave-fa-linha', tipo: 'escolha', habilidade: 'teclado.clave-fa', notaNaPauta: 53, clave: 'fa',
        pergunta: 'Qual nota está na quarta linha de baixo para cima?', opcoes: ['Ré', 'Fá', 'Lá'], resposta: 'Fá',
        respostaSonora: { rotulo: 'Ouvir o fá', passos: [{ notas: [53] }] },
        explicacao: 'Os dois pontos da clave ficam em volta da linha do fá.',
      },
      {
        id: 'clave-fa-do', tipo: 'notas', habilidade: 'teclado.clave-fa', notaNaPauta: 48, clave: 'fa', resposta: [48],
        pergunta: 'Toque a nota desenhada com a mão esquerda.',
        explicacao: 'No segundo espaço de baixo para cima está o dó 3, uma oitava abaixo do dó central.',
      },
      {
        id: 'clave-fa-sol', tipo: 'notas', habilidade: 'teclado.clave-fa', notaNaPauta: 55, clave: 'fa', resposta: [55],
        pergunta: 'Toque a nota desenhada com a mão esquerda.',
        explicacao: 'O espaço logo acima da linha do fá é o sol 3.',
      },
    ],
    continuar: [{ rotulo: 'Ler mais notas graves', destino: '#pratica/leitura' }],
  },
  {
    id: 'teclado-duas-maos', titulo: 'Duas mãos, um pulso', habilidade: 'teclado.coordenacao',
    paginas: [
      {
        titulo: 'Comece na mesa',
        texto: 'Antes de pensar nas notas, resolva o ritmo. Bata com as duas mãos na mesa e fale em voz alta quem toca: juntas, esquerda ou direita. As notas entram quando o corpo já sabe a ordem.',
      },
      {
        titulo: 'Um plano para juntar',
        texto: 'Toque cada mão sozinha até ela não pedir atenção. Junte um compasso só, bem devagar. Se travar, tire as notas e volte ao ritmo na mesa.',
      },
    ],
    praticas: [
      {
        id: 'duas-maos-juntas', tipo: 'coordenacao', habilidade: 'teclado.coordenacao', bpm: 60,
        direita: [0, 1, 2, 3], esquerda: [0, 1, 2, 3],
        pergunta: 'Toque as duas mãos juntas em cada pulso.',
        explicacao: 'As duas mãos descem no mesmo instante, quatro vezes.',
      },
      {
        id: 'duas-maos-alternadas', tipo: 'coordenacao', habilidade: 'teclado.coordenacao', bpm: 60,
        direita: [1, 3], esquerda: [0, 2],
        pergunta: 'Alterne: esquerda, direita, esquerda, direita.',
        explicacao: 'A esquerda fica com os pulsos 1 e 3, e a direita responde no 2 e no 4.',
      },
      {
        id: 'duas-maos-baixo', tipo: 'coordenacao', habilidade: 'teclado.coordenacao', bpm: 60,
        direita: [0, 1, 2, 3], esquerda: [0, 2],
        pergunta: 'A direita toca todos os pulsos e a esquerda entra só no 1 e no 3.',
        explicacao: 'Diga “juntas, direita, juntas, direita”. Essa é a base de muitos acompanhamentos.',
      },
    ],
    continuar: [{ rotulo: 'Praticar outros padrões', destino: '#pratica/coordenacao' }],
  },
  {
    id: 'teclado-inversoes', titulo: 'Acordes perto um do outro', habilidade: 'teclado.inversoes',
    paginas: [
      {
        titulo: 'A mesma família em outra ordem',
        texto: 'Dó, mi e sol continuam formando dó maior quando o mi ou o sol vai para baixo. Com a terça embaixo, é a primeira inversão. Com a quinta embaixo, é a segunda.',
        exemplos: [{ rotulo: 'Ouvir o mesmo acorde nas três posições', passos: [
          { notas: [60, 64, 67], duracao: 0.9 }, { notas: [64, 67, 72], tempo: 1.1, duracao: 0.9 }, { notas: [67, 72, 76], tempo: 2.2, duracao: 0.9 },
        ] }],
      },
      {
        titulo: 'O caminho mais curto',
        texto: 'De dó para fá, deixe o dó parado e mova só os outros dedos: dó, fá e lá. De fá para sol, desça para si, ré e sol. A mão quase não sai do lugar, e a passagem soa ligada.',
        exemplos: [{ rotulo: 'Ouvir a mão quase parada', passos: [
          { notas: [60, 64, 67], duracao: 0.9 }, { notas: [60, 65, 69], tempo: 1.1, duracao: 0.9 },
          { notas: [59, 62, 67], tempo: 2.2, duracao: 0.9 }, { notas: [60, 64, 67], tempo: 3.3, duracao: 1.2 },
        ] }],
      },
    ],
    praticas: [
      {
        id: 'inversao-primeira', tipo: 'notas', habilidade: 'teclado.inversoes', resposta: [64, 67, 72],
        pergunta: 'Toque dó maior na primeira inversão, uma nota por vez de baixo para cima, a partir do mi 4.',
        explicacao: 'Mi, sol, dó. O dó de baixo subiu uma oitava.',
      },
      {
        id: 'inversao-segunda', tipo: 'notas', habilidade: 'teclado.inversoes', resposta: [67, 72, 76],
        pergunta: 'Agora a segunda inversão, a partir do sol 4.',
        explicacao: 'Sol, dó, mi. A quinta ficou embaixo.',
      },
      {
        id: 'inversao-fa-proximo', tipo: 'notas', habilidade: 'teclado.inversoes', resposta: [60, 65, 69],
        pergunta: 'Toque fá maior com o dó 4 embaixo, uma nota por vez de baixo para cima.',
        explicacao: 'Dó, fá, lá. O dó é a nota comum entre dó maior e fá maior.',
      },
    ],
    continuar: [{ rotulo: 'Tocar progressões', destino: '#tocar/progressao-i-iv-v-i' }, { rotulo: 'Consultar acordes', destino: '#pratica/acordes' }],
  },
  {
    id: 'teclado-acompanhar', titulo: 'Acompanhe uma melodia', habilidade: 'teclado.acompanhamento',
    paginas: [
      {
        titulo: 'Três jeitos de sustentar',
        texto: 'Em bloco, o acorde soa inteiro e deixa espaço. Quebrado, as notas vêm uma a uma e dão movimento. Com o baixo sozinho, a fundamental entra no primeiro tempo e a melodia fica livre.',
        exemplos: [
          { rotulo: 'Ouvir em bloco', passos: [{ notas: [48, 52, 55], duracao: 1.8 }] },
          { rotulo: 'Ouvir quebrado', passos: [48, 55, 52, 55, 48, 55, 52, 55].map((nota, i) => ({ notas: [nota], tempo: i * 0.36, duracao: 0.34 })) },
        ],
      },
      {
        titulo: 'A melodia manda',
        texto: 'Toque a esquerda um pouco mais leve que a direita. Se a melodia sumir, tire notas do acompanhamento antes de bater mais forte.',
      },
    ],
    praticas: [
      {
        id: 'acompanhar-quebrado', tipo: 'notas', habilidade: 'teclado.acompanhamento', resposta: [48, 55, 52, 55],
        pergunta: 'Com a esquerda, toque o acorde de dó quebrado: dó 3, sol 3, mi 3, sol 3.',
        explicacao: 'Dó, sol, mi, sol, com os dedos 5, 1, 3 e 1. O polegar volta entre uma nota e outra.',
      },
      {
        id: 'acompanhar-ritmo', tipo: 'coordenacao', habilidade: 'teclado.acompanhamento', bpm: 56,
        direita: [0, 2], esquerda: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5],
        pergunta: 'A esquerda divide cada pulso em dois e a direita entra no 1 e no 3.',
        explicacao: 'A esquerda não para. A direita se apoia nela a cada dois pulsos.',
      },
      {
        id: 'acompanhar-musica', tipo: 'roteiro', habilidade: 'teclado.acompanhamento',
        pergunta: 'Acompanhe de verdade, no seu teclado.',
        passos: [
          'Escolhi dois acordes e toquei em bloco, um por compasso.',
          'Troquei o bloco pelo acorde quebrado sem perder o pulso.',
          'Cantei ou toquei uma melodia por cima.',
        ],
        atalhos: [{ rotulo: 'Ligar uma base', destino: '#pratica/improviso' }],
        explicacao: 'Se a melodia atrapalhar a esquerda, volte ao bloco. Ele também é acompanhamento.',
      },
    ],
    continuar: [{ rotulo: 'Tocar progressões', destino: '#tocar/progressao-i-v-vi-iv' }],
  },
  {
    id: 'teclado-primeira-ideia', titulo: 'Sua primeira ideia no teclado', habilidade: 'criacao.teclado',
    paginas: [
      {
        titulo: 'Cinco notas que combinam',
        texto: 'Dó, ré, mi, sol e lá formam a escala pentatônica de dó maior. Como ela não tem semitons, quase tudo que você toca com essas notas soa bem sobre acordes de dó maior.',
        exemplos: [{ rotulo: 'Ouvir as cinco notas', passos: [60, 62, 64, 67, 69].map((nota) => ({ notas: [nota] })) }],
      },
      {
        titulo: 'Pergunta e resposta',
        texto: 'Toque uma frase de dois compassos que termine fora do dó. Ela fica em aberto, como uma pergunta. Repita o começo e termine em dó. A segunda frase responde.',
        exemplos: [{ rotulo: 'Ouvir uma pergunta e uma resposta', passos: [
          [64, 0], [67, 0.5], [69, 1], [67, 1.5], [62, 2], [64, 3.2], [67, 3.7], [69, 4.2], [62, 4.7], [60, 5.2],
        ].map(([nota, tempo]) => ({ notas: [nota], tempo, duracao: nota === 60 || tempo === 2 ? 0.9 : 0.45 })) }],
      },
    ],
    praticas: [
      {
        id: 'ideia-teclado-escala', tipo: 'notas', habilidade: 'criacao.teclado', resposta: [60, 62, 64, 67, 69],
        pergunta: 'Toque a pentatônica de dó maior subindo, a partir do dó 4.',
        explicacao: 'Dó, ré, mi, sol, lá. O fá e o si ficam de fora.',
      },
      {
        id: 'ideia-teclado-criar', tipo: 'roteiro', habilidade: 'criacao.teclado',
        pergunta: 'Invente quatro compassos.',
        passos: [
          'Toquei uma frase curta que termina em aberto.',
          'Repeti o começo e terminei em dó.',
          'Toquei as duas frases de novo e elas saíram parecidas.',
        ],
        atalhos: [{ rotulo: 'Ligar uma base', destino: '#pratica/improviso' }, { rotulo: 'Guardar a ideia', destino: '#repertorio/nova' }],
        explicacao: 'Conseguir repetir mostra que a ideia já é sua. Grave ou anote antes de sair.',
      },
    ],
  },
]
