export const CHAVE_PROGRESSO = 'sirene.progress'
export type Tema = 'sistema' | 'claro' | 'escuro'

export interface Progresso extends Record<string, unknown> {
  versao: number
  habilidades: Record<string, unknown>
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

export function normalizeProgress(valor: unknown): Progresso {
  const dados = registro(valor) ?? {}
  const ajustes = registro(dados.ajustes) ?? {}
  const { tema } = ajustes

  return {
    ...dados,
    versao: typeof dados.versao === 'number' && Number.isSafeInteger(dados.versao) && dados.versao >= 1
      ? dados.versao
      : 1,
    habilidades: registro(dados.habilidades) ?? {},
    ajustes: {
      ...ajustes,
      tema: tema === 'claro' || tema === 'escuro' ? tema : 'sistema',
      betas: registro(ajustes.betas) ?? {},
    },
  }
}

export function importarProgresso(texto: string): Progresso {
  const dados = registro(JSON.parse(texto))
  if (!dados || (!registro(dados.habilidades) && !registro(dados.ajustes))) {
    throw new Error('Este arquivo não é um backup do Sirène.')
  }
  return normalizeProgress(dados)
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
