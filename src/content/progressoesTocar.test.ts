import { describe, expect, it } from 'vitest'
import { reconhecerAcorde } from '../lib/entradaNotas'
import { encadear, progressoesTocar } from './progressoesTocar'
import { repertorioTocar } from './repertorioTocar'

describe('Repertório e progressões', () => {
  it('encadeia os acordes com o menor movimento da mão', () => {
    expect(encadear([60, 64, 67], 65, 'maior')).toEqual([60, 65, 69])
    expect(encadear([60, 65, 69], 67, 'maior')).toEqual([59, 62, 67])
    expect(encadear([60, 64, 67], 69, 'menor')).toEqual([60, 64, 69])
  })

  it('mantém o baixo na fundamental de cada acorde', () => {
    for (const { trechos } of progressoesTocar) {
      for (const { notas, nome } of trechos.filter(({ nome }) => nome.endsWith('acordes'))) {
        for (const pulso of new Set(notas.map((nota) => nota.pulso))) {
          const direita = notas.filter((nota) => nota.pulso === pulso && nota.mao === 'direita').map(({ nota }) => nota)
          const baixo = notas.find((nota) => nota.pulso === pulso && nota.mao === 'esquerda')!.nota
          expect(reconhecerAcorde(direita)?.fundamental, nome).toBe(baixo % 12)
        }
      }
    }
  })

  it('termina as duas mãos juntas e usa ids únicos em todo o catálogo', () => {
    const catalogo = [...repertorioTocar, ...progressoesTocar]
    const ids = catalogo.flatMap(({ trechos }) => trechos.map(({ habilidade }) => habilidade))
    expect(new Set(ids).size).toBe(ids.length)
    for (const { trechos } of repertorioTocar) {
      for (const { habilidade, notas } of trechos) {
        const fim = (mao: string) => Math.max(...notas.filter((n) => n.mao === mao).map((n) => n.pulso + n.duracao))
        expect(Math.abs(fim('direita') - fim('esquerda')), habilidade).toBeLessThanOrEqual(0.5)
      }
    }
  })
})
