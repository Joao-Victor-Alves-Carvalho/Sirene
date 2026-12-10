import { licoesFundamentos } from '../content/fundamentos'
import { modalidadePratica, praticasDisponiveis, selecionarRevisao } from '../content/revisao'
import { resumirHabilidade, type Tentativa } from './aprendizado'

export interface EtapaDaSessao {
  titulo: string
  destino: string
  minutos: number
}

interface RecursosDaSessao {
  estudo: boolean
  sustentacao: boolean
  trilhaVoz: boolean
  tocar: boolean
  acervo: boolean
}

export function montarSessao(tentativas: readonly Tentativa[], agora: number, recursos: RecursosDaSessao): EtapaDaSessao[] {
  const etapas: EtapaDaSessao[] = []
  if (recursos.estudo) {
    const revisao = selecionarRevisao(licoesFundamentos, tentativas, agora)
    if (revisao) etapas.push({ titulo: `Rever ${revisao.licao.titulo}`, destino: '#estudo/revisar', minutos: 2 })
    const nova = licoesFundamentos.find((licao) => licao.id !== revisao?.licao.id &&
      praticasDisponiveis(licao, tentativas).some((pratica) =>
        resumirHabilidade(tentativas, pratica.habilidade, modalidadePratica(pratica)).tentativas === 0))
    if (nova) etapas.push({ titulo: nova.titulo, destino: `#estudo/${nova.id}`, minutos: 3 })
  }
  if (recursos.sustentacao) etapas.push({ titulo: 'Sustente a nota', destino: '#voz/sustentar', minutos: 2 })
  else if (recursos.trilhaVoz) etapas.push({ titulo: 'Aquecimento e cuidados', destino: '#voz/trilha', minutos: 2 })
  if (etapas.reduce((tempo, etapa) => tempo + etapa.minutos, 0) < 5) {
    if (recursos.tocar) etapas.push({ titulo: 'Praticar um trecho', destino: '#tocar', minutos: 3 })
    else if (recursos.acervo) etapas.push({ titulo: 'Escutar uma faixa com atenção', destino: '#acervo', minutos: 3 })
  }
  return etapas
}
