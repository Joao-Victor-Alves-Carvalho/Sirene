import { describe, expect, it } from 'vitest'
import type { EventoNota } from './entradaNotas'
import { avancarTocar, ataquesDaMao, posicaoNaCascata, responderTocar, teclasDoTrecho, type NotaTocar } from './tocar'

const notas: NotaTocar[] = [
  { nota: 60, pulso: 0, duracao: 1, mao: 'esquerda' },
  { nota: 64, pulso: 0, duracao: 1, mao: 'direita' },
  { nota: 67, pulso: 1, duracao: 1, mao: 'direita' },
]
const inicial = { pulso: -2, indice: 0, comAjuda: false }
const ataque = (nota: number, instante: number): EventoNota => ({ tipo: 'pressionar', nota, instante, velocidade: 80, fonte: 'midi', origem: 'teste' })

describe('Prática compartilhada entre Pauta e Cascata', () => {
  const ataques = ataquesDaMao(notas, 'juntas')

  it('para na linha de chegada e avança só com o acorde pressionado', () => {
    const parado = avancarTocar(inicial, ataques, 2, 'espera', 0.2)
    expect(parado.pulso).toBe(0)
    const grave = ataque(60, 100)
    const aguda = ataque(64, 230)
    expect(responderTocar(parado, ataques, 'espera', 0.2, grave, [grave]).retorno).toBe('aguarde')
    expect(responderTocar(parado, ataques, 'espera', 0.2, aguda, [aguda]).retorno).toBe('aguarde')
    expect(responderTocar(parado, ataques, 'espera', 0.2, aguda, [ataque(60, 10), aguda]).retorno).toBe('aguarde')
    const certo = responderTocar(parado, ataques, 'espera', 0.2, aguda, [grave, aguda])
    expect(certo).toEqual({ estado: { pulso: 0, indice: 1, comAjuda: false }, retorno: 'acerto' })
  })

  it('mantém a posição após um erro e ajusta apenas o agendamento quando há notas perdidas', () => {
    const parado = avancarTocar(inicial, ataques, 3, 'espera', 0.2)
    const outra = ataque(63, 400)
    const ajuste = responderTocar(parado, ataques, 'espera', 0.2, outra, [outra])
    expect(ajuste).toEqual({ estado: { pulso: 0, indice: 0, comAjuda: true }, retorno: 'ajuste' })
    expect(avancarTocar(inicial, ataques, 1.3, 'tempo', 0.25)).toEqual({ pulso: 1.3, indice: 2, comAjuda: true })
    expect(avancarTocar(inicial, ataques, 0.21, 'tempo', 0.25).indice).toBe(0)
    expect(ataquesDaMao(notas, 'direita')[0].notas.map(({ nota }) => nota)).toEqual([64])
  })

  it('alinha a cascata ao teclado e inclui apenas a extensão necessária', () => {
    expect(posicaoNaCascata(6, 2, 200, 4)).toBe(0)
    expect(posicaoNaCascata(6, 6, 200, 4)).toBe(200)
    const { teclas, largura } = teclasDoTrecho([61, 64])
    expect(teclas.map(({ nota, preta }) => [nota, preta])).toEqual([[61, true], [62, false], [63, true], [64, false]])
    expect(teclas[0].x).toBe(0)
    expect(teclas.at(-1)!.x + teclas.at(-1)!.largura).toBe(largura)
  })
})
