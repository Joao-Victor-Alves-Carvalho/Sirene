import { describe, expect, it } from 'vitest'
import { andamentoNoCompasso, andamentoPorToques, compassoDoMetronomo, compassos, limitarAndamento } from './metronomo'

describe('Metrônomo', () => {
  const quatro = compassos.find(({ id }) => id === '4/4')!.batidas

  it('distribui batidas e partes do tempo no compasso', () => {
    const { cliques, duracao } = compassoDoMetronomo({ bpm: 60, batidas: quatro, subdivisao: 2 }, 0)
    expect(duracao).toBe(4)
    expect(cliques.map(({ tempo }) => tempo)).toEqual([0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5])
    expect(cliques.map(({ tipo }) => tipo)).toEqual(['forte', 'parte', 'normal', 'parte', 'normal', 'parte', 'normal', 'parte'])
  })

  it('conta 6/8 em duas batidas de três partes', () => {
    const { batidas, subdivisao } = compassos.find(({ id }) => id === '6/8')!
    const { cliques, duracao } = compassoDoMetronomo({ bpm: 60, batidas, subdivisao }, 0)
    expect(cliques).toHaveLength(6)
    expect(duracao).toBe(2)
  })

  it('cala a batida escolhida e mantém as partes', () => {
    const { cliques } = compassoDoMetronomo({ bpm: 60, batidas: ['forte', 'muda'], subdivisao: 2 }, 0)
    expect(cliques.map(({ tempo }) => tempo)).toEqual([0, 0.5, 1.5])
  })

  it('alterna compassos com som e em silêncio sem mudar a duração', () => {
    const config = { bpm: 90, batidas: quatro, subdivisao: 1 as const, silencio: { toca: 2, cala: 1 } }
    const seis = [0, 1, 2, 3, 4, 5].map((i) => compassoDoMetronomo(config, i))
    expect(seis.map(({ calado }) => calado)).toEqual([false, false, true, false, false, true])
    expect(new Set(seis.map(({ duracao }) => duracao)).size).toBe(1)
  })

  it('acelera por degraus e para no limite escolhido', () => {
    const config = { bpm: 60, batidas: quatro, subdivisao: 1 as const, aceleracao: { passo: 4, compassos: 2, ate: 70 } }
    expect([0, 1, 2, 4, 6, 20].map((i) => andamentoNoCompasso(config, i))).toEqual([60, 60, 64, 68, 70, 70])
    expect(andamentoNoCompasso({ ...config, bpm: 90 }, 9)).toBe(90)
  })

  it('tira o andamento dos toques, tolera um toque torto e recomeça após uma pausa', () => {
    expect(andamentoPorToques([0, 500])).toBeUndefined()
    expect(andamentoPorToques([0, 500, 1000, 1500])).toBe(120)
    expect(andamentoPorToques([0, 500, 1080, 1500, 2000, 2500])).toBe(120)
    expect(andamentoPorToques([0, 300, 600, 9000, 10_000, 11_000])).toBe(60)
    expect(limitarAndamento(999)).toBe(240)
    expect(limitarAndamento(Number.NaN)).toBe(72)
  })
})
