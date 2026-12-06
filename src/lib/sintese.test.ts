import { describe, expect, it } from 'vitest'
import { frequenciaMidi, sonsAcorde, sonsIntervalo, sonsMetronomo } from './sintese'
import { parciaisPiano } from './timbrePiano'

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

  it('preserva a afinação e deixa os harmônicos e as notas agudas decaírem mais cedo', () => {
    const parciais = parciaisPiano(440, 44_100)
    expect(parciais[0].frequencia).toBe(440)
    expect(parciais[2].frequencia).toBeGreaterThan(880)
    expect(parciais[2].frequencia).toBeLessThan(881)
    expect(parciais.at(-1)!.decaimento).toBeLessThan(parciais[0].decaimento)
    expect(parciaisPiano(12_500, 44_100)).toHaveLength(2)
    expect(parciaisPiano(880, 44_100)[0].decaimento).toBeLessThan(parciais[0].decaimento)
  })

  it('espaça os pulsos no tempo e acentua o primeiro do compasso', () => {
    const pulsos = sonsMetronomo(120, 5, 3)
    expect(pulsos.map((som) => som.inicio)).toEqual([0, 0.5, 1, 1.5, 2])
    expect(pulsos.map((som) => som.frequencia)).toEqual([1320, 880, 880, 1320, 880])
    expect(sonsMetronomo(0, 5)).toEqual([])
  })
})
