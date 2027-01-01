/**
 * Contrato para um projeto musical de outro app do ecossistema, a começar pelo Serenity, ser praticado no Sirene.
 * Nesta fase o Sirene só guarda a referência. Ele não busca, não abre e não envia nada. Ver docs/REFERENCIAS-SERENITY.md.
 */
export const FORMATO_REFERENCIA = 1

export interface SecaoReferencia {
  nome: string
  compassoInicial: number
  compassos: number
}

export interface ReferenciaExterna {
  formato: number
  origem: 'serenity'
  /** Identificador estável do projeto na origem. Falta quando a pessoa só anotou o nome. */
  projeto?: string
  titulo: string
  versao?: string
  bpm?: number
  compasso?: string
  tom?: string
  secoes?: readonly SecaoReferencia[]
}

function texto(valor: unknown, limite: number): string | undefined {
  return typeof valor === 'string' && valor.trim() ? valor.trim().slice(0, limite) : undefined
}

function inteiro(valor: unknown, minimo: number, maximo: number): number | undefined {
  return typeof valor === 'number' && Number.isInteger(valor) && valor >= minimo && valor <= maximo ? valor : undefined
}

function normalizarSecao(valor: unknown): SecaoReferencia | undefined {
  if (!valor || typeof valor !== 'object') return
  const dados = valor as Record<string, unknown>
  const nome = texto(dados.nome, 80)
  const compassoInicial = inteiro(dados.compassoInicial, 1, 10_000)
  const compassos = inteiro(dados.compassos, 1, 10_000)
  return nome && compassoInicial && compassos ? { nome, compassoInicial, compassos } : undefined
}

/** Aceita o que entende e ignora campos novos, para uma versão futura do formato continuar legível. */
export function normalizarReferencia(valor: unknown): ReferenciaExterna | undefined {
  if (!valor || typeof valor !== 'object') return
  const dados = valor as Record<string, unknown>
  const titulo = texto(dados.titulo, 120)
  const formato = inteiro(dados.formato, 1, 1000)
  if (dados.origem !== 'serenity' || !titulo || !formato) return

  const projeto = texto(dados.projeto, 200)
  const versao = texto(dados.versao, 60)
  const bpm = inteiro(dados.bpm, 20, 400)
  const compasso = typeof dados.compasso === 'string' && /^\d{1,2}\/\d{1,2}$/.test(dados.compasso) ? dados.compasso : undefined
  const tom = texto(dados.tom, 40)
  const secoes = Array.isArray(dados.secoes) ? dados.secoes.slice(0, 200).flatMap((secao) => normalizarSecao(secao) ?? []) : []
  return {
    formato, origem: 'serenity', titulo,
    ...(projeto && { projeto }), ...(versao && { versao }), ...(bpm && { bpm }), ...(compasso && { compasso }), ...(tom && { tom }),
    ...(secoes.length > 0 && { secoes }),
  }
}
