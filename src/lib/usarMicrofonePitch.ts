import { useCallback, useEffect, useRef, useState } from 'react'
import { detectarPitch } from './pitch'

export function usarMicrofonePitch(
  receber: (frequencia: number | undefined) => void,
  permitido: boolean,
  aoParar?: () => void,
) {
  const [situacao, definirSituacao] = useState<'desligado' | 'pedindo' | 'ouvindo' | 'falhou'>('desligado')
  const encerrar = useRef<() => void>(undefined)
  const pedido = useRef(0)

  const desligar = useCallback(() => {
    pedido.current += 1
    encerrar.current?.()
    encerrar.current = undefined
    definirSituacao('desligado')
  }, [])

  useEffect(() => {
    if (!permitido) desligar()
    return desligar
  }, [permitido, desligar])

  /** Responde se o microfone ficou ouvindo, para uma prática começar no mesmo toque. */
  async function ligar(): Promise<boolean> {
    if (encerrar.current) return situacao === 'ouvindo'
    if (!permitido) return false
    const numero = ++pedido.current
    definirSituacao('pedindo')
    let audio: AudioContext | undefined
    let stream: MediaStream | undefined
    const liberar = () => {
      stream?.getTracks().forEach((trilha) => trilha.stop())
      if (audio && audio.state !== 'closed') void audio.close().catch(() => {})
    }

    try {
      audio = new AudioContext()
      encerrar.current = liberar
      const retomada = audio.resume()
      void retomada.catch(() => {})
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      })
      await retomada
      if (numero !== pedido.current) {
        liberar()
        return false
      }

      const fonte = audio.createMediaStreamSource(stream)
      const analise = audio.createAnalyser()
      analise.fftSize = 4096
      fonte.connect(analise)
      const amostras = new Float32Array(analise.fftSize)
      const taxa = audio.sampleRate
      const intervalo = window.setInterval(() => {
        analise.getFloatTimeDomainData(amostras)
        receber(detectarPitch(amostras, taxa))
      }, 45)

      encerrar.current = () => {
        window.clearInterval(intervalo)
        fonte.disconnect()
        aoParar?.()
        liberar()
      }
      definirSituacao('ouvindo')
      return true
    } catch {
      liberar()
      if (numero !== pedido.current) return false
      encerrar.current = undefined
      definirSituacao('falhou')
      return false
    }
  }

  return { situacao, ligar, desligar }
}
