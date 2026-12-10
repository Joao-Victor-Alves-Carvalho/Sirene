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
]
