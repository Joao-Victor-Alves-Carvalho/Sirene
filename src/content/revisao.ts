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

export function selecionarRevisao(licoes: readonly Licao[], tentativas: readonly Tentativa[], agora: number) {
  let revisao: { licao: Licao; praticas: Pratica[]; prazo: number } | undefined
  for (const licao of licoes) {
    const escolher = new Map<string, Pratica>()
    for (const pratica of praticasDisponiveis(licao, tentativas)) {
      const chave = `${pratica.habilidade}/${modalidadePratica(pratica)}`
      if (!escolher.has(chave)) escolher.set(chave, pratica)
    }

    const praticas: Pratica[] = []
    let prazo = Infinity
    for (const pratica of escolher.values()) {
      const data = resumirHabilidade(tentativas, pratica.habilidade, modalidadePratica(pratica)).proximaRevisao
      if (data !== null && data <= agora) {
        praticas.push(pratica)
        prazo = Math.min(prazo, data)
      }
    }
    if (praticas.length && (!revisao || prazo < revisao.prazo)) revisao = { licao, praticas, prazo }
  }
  return revisao
}
