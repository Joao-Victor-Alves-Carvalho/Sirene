import { describe, expect, it, vi } from 'vitest'
import type { ComandoReproducao } from './nativo'
import { criarMetadados, criarSessaoAndroid } from './sessaoMidia'

const espera = () => new Promise((pronto) => setTimeout(pronto))
const faixa = (title: string, src = 'capa.webp') => // O Node, como a WebView, não tem MediaMetadata.
  criarMetadados({ title, artist: 'Eu', album: 'Acervo', artwork: [{ src }] })

function montar() {
  let tempo = 0
  let comandar: (comando: ComandoReproducao) => void = () => {}
  const plugin = {
    atualizar: vi.fn(async () => {}),
    definirCapa: vi.fn(async () => {}),
    encerrar: vi.fn(async () => {}),
    addListener: vi.fn(async (_evento: 'comando', ouvir: typeof comandar) => {
      comandar = ouvir
      return { remove: async () => {} }
    }),
  }
  const sessao = criarSessaoAndroid(plugin, { agora: () => tempo, prepararCapa: async (endereco) => `jpeg:${endereco}` })
  return { sessao, plugin, avancar: (ms: number) => { tempo += ms }, comandar: (comando: ComandoReproducao) => comandar(comando) }
}

describe('Sessão de mídia no Android', () => {
  it('reúne as mudanças do mesmo instante em um envio', async () => {
    const { sessao, plugin } = montar()
    sessao.metadata = faixa('Primeira')
    sessao.playbackState = 'playing'
    sessao.setPositionState({ duration: 120, position: 0, playbackRate: 1 })
    await espera()
    expect(plugin.atualizar).toHaveBeenCalledTimes(1)
    expect(plugin.atualizar).toHaveBeenCalledWith({
      titulo: 'Primeira', artista: 'Eu', album: 'Acervo', tocando: true, posicao: 0, duracao: 120, velocidade: 1,
    })
    expect(plugin.definirCapa).toHaveBeenCalledWith({ imagem: 'jpeg:capa.webp' })
  })

  it('só envia a posição quando ela foge do andamento previsto', async () => {
    const { sessao, plugin, avancar } = montar()
    sessao.metadata = faixa('Primeira')
    sessao.playbackState = 'playing'
    sessao.setPositionState({ duration: 120, position: 0, playbackRate: 0.5 })
    await espera()
    plugin.atualizar.mockClear()

    for (let i = 1; i <= 20; i++) {
      avancar(250)
      sessao.setPositionState({ duration: 120, position: i * 0.125, playbackRate: 0.5 })
    }
    await espera()
    expect(plugin.atualizar).not.toHaveBeenCalled()

    sessao.setPositionState({ duration: 120, position: 60, playbackRate: 0.5 })
    await espera()
    expect(plugin.atualizar).toHaveBeenCalledWith(expect.objectContaining({ posicao: 60 }))
  })

  it('leva os botões do sistema às ações registradas pelo player', () => {
    const { sessao, comandar } = montar()
    const buscar = vi.fn()
    sessao.setActionHandler('seekto', buscar)
    comandar({ acao: 'seekto', posicao: 42 })
    expect(buscar).toHaveBeenCalledWith({ action: 'seekto', seekTime: 42 })
    sessao.setActionHandler('seekto', null)
    comandar({ acao: 'seekto', posicao: 50 })
    expect(buscar).toHaveBeenCalledTimes(1)
  })

  it('encerra a notificação e reenvia a capa quando o player volta', async () => {
    const { sessao, plugin } = montar()
    sessao.metadata = faixa('Primeira')
    sessao.playbackState = 'playing'
    await espera()
    sessao.metadata = null
    sessao.playbackState = 'none'
    expect(plugin.encerrar).toHaveBeenCalledTimes(1)
    sessao.metadata = faixa('Primeira')
    sessao.playbackState = 'playing'
    await espera()
    expect(plugin.definirCapa).toHaveBeenCalledTimes(2)
  })
})
