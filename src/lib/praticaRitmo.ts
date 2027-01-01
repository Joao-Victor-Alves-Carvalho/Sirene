export function toleranciaRitmo(bpm: number): number {
  return Math.max(110, Math.min(200, (60_000 / bpm) * 0.25))
}

export function ritmoConfere(marcas: readonly number[], pulsos: readonly number[], bpm: number): boolean {
  const pulso = 60_000 / bpm
  const tolerancia = toleranciaRitmo(bpm)
  return marcas.length === pulsos.length &&
    pulsos.every((batida, indice) => Math.abs(marcas[indice] - batida * pulso) <= tolerancia)
}

export interface AnaliseRitmo {
  confere: boolean
  faltaram: number
  sobraram: number
  /** Média dos desvios em milissegundos. Negativo é adiantado. */
  desvio: number
  /** Distância média de cada toque até essa média. Baixa, indica um atraso constante. */
  variacao: number
}

/** Liga cada batida ao toque livre mais próximo para dizer o que faltou, o que sobrou e a tendência no tempo. */
export function analisarRitmo(marcas: readonly number[], pulsos: readonly number[], bpm: number): AnaliseRitmo {
  const pulso = 60_000 / bpm
  const esperadas = pulsos.map((batida) => batida * pulso)
  const menor = esperadas.slice(1).reduce((menor, instante, i) => Math.min(menor, instante - esperadas[i]), pulso)
  const alcance = Math.max(toleranciaRitmo(bpm), menor / 2)
  const livres = [...marcas]
  const desvios: number[] = []
  for (const esperada of esperadas) {
    let melhor = -1
    livres.forEach((marca, i) => {
      if (Math.abs(marca - esperada) <= alcance && (melhor < 0 || Math.abs(marca - esperada) < Math.abs(livres[melhor] - esperada))) melhor = i
    })
    if (melhor >= 0) desvios.push(livres.splice(melhor, 1)[0] - esperada)
  }
  const desvio = desvios.length ? desvios.reduce((soma, valor) => soma + valor, 0) / desvios.length : 0
  const variacao = desvios.length ? desvios.reduce((soma, valor) => soma + Math.abs(valor - desvio), 0) / desvios.length : 0
  return {
    confere: ritmoConfere(marcas, pulsos, bpm), faltaram: esperadas.length - desvios.length, sobraram: livres.length,
    desvio, variacao,
  }
}

const quantidade = (total: number, um: string, varios: string) => `${total} ${total === 1 ? um : varios}`

export function descreverRitmo({ faltaram, sobraram, desvio, variacao }: AnaliseRitmo): string {
  const partes: string[] = []
  if (faltaram) partes.push(`${faltaram === 1 ? 'Faltou' : 'Faltaram'} ${quantidade(faltaram, 'toque', 'toques')}.`)
  if (sobraram) partes.push(`${sobraram === 1 ? 'Sobrou' : 'Sobraram'} ${quantidade(sobraram, 'toque', 'toques')}.`)
  if (Math.abs(desvio) < 35) {
    if (!partes.length) partes.push(variacao < 35 ? 'Seus toques ficaram bem em cima do pulso.' : 'Os toques oscilaram em volta do pulso. Um andamento mais lento ajuda a firmar.')
  } else {
    partes.push(desvio < 0 ? 'Os toques vieram um pouco antes do pulso.' : 'Os toques vieram um pouco depois do pulso.')
    if (desvio > 60 && variacao < 35) partes.push('Como o atraso foi constante, ele pode ser do fone Bluetooth ou do aparelho.')
  }
  return partes.join(' ')
}
