import { noAndroid, reproducaoNativa, type EstadoReproducao, type PluginReproducao } from './nativo'

export type SessaoMidia = Pick<MediaSession, 'playbackState' | 'setActionHandler' | 'setPositionState'> & {
  metadata: MediaMetadata | null
}

/** Diferença tolerada entre a posição real e a que o sistema calcula sozinho. */
const DESVIO = 1.5

interface Ambiente {
  agora: () => number
  prepararCapa: (endereco: string) => Promise<string>
}

/**
 * A WebView do Android não mostra a Media Session do navegador. Esta sessão tem a mesma forma e fala com o
 * serviço nativo, que cuida da notificação, da tela bloqueada e dos botões do fone.
 */
export function criarSessaoAndroid(plugin: PluginReproducao, { agora, prepararCapa }: Ambiente): SessaoMidia {
  const acoes = new Map<MediaSessionAction, MediaSessionActionHandler>()
  let metadados: MediaMetadata | null = null
  let estado: MediaSessionPlaybackState = 'none'
  let ponto = { posicao: 0, duracao: 0, velocidade: 1, em: 0 }
  let capa = ''
  let pendente = false

  void plugin.addListener('comando', ({ acao, posicao }) => {
    acoes.get(acao)?.({ action: acao, seekTime: posicao })
  }).catch(() => {})

  function posicaoPrevista() {
    const andou = estado === 'playing' ? (agora() - ponto.em) / 1000 * ponto.velocidade : 0
    return ponto.posicao + andou
  }

  // Título, situação e posição mudam no mesmo instante ao trocar de faixa. Um envio basta.
  function enviar() {
    if (pendente) return
    pendente = true
    queueMicrotask(() => {
      pendente = false
      if (!metadados || estado === 'none') return
      void plugin.atualizar({
        titulo: metadados.title, artista: metadados.artist, album: metadados.album,
        tocando: estado === 'playing',
        posicao: posicaoPrevista(), duracao: ponto.duracao, velocidade: ponto.velocidade,
      } satisfies EstadoReproducao).catch(() => {})
    })
  }

  function enviarCapa(endereco: string) {
    if (!endereco || endereco === capa) return
    capa = endereco
    void prepararCapa(endereco)
      .then((imagem) => { if (capa === endereco) return plugin.definirCapa({ imagem }) })
      .catch(() => {})
  }

  return {
    get metadata() { return metadados },
    set metadata(novos) {
      metadados = novos
      if (!novos) return
      enviarCapa(novos.artwork[0]?.src ?? '')
      enviar()
    },
    get playbackState() { return estado },
    set playbackState(novo) {
      if (novo === estado) return
      ponto = { ...ponto, posicao: posicaoPrevista(), em: agora() }
      estado = novo
      if (novo !== 'none') enviar()
      else {
        capa = ''
        void plugin.encerrar().catch(() => {})
      }
    },
    setActionHandler(acao, funcao) {
      if (funcao) acoes.set(acao, funcao)
      else acoes.delete(acao)
    },
    setPositionState(novo) {
      if (!novo) {
        ponto = { posicao: 0, duracao: 0, velocidade: 1, em: agora() }
        return
      }
      const { duration: duracao = 0, position: posicao = 0, playbackRate: velocidade = 1 } = novo
      const esperado = posicaoPrevista()
      const mudou = duracao !== ponto.duracao || velocidade !== ponto.velocidade || Math.abs(posicao - esperado) > DESVIO
      ponto = { posicao, duracao, velocidade, em: agora() }
      if (mudou) enviar()
    },
  }
}

/** A WebView do Android também não tem a classe MediaMetadata, e a sessão nativa só precisa dos campos. */
export function criarMetadados(dados: MediaMetadataInit): MediaMetadata {
  return typeof MediaMetadata === 'function'
    ? new MediaMetadata(dados)
    : { title: '', artist: '', album: '', artwork: [], ...dados } as MediaMetadata
}

async function reduzirCapa(endereco: string): Promise<string> {
  const lado = 512
  const imagem = await createImageBitmap(await (await fetch(endereco)).blob())
  const escala = Math.min(1, lado / Math.max(imagem.width, imagem.height))
  const tela = document.createElement('canvas')
  tela.width = Math.max(1, Math.round(imagem.width * escala))
  tela.height = Math.max(1, Math.round(imagem.height * escala))
  tela.getContext('2d')!.drawImage(imagem, 0, 0, tela.width, tela.height)
  imagem.close()
  return tela.toDataURL('image/jpeg', 0.86)
}

export const sessaoMidia: SessaoMidia | undefined = noAndroid
  ? criarSessaoAndroid(reproducaoNativa, { agora: () => performance.now(), prepararCapa: reduzirCapa })
  : typeof MediaMetadata === 'function' ? navigator.mediaSession : undefined
