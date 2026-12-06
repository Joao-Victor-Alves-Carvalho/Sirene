import { describe, expect, it } from 'vitest'
import { destinoDoLoop, marcarFimLoop, VELOCIDADES } from './loop'

describe('Loop A–B', () => {
  it('só aceita um fim após A, com pelo menos meio segundo e dentro da faixa', () => {
    const trecho = { inicio: 1 }
    expect(marcarFimLoop(trecho, 1.49, 5)).toBeUndefined()
    expect(marcarFimLoop(trecho, 0.5, 5)).toBeUndefined()
    expect(marcarFimLoop(trecho, 5.01, 5)).toBeUndefined()
    expect(marcarFimLoop(trecho, Number.NaN, 5)).toBeUndefined()
    expect(marcarFimLoop(trecho, 1.5, 5)).toEqual({ inicio: 1, fim: 1.5 })
    expect(marcarFimLoop(trecho, 5, 5)).toEqual({ inicio: 1, fim: 5 })
  })

  it('volta para A nos limites do loop e ignora pontos incompletos', () => {
    const trecho = { inicio: 0, fim: 3 }
    expect(destinoDoLoop(trecho, 0)).toBeUndefined()
    expect(destinoDoLoop(trecho, 2.99)).toBeUndefined()
    expect(destinoDoLoop(trecho, 3)).toBe(0)
    expect(destinoDoLoop({ inicio: 1, fim: 3 }, 0)).toBe(1)
    expect(destinoDoLoop({ inicio: 2 }, 3)).toBeUndefined()
    expect(destinoDoLoop(undefined, 9)).toBeUndefined()
  })

  it('oferece de 0,5× até 1,25×, inclusive 0,75× e velocidade normal', () => {
    expect(VELOCIDADES[0]).toBe(0.5)
    expect(VELOCIDADES.at(-1)).toBe(1.25)
    expect(VELOCIDADES).toContain(0.75)
    expect(VELOCIDADES).toContain(1)
  })
})
