import { parseMidi, type MidiEvent } from 'midi-file'
import type { MusicaTocar, TrechoTocar } from '../content/repertorioTocar'
import type { NotaTocar } from './tocar'

interface NotaMidi {
  nota: number
  pulso: number
  duracao: number
}

interface PistaMidi {
  id: string
  nome: string
  notas: readonly NotaMidi[]
}

export interface MidiParaImportar {
  bpm: number
  pulsosPorCompasso: number
  pistas: readonly PistaMidi[]
}

export type ArquivoMidi = MidiParaImportar & { assinatura: string }

function lerPistas(eventos: readonly MidiEvent[], indice: number, divisao: number): PistaMidi[] {
  let instante = 0
  const abertas = new Map<string, number>()
  const canais = new Map<number, NotaMidi[]>()
  const nome = eventos.find((evento) => evento.type === 'trackName')?.text.trim().slice(0, 80)

  function fechar(chave: string, canal: number, nota: number) {
    const inicio = abertas.get(chave)
    if (inicio === undefined) return
    abertas.delete(chave)
    if (instante <= inicio) return

    const notas = canais.get(canal) ?? []
    notas.push({ nota, pulso: inicio / divisao, duracao: (instante - inicio) / divisao })
    canais.set(canal, notas)
  }

  for (const evento of eventos) {
    instante += evento.deltaTime
    if (!Number.isSafeInteger(instante) || evento.deltaTime < 0) throw new Error('O arquivo contém tempos MIDI inválidos.')
    if (evento.type !== 'noteOn' && evento.type !== 'noteOff') continue

    const { channel: canal, noteNumber: nota } = evento
    if (canal === 9 || !Number.isInteger(nota) || nota < 0 || nota > 127) continue

    const chave = `${canal}:${nota}`
    fechar(chave, canal, nota)
    if (evento.type === 'noteOn' && evento.velocity > 0) abertas.set(chave, instante)
  }

  return [...canais.entries()].sort(([a], [b]) => a - b).map(([canal, notas]) => ({
    id: `${indice}-${canal}`,
    nome: `${nome || `Faixa ${indice + 1}`}${canais.size > 1 ? ` · canal ${canal + 1}` : ''}`,
    notas: notas.sort((a, b) => a.pulso - b.pulso || a.nota - b.nota),
  }))
}

export function interpretarArquivoMidi(bytes: Uint8Array): MidiParaImportar {
  let dados
  try {
    if (bytes.length < 14 || String.fromCharCode(...bytes.subarray(0, 4)) !== 'MThd') throw new Error()
    dados = parseMidi(bytes)
    if (dados.header.numTracks !== dados.tracks.length) throw new Error()
  } catch {
    throw new Error('Não consegui ler esse arquivo. Escolha um arquivo MIDI (.mid ou .midi).')
  }

  const divisao = dados.header.ticksPerBeat
  if (!divisao || (dados.header.format !== 0 && dados.header.format !== 1)) {
    throw new Error('Use um arquivo MIDI padrão do tipo 0 ou 1, com tempo em pulsos.')
  }

  let tempo = { instante: Infinity, valor: 500_000 }
  let compasso = { instante: Infinity, valor: 4 }
  const pistas = dados.tracks.flatMap((eventos, indice) => {
    let instante = 0
    for (const evento of eventos) {
      instante += evento.deltaTime
      if (evento.type === 'setTempo' && evento.microsecondsPerBeat > 0 && instante < tempo.instante) {
        tempo = { instante, valor: evento.microsecondsPerBeat }
      }
      if (evento.type === 'timeSignature' && instante < compasso.instante) {
        const valor = evento.numerator * 4 / evento.denominator
        if (Number.isFinite(valor) && valor >= 1 && valor <= 16) compasso = { instante, valor }
      }
    }
    return lerPistas(eventos, indice, divisao)
  })
  if (!pistas.length) throw new Error('Esse MIDI não tem notas melódicas que o Sirène possa usar.')

  return { pistas, bpm: Math.min(300, Math.max(25, Math.round(60_000_000 / tempo.valor))), pulsosPorCompasso: compasso.valor }
}

export interface MaosMidi {
  direita: string
  esquerda: string | 'dividir' | 'nenhuma'
}

export function sugerirMaosMidi(pistas: readonly PistaMidi[]): MaosMidi {
  const altura = (pista: PistaMidi) => pista.notas.reduce((total, nota) => total + nota.nota, 0) / pista.notas.length
  const maisTocadas = [...pistas].sort((a, b) => b.notas.length - a.notas.length).slice(0, 2)
    .sort((a, b) => altura(b) - altura(a))
  return { direita: maisTocadas[0].id, esquerda: maisTocadas[1]?.id ?? 'dividir' }
}

export function montarMusicaMidi(arquivo: ArquivoMidi, titulo: string, maos: MaosMidi): MusicaTocar {
  const direita = arquivo.pistas.find(({ id }) => id === maos.direita)
  const esquerda = arquivo.pistas.find(({ id }) => id === maos.esquerda && id !== maos.direita)
  if (!direita) throw new Error('Escolha a faixa que vai praticar.')

  const notas: NotaTocar[] = []
  const dividir = maos.esquerda === 'dividir' &&
    direita.notas.some(({ nota }) => nota < 60) && direita.notas.some(({ nota }) => nota >= 60)
  for (const nota of direita.notas) notas.push({ ...nota, mao: dividir && nota.nota < 60 ? 'esquerda' : 'direita' })
  for (const nota of esquerda?.notas ?? []) notas.push({ ...nota, mao: 'esquerda' })
  notas.sort((a, b) => a.pulso - b.pulso || a.nota - b.nota)

  const id = `midi-${arquivo.assinatura}-${maos.direita}-${maos.esquerda}`
  const pulsosPorTrecho = arquivo.pulsosPorCompasso * 4
  const trechos = new Map<number, TrechoTocar & { notas: NotaTocar[] }>()
  // Agrupa as pequenas diferenças de ataque de acordes gravados ao vivo.
  let ataque = -Infinity
  const alturas = new Set<string>()
  for (const nota of notas) {
    const altura = `${nota.mao}-${nota.nota}`
    if (nota.pulso - ataque > 0.06 || alturas.has(altura)) {
      ataque = nota.pulso
      alturas.clear()
    }
    alturas.add(altura)
    const bloco = Math.floor(ataque / pulsosPorTrecho)
    const inicio = bloco * pulsosPorTrecho
    const existente = trechos.get(bloco)
    const item = { ...nota, pulso: ataque - inicio, duracao: Math.min(nota.duracao, Math.max(0.05, pulsosPorTrecho - (ataque - inicio))) }
    if (existente) existente.notas.push(item)
    else trechos.set(bloco, { habilidade: `tocar.${id}.trecho-${bloco + 1}`, nome: `Trecho ${trechos.size + 1}`, notas: [item] })
  }

  return { id, titulo: titulo.trim(), bpm: arquivo.bpm, pulsosPorCompasso: arquivo.pulsosPorCompasso, trechos: [...trechos.values()] }
}
