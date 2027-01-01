import { nomeDoGrau } from './entradaNotas'
import type { CasasPorCorda, FormaViolao } from './violao'

export const qualidadesAcorde = {
  maior: { nome: 'Maior', sufixo: '', intervalos: [0, 4, 7], graus: [0, 2, 4] },
  menor: { nome: 'Menor', sufixo: 'm', intervalos: [0, 3, 7], graus: [0, 2, 4] },
  sete: { nome: 'Com sétima', sufixo: '7', intervalos: [0, 4, 7, 10], graus: [0, 2, 4, 6] },
  seteMaior: { nome: 'Com sétima maior', sufixo: '7M', intervalos: [0, 4, 7, 11], graus: [0, 2, 4, 6] },
  menorSete: { nome: 'Menor com sétima', sufixo: 'm7', intervalos: [0, 3, 7, 10], graus: [0, 2, 4, 6] },
  sus2: { nome: 'Segunda suspensa', sufixo: 'sus2', intervalos: [0, 2, 7], graus: [0, 1, 4] },
  sus4: { nome: 'Quarta suspensa', sufixo: 'sus4', intervalos: [0, 5, 7], graus: [0, 3, 4] },
  diminuto: { nome: 'Diminuto', sufixo: 'dim', intervalos: [0, 3, 6], graus: [0, 2, 4] },
  aumentado: { nome: 'Aumentado', sufixo: 'aum', intervalos: [0, 4, 8], graus: [0, 2, 4] },
} as const

export type QualidadeAcorde = keyof typeof qualidadesAcorde

/** A grafia mais comum de cada fundamental em cifras. `grau` é a letra, contada a partir de dó. */
export const fundamentais = [
  { classe: 0, cifra: 'C', grau: 0 }, { classe: 1, cifra: 'Db', grau: 1 }, { classe: 2, cifra: 'D', grau: 1 },
  { classe: 3, cifra: 'Eb', grau: 2 }, { classe: 4, cifra: 'E', grau: 2 }, { classe: 5, cifra: 'F', grau: 3 },
  { classe: 6, cifra: 'F#', grau: 3 }, { classe: 7, cifra: 'G', grau: 4 }, { classe: 8, cifra: 'Ab', grau: 5 },
  { classe: 9, cifra: 'A', grau: 5 }, { classe: 10, cifra: 'Bb', grau: 6 }, { classe: 11, cifra: 'B', grau: 6 },
] as const

export function cifraDoAcorde(classe: number, qualidade: QualidadeAcorde): string {
  return fundamentais[classe].cifra + qualidadesAcorde[qualidade].sufixo
}

export function notasDoAcorde(fundamental: number, qualidade: QualidadeAcorde): number[] {
  return qualidadesAcorde[qualidade].intervalos.map((intervalo) => fundamental + intervalo)
}

/** Nomes escritos a partir da fundamental, para a terça de mi bemol menor aparecer como sol bemol. */
export function nomesDoAcorde(classe: number, qualidade: QualidadeAcorde): string[] {
  const { intervalos, graus } = qualidadesAcorde[qualidade]
  return intervalos.map((intervalo, i) => nomeDoGrau(fundamentais[classe].grau + graus[i], classe + intervalo))
}

const X = null
const forma = (casas: CasasPorCorda, dedos: readonly (number | null)[]): FormaViolao => ({ casas, dedos })

/** Posições com cordas soltas, pela cifra. */
const abertas: Record<string, FormaViolao> = {
  C: forma([X, 3, 2, 0, 1, 0], [X, 3, 2, X, 1, X]),
  D: forma([X, X, 0, 2, 3, 2], [X, X, X, 1, 3, 2]),
  E: forma([0, 2, 2, 1, 0, 0], [X, 2, 3, 1, X, X]),
  G: forma([3, 2, 0, 0, 0, 3], [2, 1, X, X, X, 3]),
  A: forma([X, 0, 2, 2, 2, 0], [X, X, 1, 2, 3, X]),
  Am: forma([X, 0, 2, 2, 1, 0], [X, X, 2, 3, 1, X]),
  Dm: forma([X, X, 0, 2, 3, 1], [X, X, X, 2, 3, 1]),
  Em: forma([0, 2, 2, 0, 0, 0], [X, 2, 3, X, X, X]),
  A7: forma([X, 0, 2, 0, 2, 0], [X, X, 2, X, 3, X]),
  B7: forma([X, 2, 1, 2, 0, 2], [X, 2, 1, 3, X, 4]),
  C7: forma([X, 3, 2, 3, 1, 0], [X, 3, 2, 4, 1, X]),
  D7: forma([X, X, 0, 2, 1, 2], [X, X, X, 2, 1, 3]),
  E7: forma([0, 2, 0, 1, 0, 0], [X, 2, X, 1, X, X]),
  G7: forma([3, 2, 0, 0, 0, 1], [3, 2, X, X, X, 1]),
  Am7: forma([X, 0, 2, 0, 1, 0], [X, X, 2, X, 1, X]),
  Dm7: forma([X, X, 0, 2, 1, 1], [X, X, X, 2, 1, 1]),
  Em7: forma([0, 2, 0, 0, 0, 0], [X, 2, X, X, X, X]),
  A7M: forma([X, 0, 2, 1, 2, 0], [X, X, 2, 1, 3, X]),
  C7M: forma([X, 3, 2, 0, 0, 0], [X, 3, 2, X, X, X]),
  D7M: forma([X, X, 0, 2, 2, 2], [X, X, X, 1, 2, 3]),
  F7M: forma([X, X, 3, 2, 1, 0], [X, X, 3, 2, 1, X]),
  G7M: forma([3, 2, 0, 0, 0, 2], [2, 1, X, X, X, 3]),
  Adim: forma([X, 0, 1, 2, 1, X], [X, X, 1, 3, 2, X]),
  Aaum: forma([X, 0, 3, 2, 2, X], [X, X, 3, 1, 2, X]),
  Asus2: forma([X, 0, 2, 2, 0, 0], [X, X, 1, 2, X, X]),
  Dsus2: forma([X, X, 0, 2, 3, 0], [X, X, X, 1, 3, X]),
  Asus4: forma([X, 0, 2, 2, 3, 0], [X, X, 1, 2, 3, X]),
  Dsus4: forma([X, X, 0, 2, 3, 3], [X, X, X, 1, 2, 3]),
  Esus4: forma([0, 2, 2, 2, 0, 0], [X, 1, 2, 3, X, X]),
}

/** Formas que andam pelo braço. A casa 0 é a da pestana, e a fundamental está na corda indicada. */
const moveis: Record<QualidadeAcorde, readonly { corda: 0 | 1; casas: CasasPorCorda; dedos: readonly (number | null)[] }[]> = {
  maior: [
    { corda: 0, casas: [0, 2, 2, 1, 0, 0], dedos: [1, 3, 4, 2, 1, 1] },
    { corda: 1, casas: [X, 0, 2, 2, 2, 0], dedos: [X, 1, 2, 3, 4, 1] },
  ],
  menor: [
    { corda: 0, casas: [0, 2, 2, 0, 0, 0], dedos: [1, 3, 4, 1, 1, 1] },
    { corda: 1, casas: [X, 0, 2, 2, 1, 0], dedos: [X, 1, 3, 4, 2, 1] },
  ],
  sete: [
    { corda: 0, casas: [0, 2, 0, 1, 0, 0], dedos: [1, 3, 1, 2, 1, 1] },
    { corda: 1, casas: [X, 0, 2, 0, 2, 0], dedos: [X, 1, 3, 1, 4, 1] },
  ],
  seteMaior: [
    { corda: 0, casas: [0, X, 1, 1, 0, X], dedos: [1, X, 3, 4, 2, X] },
    { corda: 1, casas: [X, 0, 2, 1, 2, 0], dedos: [X, 1, 3, 2, 4, 1] },
  ],
  menorSete: [
    { corda: 0, casas: [0, 2, 0, 0, 0, 0], dedos: [1, 3, 1, 1, 1, 1] },
    { corda: 1, casas: [X, 0, 2, 0, 1, 0], dedos: [X, 1, 3, 1, 2, 1] },
  ],
  sus2: [{ corda: 1, casas: [X, 0, 2, 2, 0, 0], dedos: [X, 1, 3, 4, 1, 1] }],
  sus4: [
    { corda: 0, casas: [0, 2, 2, 2, 0, 0], dedos: [1, 2, 3, 4, 1, 1] },
    { corda: 1, casas: [X, 0, 2, 2, 3, 0], dedos: [X, 1, 2, 3, 4, 1] },
  ],
  diminuto: [{ corda: 1, casas: [X, 0, 1, 2, 1, X], dedos: [X, 1, 2, 4, 3, X] }],
  aumentado: [{ corda: 1, casas: [X, 0, 3, 2, 2, X], dedos: [X, 1, 4, 2, 3, X] }],
}

/** Da posição aberta, quando existe, para as que andam pelo braço, da mais próxima à mais distante da cabeça. */
export function formasDoAcorde(classe: number, qualidade: QualidadeAcorde): FormaViolao[] {
  const aberta = abertas[cifraDoAcorde(classe, qualidade)]
  const pelaCorda = moveis[qualidade].map(({ corda, casas, dedos }) => {
    const pestana = (classe - (corda === 0 ? 4 : 9) + 12) % 12 || 12
    return { pestana, forma: forma(casas.map((casa) => casa === null ? null : casa + pestana), dedos) }
  }).filter(({ pestana }) => pestana <= 11).sort((a, b) => a.pestana - b.pestana).map(({ forma }) => forma)
  return aberta ? [aberta, ...pelaCorda] : pelaCorda
}

export const formaPelaCifra = (cifra: string): FormaViolao => {
  const fundamental = [...fundamentais].sort((a, b) => b.cifra.length - a.cifra.length).find((item) => cifra.startsWith(item.cifra))
  const qualidade = (Object.keys(qualidadesAcorde) as QualidadeAcorde[])
    .find((id) => fundamental && fundamental.cifra + qualidadesAcorde[id].sufixo === cifra)
  if (!fundamental || !qualidade) throw new Error(`Cifra sem posição cadastrada: ${cifra}`)
  return formasDoAcorde(fundamental.classe, qualidade)[0]
}
