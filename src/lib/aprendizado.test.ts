import { describe, expect, it } from 'vitest'
import { resumirHabilidade, unirTentativas, type Tentativa } from './aprendizado'

const DIA = 24 * 60 * 60 * 1000
function tentativa(numero: number, extra: Partial<Tentativa> = {}): Tentativa {
  return {
    id: `00000000-0000-4000-8000-${String(numero).padStart(12, '0')}`,
    aparelhoId: '10000000-0000-4000-8000-000000000001',
    habilidade: 'ouvido.intervalo.3m',
    em: numero * DIA,
    resultado: 'acerto',
    fonte: 'tela',
    modalidade: 'reconhecer',
    ...extra,
  }
}

describe('Domínio e revisão', () => {
  it('progride em revisões espaçadas e empilha as caixas independentemente da ordem de entrada', () => {
    const lidas = [tentativa(13), tentativa(1), tentativa(6), tentativa(2), tentativa(5), tentativa(27)]
    const resumo = resumirHabilidade(lidas, 'ouvido.intervalo.3m')
    expect(resumo).toEqual({ dominio: 1, proximaRevisao: 57 * DIA, tentativas: 6 })
    expect(resumirHabilidade([], 'ouvido.intervalo.3m')).toEqual({ dominio: 0, proximaRevisao: null, tentativas: 0 })
  })

  it('traz uma tentativa com ajuda para perto, sem reduzir o domínio', () => {
    const inicio = tentativa(1)
    const assistida = tentativa(2, { em: inicio.em + 5000, resultado: 'com-ajuda' })
    expect(resumirHabilidade([inicio, assistida], inicio.habilidade)).toEqual({
      dominio: 0.2, proximaRevisao: assistida.em + 600_000, tentativas: 2,
    })
  })

  it('distingue reconhecimento na tela e execução no instrumento', () => {
    const reconhecer = tentativa(1)
    const executar = tentativa(2, { modalidade: 'executar', fonte: 'midi' })
    expect(resumirHabilidade([reconhecer, executar], executar.habilidade, 'executar').tentativas).toBe(1)
    expect(resumirHabilidade([reconhecer, executar], executar.habilidade, 'reconhecer').proximaRevisao).toBe(2 * DIA)
  })

  it('preserva a visualização e separa prática por Cascata e leitura na pauta', () => {
    const cascata = tentativa(1, { visualizacao: 'cascata', mao: 'direita', modoTocar: 'espera', modalidade: 'executar' })
    const pauta = tentativa(2, { visualizacao: 'pauta', mao: 'direita', modoTocar: 'tempo', modalidade: 'executar' })
    expect(unirTentativas([cascata], [pauta, cascata])).toEqual([cascata, pauta])
    expect(resumirHabilidade([cascata, pauta], pauta.habilidade, 'executar', 'pauta').tentativas).toBe(1)
  })

  it('une UUIDs sem duplicar e resolve conflitos sem depender da ordem', () => {
    const a = tentativa(1)
    const b = tentativa(2, { fonte: 'midi' })
    const conflito = { ...b, em: 500 }
    expect(unirTentativas([a], [a, b])).toEqual([a, b])
    expect(unirTentativas([b], [conflito])).toEqual(unirTentativas([conflito], [b]))
    expect(unirTentativas([a, { ...a, id: 'invalido' }])).toEqual([a])
  })
})
