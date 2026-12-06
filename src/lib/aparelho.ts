import type { Tentativa } from './aprendizado'

const CHAVE_APARELHO = 'sirene.aparelho'
let idDaSessao: string | undefined

export function identificarAparelho(): string {
  if (idDaSessao) return idDaSessao

  try {
    idDaSessao = localStorage.getItem(CHAVE_APARELHO) ?? crypto.randomUUID()
    localStorage.setItem(CHAVE_APARELHO, idDaSessao)
    return idDaSessao
  } catch {
    idDaSessao ??= crypto.randomUUID()
    return idDaSessao
  }
}

export function criarTentativa(dados: Omit<Tentativa, 'id' | 'aparelhoId' | 'em'>): Tentativa {
  return { ...dados, id: crypto.randomUUID(), aparelhoId: identificarAparelho(), em: Date.now() }
}
