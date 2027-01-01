import { describe, expect, it } from 'vitest'
import { gerarCoordenacao, gerarRitmo, niveisCoordenacao, niveisRitmo } from './gerarRitmo'
import { analisarRitmo, descreverRitmo } from './praticaRitmo'

describe('Ritmos gerados', () => {
  it('cabem no compasso, começam no primeiro tempo e trazem o elemento do nível', () => {
    for (const { id, partes } of niveisRitmo) for (let semente = 0; semente < 300; semente += 1) {
      const ataques = gerarRitmo(id, semente)
      expect(ataques[0], `${id} ${semente}`).toBe(0)
      expect(ataques.length, `${id} ${semente}`).toBeGreaterThanOrEqual(3)
      expect(ataques.at(-1)).toBeLessThan(4)
      for (let i = 1; i < ataques.length; i += 1) expect(ataques[i]).toBeGreaterThan(ataques[i - 1])
      const partidos = ataques.filter((ataque) => ataque % 1 !== 0)
      if (id === 'pulso') expect(ataques.length).toBeLessThan(4)
      else expect(partidos.length, `${id} ${semente}`).toBeGreaterThan(0)
      if (id === 'semicolcheias') expect(partidos.some((ataque) => ataque % 0.5 !== 0)).toBe(true)
      if (id === 'contratempo') expect(partidos.some((ataque) => !ataques.includes(Math.floor(ataque)))).toBe(true)
      for (const ataque of partidos) expect(Number.isInteger(Math.round(ataque * partes * 1e6) / 1e6)).toBe(true)
    }
  })

  it('variam entre tentativas', () => {
    for (const { id } of niveisRitmo) expect(new Set(Array.from({ length: 40 }, (_, i) => gerarRitmo(id, i).join())).size).toBeGreaterThan(2)
    for (const { id } of niveisCoordenacao) expect(new Set(Array.from({ length: 40 }, (_, i) => JSON.stringify(gerarCoordenacao(id, i)))).size).toBeGreaterThan(1)
  })
})

describe('Retorno de ritmo', () => {
  const pulsos = [0, 1, 2, 3]
  it('separa toque que faltou, que sobrou e tendência no tempo', () => {
    expect(analisarRitmo([0, 1000, 2000, 3000], pulsos, 60)).toMatchObject({ confere: true, faltaram: 0, sobraram: 0, desvio: 0 })
    expect(analisarRitmo([0, 2000, 3000], pulsos, 60)).toMatchObject({ confere: false, faltaram: 1, sobraram: 0 })
    expect(analisarRitmo([0, 480, 1000, 2000, 3000], pulsos, 60)).toMatchObject({ confere: false, faltaram: 0, sobraram: 1 })
    const atrasado = analisarRitmo([120, 1120, 2120, 3120], pulsos, 60)
    expect(atrasado.desvio).toBe(120)
    expect(descreverRitmo(atrasado)).toMatch(/depois do pulso\..*Bluetooth/)
    expect(descreverRitmo(analisarRitmo([-90, 910, 1910, 2910], pulsos, 60))).toBe('Os toques vieram um pouco antes do pulso.')
    expect(descreverRitmo(analisarRitmo([], pulsos, 60))).toBe('Faltaram 4 toques.')
  })
})
