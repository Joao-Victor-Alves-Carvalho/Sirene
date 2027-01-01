import { describe, expect, it } from 'vitest'
import { licoesDoPercurso, percursos } from '../content/percursos'
import { ferramentasPratica, lerFerramenta } from './ferramentasPratica'
import { acordesDaBase, basesImproviso, compassoDaBase, notasParaImprovisar, tonsDoModo } from './improviso'
import {
  gruposDeAcordes, gruposDeIntervalos, habilidadesLivres, niveisLeitura, perguntarAcorde, perguntarIntervalo, perguntarLeitura, perguntarMelodia,
} from './perguntasLivres'
import { frequenciaMidi } from './sintese'
import { prepararEscolha } from './variarEscolha'
import { CASAS_DO_BRACO, cordasSoltas, lerCorda } from './violao'

describe('Prática livre', () => {
  it('pergunta só intervalos e acordes do grupo, com a resposta entre as opções', () => {
    for (let semente = 0; semente < 200; semente += 1) {
      for (const { id, semitons } of gruposDeIntervalos) {
        const pratica = perguntarIntervalo(id, 'descendo', semente)
        if (pratica.tipo !== 'escolha') throw new Error(id)
        const { opcoes, resposta, exemplo } = prepararEscolha(pratica, semente)
        expect(opcoes).toContain(resposta)
        expect(opcoes).toHaveLength(semitons.length)
        const [primeira, segunda] = exemplo!.passos.map(({ notas }) => notas[0])
        expect(semitons).toContain(primeira - segunda)
      }
      for (const { id } of gruposDeAcordes) {
        const pratica = perguntarAcorde(id, semente)
        if (pratica.tipo !== 'escolha') throw new Error(id)
        const { opcoes, resposta } = prepararEscolha(pratica, semente)
        expect(opcoes).toContain(resposta)
      }
    }
  })

  it('cria melodias e leituras que cabem no instrumento', () => {
    for (let semente = 0; semente < 300; semente += 1) {
      for (const tamanho of [3, 5, 7]) {
        const pratica = perguntarMelodia(tamanho, 'violao', semente)
        if (pratica.tipo !== 'notas') throw new Error('notas')
        expect(pratica.resposta).toHaveLength(tamanho)
        for (const nota of pratica.resposta) {
          expect(nota).toBeGreaterThanOrEqual(60)
          expect(nota).toBeLessThanOrEqual(72)
        }
      }
      for (const { id, instrumento } of niveisLeitura) {
        const { notaNaPauta, resposta } = perguntarLeitura(id, semente)
        expect(notaNaPauta).toBe(resposta[0] + (instrumento === 'violao' ? 12 : 0))
        if (instrumento === 'violao') expect(cordasSoltas.some((solta) => resposta[0] >= solta && resposta[0] <= solta + CASAS_DO_BRACO)).toBe(true)
      }
    }
    expect(new Set(habilidadesLivres.map(({ id }) => id)).size).toBe(habilidadesLivres.length)
  })

  it('escreve a base do improviso no tom certo', () => {
    expect(acordesDaBase(0, 'maior-1').map(({ cifra }) => cifra)).toEqual(['C', 'G', 'Am', 'F'])
    expect(acordesDaBase(1, 'maior-1').map(({ cifra }) => cifra)).toEqual(['Db', 'Ab', 'Bbm', 'Gb'])
    expect(acordesDaBase(6, 'maior-2').map(({ cifra }) => cifra)).toEqual(['F#', 'B', 'C#', 'F#'])
    expect(acordesDaBase(9, 'menor-1').map(({ cifra }) => cifra)).toEqual(['Am', 'F', 'C', 'G'])
    expect(notasParaImprovisar(9, 'menor', 'penta').map(({ nome }) => nome)).toEqual(['lá', 'dó', 'ré', 'mi', 'sol'])
    expect(notasParaImprovisar(7, 'maior', 'completa').at(-1)!.nome).toBe('fá sustenido')
  })

  it('monta compassos inteiros, sem acidente dobrado e sem passar do volume', () => {
    for (const { id, modo } of basesImproviso) for (const { classe } of tonsDoModo(modo)) for (const acorde of acordesDaBase(classe, id)) {
      expect(acorde.cifra).not.toMatch(/##|bb/)
      for (const instrumento of ['teclado', 'violao'] as const) {
        const { sons, duracao } = compassoDaBase(acorde, 90, instrumento)
        expect(duracao).toBeCloseTo(4 * 60 / 90)
        for (const { inicio, duracao: som } of sons) expect(inicio + som).toBeLessThanOrEqual(duracao + 0.08)
        expect(sons.filter(({ inicio }) => inicio < 0.1).reduce((soma, { volume }) => soma + volume, 0)).toBeLessThan(0.25)
      }
    }
  })

  it('lê o endereço de cada ferramenta e reconhece todos os que as lições usam', () => {
    expect(lerFerramenta('metronomo-50-6x8')).toEqual({ id: 'metronomo', bpm: 50, compasso: '6/8' })
    expect(lerFerramenta('metronomo-999')).toEqual({ id: 'metronomo', bpm: 240 })
    expect(lerFerramenta('ouvido')).toEqual({ id: 'ouvido' })
    expect(lerFerramenta('outra')).toBeUndefined()
    const destinos = percursos.flatMap(licoesDoPercurso).flatMap(({ continuar = [], praticas }) =>
      [...continuar, ...praticas.flatMap((pratica) => pratica.tipo === 'roteiro' ? pratica.atalhos ?? [] : [])]).map(({ destino }) => destino)
    for (const destino of destinos.filter((item) => item.startsWith('#pratica/'))) expect(lerFerramenta(destino.split('/')[1]), destino).toBeDefined()
    expect(ferramentasPratica.length).toBe(8)
  })

  it('afina pela corda mais próxima ou pela escolhida', () => {
    expect(lerCorda(frequenciaMidi(45))).toEqual({ corda: 1, cents: expect.closeTo(0, 5) as number })
    expect(lerCorda(frequenciaMidi(64) * 2 ** (-20 / 1200))).toEqual({ corda: 5, cents: expect.closeTo(-20, 5) as number })
    expect(lerCorda(frequenciaMidi(45), 0)).toBeUndefined()
    expect(lerCorda(0)).toBeUndefined()
  })
})
