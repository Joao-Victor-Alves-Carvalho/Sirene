import { frequenciaMidi } from './sintese'

export function detectarPitch(amostras: Float32Array, taxa: number): number | undefined {
  const passo = 2
  const menorAtraso = Math.max(2, Math.floor(taxa / passo / 1200))
  const maiorAtraso = Math.min(Math.floor(taxa / passo / 70), Math.floor(amostras.length / 4))
  const tamanho = Math.floor(amostras.length / passo) - maiorAtraso
  if (tamanho < 64 || menorAtraso >= maiorAtraso) return

  let energia = 0
  for (let i = 0; i < tamanho; i += 1) energia += amostras[i * passo] ** 2
  if (energia / tamanho < 0.000025) return

  const valores = new Float32Array(maiorAtraso + 1)
  valores[0] = 1
  let acumulado = 0
  for (let atraso = 1; atraso <= maiorAtraso; atraso += 1) {
    let diferenca = 0
    for (let i = 0; i < tamanho; i += 1) {
      diferenca += (amostras[i * passo] - amostras[(i + atraso) * passo]) ** 2
    }
    acumulado += diferenca
    valores[atraso] = acumulado === 0 ? 1 : diferenca * atraso / acumulado

    const candidato = atraso - 1
    if (candidato >= menorAtraso && valores[candidato] < 0.18 &&
        valores[candidato] < valores[candidato - 1] && valores[candidato] <= valores[atraso]) {
      const a = valores[candidato - 1]
      const b = valores[candidato]
      const c = valores[atraso]
      const interpolado = candidato + (a - c) / (2 * (a - 2 * b + c))
      return taxa / passo / interpolado
    }
  }
}

export function frequenciaParaMidi(frequencia: number): number {
  return Math.round(69 + 12 * Math.log2(frequencia / 440))
}

export function medirAfinacao(frequencia: number) {
  if (!Number.isFinite(frequencia) || frequencia <= 0) return
  const nota = frequenciaParaMidi(frequencia)
  if (nota < 0 || nota > 127) return
  return { frequencia, nota, cents: 1200 * Math.log2(frequencia / frequenciaMidi(nota)) }
}
