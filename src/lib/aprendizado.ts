export type IdHabilidade = `${string}.${string}`
export type FonteTentativa = 'tela' | 'midi' | 'microfone'
export type VisualizacaoTocar = 'cascata' | 'pauta' | 'ambos'
export type MaoPratica = 'direita' | 'esquerda' | 'juntas'
export type Modalidade = 'reconhecer' | 'executar'

export interface Tentativa {
  readonly id: string
  readonly aparelhoId: string
  readonly habilidade: IdHabilidade
  readonly em: number
  readonly resultado: 'acerto' | 'com-ajuda'
  readonly fonte: FonteTentativa
  readonly modalidade: Modalidade
  readonly visualizacao?: VisualizacaoTocar
  readonly mao?: MaoPratica
  readonly modoTocar?: 'espera' | 'tempo'
}

export interface ResumoHabilidade {
  dominio: number
  proximaRevisao: number | null
  tentativas: number
}

const DIA = 24 * 60 * 60 * 1000
const RETOMADA = 10 * 60 * 1000
const intervalos = [0, 1, 3, 7, 14, 30]
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i

function normalizarTentativa(valor: unknown): Tentativa | undefined {
  if (!valor || typeof valor !== 'object') return

  const { id, aparelhoId, habilidade, em, resultado, fonte, modalidade, visualizacao, mao, modoTocar } = valor as Record<string, unknown>
  if (
    typeof id !== 'string' || !uuid.test(id) ||
    typeof aparelhoId !== 'string' || !uuid.test(aparelhoId) ||
    typeof habilidade !== 'string' || !/^[\w-]+(?:\.[\w-]+)+$/.test(habilidade) ||
    typeof em !== 'number' || !Number.isSafeInteger(em) || em < 0 || em > 8_640_000_000_000_000 ||
    (resultado !== 'acerto' && resultado !== 'com-ajuda') ||
    (fonte !== 'tela' && fonte !== 'midi' && fonte !== 'microfone') ||
    (modalidade !== 'reconhecer' && modalidade !== 'executar')
  ) return

  return {
    id: id.toLowerCase(), aparelhoId: aparelhoId.toLowerCase(), habilidade: habilidade as IdHabilidade,
    em, resultado, fonte, modalidade,
    ...(visualizacao === 'cascata' || visualizacao === 'pauta' || visualizacao === 'ambos' ? { visualizacao } : {}),
    ...(mao === 'direita' || mao === 'esquerda' || mao === 'juntas' ? { mao } : {}),
    ...(modoTocar === 'espera' || modoTocar === 'tempo' ? { modoTocar } : {}),
  }
}

export function unirTentativas(...colecoes: unknown[]): Tentativa[] {
  const unicas = new Map<string, Tentativa>()
  for (const colecao of colecoes) {
    if (!Array.isArray(colecao)) continue

    for (const valor of colecao) {
      const tentativa = normalizarTentativa(valor)
      if (!tentativa) continue

      const anterior = unicas.get(tentativa.id)
      // Se um arquivo editado contiver duas versões do mesmo UUID, a escolha independe da ordem da importação.
      if (!anterior || JSON.stringify(tentativa) < JSON.stringify(anterior)) {
        unicas.set(tentativa.id, tentativa)
      }
    }
  }
  return [...unicas.values()].sort((a, b) => a.em - b.em || a.id.localeCompare(b.id))
}

// Uma coleção nunca muda depois de criada, então a leitura por habilidade pode ser reaproveitada entre telas.
const porHabilidade = new WeakMap<readonly Tentativa[], Map<IdHabilidade, Tentativa[]>>()

function agrupar(tentativas: readonly Tentativa[]): Map<IdHabilidade, Tentativa[]> {
  let grupos = porHabilidade.get(tentativas)
  if (!grupos) {
    grupos = new Map()
    for (const tentativa of unirTentativas(tentativas)) {
      const grupo = grupos.get(tentativa.habilidade)
      if (grupo) grupo.push(tentativa)
      else grupos.set(tentativa.habilidade, [tentativa])
    }
    porHabilidade.set(tentativas, grupos)
  }
  return grupos
}

export function resumirHabilidade(
  tentativas: readonly Tentativa[],
  habilidade: IdHabilidade,
  modalidade?: Modalidade,
  visualizacao?: VisualizacaoTocar,
): ResumoHabilidade {
  let caixa = 0
  let proximaRevisao: number | null = null
  let proximoAvanco = 0
  let total = 0
  for (const tentativa of agrupar(tentativas).get(habilidade) ?? []) {
    if ((modalidade && tentativa.modalidade !== modalidade) ||
        (visualizacao && tentativa.visualizacao !== visualizacao)) continue

    total += 1
    if (tentativa.resultado === 'com-ajuda') {
      const retomada = tentativa.em + RETOMADA
      proximaRevisao = proximaRevisao === null ? retomada : Math.min(proximaRevisao, retomada)
    } else if (proximaRevisao === null || tentativa.em >= proximaRevisao) {
      if (tentativa.em >= proximoAvanco) {
        caixa = Math.min(caixa + 1, intervalos.length - 1)
        proximoAvanco = tentativa.em + intervalos[caixa] * DIA
      }
      proximaRevisao = proximoAvanco
    }
  }
  return { dominio: caixa / (intervalos.length - 1), proximaRevisao, tentativas: total }
}
