import { describe, expect, it } from 'vitest'
import { prepararArquivoAudio } from './formatosAudio'

describe('Seleção de áudio', () => {
  it('corrige o tipo genérico de arquivos selecionados por extensão, preservando dados e nome', async () => {
    const original = new File(['amostra'], 'Gravação.M4A', { type: 'application/octet-stream', lastModified: 100 })
    const preparado = prepararArquivoAudio(original)
    expect(preparado.type).toBe('audio/mp4')
    expect(preparado.name).toBe(original.name)
    expect(preparado.lastModified).toBe(original.lastModified)
    expect(await preparado.text()).toBe('amostra')
  })

  it('preserva arquivos com tipos de áudio reconhecidos e deixa extensões desconhecidas para a validação de mídia', () => {
    const mp3 = new File(['amostra'], 'faixa.mp3', { type: 'audio/mpeg' })
    const desconhecido = new File(['amostra'], 'faixa.bin')
    expect(prepararArquivoAudio(mp3)).toBe(mp3)
    expect(prepararArquivoAudio(desconhecido)).toBe(desconhecido)
  })
})
