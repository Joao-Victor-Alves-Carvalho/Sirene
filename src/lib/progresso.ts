import { unirTentativas, type Tentativa } from './aprendizado'

import { normalizarExtensaoVocal, type ExtensaoVocal } from './exerciciosVoz'
import { unirRepertorios, type RepertorioPessoal } from './repertorioPessoal'

export const CHAVE_PROGRESSO = 'sirene.progress'
// A versão 4 acrescentou o repertório pessoal. Os formatos anteriores continuam sendo lidos.
const VERSAO_PROGRESSO = 4
export type Tema = 'sistema' | 'claro' | 'escuro'

export interface Progresso extends Record<string, unknown> {
  versao: number
  habilidades: Record<string, unknown>
  tentativas: readonly Tentativa[]
  extensaoVocal?: ExtensaoVocal
  repertorio: RepertorioPessoal
  ajustes: Record<string, unknown> & {
    tema: Tema
    betas: Record<string, unknown>
  }
}

function registro(valor: unknown): Record<string, unknown> | undefined {
  if (valor !== null && typeof valor === 'object' && !Array.isArray(valor)) {
    return valor as Record<string, unknown>
  }
}

function normalizarVersao(valor: unknown): number {
  return typeof valor === 'number' && Number.isSafeInteger(valor)
    ? Math.max(VERSAO_PROGRESSO, valor)
    : VERSAO_PROGRESSO
}

export function normalizeProgress(valor: unknown): Progresso {
  const dados = registro(valor) ?? {}
  const ajustes = registro(dados.ajustes) ?? {}
  const { tema } = ajustes
  const extensaoVocal = normalizarExtensaoVocal(dados.extensaoVocal)

  return {
    ...dados,
    versao: normalizarVersao(dados.versao),
    habilidades: registro(dados.habilidades) ?? {},
    tentativas: unirTentativas(dados.tentativas),
    extensaoVocal,
    repertorio: unirRepertorios(dados.repertorio),
    ajustes: {
      ...ajustes,
      tema: tema === 'claro' || tema === 'escuro' ? tema : 'sistema',
      betas: registro(ajustes.betas) ?? {},
    },
  }
}

function mesclarRegistros(
  base: Record<string, unknown>, preferido: Record<string, unknown>,
): Record<string, unknown> {
  const uniao = { ...base, ...preferido }
  for (const chave of Object.keys(preferido)) {
    const anterior = registro(base[chave])
    const recebido = registro(preferido[chave])
    if (anterior && recebido) uniao[chave] = mesclarRegistros(anterior, recebido)
  }
  return uniao
}

export function mergeProgress(a: unknown, b: unknown): Progresso {
  const atual = registro(a) ?? {}
  const backup = registro(b) ?? {}
  const habilidades = mesclarRegistros(registro(backup.habilidades) ?? {}, registro(atual.habilidades) ?? {})
  const ajustes = mesclarRegistros(registro(atual.ajustes) ?? {}, registro(backup.ajustes) ?? {})
  const uniao = mesclarRegistros(backup, atual)

  return normalizeProgress({
    ...uniao,
    versao: Math.max(normalizarVersao(atual.versao), normalizarVersao(backup.versao)),
    habilidades,
    ajustes,
    tentativas: unirTentativas(atual.tentativas, backup.tentativas),
    extensaoVocal: normalizarExtensaoVocal(atual.extensaoVocal) ?? normalizarExtensaoVocal(backup.extensaoVocal),
    repertorio: unirRepertorios(atual.repertorio, backup.repertorio),
  })
}

export function registrarTentativa(progresso: Progresso, tentativa: Tentativa): Progresso {
  return { ...progresso, tentativas: unirTentativas(progresso.tentativas, [tentativa]) }
}

export function importarProgresso(texto: string): Record<string, unknown> {
  const dados = registro(JSON.parse(texto))
  if (!dados || (!registro(dados.habilidades) && !registro(dados.ajustes) && !Array.isArray(dados.tentativas))) {
    throw new Error('Este arquivo não é um backup do Sirene.')
  }
  return dados
}

export function carregarProgresso(): { dados: Progresso; aviso: string } {
  try {
    return { dados: normalizeProgress(JSON.parse(localStorage.getItem(CHAVE_PROGRESSO) ?? 'null')), aviso: '' }
  } catch {
    return { dados: normalizeProgress(null), aviso: 'Não foi possível ler o progresso salvo. Você pode importar um backup em Ajustes.' }
  }
}

export function salvarProgresso(dados: Progresso): void {
  localStorage.setItem(CHAVE_PROGRESSO, JSON.stringify(dados))
}
