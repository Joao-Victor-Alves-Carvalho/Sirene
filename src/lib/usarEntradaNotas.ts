import { useCallback, useEffect, useRef, useState } from 'react'
import { atualizarNotas, type EventoNota, type OuvinteNotas } from './entradaNotas'
import { interpretarMensagemMidi, separarMensagensMidi } from './midi'
import { midiNativo, noAndroid, ouvirNativo } from './nativo'

export function usarEntradaNotas(midiAtivo: boolean) {
  const [acesso, definirAcesso] = useState<MIDIAccess>()
  const [situacao, definirSituacao] = useState<'inicial' | 'pedindo' | 'autorizado' | 'recusado'>('inicial')
  const [aparelhos, definirAparelhos] = useState<string[]>([])
  const [pressionadas, definirPressionadas] = useState<readonly EventoNota[]>([])
  const [ultima, definirUltima] = useState<EventoNota>()
  const ativas = useRef<readonly EventoNota[]>([])
  const ouvintes = useRef(new Set<OuvinteNotas>())
  const [midiNoAparelho, definirMidiNoAparelho] = useState(true)
  const disponivel = noAndroid ? midiNoAparelho : typeof navigator.requestMIDIAccess === 'function'

  const emitir = useCallback((evento: EventoNota) => {
    ativas.current = atualizarNotas(ativas.current, evento)
    definirPressionadas(ativas.current)
    if (evento.tipo === 'pressionar') definirUltima(evento)
    for (const ouvir of ouvintes.current) ouvir(evento, ativas.current)
  }, [])

  const assinar = useCallback((ouvinte: OuvinteNotas) => {
    ouvintes.current.add(ouvinte)
    return () => { ouvintes.current.delete(ouvinte) }
  }, [])

  const tocarNaTela = useCallback((nota: number, tipo: EventoNota['tipo'], origem: string) => {
    emitir({ tipo, origem, nota, instante: performance.now(), velocidade: tipo === 'pressionar' ? 100 : 0, fonte: 'tela' })
  }, [emitir])

  const tocarMicrofone = useCallback((nota: number, tipo: EventoNota['tipo']) => {
    emitir({ tipo, origem: 'microfone', nota, instante: performance.now(), velocidade: tipo === 'pressionar' ? 100 : 0, fonte: 'microfone' })
  }, [emitir])

  useEffect(() => {
    if (!midiAtivo || !acesso) return

    const acompanhadas = new Map<string, MIDIInput>()
    function desligar(entrada: MIDIInput) {
      entrada.onmidimessage = null
      for (const nota of ativas.current) {
        if (nota.fonte === 'midi' && nota.origem === entrada.id) {
          emitir({ ...nota, tipo: 'soltar', velocidade: 0, instante: performance.now() })
        }
      }
    }

    function atualizarConexoes() {
      if (!acesso) return

      for (const [id, entrada] of acompanhadas) {
        if (entrada.state !== 'connected' || acesso.inputs.get(id) !== entrada) {
          desligar(entrada)
          acompanhadas.delete(id)
        }
      }
      for (const entrada of acesso.inputs.values()) {
        if (entrada.state !== 'connected' || acompanhadas.has(entrada.id)) continue

        entrada.onmidimessage = (evento) => {
          const nota = interpretarMensagemMidi(evento.data, evento.timeStamp, entrada.id)
          if (nota) emitir(nota)
        }
        acompanhadas.set(entrada.id, entrada)
      }
      definirAparelhos([...acompanhadas.values()].map((entrada) => entrada.name || entrada.manufacturer || 'Teclado MIDI'))
    }

    acesso.addEventListener('statechange', atualizarConexoes)
    atualizarConexoes()
    return () => {
      acesso.removeEventListener('statechange', atualizarConexoes)
      for (const entrada of acompanhadas.values()) desligar(entrada)
      definirAparelhos([])
    }
  }, [acesso, emitir, midiAtivo])

  // No app Android a conexão USB dispensa permissão, então o teclado funciona ao ser plugado.
  useEffect(() => {
    if (!noAndroid || !midiAtivo) return

    let ativo = true
    const comandos = new Map<string, number>()

    function acompanhar(lista: readonly { id: string; nome: string }[]) {
      const conectados = new Set(lista.map(({ id }) => id))
      for (const nota of ativas.current) {
        if (nota.fonte === 'midi' && !conectados.has(nota.origem.split('.')[0])) {
          emitir({ ...nota, tipo: 'soltar', velocidade: 0, instante: performance.now() })
        }
      }
      for (const origem of comandos.keys()) {
        if (!conectados.has(origem.split('.')[0])) comandos.delete(origem)
      }
      definirAparelhos(lista.map(({ nome }) => nome))
    }

    const pararMensagens = ouvirNativo(midiNativo.addListener('mensagem', ({ origem, dados, atraso }) => {
      if (!ativo) return
      const instante = performance.now() - atraso
      const { mensagens, comando } = separarMensagensMidi(dados, comandos.get(origem))
      comandos.set(origem, comando)
      for (const mensagem of mensagens) {
        const nota = interpretarMensagemMidi(mensagem, instante, origem)
        if (nota) emitir(nota)
      }
    }))
    const pararAparelhos = ouvirNativo(midiNativo.addListener('aparelhos', ({ aparelhos }) => {
      if (ativo) acompanhar(aparelhos)
    }))
    midiNativo.ligar().then(({ disponivel, aparelhos }) => {
      if (!ativo) return
      definirMidiNoAparelho(disponivel)
      definirSituacao('autorizado')
      acompanhar(aparelhos)
    }, () => { if (ativo) definirMidiNoAparelho(false) })

    return () => {
      acompanhar([])
      ativo = false
      pararMensagens()
      pararAparelhos()
      void midiNativo.desligar().catch(() => {})
      definirSituacao('inicial')
    }
  }, [emitir, midiAtivo])

  async function conectar() {
    if (noAndroid || !midiAtivo || !disponivel || situacao === 'pedindo' || acesso) return

    definirSituacao('pedindo')
    try {
      definirAcesso(await navigator.requestMIDIAccess({ sysex: false }))
      definirSituacao('autorizado')
    } catch {
      definirSituacao('recusado')
    }
  }

  return {
    disponivel, situacao, aparelhos, pressionadas, ultima, assinar, tocarNaTela, tocarMicrofone, conectar,
  }
}

export type EntradaNotas = ReturnType<typeof usarEntradaNotas>
