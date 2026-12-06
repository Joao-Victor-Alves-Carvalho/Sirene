import type { IdHabilidade } from '../lib/aprendizado'
import type { Licao, PraticaEscolha } from './modelo'

const intervalosIniciais = [
  { id: 'ouvido.intervalo.3m', nome: 'Terça menor', passos: 3, nota: 60 },
  { id: 'ouvido.intervalo.5j', nome: 'Quinta justa', passos: 7, nota: 62 },
  { id: 'ouvido.intervalo.8j', nome: 'Oitava justa', passos: 12, nota: 55 },
] as const

const maisIntervalos = [
  { id: 'ouvido.intervalo.2m', nome: 'Segunda menor', passos: 1, nota: 60 },
  { id: 'ouvido.intervalo.4j', nome: 'Quarta justa', passos: 5, nota: 64 },
  { id: 'ouvido.intervalo.6m', nome: 'Sexta menor', passos: 8, nota: 60 },
  { id: 'ouvido.intervalo.7m', nome: 'Sétima menor', passos: 10, nota: 57 },
] as const

export const habilidadesIntervalos = [
  ...intervalosIniciais, ...maisIntervalos,
].map(({ id, nome }) => ({ id, nome }))

function praticaIntervalo(
  item: { id: IdHabilidade; nome: string; passos: number; nota: number },
  opcoes: readonly string[],
  depoisDe?: readonly IdHabilidade[],
): PraticaEscolha {
  return {
    id: item.id,
    tipo: 'escolha',
    habilidade: item.id,
    pergunta: 'De ouvido, qual é o intervalo entre as duas notas?',
    opcoes,
    resposta: item.nome,
    exemplo: { rotulo: 'Ouvir o intervalo', passos: [{ notas: [item.nota] }, { notas: [item.nota + item.passos] }] },
    respostaSonora: {
      rotulo: `Ouvir a resposta: ${item.nome.toLocaleLowerCase('pt-BR')}`,
      passos: [{ notas: [item.nota] }, { notas: [item.nota + item.passos] }],
    },
    explicacao: `Neste exemplo, a segunda nota está ${item.passos} ${item.passos === 1 ? 'semitom' : 'semitons'} acima da primeira. Ouça como a distância soa.`,
    depoisDe,
  }
}

export const licoesIntervalos: readonly Licao[] = [
  {
    id: 'tons-e-semitons', titulo: 'Tons e semitons', habilidade: 'teoria.semitons',
    paginas: [
      {
        titulo: 'Uma tecla ao lado da outra',
        texto: 'No teclado, ir para a tecla vizinha, branca ou preta, é subir ou descer um semitom. De dó até dó sustenido, você sobe um semitom. Entre mi e fá, as duas teclas brancas já são vizinhas.',
        exemplos: [
          { rotulo: 'Ouvir dó e dó sustenido', passos: [{ notas: [60] }, { notas: [61] }] },
          { rotulo: 'Ouvir mi e fá', passos: [{ notas: [64] }, { notas: [65] }] },
        ],
      },
      {
        titulo: 'Dois passos pequenos',
        texto: 'Dois semitons somam um tom. De dó até ré, você passa por dó sustenido no caminho.',
        exemplos: [{ rotulo: 'Ouvir dó, dó sustenido e ré', passos: [{ notas: [60] }, { notas: [61] }, { notas: [62] }] }],
      },
    ],
    praticas: [
      {
        id: 'semitom-ao-lado', tipo: 'notas', habilidade: 'teoria.semitons',
        pergunta: 'Toque dó 4 e depois a tecla um semitom acima.',
        resposta: [60, 61], explicacao: 'A tecla ao lado de dó, subindo, é dó sustenido.',
      },
      {
        id: 'semitom-ouvir-um-tom', tipo: 'escolha', habilidade: 'teoria.semitons',
        pergunta: 'Qual dos dois pares começa e termina a um tom de distância?',
        opcoes: ['O primeiro par', 'O segundo par'], resposta: 'O primeiro par',
        exemplo: { rotulo: 'Ouvir os dois pares', passos: [
          { notas: [60] }, { notas: [62] }, { notas: [64], tempo: 1.7 }, { notas: [65], tempo: 2.32 },
        ] },
        respostaSonora: { rotulo: 'Ouvir dó e ré', passos: [{ notas: [60] }, { notas: [62] }] },
        explicacao: 'Dó e ré estão a um tom de distância. Mi e fá estão a um semitom.',
      },
    ],
  },
  {
    id: 'intervalos', titulo: 'Intervalos', habilidade: 'ouvido.intervalo',
    paginas: [
      {
        titulo: 'Quanto uma nota se afasta da outra',
        texto: 'Um intervalo é a distância entre duas notas. Conte os nomes incluindo as duas pontas. Dó a ré é uma segunda. Dó a mi é uma terça. Dó ao próximo dó é uma oitava.',
        exemplos: [
          { rotulo: 'Ouvir uma segunda', passos: [{ notas: [60] }, { notas: [62] }] },
          { rotulo: 'Ouvir uma terça', passos: [{ notas: [60] }, { notas: [63] }] },
          { rotulo: 'Ouvir uma oitava', passos: [{ notas: [60] }, { notas: [72] }] },
        ],
      },
      {
        titulo: 'Da segunda à oitava',
        texto: 'A sequência é segunda, terça, quarta, quinta, sexta, sétima e oitava. Cada intervalo também tem uma qualidade. Por exemplo, uma terça menor tem três semitons, e uma terça maior tem quatro.',
        exemplos: [
          { rotulo: 'Ouvir terça menor e terça maior', passos: [
            { notas: [60] }, { notas: [63] }, { notas: [60], tempo: 1.7 }, { notas: [64], tempo: 2.32 },
          ] },
        ],
      },
      {
        titulo: 'Comece por poucos sons',
        texto: 'Compare primeiro a terça menor, a quinta justa e a oitava. A prática libera outros intervalos depois que você demonstra reconhecimento em revisões espaçadas.',
        exemplos: [
          { rotulo: 'Ouvir uma quinta justa', passos: [{ notas: [60] }, { notas: [67] }] },
        ],
      },
    ],
    praticas: [
      {
        id: 'intervalo-quinta-tocar', tipo: 'notas', habilidade: 'ouvido.intervalo',
        pergunta: 'Toque dó 4 e depois a nota uma quinta justa acima. Conte cinco nomes, incluindo dó.',
        resposta: [60, 67], explicacao: 'Contando dó, ré, mi, fá e sol, você chega ao sol. Nesse caso, são sete semitons.',
      },
      ...intervalosIniciais.map((item) => praticaIntervalo(item, intervalosIniciais.map(({ nome }) => nome))),
      ...maisIntervalos.map((item) => praticaIntervalo(item,
        [item.nome, ...intervalosIniciais.map(({ nome }) => nome)],
        intervalosIniciais.map(({ id }) => id))),
    ],
  },
  {
    id: 'escala-maior', titulo: 'A escala maior', habilidade: 'teoria.escala-maior',
    paginas: [
      {
        titulo: 'Um caminho de sete passos',
        texto: 'A escala maior sobe nesta ordem: tom, tom, semitom, tom, tom, tom, semitom. Começando em dó, você pode fazer o caminho pelas teclas brancas até o próximo dó.',
        exemplos: [{
          rotulo: 'Ouvir a escala de dó maior', passos: [60, 62, 64, 65, 67, 69, 71, 72].map((nota) => ({ notas: [nota] })),
        }],
      },
      {
        titulo: 'Escute e cante sem forçar',
        texto: 'Ouça uma vez. Na próxima, cante junto se as alturas estiverem confortáveis. Você também pode cantar em outra oitava ou acompanhar só as notas que quiser.',
        exemplos: [{
          rotulo: 'Tocar lentamente para cantar junto', passos: [60, 62, 64, 65, 67, 69, 71, 72]
            .map((nota, indice) => ({ notas: [nota], tempo: indice * 0.88, duracao: 0.72 })),
        }],
      },
    ],
    praticas: [
      {
        id: 'escala-primeiros-passos', tipo: 'notas', habilidade: 'teoria.escala-maior',
        pergunta: 'Toque as quatro primeiras notas da escala de dó maior, começando no dó 4.',
        resposta: [60, 62, 64, 65],
        explicacao: 'Dó, ré, mi, fá. São dois tons e depois um semitom.',
      },
    ],
  },
]
