import type { FonteTentativa } from './aprendizado'

export interface EventoNota {
  readonly tipo: 'pressionar' | 'soltar'
  readonly nota: number
  readonly velocidade: number
  readonly instante: number
  readonly fonte: Exclude<FonteTentativa, 'microfone'>
  readonly origem: string
  readonly canal?: number
}

export type OuvinteNotas = (evento: EventoNota, pressionadas: readonly EventoNota[]) => void

export function atualizarNotas(pressionadas: readonly EventoNota[], evento: EventoNota): EventoNota[] {
  const outras = pressionadas.filter((tecla) => tecla.fonte !== evento.fonte ||
    tecla.origem !== evento.origem || tecla.canal !== evento.canal || tecla.nota !== evento.nota)
  return evento.tipo === 'pressionar' ? [...outras, evento] : outras
}

export const notasDaOitava = ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Lá♯', 'Si'] as const

export function oitavaMidi(nota: number): number {
  return Math.floor(nota / 12) - 1
}

export function nomeNotaMidi(nota: number): string {
  if (!Number.isInteger(nota) || nota < 0 || nota > 127) return ''
  return `${notasDaOitava[nota % 12]} ${oitavaMidi(nota)}`
}

export function notasUnicas(pressionadas: readonly EventoNota[]): number[] {
  return [...new Set(pressionadas.map(({ nota }) => nota))].sort((a, b) => a - b)
}

export function reconhecerIntervalo(notas: readonly number[]): number | undefined {
  const distintas = [...new Set(notas)].sort((a, b) => a - b)
  if (distintas.length === 2) return distintas[1] - distintas[0]
}

export function reconhecerAcorde(notas: readonly number[]): { fundamental: number; qualidade: 'maior' | 'menor' } | undefined {
  const classes = new Set(notas.map((nota) => nota % 12))
  if (classes.size !== 3) return

  for (const fundamental of classes) {
    if (!classes.has((fundamental + 7) % 12)) continue

    if (classes.has((fundamental + 4) % 12)) return { fundamental, qualidade: 'maior' }
    if (classes.has((fundamental + 3) % 12)) return { fundamental, qualidade: 'menor' }
  }
}

export function medirRitmo(eventos: readonly EventoNota[], inicioEm: number): number[] {
  return eventos.filter(({ tipo }) => tipo === 'pressionar')
    .map(({ instante }) => instante - inicioEm)
    .sort((a, b) => a - b)
}
