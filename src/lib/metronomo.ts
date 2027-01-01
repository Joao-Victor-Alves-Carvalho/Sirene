export type Batida = 'forte' | 'normal' | 'muda'

export interface Compasso {
  id: string
  nome: string
  batidas: readonly Batida[]
  subdivisao: Subdivisao
}

export type Subdivisao = 1 | 2 | 3 | 4

export const ANDAMENTO_MINIMO = 30
export const ANDAMENTO_MAXIMO = 240

/** Em 6/8 a pulsação é a semínima pontuada: duas batidas com três partes cada. */
export const compassos: readonly Compasso[] = [
  { id: '2/4', nome: '2/4', batidas: ['forte', 'normal'], subdivisao: 1 },
  { id: '3/4', nome: '3/4', batidas: ['forte', 'normal', 'normal'], subdivisao: 1 },
  { id: '4/4', nome: '4/4', batidas: ['forte', 'normal', 'normal', 'normal'], subdivisao: 1 },
  { id: '5/4', nome: '5/4', batidas: ['forte', 'normal', 'normal', 'forte', 'normal'], subdivisao: 1 },
  { id: '6/8', nome: '6/8', batidas: ['forte', 'normal'], subdivisao: 3 },
  { id: '7/8', nome: '7/8', batidas: ['forte', 'normal', 'forte', 'normal', 'forte', 'normal', 'normal'], subdivisao: 1 },
]

export const subdivisoes: readonly { valor: Subdivisao; nome: string }[] = [
  { valor: 1, nome: 'Só a batida' },
  { valor: 2, nome: 'Em duas partes' },
  { valor: 3, nome: 'Em três partes' },
  { valor: 4, nome: 'Em quatro partes' },
]

export interface ConfigMetronomo {
  bpm: number
  batidas: readonly Batida[]
  subdivisao: Subdivisao
  /** Silêncio alternado: toca alguns compassos e cala outros, para conferir o pulso interno. */
  silencio?: { toca: number; cala: number }
  /** Aceleração: soma `passo` a cada `compassos`, até `ate`. */
  aceleracao?: { passo: number; compassos: number; ate: number }
}

export interface Clique {
  tempo: number
  tipo: 'forte' | 'normal' | 'parte'
}

export function limitarAndamento(bpm: number): number {
  return Number.isFinite(bpm) ? Math.round(Math.min(ANDAMENTO_MAXIMO, Math.max(ANDAMENTO_MINIMO, bpm))) : 72
}

export function andamentoNoCompasso({ bpm, aceleracao }: ConfigMetronomo, indice: number): number {
  const inicial = limitarAndamento(bpm)
  if (!aceleracao || aceleracao.ate <= inicial) return inicial
  return Math.min(limitarAndamento(aceleracao.ate), inicial + Math.floor(indice / aceleracao.compassos) * aceleracao.passo)
}

export function compassoDoMetronomo(config: ConfigMetronomo, indice: number) {
  const bpm = andamentoNoCompasso(config, indice)
  const pulso = 60 / bpm
  const { batidas, subdivisao, silencio } = config
  const calado = silencio !== undefined && indice % (silencio.toca + silencio.cala) >= silencio.toca
  const cliques = calado ? [] : batidas.flatMap((batida, i): Clique[] => Array.from({ length: subdivisao }, (_, parte) => ({
    tempo: (i + parte / subdivisao) * pulso, tipo: parte > 0 ? 'parte' as const : batida === 'forte' ? 'forte' as const : 'normal' as const,
  })).filter(({ tipo }) => batida !== 'muda' || tipo === 'parte'))
  return { bpm, pulso, calado, cliques, duracao: batidas.length * pulso }
}

/** O andamento vem da mediana dos últimos toques, para um toque torto pesar pouco. */
export function andamentoPorToques(instantes: readonly number[]): number | undefined {
  const distancias: number[] = []
  for (let i = instantes.length - 1; i > 0 && distancias.length < 6; i -= 1) {
    const distancia = instantes[i] - instantes[i - 1]
    if (distancia > 2200 || distancia <= 0) break
    distancias.push(distancia)
  }
  if (distancias.length < 2) return
  distancias.sort((a, b) => a - b)
  const meio = Math.floor(distancias.length / 2)
  const mediana = distancias.length % 2 ? distancias[meio] : (distancias[meio - 1] + distancias[meio]) / 2
  return limitarAndamento(60_000 / mediana)
}
