import { habilidadesFundamentos, licoesFundamentos } from '../content/fundamentos'
import type { MusicaTocar } from '../content/repertorioTocar'
import { modalidadePratica } from '../content/revisao'
import { habilidadeDeCanto, habilidadeDeEco, TAMANHOS_ECO } from './cantar'
import { resumirHabilidade, type IdHabilidade, type Modalidade, type Tentativa, type VisualizacaoTocar } from './aprendizado'

interface LinhaHabilidade {
  nome: string
  nivel: string
  revisao: boolean
}

interface EntradaMapa {
  id: IdHabilidade
  nome: string
  linhas: LinhaHabilidade[]
}

const modalidades: Record<Modalidade, string> = { reconhecer: 'Reconhece', executar: 'Executa' }
const visualizacoes: Record<VisualizacaoTocar, string> = {
  cascata: 'Toca com Cascata', pauta: 'Lê na Pauta', ambos: 'Pauta e Cascata juntas',
}

function descrever(dados: ReturnType<typeof resumirHabilidade>, nome: string, agora: number): LinhaHabilidade {
  const nivel = dados.dominio === 1 ? 'Bem consolidada'
    : dados.dominio >= 0.4 ? 'Em consolidação'
    : dados.tentativas > 0 ? 'Em prática'
    : 'Ainda não praticada'
  return { nome, nivel, revisao: dados.proximaRevisao !== null && dados.proximaRevisao <= agora }
}

const praticas = licoesFundamentos.flatMap((licao) => licao.praticas)

export function montarMapa(
  tentativas: readonly Tentativa[],
  agora: number,
  opcoes: { estudo: boolean; sustentacao: boolean; eco?: boolean; canto?: readonly MusicaTocar[]; musicas: readonly MusicaTocar[]; cascata: boolean },
) {
  const historico = new Map<IdHabilidade, Tentativa[]>()
  for (const tentativa of tentativas) {
    const atual = historico.get(tentativa.habilidade) ?? []
    atual.push(tentativa)
    historico.set(tentativa.habilidade, atual)
  }
  const fundamentos = opcoes.estudo ? habilidadesFundamentos.map(({ id, nome }): EntradaMapa => {
    const modos = new Set(praticas.filter(({ habilidade }) => habilidade === id).map(modalidadePratica))
    const linhas = [...modos].map((modo) => descrever(resumirHabilidade(historico.get(id) ?? [], id, modo), modalidades[modo], agora))
    return { id, nome, linhas }
  }) : []
  const voz: EntradaMapa[] = opcoes.sustentacao ? [{
    id: 'voz.sustentar', nome: 'Sustentação vocal',
    linhas: [descrever(resumirHabilidade(historico.get('voz.sustentar') ?? [], 'voz.sustentar', 'executar'), modalidades.executar, agora)],
  }] : []
  if (opcoes.eco) voz.push({
    id: 'voz.eco', nome: 'Eco de ouvido',
    linhas: TAMANHOS_ECO.map((tamanho) => {
      const id = habilidadeDeEco(tamanho)
      return descrever(resumirHabilidade(historico.get(id) ?? [], id), `${tamanho} notas`, agora)
    }),
  })
  const cantar = (opcoes.canto ?? []).flatMap((musica) => musica.trechos.map((trecho): EntradaMapa => ({
    id: habilidadeDeCanto(trecho.habilidade), nome: `${musica.titulo} · ${trecho.nome}`,
    linhas: [false, true].map((memoria) => {
      const id = habilidadeDeCanto(trecho.habilidade, memoria)
      return descrever(resumirHabilidade(historico.get(id) ?? [], id), memoria ? 'Canta de memória' : 'Canta com as notas', agora)
    }),
  })))
  const tocar = opcoes.musicas.flatMap((musica) => musica.trechos.map((trecho): EntradaMapa => {
    const modos: VisualizacaoTocar[] = opcoes.cascata ? ['cascata', 'pauta', 'ambos'] : ['pauta']
    // O histórico de uma visualização continua acessível mesmo com o beta correspondente desligado.
    const tentativasDoTrecho = historico.get(trecho.habilidade) ?? []
    for (const { visualizacao } of tentativasDoTrecho) {
      if (visualizacao && !modos.includes(visualizacao)) modos.push(visualizacao)
    }
    const linhas = modos.map((modo) => descrever(resumirHabilidade(tentativasDoTrecho, trecho.habilidade, 'executar', modo), visualizacoes[modo], agora))
    return { id: trecho.habilidade, nome: `${musica.titulo} · ${trecho.nome}`, linhas }
  }))
  return [
    { id: 'Fundamentos', entradas: fundamentos },
    { id: 'Voz', entradas: voz },
    { id: 'Cantar', entradas: cantar },
    { id: 'Tocar', entradas: tocar },
  ].filter(({ entradas }) => entradas.length > 0)
}
