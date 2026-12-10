import { resumirHabilidade, type Modalidade, type Tentativa } from '../lib/aprendizado'
import type { Licao, Pratica } from './modelo'

const DOMINIO_PARA_AMPLIAR = 0.4

export function praticasDisponiveis(licao: Licao, tentativas: readonly Tentativa[]): Pratica[] {
  return licao.praticas.filter(({ depoisDe }) => !depoisDe || depoisDe.every(
    (habilidade) => resumirHabilidade(tentativas, habilidade, 'reconhecer').dominio >= DOMINIO_PARA_AMPLIAR,
  ))
}

export function modalidadePratica(pratica: Pratica): Modalidade {
  return pratica.tipo === 'escolha' || pratica.tipo === 'escuta' ? 'reconhecer' : 'executar'
}

function resumirPraticas(licao: Licao, tentativas: readonly Tentativa[]) {
  const unicas = new Map<string, Pratica>()
  for (const pratica of praticasDisponiveis(licao, tentativas)) {
    const chave = `${pratica.habilidade}/${modalidadePratica(pratica)}`
    if (!unicas.has(chave)) unicas.set(chave, pratica)
  }
  return [...unicas.values()].map((pratica) => ({
    pratica,
    ...resumirHabilidade(tentativas, pratica.habilidade, modalidadePratica(pratica)),
  }))
}

export function resumoDaLicao(licao: Licao, tentativas: readonly Tentativa[], agora: number) {
  const praticas = resumirPraticas(licao, tentativas)
  const nivel = praticas.length > 0 && praticas.every(({ dominio }) => dominio === 1) ? 'Bem consolidada'
    : praticas.some(({ dominio }) => dominio >= DOMINIO_PARA_AMPLIAR) ? 'Em consolidação'
    : praticas.some((item) => item.tentativas > 0) ? 'Em prática'
    : 'Ainda não praticada'
  return {
    nivel,
    revisaoDisponivel: praticas.some(({ proximaRevisao }) => proximaRevisao !== null && proximaRevisao <= agora),
  }
}

export function selecionarRevisao(licoes: readonly Licao[], tentativas: readonly Tentativa[], agora: number) {
  let revisao: { licao: Licao; praticas: Pratica[]; prazo: number } | undefined
  for (const licao of licoes) {
    const praticas: Pratica[] = []
    let prazo = Infinity
    for (const { pratica, proximaRevisao } of resumirPraticas(licao, tentativas)) {
      if (proximaRevisao !== null && proximaRevisao <= agora) {
        praticas.push(pratica)
        prazo = Math.min(prazo, proximaRevisao)
      }
    }
    if (praticas.length && (!revisao || prazo < revisao.prazo)) revisao = { licao, praticas, prazo }
  }
  return revisao
}
