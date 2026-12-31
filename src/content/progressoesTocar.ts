import { arranjo, type MusicaTocar, type TrechoTocar } from './repertorioTocar'

/** Semitons a partir da tônica e qualidade de cada grau usado nas progressões. */
const graus = {
  I: [0, 'maior'], ii: [2, 'menor'], IV: [5, 'maior'], V: [7, 'maior'], vi: [9, 'menor'],
} as const
type Grau = keyof typeof graus

const tons = [
  { id: 'do', nome: 'Dó maior', tonica: 60 },
  { id: 'sol', nome: 'Sol maior', tonica: 55 },
  { id: 'fa', nome: 'Fá maior', tonica: 65 },
] as const

/** Escolhe a inversão mais perto do acorde anterior, para a mão se mover pouco. */
export function encadear(anterior: readonly number[], fundamental: number, qualidade: 'maior' | 'menor'): number[] {
  const classes = [fundamental, fundamental + (qualidade === 'maior' ? 4 : 3), fundamental + 7]
  const inversoes = [-24, -12, 0, 12].flatMap((oitava) => {
    const [a, b, c] = classes.map((nota) => nota + oitava)
    return [[a, b, c], [b, c, a + 12], [c, a + 12, b + 12]]
  })
  const distancia = (notas: readonly number[]) => notas.reduce((soma, nota, i) => soma + Math.abs(nota - anterior[i]), 0)
  return inversoes.reduce((melhor, notas) => distancia(notas) < distancia(melhor) ? notas : melhor)
}

function acordes(tonica: number, progressao: readonly Grau[]) {
  let anterior: readonly number[] = [tonica, tonica + 4, tonica + 7]
  return progressao.map((grau) => {
    const [distancia, qualidade] = graus[grau]
    const fundamental = tonica + distancia
    anterior = encadear(anterior, fundamental, qualidade)
    return { notas: anterior, baixo: 36 + fundamental % 12 }
  })
}

function progressao(id: string, titulo: string, descricao: string, sequencia: readonly Grau[]): MusicaTocar {
  const trechos = tons.flatMap(({ id: tom, nome, tonica }): TrechoTocar[] => {
    const encadeados = acordes(tonica, sequencia)
    const esquerda = encadeados.map(({ baixo }) => [baixo, 4] as const)
    return [
      { habilidade: `tocar.progressao-${id}.${tom}-blocos`, nome: `${nome} · acordes`, ...arranjo(encadeados.map(({ notas }) => [notas, 4]), esquerda) },
      { habilidade: `tocar.progressao-${id}.${tom}-arpejos`, nome: `${nome} · arpejos`, ...arranjo(
        encadeados.flatMap(({ notas: [a, b, c] }) => [[a, 1], [b, 1], [c, 1], [b, 1]] as const), esquerda,
      ) },
    ]
  })
  return { id: `progressao-${id}`, titulo, compositor: descricao, bpm: 66, trechos }
}

export const progressoesTocar: readonly MusicaTocar[] = [
  progressao('i-iv-v-i', 'I – IV – V – I', 'Repouso, afastamento, tensão e volta.', ['I', 'IV', 'V', 'I']),
  progressao('i-v-vi-iv', 'I – V – vi – IV', 'A sequência de muitas canções populares.', ['I', 'V', 'vi', 'IV']),
  progressao('ii-v-i', 'ii – V – I', 'A cadência mais comum no jazz e na bossa.', ['ii', 'V', 'I']),
]
