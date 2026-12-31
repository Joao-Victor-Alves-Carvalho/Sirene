import { useCallback, useEffect, useRef, useState } from 'react'
import { desvioDaNota } from './cantar'
import { pararSonsGerados, prepararAudioPratica, tocarSons, type Som, type SomAgendado } from './sintese'
import { usarMicrofonePitch } from './usarMicrofonePitch'

export interface EscutaDaVoz {
  frequencia?: number
  /** Milissegundos desde a escuta anterior. */
  intervalo: number
  agora: number
}

interface Ponto {
  instante: number
  altura?: number
}

const DURACAO_TRILHA = 6000

/**
 * Junta microfone, sons de referência e a linha da voz. Enquanto um som do app está tocando, a escuta fica
 * suspensa, porque o microfone ouviria o próprio aparelho.
 */
export function usarSessaoDeCanto(ouvir: (escuta: EscutaDaVoz) => void) {
  const tratar = useRef(ouvir)
  useEffect(() => { tratar.current = ouvir })
  const surdoAte = useRef(0)
  const ultima = useRef(0)
  const alvo = useRef<number>(undefined)
  const [voz, definirVoz] = useState<{ trilha: Ponto[]; agora: number }>({ trilha: [], agora: 0 })
  const pedido = useRef(0)
  const som = useRef<SomAgendado>(undefined)

  const receber = useCallback((frequencia: number | undefined) => {
    const agora = performance.now()
    const intervalo = agora - ultima.current
    ultima.current = agora
    if (agora < surdoAte.current) return
    const altura = frequencia === undefined || alvo.current === undefined
      ? undefined : alvo.current + desvioDaNota(frequencia, alvo.current) / 100
    definirVoz(({ trilha }) => ({
      trilha: [...trilha.filter(({ instante }) => agora - instante < DURACAO_TRILHA), { instante: agora, altura }], agora,
    }))
    tratar.current({ frequencia, intervalo, agora })
  }, [])
  const microfone = usarMicrofonePitch(receber, true)

  const parar = useCallback(() => {
    pedido.current += 1
    som.current?.parar()
    som.current = undefined
    pararSonsGerados()
    surdoAte.current = 0
  }, [])
  useEffect(() => parar, [parar])

  /**
   * Toca os sons e devolve o instante em que começaram. `surdez` é por quantos segundos ignorar o microfone.
   * Devolve `undefined` se a prática foi interrompida no meio.
   */
  async function tocar(sons: readonly Som[], surdez: number): Promise<number | undefined> {
    const numero = ++pedido.current
    surdoAte.current = Infinity
    try {
      const agendado = await tocarSons(sons)
      if (numero !== pedido.current) {
        agendado.parar()
        return
      }
      som.current = agendado
      surdoAte.current = agendado.inicioEm + surdez * 1000
      return agendado.inicioEm
    } catch (falha) {
      if (numero === pedido.current) surdoAte.current = 0
      throw falha
    }
  }

  /**
   * Prepara áudio e microfone no toque do botão, como os navegadores exigem.
   * Devolve `undefined` se a prática foi encerrada durante a espera pela permissão.
   */
  async function preparar(): Promise<boolean | undefined> {
    const numero = ++pedido.current
    const audio = prepararAudioPratica()
    const [pronto] = await Promise.all([microfone.ligar(), audio])
    return numero === pedido.current ? pronto : undefined
  }

  return {
    microfone, trilha: voz.trilha, agora: voz.agora, tocar, parar, preparar,
    mirar: useCallback((nota: number | undefined) => { alvo.current = nota }, []),
    limparTrilha: useCallback(() => definirVoz({ trilha: [], agora: performance.now() }), []),
  }
}
