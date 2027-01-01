import { describe, expect, it } from 'vitest'
import { cifraDoAcorde, formaPelaCifra, formasDoAcorde, fundamentais, nomesDoAcorde, notasDoAcorde, qualidadesAcorde, type QualidadeAcorde } from './acordes'
import { notasDaForma } from './violao'

const qualidades = Object.keys(qualidadesAcorde) as QualidadeAcorde[]

describe('Acordes', () => {
  it('desenha no violão só notas do acorde, com a fundamental no baixo', () => {
    for (const { classe } of fundamentais) for (const qualidade of qualidades) {
      const cifra = cifraDoAcorde(classe, qualidade)
      const classes = notasDoAcorde(classe, qualidade).map((nota) => nota % 12)
      const formas = formasDoAcorde(classe, qualidade)
      expect(formas.length, cifra).toBeGreaterThan(0)
      for (const { casas, dedos } of formas) {
        const notas = notasDaForma(casas)
        const soando = new Set(notas.map((nota) => nota % 12))
        for (const nota of soando) expect(classes, `${cifra} ${casas}`).toContain(nota)
        // A quinta justa pode faltar numa posição de quatro sons. Fundamental, terça e sétima definem o acorde.
        const essenciais = classes.length === 4 ? classes.filter((_, i) => i !== 2) : classes
        for (const nota of essenciais) expect([...soando], `${cifra} ${casas}`).toContain(nota)
        expect(notas[0] % 12, `${cifra} ${casas}`).toBe(classe)
        const presas = casas.filter((casa): casa is number => casa !== null && casa > 0)
        expect(Math.max(...presas) - Math.min(...presas), `${cifra} ${casas}`).toBeLessThanOrEqual(3)
        expect(dedos).toHaveLength(6)
        dedos!.forEach((dedo, corda) => expect(dedo !== null, `${cifra} corda ${corda}`).toBe((casas[corda] ?? 0) > 0))
      }
    }
  })

  it('escreve as notas pela função no acorde', () => {
    expect(nomesDoAcorde(0, 'menor')).toEqual(['dó', 'mi bemol', 'sol'])
    expect(nomesDoAcorde(3, 'menor')).toEqual(['mi bemol', 'sol bemol', 'si bemol'])
    expect(nomesDoAcorde(4, 'aumentado')).toEqual(['mi', 'sol sustenido', 'si sustenido'])
    expect(nomesDoAcorde(3, 'diminuto')).toEqual(['mi bemol', 'sol bemol', 'si dobrado bemol'])
    expect(nomesDoAcorde(7, 'sete')).toEqual(['sol', 'si', 'ré', 'fá'])
  })

  it('encontra a posição pela cifra', () => {
    expect(formaPelaCifra('Em').casas).toEqual([0, 2, 2, 0, 0, 0])
    expect(formaPelaCifra('F').casas).toEqual([1, 3, 3, 2, 1, 1])
    expect(formaPelaCifra('Bm').casas).toEqual([null, 2, 4, 4, 3, 2])
    expect(() => formaPelaCifra('H')).toThrow()
  })
})
