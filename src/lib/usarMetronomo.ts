import { useCallback, useEffect, useRef, useState } from 'react'
import { compassoDoMetronomo, type ConfigMetronomo } from './metronomo'
import { iniciarLaco, type Som } from './sintese'

const cliques = { forte: [1320, 0.22], normal: [880, 0.18], parte: [620, 0.07] } as const

export interface PosicaoMetronomo {
  batida: number
  bpm: number
  calado: boolean
}

export function usarMetronomo(config: ConfigMetronomo) {
  const [posicao, definirPosicao] = useState<PosicaoMetronomo>()
  const [situacao, definirSituacao] = useState<'parado' | 'iniciando' | 'tocando' | 'falhou'>('parado')
  const atual = useRef(config)
  const laco = useRef<{ parar: () => void }>(undefined)
  const pedido = useRef(0)
  const avisos = useRef(new Set<number>())

  // O compasso seguinte já sai com a configuração nova, sem interromper o som.
  useEffect(() => { atual.current = config }, [config])

  const parar = useCallback(() => {
    pedido.current += 1
    laco.current?.parar()
    laco.current = undefined
    definirSituacao('parado')
  }, [])

  useEffect(() => {
    const pendentes = avisos.current
    return () => {
      pedido.current += 1
      laco.current?.parar()
      for (const id of pendentes) window.clearTimeout(id)
    }
  }, [])

  async function iniciar() {
    const numero = ++pedido.current
    definirSituacao('iniciando')
    let compasso = compassoDoMetronomo(atual.current, 0)
    let batidas = atual.current.batidas.length
    try {
      const novo = await iniciarLaco((indice) => {
        compasso = compassoDoMetronomo(atual.current, indice)
        batidas = atual.current.batidas.length
        return {
          duracao: compasso.duracao,
          sons: compasso.cliques.map(({ tempo, tipo }): Som => ({ timbre: 'pulso', frequencia: cliques[tipo][0], volume: cliques[tipo][1], inicio: tempo, duracao: 0.05 })),
        }
      }, (_, inicioEm) => {
        const { bpm, calado, pulso } = compasso
        for (let batida = 0; batida < batidas; batida += 1) {
          const id = window.setTimeout(() => {
            avisos.current.delete(id)
            definirPosicao({ batida, bpm, calado })
          }, Math.max(0, inicioEm + batida * pulso * 1000 - performance.now()))
          avisos.current.add(id)
        }
      }, () => {
        for (const id of avisos.current) window.clearTimeout(id)
        avisos.current.clear()
        laco.current = undefined
        definirPosicao(undefined)
        definirSituacao('parado')
      })
      if (numero !== pedido.current) novo.parar()
      else {
        laco.current = novo
        definirSituacao('tocando')
      }
    } catch {
      if (numero === pedido.current) definirSituacao('falhou')
    }
  }

  return { situacao, posicao, iniciar, parar }
}
