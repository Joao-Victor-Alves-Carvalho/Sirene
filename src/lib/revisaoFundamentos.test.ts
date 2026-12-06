import { describe, expect, it } from 'vitest'
import { licoesFundamentos } from '../content/fundamentos'
import { praticasDisponiveis, selecionarRevisao } from '../content/revisao'
import type { IdHabilidade, Tentativa } from './aprendizado'

const DIA = 86_400_000
function tentativa(habilidade: IdHabilidade, dia: number, codigo: number): Tentativa {
  return {
    habilidade, em: dia * DIA, id: `00000000-0000-4000-8000-${String(codigo).padStart(12, '0')}`,
    aparelhoId: '00000000-1000-4000-8000-000000000001',
    resultado: 'acerto', fonte: 'tela', modalidade: 'reconhecer',
  }
}

describe('Revisões de Fundamentos', () => {
  const intervalos = licoesFundamentos.find(({ id }) => id === 'intervalos')!

  it('amplia intervalos depois de duas recuperações espaçadas em cada um dos iniciais', () => {
    const primeiras = ['ouvido.intervalo.3m', 'ouvido.intervalo.5j', 'ouvido.intervalo.8j'] as const
    const parcialmente = primeiras.map((id, i) => tentativa(id, 1, i))
    const dominadas = [...parcialmente, ...primeiras.map((id, i) => tentativa(id, 2, i + 3))]
    expect(praticasDisponiveis(intervalos, parcialmente)).toHaveLength(4)
    expect(praticasDisponiveis(intervalos, dominadas)).toHaveLength(8)
  })

  it('seleciona práticas vencidas mesmo quando a habilidade é de um intervalo específico', () => {
    const tentativas = [tentativa('ouvido.intervalo.5j', 1, 1)]
    expect(selecionarRevisao(licoesFundamentos, tentativas, DIA)).toBeUndefined()
    const revisao = selecionarRevisao(licoesFundamentos, tentativas, 2 * DIA)
    expect(revisao?.licao.id).toBe('intervalos')
    expect(revisao?.praticas.map(({ habilidade }) => habilidade)).toEqual(['ouvido.intervalo.5j'])
  })
})
