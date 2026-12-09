import { interpretarArquivoMidi } from './importarMidi'
import { abrirMusicXmlCompactado, interpretarMusicXml } from './importarMusicXml'
import { identificarFormatoPartitura, type ArquivoPartitura } from './partituraImportada'

export type RespostaLeituraPartitura = { arquivo: ArquivoPartitura } | { erro: string }

self.addEventListener('message', async ({ data }: MessageEvent<File>) => {
  const responder = (resultado: RespostaLeituraPartitura) => self.postMessage(resultado)

  try {
    const tipo = identificarFormatoPartitura(data.name)
    if (!tipo) {
      throw new Error('Escolha um arquivo MusicXML (.musicxml, .mxl, .xml) ou MIDI (.mid, .midi).')
    }
    const { formato, compactado } = tipo
    const bytes = new Uint8Array(await data.arrayBuffer())
    const partitura = compactado ? abrirMusicXmlCompactado(bytes) : bytes
    const leitura = formato === 'midi' ? interpretarArquivoMidi(partitura) : interpretarMusicXml(partitura)
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(partitura)))
    const assinatura = Array.from(digest, (parte) => parte.toString(16).padStart(2, '0')).join('')
    responder({ arquivo: { ...leitura, assinatura, formato } })
  } catch (falha) {
    responder({ erro: falha instanceof Error ? falha.message : 'Não consegui ler essa partitura.' })
  }
})
