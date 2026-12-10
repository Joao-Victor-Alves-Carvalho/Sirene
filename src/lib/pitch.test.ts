import { describe, expect, it } from 'vitest'
import { detectarPitch, frequenciaParaMidi, medirAfinacao } from './pitch'

describe('Escuta monofônica', () => {
  it.each([80, 82.4, 130.81, 261.63, 440, 660, 998, 1000])('detecta o fundamental de %s Hz nas taxas de captura comuns', (frequencia) => {
    for (const taxa of [44_100, 48_000]) {
      const amostras = Float32Array.from({ length: 4096 }, (_, i) => Math.sin(2 * Math.PI * frequencia * i / taxa) * 0.2)
      expect(Math.abs((detectarPitch(amostras, taxa) ?? 0) - frequencia)).toBeLessThan(frequencia * 0.008)
    }
  })

  it('informa desvios positivos e negativos em relação ao Lá 4', () => {
    expect(medirAfinacao(440)).toEqual({ nota: 69, cents: 0, frequencia: 440 })
    expect(medirAfinacao(440 * 2 ** (25 / 1200))?.cents).toBeCloseTo(25)
    expect(medirAfinacao(440 * 2 ** (-25 / 1200))?.cents).toBeCloseTo(-25)
    expect(medirAfinacao(0)).toBeUndefined()
    expect(medirAfinacao(Infinity)).toBeUndefined()
  })

  it('ignora silêncio e ruído e identifica o Lá central', () => {
    let semente = 1
    const ruido = Float32Array.from({ length: 4096 }, () => {
      semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0
      return (semente / 2 ** 32 - 0.5) * 0.08
    })
    expect(detectarPitch(new Float32Array(4096), 48_000)).toBeUndefined()
    expect(detectarPitch(ruido, 48_000)).toBeUndefined()
    expect(frequenciaParaMidi(440)).toBe(69)
  })
})
