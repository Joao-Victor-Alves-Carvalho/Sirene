import { describe, expect, it } from 'vitest'
import { importarProgresso, normalizeProgress } from './progresso'

describe('Progresso', () => {
  it('acrescenta a versão e os padrões ao formato inicial sem perder campos', () => {
    const antigo = {
      habilidades: { 'voz.sustentar': { tentativas: 3 } },
      ajustes: { tema: 'claro', outro: 'valor' },
      anotacoes: ['ensaio'],
    }
    expect(normalizeProgress(antigo)).toEqual({
      ...antigo,
      versao: 1,
      ajustes: { ...antigo.ajustes, betas: {} },
    })
  })

  it('recupera preferências padrão e conserva ajustes desconhecidos', () => {
    expect(normalizeProgress({ versao: 2, ajustes: { tema: 'outro', betas: { escuta: false } } })).toEqual({
      versao: 2,
      habilidades: {},
      ajustes: { tema: 'sistema', betas: { escuta: false } },
    })
  })

  it('faz ida e volta em JSON e rejeita arquivos sem dados do Sirène', () => {
    const dados = normalizeProgress(null)
    expect(importarProgresso(JSON.stringify(dados))).toEqual(dados)
    expect(() => importarProgresso('{"assunto":"outro app"}')).toThrow()
  })
})
