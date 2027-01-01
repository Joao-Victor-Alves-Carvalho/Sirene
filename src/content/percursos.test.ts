import { describe, expect, it } from 'vitest'
import { CASAS_DO_BRACO, cordasSoltas, notasDaForma } from '../lib/violao'
import { licoesFundamentos } from './fundamentos'
import { licoesDoPercurso, percursos, todasAsHabilidades, todasAsLicoes } from './percursos'
import { modalidadePratica } from './revisao'
import { validarConteudo } from './validar'

describe('Percursos', () => {
  it('são independentes, com lições e habilidades únicas', () => {
    expect(percursos.map(({ id }) => id)).toEqual(['teoria', 'teclado', 'violao'])
    expect(validarConteudo(todasAsHabilidades, todasAsLicoes)).toEqual([])
    for (const percurso of percursos) expect(validarConteudo(percurso.habilidades, licoesDoPercurso(percurso)), percurso.id).toEqual([])
  })

  it('mantêm Fundamentos como estava, para o progresso antigo continuar valendo', () => {
    expect(percursos[0].modulos[0].licoes).toBe(licoesFundamentos)
  })

  it('terminam em criação e treinam execução em todas as lições de instrumento', () => {
    for (const percurso of percursos) expect(licoesDoPercurso(percurso).at(-1)!.habilidade).toMatch(/^criacao\./)
    for (const percurso of percursos.slice(1)) for (const licao of licoesDoPercurso(percurso)) {
      expect(licao.praticas.some((pratica) => modalidadePratica(pratica) === 'executar'), licao.id).toBe(true)
    }
  })

  it('pedem no violão só notas que existem no braço e cabem no desenho mostrado', () => {
    for (const { praticas } of todasAsLicoes) for (const pratica of praticas) {
      if (pratica.tipo === 'notas' && pratica.instrumento === 'violao') {
        for (const nota of pratica.resposta) {
          expect(cordasSoltas.some((solta) => nota >= solta && nota <= solta + CASAS_DO_BRACO), pratica.id).toBe(true)
          if (pratica.diagrama) expect(notasDaForma(pratica.diagrama.casas), pratica.id).toContain(nota)
        }
      }
      if (pratica.tipo === 'ritmo') {
        if (pratica.movimentos) expect(pratica.movimentos, pratica.id).toHaveLength(pratica.pulso.length)
        // A mão desce no pulso e sobe no meio dele.
        pratica.movimentos?.forEach((movimento, i) => expect(movimento, pratica.id).toBe(pratica.pulso[i] % 1 === 0 ? 'baixo' : 'cima'))
      }
    }
  })
})
