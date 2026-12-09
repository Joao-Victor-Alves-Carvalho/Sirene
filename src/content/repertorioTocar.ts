import type { IdHabilidade } from '../lib/aprendizado'
import type { NotaTocar } from '../lib/tocar'

export interface TrechoTocar {
  habilidade: IdHabilidade
  nome: string
  notas: readonly NotaTocar[]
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

function frase(melodia: readonly number[], baixos: readonly number[]): NotaTocar[] {
  const direita = melodia.map((nota, pulso) => ({ nota, pulso, duracao: 0.85, mao: 'direita' as const }))
  const esquerda = baixos.flatMap((nota, indice) => [nota, nota + 7].map((altura) => ({
    nota: altura, pulso: indice * 4, duracao: 2.65, mao: 'esquerda' as const,
  })))
  return [...direita, ...esquerda]
}

export const repertorioTocar: readonly MusicaTocar[] = [
  {
    id: 'ode-alegria',
    titulo: 'Ode à Alegria',
    compositor: 'Ludwig van Beethoven',
    fonte: 'https://imslp.org/wiki/Symphony_No.9,_Op.125_(Beethoven,_Ludwig_van)',
    bpm: 66,
    trechos: [
      { habilidade: 'tocar.ode-alegria.frase-1', nome: 'Primeira frase', notas: frase([64, 64, 65, 67, 67, 65, 64, 62], [48, 48]) },
      { habilidade: 'tocar.ode-alegria.frase-2', nome: 'Resposta', notas: frase([60, 60, 62, 64, 64, 62, 62], [48, 43]) },
    ],
  },
  {
    id: 'brilha-estrelinha',
    titulo: 'Brilha, brilha, estrelinha',
    compositor: 'Melodia tradicional francesa',
    fonte: 'https://imslp.org/wiki/12_Variations_on_%22Ah%2C_vous_dirai-je_maman%22%2C_K.265%2F300e_(Mozart%2C_Wolfgang_Amadeus)',
    bpm: 60,
    trechos: [
      { habilidade: 'tocar.brilha-estrelinha.frase-1', nome: 'Abertura', notas: frase([60, 60, 67, 67, 69, 69, 67], [48, 53]) },
      { habilidade: 'tocar.brilha-estrelinha.frase-2', nome: 'Descida', notas: frase([65, 65, 64, 64, 62, 62, 60], [53, 43]) },
    ],
  },
]
