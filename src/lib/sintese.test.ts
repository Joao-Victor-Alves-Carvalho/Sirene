import { describe, expect, it } from 'vitest'
import { frequenciaMidi, sonsAcorde, sonsIntervalo, sonsMetronomo } from './sintese'

describe('Sons gerados', () => {
  it('usa Lá 440 como referência e dobra a frequência em uma oitava', () => {
    expect(frequenciaMidi(69)).toBe(440)
    expect(frequenciaMidi(81)).toBe(880)
  })

  it('toca o intervalo em sequência e as vozes do acorde juntas', () => {
    const intervalo = sonsIntervalo(60, 3)
    expect(intervalo[1].inicio).toBeGreaterThan(intervalo[0].duracao)
    expect(intervalo[1].frequencia).toBe(frequenciaMidi(63))
    const acorde = sonsAcorde(60, [4, 7])
    expect(acorde.map((som) => som.inicio)).toEqual([0, 0, 0])
    expect(acorde.map((som) => som.frequencia)).toEqual([60, 64, 67].map(frequenciaMidi))
  })

  it('espaça os pulsos no tempo e acentua o primeiro do compasso', () => {
    const pulsos = sonsMetronomo(120, 5, 3)
    expect(pulsos.map((som) => som.inicio)).toEqual([0, 0.5, 1, 1.5, 2])
    expect(pulsos.map((som) => som.frequencia)).toEqual([1320, 880, 880, 1320, 880])
    expect(sonsMetronomo(0, 5)).toEqual([])
  })
})
