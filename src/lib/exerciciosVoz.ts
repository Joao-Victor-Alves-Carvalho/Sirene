import type { AquecimentoVocal } from '../content/trilhaVoz'
import { frequenciaParaMidi } from './pitch'
import { frequenciaMidi } from './sintese'

export interface ExtensaoVocal {
  grave: number
  aguda: number
}

export function normalizarExtensaoVocal(valor: unknown): ExtensaoVocal | undefined {
  if (!valor || typeof valor !== 'object') return
  const { grave, aguda } = valor as Partial<ExtensaoVocal>
  if (typeof grave !== 'number' || typeof aguda !== 'number' ||
      !Number.isInteger(grave) || !Number.isInteger(aguda) || grave < 0 || aguda > 127 || grave > aguda) return
  return { grave, aguda }
}

export function notasDeReferencia(extensao?: ExtensaoVocal): number[] {
  if (!extensao) return [55, 60, 64, 69]

  const centro = Math.floor((extensao.grave + extensao.aguda) / 2)
  return [...new Set([Math.max(extensao.grave, centro - 2), centro, Math.min(extensao.aguda, centro + 2)])]
}

function medirDesvios(amostras: readonly (number | undefined)[], nota: number) {
  const referencia = frequenciaMidi(nota)
  return amostras.flatMap((f) => typeof f === 'number' && Number.isFinite(f) && f > 0
    ? [1200 * Math.log2(f / referencia)] : [])
}

export function avaliarSustentacao(amostras: readonly (number | undefined)[], nota: number) {
  const desvios = medirDesvios(amostras, nota)
  if (amostras.length < 12 || desvios.length < amostras.length * 0.35) return 'pouco-som'
  const proximos = desvios.filter((d) => Math.abs(d) <= 40)
  if (proximos.length < amostras.length * 0.7) return 'ajustando'
  const ordenados = proximos.sort((a, b) => a - b)
  const variacao = ordenados[Math.floor(ordenados.length * 0.9)] - ordenados[Math.floor(ordenados.length * 0.1)]
  return variacao <= 35 ? 'firme' : 'ajustando'
}

export function estimarExtremoConfortavel(amostras: readonly (number | undefined)[]) {
  const frequencias = amostras.filter((f): f is number => typeof f === 'number' && Number.isFinite(f) && f > 0).sort((a, b) => a - b)
  if (amostras.length < 8 || frequencias.length < amostras.length * 0.65) return
  const nota = frequenciaParaMidi(frequencias[Math.floor(frequencias.length / 2)])
  if (nota < 0 || nota > 127) return
  const proximas = medirDesvios(frequencias, nota).filter((desvio) => Math.abs(desvio) <= 55)
  if (proximas.length >= 0.75 * frequencias.length) return nota
}

export function notasDeAquecimento(exercicio: AquecimentoVocal, extensao: ExtensaoVocal = { grave: 55, aguda: 69 }): number[] {
  const { grave, aguda } = extensao
  const base = Math.max(grave, Math.min(aguda - 7, Math.round((grave + aguda - 7) / 2)))
  const subida = [0, 2, 4, 5, 7].map((passo) => base + passo).filter((nota) => nota <= aguda)
  if (exercicio === 'labios') return [...subida.slice(0, 3), ...subida.slice(0, 2).reverse()]
  const topo = subida.at(-1) ?? base
  if (exercicio === 'sirene') return [base, topo, base]
  return [...subida, ...subida.slice(0, -1).reverse()]
}
