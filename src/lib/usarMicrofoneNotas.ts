import { useCallback, useEffect, useRef, useState } from 'react'
import { detectarPitch, frequenciaParaMidi } from './pitch'
import type { EventoNota } from './entradaNotas'

export function usarMicrofoneNotas(emitir: (nota: number, tipo: EventoNota['tipo']) => void, permitido: boolean) {
  const [situacao, definirSituacao] = useState<'desligado' | 'pedindo' | 'ouvindo' | 'falhou'>('desligado')
  const sessao = useRef<() => void>(undefined)
  const pedido = useRef(0)

  const desligar = useCallback(() => {
    pedido.current += 1
    sessao.current?.()
    sessao.current = undefined
    definirSituacao('desligado')
  }, [])

  useEffect(() => {
    if (!permitido) desligar()
    return desligar
  }, [permitido, desligar])

  async function ligar() {
    if (!permitido || situacao === 'pedindo' || situacao === 'ouvindo') return

    const numero = ++pedido.current
    definirSituacao('pedindo')
    let audio: AudioContext | undefined
    let stream: MediaStream | undefined
    try {
      audio = new AudioContext()
      const retomada = audio.resume()
      // Registra a rejeição enquanto a solicitação nativa de permissão está aberta.
      void retomada.catch(() => {})
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      await retomada
      if (numero !== pedido.current) {
        stream.getTracks().forEach((trilha) => trilha.stop())
        await audio.close()
        return
      }
      const mic = audio.createMediaStreamSource(stream)
      const analise = audio.createAnalyser()
      analise.fftSize = 4096
      mic.connect(analise)
      const amostras = new Float32Array(4096)
      let atual: number | undefined
      let anterior: number | undefined
      let iguais = 0
      const taxa = audio.sampleRate
      const intervalo = window.setInterval(() => {
        analise.getFloatTimeDomainData(amostras)
        const frequencia = detectarPitch(amostras, taxa)
        const nota = frequencia ? frequenciaParaMidi(frequencia) : undefined
        iguais = nota === anterior ? iguais + 1 : 1
        anterior = nota
        if (iguais < 2 || nota === atual) return

        if (atual !== undefined) emitir(atual, 'soltar')
        atual = nota
        if (atual !== undefined) emitir(atual, 'pressionar')
      }, 45)
      sessao.current = () => {
        window.clearInterval(intervalo)
        mic.disconnect()
        if (atual !== undefined) emitir(atual, 'soltar')
        stream?.getTracks().forEach((trilha) => trilha.stop())
        void audio?.close().catch(() => {})
      }
      definirSituacao('ouvindo')
    } catch {
      stream?.getTracks().forEach((trilha) => trilha.stop())
      void audio?.close().catch(() => {})
      if (numero === pedido.current) definirSituacao('falhou')
    }
  }

  return { situacao, ligar, desligar }
}
