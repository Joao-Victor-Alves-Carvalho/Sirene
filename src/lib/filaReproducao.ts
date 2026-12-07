export type Repeticao = 'desligada' | 'fila' | 'faixa'

export function alternarRepeticao(atual: Repeticao): Repeticao {
  return atual === 'desligada' ? 'fila' : atual === 'fila' ? 'faixa' : 'desligada'
}

export function organizarFila(biblioteca: readonly string[], ordem: readonly string[]): string[] {
  const disponiveis = new Set(biblioteca)
  return [...ordem.filter((id) => disponiveis.delete(id)), ...disponiveis]
}

export function embaralharFila(ids: readonly string[], atual?: string, sortear = Math.random): string[] {
  const resto = ids.filter((id) => id !== atual)
  for (let indice = resto.length - 1; indice > 0; indice -= 1) {
    const sorteado = Math.floor(sortear() * (indice + 1))
    const item = resto[indice]
    resto[indice] = resto[sorteado]
    resto[sorteado] = item
  }
  return atual && ids.includes(atual) ? [atual, ...resto] : resto
}

export function inserirAseguir(ids: readonly string[], escolhido: string, atual?: string): string[] {
  if (escolhido === atual || !ids.includes(escolhido)) return [...ids]

  const fila = ids.filter((id) => id !== escolhido)
  fila.splice(atual ? fila.indexOf(atual) + 1 : 0, 0, escolhido)
  return fila
}

export function vizinhasNaFila(ids: readonly string[], atual: string | undefined, repeticao: Repeticao) {
  const indice = atual ? ids.indexOf(atual) : -1
  const circular = repeticao === 'fila' && indice >= 0
  return {
    indice,
    anterior: indice > 0 ? ids[indice - 1] : circular ? ids.at(-1) : undefined,
    proxima: ids[indice + 1] ?? (circular ? ids[0] : undefined),
  }
}
