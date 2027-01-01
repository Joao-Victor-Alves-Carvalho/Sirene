import { formasDoAcorde, qualidadesAcorde, type QualidadeAcorde } from './acordes'
import { alturasNaturais, nomeDoGrau } from './entradaNotas'
import { somCorda, somNota, type CompassoDoLaco } from './sintese'
import { notasDaForma } from './violao'

export type ModoImproviso = 'maior' | 'menor'

interface GrauDaBase {
  /** Grau da escala, contado a partir de zero, para escrever a cifra com a letra certa. */
  grau: number
  semitons: number
  qualidade: QualidadeAcorde
  romano: string
}

const maior = {
  I: { grau: 0, semitons: 0, qualidade: 'maior', romano: 'I' }, ii: { grau: 1, semitons: 2, qualidade: 'menor', romano: 'ii' },
  IV: { grau: 3, semitons: 5, qualidade: 'maior', romano: 'IV' }, V: { grau: 4, semitons: 7, qualidade: 'maior', romano: 'V' },
  vi: { grau: 5, semitons: 9, qualidade: 'menor', romano: 'vi' },
} as const
const menor = {
  i: { grau: 0, semitons: 0, qualidade: 'menor', romano: 'i' }, III: { grau: 2, semitons: 3, qualidade: 'maior', romano: 'III' },
  iv: { grau: 3, semitons: 5, qualidade: 'menor', romano: 'iv' }, v: { grau: 4, semitons: 7, qualidade: 'menor', romano: 'v' },
  VI: { grau: 5, semitons: 8, qualidade: 'maior', romano: 'VI' }, VII: { grau: 6, semitons: 10, qualidade: 'maior', romano: 'VII' },
} as const

export const basesImproviso: readonly { id: string; modo: ModoImproviso; graus: readonly GrauDaBase[] }[] = [
  { id: 'maior-1', modo: 'maior', graus: [maior.I, maior.V, maior.vi, maior.IV] },
  { id: 'maior-2', modo: 'maior', graus: [maior.I, maior.IV, maior.V, maior.I] },
  { id: 'maior-3', modo: 'maior', graus: [maior.ii, maior.V, maior.I, maior.I] },
  { id: 'maior-4', modo: 'maior', graus: [maior.I, maior.I, maior.IV, maior.IV] },
  { id: 'menor-1', modo: 'menor', graus: [menor.i, menor.VI, menor.III, menor.VII] },
  { id: 'menor-2', modo: 'menor', graus: [menor.i, menor.iv, menor.v, menor.i] },
  { id: 'menor-3', modo: 'menor', graus: [menor.i, menor.VII, menor.VI, menor.VII] },
]

const letras = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
const nomesDosTons: Record<ModoImproviso, readonly string[]> = {
  maior: ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'],
  menor: ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'],
}

export const tonsDoModo = (modo: ModoImproviso) => nomesDosTons[modo].map((cifra, classe) => ({ classe, cifra: modo === 'menor' ? `${cifra}m` : cifra }))

const grauDoTom = (classe: number, modo: ModoImproviso) => letras.indexOf(nomesDosTons[modo][classe][0])

export function acordesDaBase(classe: number, baseId: string) {
  const base = basesImproviso.find(({ id }) => id === baseId) ?? basesImproviso[0]
  const primeiro = grauDoTom(classe, base.modo)
  return base.graus.map(({ grau, semitons, qualidade, romano }) => {
    const fundamental = (classe + semitons) % 12
    const letra = (primeiro + grau) % 7
    const alteracao = (fundamental - alturasNaturais[letra] + 18) % 12 - 6
    const acidente = alteracao > 0 ? '#'.repeat(alteracao) : 'b'.repeat(-alteracao)
    return { fundamental, qualidade, romano, cifra: letras[letra] + acidente + qualidadesAcorde[qualidade].sufixo }
  })
}

const escalas = {
  maior: { completa: [[0, 0], [1, 2], [2, 4], [3, 5], [4, 7], [5, 9], [6, 11]], penta: [[0, 0], [1, 2], [2, 4], [4, 7], [5, 9]] },
  menor: { completa: [[0, 0], [1, 2], [2, 3], [3, 5], [4, 7], [5, 8], [6, 10]], penta: [[0, 0], [2, 3], [3, 5], [4, 7], [6, 10]] },
} as const

/** A pentatônica combina com todos os acordes da base. A escala completa pede mais ouvido nas notas vizinhas. */
export function notasParaImprovisar(classe: number, modo: ModoImproviso, tipo: 'penta' | 'completa') {
  return escalas[modo][tipo].map(([grau, semitons]) => ({
    classe: (classe + semitons) % 12, nome: nomeDoGrau(grauDoTom(classe, modo) + grau, classe + semitons),
  }))
}

/** Um compasso de 4/4 com baixo e acorde no teclado, ou uma batida simples no violão. */
export function compassoDaBase({ fundamental, qualidade }: { fundamental: number; qualidade: QualidadeAcorde }, bpm: number, instrumento: 'teclado' | 'violao'): CompassoDoLaco {
  const pulso = 60 / bpm
  if (instrumento === 'violao') {
    const cordas = notasDaForma(formasDoAcorde(fundamental, qualidade)[0].casas)
    const batidas = [{ em: 0, cima: false }, { em: 1, cima: false }, { em: 1.5, cima: true }, { em: 2.5, cima: true }, { em: 3, cima: false }]
    return {
      duracao: 4 * pulso,
      sons: batidas.flatMap(({ em, cima }, i) => (cima ? cordas.slice(-3).reverse() : cordas).map((nota, corda) =>
        somCorda(nota, em * pulso + corda * 0.012, ((batidas[i + 1]?.em ?? 4) - em) * pulso, 0.032))),
    }
  }
  const raiz = 48 + fundamental
  const notas = qualidadesAcorde[qualidade].intervalos.map((intervalo) => raiz + intervalo > 62 ? raiz + intervalo - 12 : raiz + intervalo)
  return {
    duracao: 4 * pulso,
    sons: [
      somNota(36 + fundamental, 0, 1.8 * pulso, 0.07), somNota(36 + fundamental, 2 * pulso, 1.8 * pulso, 0.06),
      ...[0, 1, 2, 3].flatMap((batida) => notas.map((nota) => somNota(nota, batida * pulso, 0.8 * pulso, batida ? 0.025 : 0.032))),
    ],
  }
}
