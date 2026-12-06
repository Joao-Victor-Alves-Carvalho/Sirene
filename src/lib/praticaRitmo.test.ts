import { describe, expect, it } from 'vitest'
import { ritmoConfere, toleranciaRitmo } from './praticaRitmo'

describe('Prática rítmica', () => {
  it('aceita variação humana nas batidas e mantém pausas e colcheias', () => {
    expect(toleranciaRitmo(60)).toBe(200)
    expect(toleranciaRitmo(160)).toBe(110)
    expect(ritmoConfere([120, 1990, 2620, 2950], [0, 2, 2.5, 3], 60)).toBe(true)
    expect(ritmoConfere([100, 1000, 2600, 3100], [0, 2, 2.5, 3], 60)).toBe(false)
    expect(ritmoConfere([0, 2000, 2500], [0, 2, 2.5, 3], 60)).toBe(false)
  })
})
