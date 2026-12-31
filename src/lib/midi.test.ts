import { describe, expect, it } from 'vitest'
import { atualizarNotas, medirRitmo, nomeNotaMidi, notasUnicas, reconhecerAcorde, reconhecerIntervalo, type EventoNota } from './entradaNotas'
import { interpretarMensagemMidi, separarMensagensMidi } from './midi'

describe('Entrada MIDI', () => {
  it('lê ataque, soltura, canal, intensidade e o note on com intensidade zero', () => {
    expect(interpretarMensagemMidi(new Uint8Array([0x92, 60, 87]), 123, 'casio')).toEqual({
      tipo: 'pressionar', nota: 60, canal: 2, velocidade: 87, instante: 123, origem: 'casio', fonte: 'midi',
    })
    expect(interpretarMensagemMidi([0x92, 60, 0], 128, 'casio')?.tipo).toBe('soltar')
    expect(interpretarMensagemMidi([0x82, 60, 12], 128, 'casio')?.tipo).toBe('soltar')
    expect(interpretarMensagemMidi([0xE2, 60, 12], 128, 'casio')).toBeUndefined()
    expect(interpretarMensagemMidi([0x92, 128, 12], 128, 'casio')).toBeUndefined()
    expect(interpretarMensagemMidi([0x92, 62], 128, 'casio')).toBeUndefined()
  })

  it('calcula altura, oitava, intervalo e acordes maiores e menores em inversão', () => {
    expect(nomeNotaMidi(60)).toBe('Dó 4')
    expect(nomeNotaMidi(61)).toBe('Dó♯ 4')
    expect(nomeNotaMidi(0)).toBe('Dó -1')
    expect(nomeNotaMidi(256)).toBe('')
    expect(reconhecerIntervalo([72, 60])).toBe(12)
    expect(reconhecerIntervalo([60, 67])).toBe(7)
    expect(reconhecerIntervalo([60, 64, 67])).toBeUndefined()
    expect(reconhecerAcorde([64, 67, 72, 84])).toEqual({ fundamental: 0, qualidade: 'maior' })
    expect(reconhecerAcorde([67, 72, 75])).toEqual({ fundamental: 0, qualidade: 'menor' })
  })

  it('mantém notas de fontes independentes e mede tempo pelos ataques', () => {
    const midi = interpretarMensagemMidi([0x90, 60, 70], 1500, 'casio')!
    const tela: EventoNota = { tipo: 'pressionar', fonte: 'tela', origem: 'toque', nota: 60, velocidade: 100, instante: 1000 }
    const fim = { ...midi, tipo: 'soltar', instante: 1800 } as const
    const pressionadas = atualizarNotas(atualizarNotas([tela], midi), fim)
    expect(pressionadas).toEqual([tela])
    expect(notasUnicas([tela, midi])).toEqual([60])
    expect(medirRitmo([midi, tela, fim], 1000)).toEqual([0, 500])
  })
})

describe('Blocos MIDI do Android', () => {
  it('separa teclas que chegam juntas e aceita comando omitido', () => {
    expect(separarMensagensMidi([0x90, 60, 80, 64, 82, 0x80, 60, 0])).toEqual({
      mensagens: [[0x90, 60, 80], [0x90, 64, 82], [0x80, 60, 0]], comando: 0x80,
    })
    expect(separarMensagensMidi([67, 90], 0x90).mensagens).toEqual([[0x90, 67, 90]])
  })

  it('respeita mensagens de um dado e pula relógio e SysEx', () => {
    expect(separarMensagensMidi([0xc0, 5, 0xf0, 1, 2, 3, 0xf7, 0x90, 0xf8, 60, 0xfe, 70]).mensagens).toEqual([[0xc0, 5], [0x90, 60, 70]])
  })
})
