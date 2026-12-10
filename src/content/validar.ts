import { prepararEscolha } from '../lib/variarEscolha'
import type { Habilidade, Licao } from './modelo'

function repetidos(ids: readonly string[]): string[] {
  return [...new Set(ids.filter((id, indice) => ids.indexOf(id) !== indice))]
}

export function validarConteudo(habilidades: readonly Habilidade[], licoes: readonly Licao[]): string[] {
  const idsHabilidades = new Set(habilidades.map(({ id }) => id))
  const erros = [
    ...repetidos(habilidades.map(({ id }) => id)).map((id) => `Habilidade repetida: ${id}`),
    ...repetidos(licoes.map(({ id }) => id)).map((id) => `Lição repetida: ${id}`),
    ...repetidos(licoes.flatMap(({ praticas }) => praticas.map(({ id }) => id))).map((id) => `Prática repetida: ${id}`),
  ]

  for (const licao of licoes) {
    if (!idsHabilidades.has(licao.habilidade)) erros.push(`Lição sem habilidade cadastrada: ${licao.id}`)
    if (licao.paginas.length === 0) erros.push(`Lição sem explicação: ${licao.id}`)
    if (!licao.praticas.some(({ habilidade }) => habilidade === licao.habilidade)) {
      erros.push(`Lição sem prática da habilidade principal: ${licao.id}`)
    }
    for (const pratica of licao.praticas) {
      if (pratica.depoisDe?.some((id) => !idsHabilidades.has(id))) erros.push(`Pré-requisito sem habilidade cadastrada: ${pratica.id}`)
      if (!idsHabilidades.has(pratica.habilidade)) erros.push(`Prática sem habilidade cadastrada: ${pratica.id}`)
      if (pratica.tipo === 'escolha') {
        const { opcoes, resposta } = prepararEscolha(pratica, 0)
        if (!opcoes.includes(resposta)) erros.push(`Resposta ausente nas opções: ${pratica.id}`)
        if (new Set(opcoes).size !== opcoes.length) erros.push(`Opções repetidas: ${pratica.id}`)
      }
    }
  }
  return erros
}
