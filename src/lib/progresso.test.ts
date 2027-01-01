import { describe, expect, it } from 'vitest'
import { importarProgresso, mergeProgress, normalizeProgress, registrarTentativa } from './progresso'

const repertorio = { pecas: [], registros: [], removidos: {} }

describe('Progresso', () => {
  it('acrescenta a versão e os padrões ao formato inicial sem perder campos', () => {
    const antigo = {
      versao: 1,
      habilidades: { 'voz.sustentar': { tentativas: 3 } },
      ajustes: { tema: 'claro', outro: 'valor' },
      anotacoes: ['ensaio'],
    }
    expect(normalizeProgress(antigo)).toEqual({
      ...antigo,
      versao: 4,
      tentativas: [],
      repertorio,
      ajustes: { ...antigo.ajustes, betas: {} },
    })
  })

  it('recupera preferências padrão e conserva ajustes desconhecidos', () => {
    expect(normalizeProgress({ versao: 2, ajustes: { tema: 'outro', betas: { escuta: false } } })).toEqual({
      versao: 4,
      habilidades: {},
      tentativas: [],
      repertorio,
      ajustes: { tema: 'sistema', betas: { escuta: false } },
    })
  })

  it('faz ida e volta em JSON e rejeita arquivos sem dados do Sirene', () => {
    const dados = normalizeProgress(null)
    expect(importarProgresso(JSON.stringify(dados))).toEqual(dados)
    expect(() => importarProgresso('{"assunto":"outro app"}')).toThrow()
  })
})

describe('Mesclagem de backups', () => {
  const primeiro = {
    id: '00000000-0000-4000-8000-000000000001',
    aparelhoId: '10000000-0000-4000-8000-000000000001',
    em: 1000,
    habilidade: 'teoria.notas',
    fonte: 'tela',
    modalidade: 'reconhecer',
    resultado: 'acerto',
  } as const
  const segundo = {
    ...primeiro,
    id: '00000000-0000-4000-8000-000000000002',
    aparelhoId: '10000000-0000-4000-8000-000000000002',
    em: 2000,
  } as const

  it('mantém tentativas únicas de ambos os aparelhos em ordem e não altera as entradas', () => {
    const a = registrarTentativa(normalizeProgress(null), primeiro)
    const b = importarProgresso(JSON.stringify({ tentativas: [segundo, primeiro] }))
    expect(mergeProgress(a, b).tentativas).toEqual([primeiro, segundo])
    expect(mergeProgress(mergeProgress(a, b), b)).toEqual(mergeProgress(a, b))
    expect(a.tentativas).toEqual([primeiro])
    expect(b.tentativas).toEqual([segundo, primeiro])
  })

  it('mantém dados legados e aplica somente preferências presentes no arquivo', () => {
    const atual = { versao: 3, habilidades: { 'voz.afinacao': { tentativas: 3 } }, ajustes: { tema: 'escuro', betas: { escuta: false } } }
    const outro = { versao: 1, habilidades: { 'voz.afinacao': { faixa: 'confortável' }, 'teoria.notas': { dominio: 0.2 } }, ajustes: { betas: { acervo: false } } }
    expect(mergeProgress(atual, outro)).toEqual({
      versao: 4,
      repertorio,
      habilidades: { 'voz.afinacao': { tentativas: 3, faixa: 'confortável' }, 'teoria.notas': { dominio: 0.2 } },
      tentativas: [],
      ajustes: { tema: 'escuro', betas: { escuta: false, acervo: false } },
    })
    expect(mergeProgress(atual, { ajustes: { tema: 'claro' } }).ajustes.tema).toBe('claro')
  })
})
