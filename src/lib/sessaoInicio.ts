import { licoesAtivas, licoesDoPercurso, percursos } from '../content/percursos'
import { modalidadePratica, praticasDisponiveis, selecionarRevisao } from '../content/revisao'
import { resumirHabilidade, type Tentativa } from './aprendizado'
import { evolucaoDaPeca, type RepertorioPessoal } from './repertorioPessoal'

export interface EtapaDaSessao {
  titulo: string
  destino: string
  minutos: number
}

interface RecursosDaSessao {
  estudo: boolean
  /** Percurso escolhido em Estudo. Sem ele, a sessão fica em Fundamentos. */
  percurso?: string
  repertorio?: RepertorioPessoal
  cantar?: boolean
  eco?: boolean
  sustentacao: boolean
  trilhaVoz: boolean
  tocar: boolean
  acervo: boolean
}

/** Intercala as práticas de voz, propondo a que ficou mais tempo sem aparecer. */
function proximaPraticaVocal(tentativas: readonly Tentativa[], recursos: RecursosDaSessao): EtapaDaSessao | undefined {
  const praticas = [
    { ativa: recursos.sustentacao, habilidade: 'voz.sustentar', titulo: 'Sustente a nota', destino: '#voz/sustentar', minutos: 2 },
    { ativa: recursos.eco, habilidade: 'voz.eco-', titulo: 'Eco', destino: '#voz/eco', minutos: 2 },
    { ativa: recursos.cantar, habilidade: 'cantar.', titulo: 'Cantar uma melodia', destino: '#voz/cantar', minutos: 3 },
  ].filter(({ ativa }) => ativa).map((pratica) => ({
    ...pratica,
    ultima: tentativas.reduce((em, item) => item.habilidade.startsWith(pratica.habilidade) ? Math.max(em, item.em) : em, -1),
  })).sort((a, b) => a.ultima - b.ultima)
  if (!praticas.length) return
  const { titulo, destino, minutos } = praticas[0]
  return { titulo, destino, minutos }
}

/** A música em estudo que ficou mais tempo sem prática. */
function proximaPeca(repertorio: RepertorioPessoal): EtapaDaSessao | undefined {
  const [peca] = repertorio.pecas.filter(({ estado }) => estado === 'estudando' || estado === 'revisar')
    .map((item) => ({ ...item, ultima: evolucaoDaPeca(repertorio, item.id).ultimaPratica ?? 0 })).sort((a, b) => a.ultima - b.ultima)
  return peca && { titulo: `Praticar ${peca.titulo}`, destino: `#repertorio/${peca.id}`, minutos: 3 }
}

export function montarSessao(tentativas: readonly Tentativa[], agora: number, recursos: RecursosDaSessao): EtapaDaSessao[] {
  const etapas: EtapaDaSessao[] = []
  if (recursos.estudo) {
    const licoes = licoesAtivas(recursos.percurso !== undefined)
    const escolhido = percursos.find(({ id }) => id === recursos.percurso)
    const revisao = selecionarRevisao(licoes, tentativas, agora)
    if (revisao) etapas.push({ titulo: `Rever ${revisao.licao.titulo}`, destino: '#estudo/revisar', minutos: 2 })
    const nova = (escolhido ? licoesDoPercurso(escolhido) : licoes).find((licao) => licao.id !== revisao?.licao.id &&
      praticasDisponiveis(licao, tentativas).some((pratica) =>
        resumirHabilidade(tentativas, pratica.habilidade, modalidadePratica(pratica)).tentativas === 0))
    if (nova) etapas.push({ titulo: nova.titulo, destino: `#estudo/${nova.id}`, minutos: 3 })
  }
  const peca = recursos.repertorio && proximaPeca(recursos.repertorio)
  if (peca) etapas.push(peca)
  const voz = proximaPraticaVocal(tentativas, recursos)
  if (voz) etapas.push(voz)
  else if (recursos.trilhaVoz) etapas.push({ titulo: 'Aquecimento e cuidados', destino: '#voz/trilha', minutos: 2 })
  if (etapas.reduce((tempo, etapa) => tempo + etapa.minutos, 0) < 5) {
    if (recursos.tocar) etapas.push({ titulo: 'Praticar um trecho', destino: '#tocar', minutos: 3 })
    else if (recursos.acervo) etapas.push({ titulo: 'Escutar uma faixa com atenção', destino: '#acervo', minutos: 3 })
  }
  return etapas
}
