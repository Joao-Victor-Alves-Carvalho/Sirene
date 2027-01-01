import { normalizarReferencia, type ReferenciaExterna } from './referenciaExterna'

export const instrumentos = [
  { id: 'teclado', nome: 'Teclado' }, { id: 'violao', nome: 'Violão' }, { id: 'voz', nome: 'Voz' },
] as const
export type Instrumento = typeof instrumentos[number]['id']

export const estadosPeca = [
  { id: 'na-fila', nome: 'Na fila' }, { id: 'estudando', nome: 'Estudando' },
  { id: 'revisar', nome: 'Revisar' }, { id: 'de-memoria', nome: 'De memória' },
] as const
export type EstadoPeca = typeof estadosPeca[number]['id']

export const comoFoi = [
  { id: 'fluiu', nome: 'Fluiu' }, { id: 'quase', nome: 'Quase lá' }, { id: 'pede-calma', nome: 'Pede mais calma' },
] as const
export type ComoFoi = typeof comoFoi[number]['id']

const autorias = ['propria', 'outra'] as const
const tiposVinculo = ['partitura', 'caderno', 'faixa'] as const

export interface TrechoPraticar {
  id: string
  nome: string
  dificuldade: string
  resolvido: boolean
}

/** Liga a peça a um material que já está no aparelho. O arquivo continua no lugar dele e fora do backup. */
export interface VinculoMaterial {
  tipo: typeof tiposVinculo[number]
  id: string
  nome: string
}

export interface Peca {
  id: string
  titulo: string
  autoria: typeof autorias[number]
  instrumento: Instrumento
  estado: EstadoPeca
  tom: string
  andamentoAlvo?: number
  dificuldades: string
  anotacoes: string
  trechos: readonly TrechoPraticar[]
  vinculos: readonly VinculoMaterial[]
  referencia?: ReferenciaExterna
  criadaEm: number
  atualizadaEm: number
}

/** Anotação de uma prática. Como as tentativas, é imutável e se une por UUID. */
export interface RegistroPratica {
  id: string
  aparelhoId: string
  em: number
  pecaId?: string
  trechoId?: string
  instrumento: Instrumento
  atividade: string
  bpm?: number
  como: ComoFoi
  nota: string
}

export interface RepertorioPessoal {
  pecas: readonly Peca[]
  registros: readonly RegistroPratica[]
  /** Peças e anotações apagadas, com o instante. Impede que um backup antigo traga de volta o que foi excluído. */
  removidos: Readonly<Record<string, number>>
}

const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i

function objeto(valor: unknown): Record<string, unknown> | undefined {
  return valor !== null && typeof valor === 'object' && !Array.isArray(valor) ? valor as Record<string, unknown> : undefined
}

const texto = (valor: unknown, limite: number) => typeof valor === 'string' ? valor.slice(0, limite) : ''
const instante = (valor: unknown) => typeof valor === 'number' && Number.isSafeInteger(valor) && valor >= 0 && valor <= 8_640_000_000_000_000 ? valor : undefined
const identificador = (valor: unknown) => typeof valor === 'string' && uuid.test(valor) ? valor.toLowerCase() : undefined
const andamento = (valor: unknown) => typeof valor === 'number' && Number.isInteger(valor) && valor >= 20 && valor <= 400 ? valor : undefined

function opcao<T extends string>(valor: unknown, opcoes: readonly T[], padrao: T): T {
  return opcoes.find((item) => item === valor) ?? padrao
}

const idsInstrumento = instrumentos.map(({ id }) => id)
const idsEstado = estadosPeca.map(({ id }) => id)
const idsComo = comoFoi.map(({ id }) => id)

function normalizarPeca(valor: unknown): Peca | undefined {
  const dados = objeto(valor)
  const id = identificador(dados?.id)
  const titulo = texto(dados?.titulo, 120).trim()
  const criadaEm = instante(dados?.criadaEm)
  if (!dados || !id || !titulo || criadaEm === undefined) return

  const trechos = Array.isArray(dados.trechos) ? dados.trechos.flatMap((item): TrechoPraticar[] => {
    const trecho = objeto(item)
    const idTrecho = identificador(trecho?.id)
    const nome = texto(trecho?.nome, 120).trim()
    return trecho && idTrecho && nome ? [{ id: idTrecho, nome, dificuldade: texto(trecho.dificuldade, 500), resolvido: trecho.resolvido === true }] : []
  }) : []
  const vinculos = Array.isArray(dados.vinculos) ? dados.vinculos.flatMap((item): VinculoMaterial[] => {
    const vinculo = objeto(item)
    const tipo = tiposVinculo.find((aceito) => aceito === vinculo?.tipo)
    const idVinculo = texto(vinculo?.id, 300)
    return tipo && idVinculo ? [{ tipo, id: idVinculo, nome: texto(vinculo?.nome, 200) || 'Material sem nome' }] : []
  }) : []
  const referencia = normalizarReferencia(dados.referencia)
  const andamentoAlvo = andamento(dados.andamentoAlvo)
  return {
    id, titulo, criadaEm, atualizadaEm: Math.max(criadaEm, instante(dados.atualizadaEm) ?? 0),
    autoria: opcao(dados.autoria, autorias, 'outra'),
    instrumento: opcao(dados.instrumento, idsInstrumento, 'teclado'),
    estado: opcao(dados.estado, idsEstado, 'estudando'),
    tom: texto(dados.tom, 40), dificuldades: texto(dados.dificuldades, 2000), anotacoes: texto(dados.anotacoes, 4000),
    trechos, vinculos, ...(andamentoAlvo && { andamentoAlvo }), ...(referencia && { referencia }),
  }
}

function normalizarRegistro(valor: unknown): RegistroPratica | undefined {
  const dados = objeto(valor)
  const id = identificador(dados?.id)
  const aparelhoId = identificador(dados?.aparelhoId)
  const em = instante(dados?.em)
  if (!dados || !id || !aparelhoId || em === undefined) return

  const pecaId = identificador(dados.pecaId)
  const trechoId = identificador(dados.trechoId)
  const bpm = andamento(dados.bpm)
  return {
    id, aparelhoId, em, instrumento: opcao(dados.instrumento, idsInstrumento, 'teclado'),
    atividade: texto(dados.atividade, 200), como: opcao(dados.como, idsComo, 'quase'), nota: texto(dados.nota, 1000),
    ...(pecaId && { pecaId }), ...(trechoId && { trechoId }), ...(bpm && { bpm }),
  }
}

/** Une coleções de qualquer origem. A peça editada por último vence e as anotações se somam. */
export function unirRepertorios(...colecoes: unknown[]): RepertorioPessoal {
  const pecas = new Map<string, Peca>()
  const registros = new Map<string, RegistroPratica>()
  const removidos = new Map<string, number>()
  for (const colecao of colecoes) {
    const dados = objeto(colecao)
    if (!dados) continue
    for (const [chave, valor] of Object.entries(objeto(dados.removidos) ?? {})) {
      const id = identificador(chave)
      const em = instante(valor)
      if (id && em !== undefined) removidos.set(id, Math.max(em, removidos.get(id) ?? 0))
    }
    for (const valor of Array.isArray(dados.pecas) ? dados.pecas : []) {
      const peca = normalizarPeca(valor)
      if (!peca) continue
      const anterior = pecas.get(peca.id)
      // O desempate pelo conteúdo deixa o resultado igual em qualquer ordem de importação.
      if (!anterior || peca.atualizadaEm > anterior.atualizadaEm ||
          (peca.atualizadaEm === anterior.atualizadaEm && JSON.stringify(peca) < JSON.stringify(anterior))) pecas.set(peca.id, peca)
    }
    for (const valor of Array.isArray(dados.registros) ? dados.registros : []) {
      const registro = normalizarRegistro(valor)
      if (!registro) continue
      const anterior = registros.get(registro.id)
      if (!anterior || JSON.stringify(registro) < JSON.stringify(anterior)) registros.set(registro.id, registro)
    }
  }
  const ficou = (id: string | undefined) => id === undefined || !removidos.has(id)
  return {
    pecas: [...pecas.values()].filter(({ id }) => ficou(id)).sort((a, b) => a.criadaEm - b.criadaEm || a.id.localeCompare(b.id)),
    registros: [...registros.values()].filter(({ id, pecaId }) => ficou(id) && ficou(pecaId)).sort((a, b) => a.em - b.em || a.id.localeCompare(b.id)),
    removidos: Object.fromEntries([...removidos].sort(([a], [b]) => a.localeCompare(b))),
  }
}

export function guardarPeca(repertorio: RepertorioPessoal, peca: Peca, agora: number): RepertorioPessoal {
  const anterior = repertorio.pecas.find(({ id }) => id === peca.id)
  return unirRepertorios(repertorio, { pecas: [{ ...peca, atualizadaEm: Math.max(agora, (anterior?.atualizadaEm ?? 0) + 1) }] })
}

export const anotarPratica = (repertorio: RepertorioPessoal, registro: RegistroPratica) => unirRepertorios(repertorio, { registros: [registro] })

/** Serve para peça e para anotação. Apagar uma peça apaga também o histórico dela. */
export const removerDoRepertorio = (repertorio: RepertorioPessoal, id: string, agora: number) => unirRepertorios(repertorio, { removidos: { [id]: agora } })

export interface EvolucaoPeca {
  registros: readonly RegistroPratica[]
  primeiro?: number
  atual?: number
  ultimaPratica?: number
}

/** O andamento atual é o do último registro em que o trecho fluiu ou quase fluiu. Um dia difícil não apaga o caminho. */
export function evolucaoDaPeca({ registros }: RepertorioPessoal, pecaId: string, trechoId?: string): EvolucaoPeca {
  const daPeca = registros.filter((registro) => registro.pecaId === pecaId && (trechoId === undefined || registro.trechoId === trechoId))
  const comAndamento = daPeca.filter(({ bpm }) => bpm !== undefined)
  const firmes = comAndamento.filter(({ como }) => como !== 'pede-calma')
  return {
    registros: [...daPeca].reverse(),
    primeiro: comAndamento[0]?.bpm,
    atual: (firmes.at(-1) ?? comAndamento.at(-1))?.bpm,
    ultimaPratica: daPeca.at(-1)?.em,
  }
}
