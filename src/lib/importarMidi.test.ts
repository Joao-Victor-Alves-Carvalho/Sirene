import { writeMidi, type MidiEvent } from 'midi-file'
import { describe, expect, it } from 'vitest'
import { interpretarArquivoMidi } from './importarMidi'
import { montarMusicaImportada, sugerirMaosPartitura } from './partituraImportada'
import { ataquesDaMao } from './tocar'

function nota(altura: number, espera: number, duracao: number, channel = 0): MidiEvent[] {
  return [
    { type: 'noteOn', channel, noteNumber: altura, velocity: 91, deltaTime: espera },
    { type: 'noteOff', channel, noteNumber: altura, velocity: 0, deltaTime: duracao },
  ]
}

function arquivo(tracks: MidiEvent[][], format: 0 | 1 = 1) {
  return new Uint8Array(writeMidi({ header: { format, numTracks: tracks.length, ticksPerBeat: 480 }, tracks }))
}

describe('Importação local de MIDI', () => {
  it('lê faixas, andamento e pulso, ignorando o canal de percussão', () => {
    const dados = interpretarArquivoMidi(arquivo([
      [
        { type: 'setTempo', deltaTime: 0, microsecondsPerBeat: 600_000 },
        { type: 'timeSignature', deltaTime: 0, numerator: 3, denominator: 4, metronome: 24, thirtyseconds: 8 },
      ],
      [{ type: 'trackName', text: 'Graves', deltaTime: 0 }, ...nota(48, 240, 480)],
      [{ type: 'trackName', text: 'Melodia', deltaTime: 0 }, ...nota(67, 0, 480), ...nota(69, 0, 480)],
      nota(38, 0, 480, 9),
    ]))
    expect(dados).toMatchObject({ bpm: 100, pulsosPorCompasso: 3 })
    expect(dados.pistas.map(({ nome }) => nome)).toEqual(['Graves', 'Melodia'])
    expect(dados.pistas[0].notas).toEqual([{ nota: 48, pulso: 0.5, duracao: 1 }])
    expect(sugerirMaosPartitura(dados.pistas)).toEqual({ direita: '2-0', esquerda: '1-0' })
  })

  it('separa as mãos e cria trechos estáveis sem depender do título', () => {
    const dados = interpretarArquivoMidi(arquivo([[...nota(48, 0, 480), ...nota(64, 0, 480), ...nota(67, 16 * 480, 480)]], 0))
    const arquivoMidi = { ...dados, assinatura: '123abc', formato: 'midi' as const }
    const maos = sugerirMaosPartitura(dados.pistas)
    const musica = montarMusicaImportada(arquivoMidi, 'Ensaio', maos)
    expect(musica.id).toBe('midi-123abc-0-0-dividir')
    expect(maos).toEqual({ direita: '0-0', esquerda: 'dividir' })
    expect(musica.trechos.map(({ nome }) => nome)).toEqual(['Trecho 1', 'Trecho 2'])
    expect(musica.trechos[0].notas.map(({ mao }) => mao)).toEqual(['esquerda', 'direita'])
    expect(musica.trechos[1].notas[0].pulso).toBe(2)
    expect(montarMusicaImportada(arquivoMidi, 'Outro nome', maos).trechos[1].habilidade).toBe(musica.trechos[1].habilidade)
  })

  it('junta notas simultâneas de duas faixas com pequenos desvios de ataque', () => {
    const dados = interpretarArquivoMidi(arquivo([nota(48, 0, 480), nota(64, 20, 480)]))
    const musica = montarMusicaImportada({ ...dados, assinatura: 'abc', formato: 'midi' }, 'Duas mãos', { direita: '1-0', esquerda: '0-0' })
    expect(ataquesDaMao(musica.trechos[0].notas, 'juntas').map(({ notas }) => notas.length)).toEqual([2])
  })

  it('aponta arquivos ilegíveis ou sem notas melódicas', () => {
    expect(() => interpretarArquivoMidi(new Uint8Array([0, 12]))).toThrow(/arquivo MIDI/)
    expect(() => interpretarArquivoMidi(arquivo([nota(36, 0, 480, 9)]))).toThrow(/não tem notas melódicas/)
  })
})
