import { describe, expect, it } from 'vitest'
import { alternarRepeticao, embaralharFila, inserirAseguir, organizarFila, vizinhasNaFila } from './filaReproducao'

describe('Fila do Acervo', () => {
  it('remove faixas excluídas, mantém a ordem escolhida e inclui novas importações', () => {
    expect(organizarFila(['a', 'b', 'c'], ['b', 'apagada', 'a', 'b'])).toEqual(['b', 'a', 'c'])
  })

  it('embaralha sem repetir faixas e preserva a faixa atual', () => {
    expect(embaralharFila(['a', 'b', 'c', 'd'], 'b', () => 0)).toEqual(['b', 'c', 'd', 'a'])
    expect(embaralharFila([], 'b')).toEqual([])
  })

  it('move a faixa escolhida para o próximo lugar', () => {
    expect(inserirAseguir(['a', 'b', 'c', 'd'], 'd', 'b')).toEqual(['a', 'b', 'd', 'c'])
    expect(inserirAseguir(['a', 'b'], 'b')).toEqual(['b', 'a'])
    expect(inserirAseguir(['a', 'b'], 'b', 'b')).toEqual(['a', 'b'])
  })

  it('mantém a navegação manual separada de repetir a faixa e repete a fila nos extremos', () => {
    const fila = ['a', 'b']
    expect(vizinhasNaFila(fila, 'b', 'desligada').proxima).toBeUndefined()
    expect(vizinhasNaFila(fila, 'a', 'faixa').proxima).toBe('b')
    expect(vizinhasNaFila(fila, 'b', 'fila').proxima).toBe('a')
    expect(vizinhasNaFila(fila, 'a', 'fila').anterior).toBe('b')
    expect(vizinhasNaFila(fila, undefined, 'fila').proxima).toBe('a')
    expect(alternarRepeticao(alternarRepeticao(alternarRepeticao('desligada')))).toBe('desligada')
  })
})
