import type { MusicaTocar, TrechoTocar } from '../content/repertorioTocar'
import type { NotaTocar } from './tocar'

export interface NotaImportada {
  nota: number
  pulso: number
  duracao: number
}

export interface PistaImportada {
  id: string
  nome: string
  notas: readonly NotaImportada[]
}

export interface PartituraParaImportar {
  tituloOriginal?: string
  bpm: number
  pulsosPorCompasso: number
  pistas: readonly PistaImportada[]
}

const extensoesMidi = ['mid', 'midi']
const extensoesMusicXml = ['musicxml', 'mxl', 'xml']

export type FormatoPartitura = 'midi' | 'musicxml'

export const formatosPartitura = [
  ...[...extensoesMidi, ...extensoesMusicXml].map((extensao) => '.' + extensao),
  'audio/midi', 'audio/x-midi', 'application/vnd.recordare.musicxml+xml', 'application/vnd.recordare.musicxml',
  'application/xml', 'text/xml',
]

export function identificarFormatoPartitura(nome: string) {
  const ponto = nome.lastIndexOf('.')
  if (ponto === -1) return undefined
  const extensao = nome.slice(ponto + 1).toLowerCase()
  if (extensoesMidi.includes(extensao)) return { formato: 'midi', compactado: false } as const
  if (extensoesMusicXml.includes(extensao)) return { formato: 'musicxml', compactado: extensao === 'mxl' } as const
}

export type ArquivoPartitura = PartituraParaImportar & {
  assinatura: string
  formato: FormatoPartitura
}

export interface MaosImportadas {
  direita: string
  esquerda: string | 'dividir' | 'nenhuma'
}

export function sugerirMaosPartitura(pistas: readonly PistaImportada[]): MaosImportadas {
  const altura = (pista: PistaImportada) => pista.notas.reduce((total, nota) => total + nota.nota, 0) / pista.notas.length
  const maisTocadas = [...pistas].sort((a, b) => b.notas.length - a.notas.length).slice(0, 2)
    .sort((a, b) => altura(b) - altura(a))
  return { direita: maisTocadas[0].id, esquerda: maisTocadas[1]?.id ?? 'dividir' }
}

export function montarMusicaImportada(arquivo: ArquivoPartitura, titulo: string, maos: MaosImportadas): MusicaTocar {
  const direita = arquivo.pistas.find(({ id }) => id === maos.direita)
  const esquerda = arquivo.pistas.find(({ id }) => id === maos.esquerda && id !== maos.direita)
  if (!direita) throw new Error('Escolha a faixa que vai praticar.')

  const notas: NotaTocar[] = []
  const dividir = maos.esquerda === 'dividir' &&
    direita.notas.some(({ nota }) => nota < 60) && direita.notas.some(({ nota }) => nota >= 60)
  for (const nota of direita.notas) notas.push({ ...nota, mao: dividir && nota.nota < 60 ? 'esquerda' : 'direita' })
  for (const nota of esquerda?.notas ?? []) notas.push({ ...nota, mao: 'esquerda' })
  notas.sort((a, b) => a.pulso - b.pulso || a.nota - b.nota)

  const id = `${arquivo.formato}-${arquivo.assinatura}-${maos.direita}-${maos.esquerda}`
  const pulsosPorTrecho = arquivo.pulsosPorCompasso * 4
  const trechos = new Map<number, TrechoTocar & { notas: NotaTocar[] }>()
  // O MIDI pode vir de uma gravação ao vivo. No MusicXML, mantenha os ataques escritos.
  const tolerancia = arquivo.formato === 'midi' ? 0.06 : 1e-8
  let ataque = -Infinity
  const alturas = new Set<string>()
  for (const nota of notas) {
    const altura = `${nota.mao}-${nota.nota}`
    if (nota.pulso - ataque > tolerancia || alturas.has(altura)) {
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
