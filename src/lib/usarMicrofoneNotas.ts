import { useCallback, useRef } from 'react'
import { frequenciaParaMidi } from './pitch'
import type { EventoNota } from './entradaNotas'
import { usarMicrofonePitch } from './usarMicrofonePitch'

export function usarMicrofoneNotas(emitir: (nota: number, tipo: EventoNota['tipo']) => void, permitido: boolean) {
  const estado = useRef<{ atual?: number; anterior?: number; iguais: number }>({ iguais: 0 })

  const receber = useCallback((frequencia: number | undefined) => {
    const atual = estado.current
    const nota = frequencia === undefined ? undefined : frequenciaParaMidi(frequencia)
    atual.iguais = nota === atual.anterior ? atual.iguais + 1 : 1
    atual.anterior = nota
    if (atual.iguais < 2 || nota === atual.atual) return

    if (atual.atual !== undefined) emitir(atual.atual, 'soltar')
    atual.atual = nota
    if (nota !== undefined) emitir(nota, 'pressionar')
  }, [emitir])

  const soltar = useCallback(() => {
    if (estado.current.atual !== undefined) emitir(estado.current.atual, 'soltar')
    estado.current = { iguais: 0 }
  }, [emitir])

  return usarMicrofonePitch(receber, permitido, soltar)
}
