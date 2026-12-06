import type { Licao } from './modelo'

export const licoesIniciais: readonly Licao[] = [
  {
    id: 'som-e-notas', titulo: 'O som e as notas', habilidade: 'teoria.notas',
    paginas: [
      {
        titulo: 'Grave e agudo',
        texto: 'Altura é o que faz um som parecer mais grave ou mais agudo. Você pode perceber essa diferença mesmo quando os dois sons têm o mesmo volume.',
        exemplos: [
          { rotulo: 'Ouvir um som grave', passos: [{ notas: [48] }] },
          { rotulo: 'Ouvir um som agudo', passos: [{ notas: [72] }] },
        ],
      },
      {
        titulo: 'Sete nomes que voltam',
        texto: 'Dó, ré, mi, fá, sol, lá e si. Depois do si vem outro dó. De um dó ao próximo, você percorre uma oitava. Os dois têm o mesmo nome, em alturas diferentes.',
        exemplos: [
          { rotulo: 'Ouvir os sete nomes até o próximo dó', passos: [
            { notas: [60] }, { notas: [62] }, { notas: [64] }, { notas: [65] },
            { notas: [67] }, { notas: [69] }, { notas: [71] }, { notas: [72] },
          ] },
        ],
      },
    ],
    praticas: [
      {
        id: 'som-grave-agudo', tipo: 'escolha', habilidade: 'teoria.notas',
        pergunta: 'Qual dos dois sons é mais agudo?', opcoes: ['O primeiro', 'O segundo'], resposta: 'O segundo',
        exemplo: { rotulo: 'Ouvir os dois sons', passos: [{ notas: [52] }, { notas: [69] }] },
        respostaSonora: { rotulo: 'Ouvir o som mais agudo', passos: [{ notas: [69] }] },
        explicacao: 'O segundo som tem altura mais aguda. Escute de novo e repare em como ele parece subir.',
      },
      {
        id: 'som-oitava', tipo: 'escolha', habilidade: 'teoria.notas',
        pergunta: 'Depois de si, qual nome vem na sequência?', opcoes: ['Ré', 'Lá', 'Dó'], resposta: 'Dó',
        respostaSonora: { rotulo: 'Ouvir o si seguir para dó', passos: [{ notas: [71] }, { notas: [72] }] },
        explicacao: 'Depois de si, vem outro dó. A sequência de nomes recomeça numa altura mais aguda.',
      },
    ],
  },
  {
    id: 'pauta-e-clave-de-sol', titulo: 'A pauta e a clave de sol', habilidade: 'teoria.pauta',
    paginas: [
      {
        titulo: 'Cinco linhas para desenhar alturas',
        texto: 'Uma pauta tem cinco linhas e quatro espaços. Notas mais altas no papel soam mais agudas. Quando sobe uma linha ou um espaço, você vai para o próximo nome.',
        exemplos: [{ rotulo: 'Ouvir três notas subindo', passos: [{ notas: [64] }, { notas: [65] }, { notas: [67] }] }],
      },
      {
        titulo: 'O sol da segunda linha',
        texto: 'A clave de sol aponta para a segunda linha contada de baixo para cima. Essa linha é sol. A primeira é mi, e o espaço entre elas é fá.',
        exemplos: [{ rotulo: 'Ouvir mi, fá e sol', passos: [{ notas: [64] }, { notas: [65] }, { notas: [67] }] }],
      },
    ],
    praticas: [
      {
        id: 'pauta-reconhecer-sol', tipo: 'escolha', habilidade: 'teoria.pauta', notaNaPauta: 67,
        pergunta: 'Qual nota está na segunda linha de baixo para cima?', opcoes: ['Fá', 'Sol', 'Si'], resposta: 'Sol',
        respostaSonora: { rotulo: 'Ouvir sol', passos: [{ notas: [67] }] },
        explicacao: 'A curva da clave gira em torno da segunda linha. É ali que está o sol.',
      },
      {
        id: 'pauta-tocar-mi', tipo: 'notas', habilidade: 'teoria.pauta', notaNaPauta: 64,
        pergunta: 'Toque a nota desenhada. Use o teclado na tela ou seu instrumento MIDI.',
        resposta: [64],
        explicacao: 'Na primeira linha de baixo para cima está o mi. No teclado, ele fica depois de ré.',
      },
    ],
  },
  {
    id: 'pulso-e-ritmo', titulo: 'Pulso e ritmo', habilidade: 'ritmo.pulso',
    paginas: [
      {
        titulo: 'Um passo de cada vez',
        texto: 'Pulso é a batida regular que você poderia acompanhar andando. Se a semínima vale um pulso, a mínima dura dois e a colcheia dura meio.',
        exemplos: [
          { rotulo: 'Ouvir quatro pulsos regulares', passos: [{ notas: [67] }, { notas: [67] }, { notas: [67] }, { notas: [67] }] },
          { rotulo: 'Ouvir uma mínima e duas colcheias', passos: [
            { notas: [67], tempo: 0, duracao: 1.2 }, { notas: [67], tempo: 1.2, duracao: 0.3 },
            { notas: [67], tempo: 1.5, duracao: 0.3 },
          ] },
        ],
      },
      {
        titulo: 'O silêncio também conta',
        texto: 'Ritmo é como os sons e os silêncios se encaixam nesse pulso. Numa pausa, continue contando por dentro e espere o próximo som.',
        exemplos: [{ rotulo: 'Ouvir som, pausa, som', passos: [{ notas: [67], tempo: 0 }, { notas: [67], tempo: 1.6 }] }],
      },
    ],
    praticas: [
      {
        id: 'ritmo-quatro-pulsos', tipo: 'ritmo', habilidade: 'ritmo.pulso',
        pergunta: 'Depois de quatro batidas de preparação, toque junto com os quatro pulsos seguintes.',
        bpm: 72, pulso: [0, 1, 2, 3], acompanhar: true,
        explicacao: 'O pulso é regular. Deixe cada batida chamar o próximo toque.',
      },
      {
        id: 'ritmo-pausa-e-colcheia', tipo: 'ritmo', habilidade: 'ritmo.pulso',
        pergunta: 'Ouça o padrão e repita. Toque no primeiro pulso, deixe o segundo em silêncio e faça dois toques no terceiro e um no quarto.',
        bpm: 72, pulso: [0, 2, 2.5, 3], acompanhar: false,
        explicacao: 'O segundo pulso tem uma pausa, o terceiro tem dois toques curtos e o quarto fecha o padrão.',
      },
    ],
  },
]
