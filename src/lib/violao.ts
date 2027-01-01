/** Afinação padrão, da sexta corda (mais grave) para a primeira. */
export const cordasSoltas = [40, 45, 50, 55, 59, 64] as const
export const nomesCordas = ['6ª corda, Mi grave', '5ª corda, Lá', '4ª corda, Ré', '3ª corda, Sol', '2ª corda, Si', '1ª corda, Mi agudo'] as const
export const CASAS_DO_BRACO = 12

/** Uma posição por corda, da sexta para a primeira. `null` é corda que não soa. */
export type CasasPorCorda = readonly (number | null)[]

export interface FormaViolao {
  casas: CasasPorCorda
  /** Dedos 1 a 4, do indicador ao mínimo. Corda solta ou abafada fica `null`. */
  dedos?: readonly (number | null)[]
}

export function notaNaCasa(corda: number, casa: number): number {
  return cordasSoltas[corda] + casa
}

/** Alturas que soam, da corda mais grave para a mais aguda. */
export function notasDaForma(casas: CasasPorCorda): number[] {
  return casas.flatMap((casa, corda) => casa === null ? [] : [notaNaCasa(corda, casa)])
}

export function descreverForma({ casas }: FormaViolao): string {
  return casas.map((casa, corda) => {
    const nome = nomesCordas[corda].split(',')[0]
    return `${nome} ${casa === null ? 'sem tocar' : casa === 0 ? 'solta' : `na casa ${casa}`}`
  }).join(', ')
}

export interface LeituraDaCorda {
  corda: number
  /** Distância até a corda solta. Negativa é grave demais. */
  cents: number
}

/** Sem corda escolhida, compara com a mais próxima. Um som a mais de um tom e meio não é tomado por corda solta. */
export function lerCorda(frequencia: number, escolhida?: number): LeituraDaCorda | undefined {
  if (!Number.isFinite(frequencia) || frequencia <= 0) return
  const nota = 69 + 12 * Math.log2(frequencia / 440)
  const corda = escolhida ?? cordasSoltas.reduce((melhor: number, solta, i) => Math.abs(solta - nota) < Math.abs(cordasSoltas[melhor] - nota) ? i : melhor, 0)
  const cents = (nota - cordasSoltas[corda]) * 100
  return Math.abs(cents) <= 300 ? { corda, cents } : undefined
}
