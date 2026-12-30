import type { IdHabilidade } from '../lib/aprendizado'
import type { NotaTocar } from '../lib/tocar'

interface AcordeDoTrecho {
  pulso: number
  duracao: number
  fundamental: number
  qualidade: 'maior'
}

export interface TrechoTocar {
  habilidade: IdHabilidade
  nome: string
  notas: readonly NotaTocar[]
  harmonia?: readonly AcordeDoTrecho[]
}

export interface MusicaTocar {
  id: string
  titulo: string
  compositor?: string
  fonte?: string
  bpm: number
  pulsosPorCompasso?: number
  trechos: readonly TrechoTocar[]
}

function frase(
  melodia: readonly number[],
  acordes: readonly (readonly [fundamental: number, duracao: number])[],
  duracoes: readonly number[] = [],
): Pick<TrechoTocar, 'notas' | 'harmonia'> {
  let pulso = 0
  const direita = melodia.map((nota, indice): NotaTocar => {
    const duracao = duracoes[indice] ?? 1
    const evento = { nota, pulso, duracao, mao: 'direita' as const }
    pulso += duracao
    return evento
  })
  pulso = 0
  const harmonia = acordes.map(([fundamental, duracao]): AcordeDoTrecho => {
    const acorde = { fundamental, duracao, pulso, qualidade: 'maior' as const }
    pulso += duracao
    return acorde
  })
  const esquerda = harmonia.flatMap(({ fundamental, pulso, duracao }) => [fundamental, fundamental + 7].map(
    (nota): NotaTocar => ({ nota, pulso, duracao, mao: 'esquerda' }),
  ))
  return { notas: [...direita, ...esquerda], harmonia }
}

type Som = number | readonly number[] | null

/** Cada voz é uma sequência de [notas, duração em pulsos]. `null` é pausa. */
export function arranjo(direita: readonly (readonly [Som, number])[], esquerda: readonly (readonly [Som, number])[]): Pick<TrechoTocar, 'notas'> {
  const voz = (sons: typeof direita, mao: NotaTocar['mao']) => {
    let pulso = 0
    return sons.flatMap(([som, duracao]) => {
      const inicio = pulso
      pulso += duracao
      const notas = som === null ? [] : typeof som === 'number' ? [som] : som
      return notas.map((nota): NotaTocar => ({ nota, pulso: inicio, duracao, mao }))
    })
  }
  return { notas: [...voz(direita, 'direita'), ...voz(esquerda, 'esquerda')] }
}

const DO = [48, 55] as const
const SOL = [43, 50] as const
const FA = [41, 48] as const

export const repertorioTocar: readonly MusicaTocar[] = [
  {
    id: 'ode-alegria',
    titulo: 'Ode à Alegria',
    compositor: 'Ludwig van Beethoven',
    fonte: 'https://imslp.org/wiki/Symphony_No.9,_Op.125_(Beethoven,_Ludwig_van)',
    bpm: 66,
    trechos: [
      { habilidade: 'tocar.ode-alegria.frase-1', nome: 'Primeira frase', ...frase([64, 64, 65, 67, 67, 65, 64, 62], [[48, 4], [43, 4]]) },
      { habilidade: 'tocar.ode-alegria.frase-2', nome: 'Resposta', ...frase([60, 60, 62, 64, 64, 62, 62], [[48, 4], [43, 4]], [1, 1, 1, 1, 1.5, 0.5, 2]) },
    ],
  },
  {
    id: 'brilha-estrelinha',
    titulo: 'Brilha, brilha, estrelinha',
    compositor: 'Melodia tradicional francesa',
    fonte: 'https://imslp.org/wiki/12_Variations_on_%22Ah%2C_vous_dirai-je_maman%22%2C_K.265%2F300e_(Mozart%2C_Wolfgang_Amadeus)',
    bpm: 60,
    trechos: [
      { habilidade: 'tocar.brilha-estrelinha.frase-1', nome: 'Abertura', ...frase([60, 60, 67, 67, 69, 69, 67], [[48, 4], [53, 2], [48, 2]], [1, 1, 1, 1, 1, 1, 2]) },
      { habilidade: 'tocar.brilha-estrelinha.frase-2', nome: 'Descida', ...frase([65, 65, 64, 64, 62, 62, 60], [[53, 2], [48, 2], [43, 2], [48, 2]], [1, 1, 1, 1, 1, 1, 2]) },
    ],
  },
  {
    id: 'frere-jacques',
    titulo: 'Frère Jacques',
    compositor: 'Melodia francesa do século XVIII',
    fonte: 'https://imslp.org/wiki/Fr%C3%A8re_Jacques_(Rameau%2C_Jean-Philippe)',
    bpm: 72,
    trechos: [
      { habilidade: 'tocar.frere-jacques.chamada', nome: 'Chamada', ...arranjo(
        [[60, 1], [62, 1], [64, 1], [60, 1], [60, 1], [62, 1], [64, 1], [60, 1]], [[DO, 4], [DO, 4]],
      ) },
      { habilidade: 'tocar.frere-jacques.resposta', nome: 'Resposta', ...arranjo(
        [[64, 1], [65, 1], [67, 2], [64, 1], [65, 1], [67, 2]], [[DO, 4], [DO, 4]],
      ) },
      { habilidade: 'tocar.frere-jacques.sinos', nome: 'Notas rápidas', ...arranjo(
        [[67, 0.5], [69, 0.5], [67, 0.5], [65, 0.5], [64, 1], [60, 1], [67, 0.5], [69, 0.5], [67, 0.5], [65, 0.5], [64, 1], [60, 1]],
        [[DO, 4], [DO, 4]],
      ) },
      { habilidade: 'tocar.frere-jacques.final', nome: 'Final', ...arranjo(
        [[60, 1], [55, 1], [60, 2], [60, 1], [55, 1], [60, 2]], [[48, 1], [43, 1], [48, 2], [48, 1], [43, 1], [48, 2]],
      ) },
    ],
  },
  {
    id: 'noite-feliz',
    titulo: 'Noite feliz',
    compositor: 'Franz Xaver Gruber',
    fonte: 'https://imslp.org/wiki/Stille_Nacht,_heilige_Nacht,_H.145_(Gruber,_Franz_Xaver)',
    bpm: 88,
    pulsosPorCompasso: 6,
    trechos: [
      { habilidade: 'tocar.noite-feliz.frase-1', nome: 'Abertura', ...arranjo(
        [[67, 1.5], [69, 0.5], [67, 1], [64, 3], [67, 1.5], [69, 0.5], [67, 1], [64, 3], [74, 2], [74, 1], [71, 3], [72, 2], [72, 1], [67, 3]],
        [[DO, 6], [DO, 6], [SOL, 6], [DO, 6]],
      ) },
      { habilidade: 'tocar.noite-feliz.frase-2', nome: 'Meio', ...arranjo(
        [[69, 2], [69, 1], [72, 1.5], [71, 0.5], [69, 1], [67, 1.5], [69, 0.5], [67, 1], [64, 3]], [[FA, 6], [DO, 6]],
      ) },
      { habilidade: 'tocar.noite-feliz.frase-3', nome: 'Final', ...arranjo(
        [[74, 2], [74, 1], [77, 1.5], [74, 0.5], [71, 1], [72, 3], [76, 3], [72, 1], [67, 1], [64, 1], [67, 1.5], [65, 0.5], [62, 1], [60, 6]],
        [[SOL, 6], [DO, 6], [DO, 3], [SOL, 3], [DO, 6]],
      ) },
    ],
  },
  {
    id: 'minueto-sol',
    titulo: 'Minueto em Sol',
    compositor: 'Christian Petzold',
    fonte: 'https://imslp.org/wiki/Minuet_in_G_major,_BWV_Anh.114_(Pezold,_Christian)',
    bpm: 76,
    pulsosPorCompasso: 3,
    trechos: [
      { habilidade: 'tocar.minueto-sol.frase-1', nome: 'Compassos 1 a 4', ...arranjo(
        [[74, 1], [67, 0.5], [69, 0.5], [71, 0.5], [72, 0.5], [74, 1], [67, 1], [67, 1],
          [76, 1], [72, 0.5], [74, 0.5], [76, 0.5], [78, 0.5], [79, 1], [67, 1], [67, 1]],
        [[55, 3], [59, 3], [60, 3], [59, 3]],
      ) },
      { habilidade: 'tocar.minueto-sol.frase-2', nome: 'Compassos 5 a 8', ...arranjo(
        [[72, 1], [74, 0.5], [72, 0.5], [71, 0.5], [69, 0.5], [71, 1], [72, 0.5], [71, 0.5], [69, 0.5], [67, 0.5],
          [66, 1], [67, 0.5], [69, 0.5], [71, 0.5], [67, 0.5], [69, 3]],
        [[57, 3], [55, 3], [62, 1], [59, 1], [55, 1], [50, 3]],
      ) },
    ],
  },
  {
    id: 'canone-pachelbel',
    titulo: 'Cânone em Ré',
    compositor: 'Johann Pachelbel',
    fonte: 'https://imslp.org/wiki/Canon_and_Gigue_in_D_major,_P.37_(Pachelbel,_Johann)',
    bpm: 66,
    trechos: [
      { habilidade: 'tocar.canone-pachelbel.tema', nome: 'Tema', ...arranjo(
        [[78, 2], [76, 2], [74, 2], [73, 2], [71, 2], [69, 2], [71, 2], [73, 2]],
        [[50, 2], [45, 2], [47, 2], [42, 2], [43, 2], [38, 2], [43, 2], [45, 2]],
      ) },
      { habilidade: 'tocar.canone-pachelbel.segunda-voz', nome: 'Segunda voz', ...arranjo(
        [[74, 2], [73, 2], [71, 2], [69, 2], [67, 2], [66, 2], [67, 2], [64, 2]],
        [[50, 2], [45, 2], [47, 2], [42, 2], [43, 2], [38, 2], [43, 2], [45, 2]],
      ) },
    ],
  },
  {
    id: 'fur-elise',
    titulo: 'Für Elise',
    compositor: 'Ludwig van Beethoven',
    fonte: 'https://imslp.org/wiki/F%C3%BCr_Elise,_WoO_59_(Beethoven,_Ludwig_van)',
    bpm: 56,
    pulsosPorCompasso: 3,
    trechos: [
      { habilidade: 'tocar.fur-elise.frase-1', nome: 'Abertura', ...arranjo(
        [[76, 0.5], [75, 0.5], [76, 0.5], [75, 0.5], [76, 0.5], [71, 0.5], [74, 0.5], [72, 0.5],
          [69, 1], [null, 0.5], [60, 0.5], [64, 0.5], [69, 0.5], [71, 1], [null, 0.5], [64, 0.5], [68, 0.5], [71, 0.5], [72, 1]],
        [[null, 4], [45, 0.5], [52, 0.5], [57, 0.5], [null, 1.5], [40, 0.5], [52, 0.5], [56, 0.5], [null, 1.5], [45, 0.5], [52, 0.5], [57, 0.5]],
      ) },
      { habilidade: 'tocar.fur-elise.frase-2', nome: 'Conclusão da frase', ...arranjo(
        [[76, 0.5], [75, 0.5], [76, 0.5], [75, 0.5], [76, 0.5], [71, 0.5], [74, 0.5], [72, 0.5],
          [69, 1], [null, 0.5], [60, 0.5], [64, 0.5], [69, 0.5], [71, 1], [null, 0.5], [64, 0.5], [72, 0.5], [71, 0.5], [69, 1]],
        [[null, 4], [45, 0.5], [52, 0.5], [57, 0.5], [null, 1.5], [40, 0.5], [52, 0.5], [56, 0.5], [null, 1.5], [45, 0.5], [52, 0.5], [57, 0.5]],
      ) },
    ],
  },
]
