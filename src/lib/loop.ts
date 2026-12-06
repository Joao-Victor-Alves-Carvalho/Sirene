export interface Trecho {
  inicio: number
  fim?: number
}

export const DURACAO_MINIMA_LOOP = 0.5
export const VELOCIDADES = Array.from({ length: 16 }, (_, indice) => (50 + indice * 5) / 100)

export function marcarFimLoop(trecho: Trecho, tempo: number, duracao: number): Trecho | undefined {
  if (!Number.isFinite(tempo) || tempo > duracao || tempo - trecho.inicio < DURACAO_MINIMA_LOOP) return
  return { inicio: trecho.inicio, fim: tempo }
}

export function destinoDoLoop(trecho: Trecho | undefined, tempo: number): number | undefined {
  if (trecho?.fim === undefined) return
  if (tempo < trecho.inicio || tempo >= trecho.fim) return trecho.inicio
}
