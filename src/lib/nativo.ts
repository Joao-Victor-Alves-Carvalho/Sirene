import { Capacitor, registerPlugin, SystemBars, SystemBarsStyle, type PluginListenerHandle } from '@capacitor/core'

/** O APK abre o mesmo app da web e acrescenta os plugins de android/app/src/main/java. */
export const noAndroid = Capacitor.getPlatform() === 'android'

export interface AparelhoMidi {
  id: string
  nome: string
}

export interface MensagemMidi {
  origem: string
  dados: number[]
  /** Milissegundos entre o toque na tecla e a saída do Android. */
  atraso: number
}

interface PluginMidi {
  ligar: () => Promise<{ disponivel: boolean; aparelhos: AparelhoMidi[] }>
  desligar: () => Promise<void>
  addListener: ((evento: 'mensagem', ouvir: (mensagem: MensagemMidi) => void) => Promise<PluginListenerHandle>) &
    ((evento: 'aparelhos', ouvir: (lista: { aparelhos: AparelhoMidi[] }) => void) => Promise<PluginListenerHandle>)
}

export interface EstadoReproducao {
  titulo: string
  artista: string
  album: string
  tocando: boolean
  posicao: number
  duracao: number
  velocidade: number
}

export interface ComandoReproducao {
  acao: MediaSessionAction
  posicao?: number
}

export interface PluginReproducao {
  atualizar: (estado: EstadoReproducao) => Promise<void>
  definirCapa: (capa: { imagem: string }) => Promise<void>
  encerrar: () => Promise<void>
  addListener: (evento: 'comando', ouvir: (comando: ComandoReproducao) => void) => Promise<PluginListenerHandle>
}

export interface ArquivoNativo {
  id: string
  nome: string
  tipo: string
  caminho: string
}

interface PluginSistema {
  listarRecebidos: () => Promise<{ arquivos: ArquivoNativo[] }>
  descartarRecebido: (arquivo: { id: string }) => Promise<void>
  consumirAtalho: () => Promise<{ destino?: string }>
  manterTelaAcesa: (opcoes: { acesa: boolean }) => Promise<void>
  salvarTexto: (arquivo: { nome: string; tipo: string; conteudo: string }) => Promise<{ salvo: boolean }>
  addListener: ((evento: 'recebidos', ouvir: (aviso: { falhas: number }) => void) => Promise<PluginListenerHandle>) &
    ((evento: 'atalho', ouvir: (aviso: { destino: string }) => void) => Promise<PluginListenerHandle>)
}

export const midiNativo = registerPlugin<PluginMidi>('SireneMidi')
export const reproducaoNativa = registerPlugin<PluginReproducao>('SireneReproducao')
export const sistemaNativo = registerPlugin<PluginSistema>('SireneSistema')

/** Assina um evento do plugin e devolve a função de limpeza que o useEffect espera. */
export function ouvirNativo(assinatura: Promise<PluginListenerHandle>): () => void {
  void assinatura.catch(() => {})
  return () => { void assinatura.then((ouvinte) => ouvinte.remove()).catch(() => {}) }
}

export async function lerArquivoNativo({ nome, tipo, caminho }: ArquivoNativo): Promise<File> {
  const resposta = await fetch(Capacitor.convertFileSrc(caminho))
  if (!resposta.ok) throw new Error('Arquivo recebido indisponível.')
  return new File([await resposta.blob()], nome, { type: tipo })
}

export function ajustarBarrasDoSistema(tema: 'claro' | 'escuro'): void {
  if (!noAndroid) return
  void SystemBars.setStyle({ style: tema === 'escuro' ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {})
}

/** Esconde as barras do Android durante a prática em tela cheia. */
export function esconderBarrasDoSistema(esconder: boolean): void {
  if (!noAndroid) return
  void (esconder ? SystemBars.hide() : SystemBars.show()).catch(() => {})
}
