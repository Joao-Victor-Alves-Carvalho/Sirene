import { describe, expect, it } from 'vitest'
import { avaliarSustentacao, estimarExtremoConfortavel, notasDeAquecimento, notasDeReferencia } from './exerciciosVoz'
import { mergeProgress, normalizeProgress } from './progresso'
import { frequenciaMidi } from './sintese'

function tom(nota: number, desvio = 0) {
  return frequenciaMidi(nota) * 2 ** (desvio / 1200)
}

describe('Prática vocal com captura monofônica', () => {
  it('distingue estabilidade, oscilação, nota afastada e pouco som', () => {
    const estavel = Array.from({ length: 60 }, (_, i) => tom(60, i % 8 - 4))
    const oscilante = Array.from({ length: 60 }, (_, i) => tom(60, i % 2 ? 25 : -25))
    expect(avaliarSustentacao(estavel, 60)).toBe('firme')
    expect(avaliarSustentacao(oscilante, 60)).toBe('ajustando')
    expect(avaliarSustentacao(estavel, 63)).toBe('ajustando')
    expect(avaliarSustentacao(Array.from({ length: 60 }), 60)).toBe('pouco-som')
  })

  it('mede uma nota confortável pela maioria das observações', () => {
    const consistente = Array.from({ length: 15 }, (_, i) => tom(55, i % 4))
    expect(estimarExtremoConfortavel([undefined, tom(73), ...consistente])).toBe(55)
    expect(estimarExtremoConfortavel([tom(55), undefined, undefined])).toBeUndefined()
    expect(estimarExtremoConfortavel(Array.from({ length: 24 }, (_, i) => tom(i % 2 ? 55 : 75)))).toBeUndefined()
  })

  it('normaliza a extensão nos backups e mantém as referências dentro da faixa', () => {
    const extensaoVocal = { grave: 54, aguda: 65 }
    expect(notasDeReferencia(extensaoVocal)).toEqual([57, 59, 61])
    expect(notasDeReferencia({ grave: 58, aguda: 58 })).toEqual([58])
    expect(normalizeProgress({ extensaoVocal: { grave: 72, aguda: 60 } }).extensaoVocal).toBeUndefined()
    expect(mergeProgress(normalizeProgress(null), { extensaoVocal }).extensaoVocal).toEqual(extensaoVocal)
    expect(mergeProgress({ extensaoVocal }, { extensaoVocal: { grave: 48, aguda: 60 } }).extensaoVocal).toEqual(extensaoVocal)
  })
})

it('gera cinco notas naturais e adapta os guias aos limites da voz', () => {
  expect(notasDeAquecimento('escala', { grave: 60, aguda: 67 })).toEqual([60, 62, 64, 65, 67, 65, 64, 62, 60])
  expect(notasDeAquecimento('escala', { grave: 60, aguda: 62 })).toEqual([60, 62, 60])
  for (const exercicio of ['sirene', 'labios', 'escala'] as const) {
    expect(notasDeAquecimento(exercicio, { grave: 55, aguda: 58 }).every((nota) => nota >= 55 && nota <= 58)).toBe(true)
  }
})
