import { interpretarArquivoMidi, type ArquivoMidi } from './importarMidi'

export type RespostaLeituraMidi = { arquivo: ArquivoMidi } | { erro: string }

self.addEventListener('message', async ({ data }: MessageEvent<File>) => {
  const responder = (resultado: RespostaLeituraMidi) => self.postMessage(resultado)

  try {
    const bytes = await data.arrayBuffer()
    const leitura = interpretarArquivoMidi(new Uint8Array(bytes))
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
    const assinatura = Array.from(digest, (parte) => parte.toString(16).padStart(2, '0')).join('')
    responder({ arquivo: { ...leitura, assinatura } })
  } catch (falha) {
    responder({ erro: falha instanceof Error ? falha.message : 'Não consegui ler esse MIDI.' })
  }
})
