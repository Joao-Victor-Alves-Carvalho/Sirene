export interface Parcial {
  frequencia: number
  intensidade: number
  ataque: number
  decaimento: number
}

const harmonicos = [
  { ordem: 1, intensidade: 0.52, decaimento: 0.52 },
  { ordem: 2, intensidade: 0.20, decaimento: 0.27 },
  { ordem: 3, intensidade: 0.13, decaimento: 0.17 },
  { ordem: 4, intensidade: 0.08, decaimento: 0.105 },
  { ordem: 5, intensidade: 0.045, decaimento: 0.075 },
  { ordem: 6, intensidade: 0.025, decaimento: 0.045 },
]

export function parciaisPiano(fundamental: number, taxaAmostragem: number): Parcial[] {
  const registro = Math.max(-2, Math.min(3, Math.log2(fundamental / 261.63)))
  // Os agudos perdem energia mais rápido. A rigidez da corda estica levemente os parciais.
  const duracaoRelativa = 2 ** (-registro * 0.27)
  const parciais = harmonicos.flatMap(({ ordem, intensidade, decaimento }) => {
    const frequencia = fundamental * ordem * Math.sqrt(1 + 0.00025 * (ordem ** 2 - 1))
    if (ordem === 1) {
      return [
        { frequencia, intensidade: intensidade * 0.74, ataque: 0.007, decaimento: decaimento * duracaoRelativa },
        { frequencia: frequencia * 2 ** (2.5 / 1200), intensidade: intensidade * 0.26, ataque: 0.009, decaimento: decaimento * duracaoRelativa },
      ]
    }
    return [{ frequencia, intensidade, ataque: 0.004, decaimento: decaimento * duracaoRelativa }]
  })

  return parciais.filter(({ frequencia }) => frequencia < taxaAmostragem / 2)
}

/** Corda dedilhada: ataque quase instantâneo, mais harmônicos médios que o piano e cauda que escurece logo. */
export function parciaisCorda(fundamental: number, taxaAmostragem: number): Parcial[] {
  const registro = Math.max(-2, Math.min(3, Math.log2(fundamental / 196)))
  const cauda = 2 ** (-registro * 0.35)
  return [0.46, 0.3, 0.2, 0.11, 0.07, 0.04, 0.025].map((intensidade, i) => ({
    frequencia: fundamental * (i + 1) * Math.sqrt(1 + 0.00008 * ((i + 1) ** 2 - 1)), intensidade, ataque: 0.002, decaimento: cauda * 0.85 / (i + 1) ** 0.9,
  })).filter(({ frequencia }) => frequencia < taxaAmostragem / 2)
}
