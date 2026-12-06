import { useEffect, useRef, useState } from 'react'
import { nomeNotaMidi, notasDaOitava, oitavaMidi } from '../lib/entradaNotas'
import type { EntradaNotas } from '../lib/usarEntradaNotas'

const teclas = [
  { semitom: 0, coluna: 1 }, { semitom: 1, coluna: 2 },
  { semitom: 2, coluna: 3 }, { semitom: 3, coluna: 4 },
  { semitom: 4, coluna: 5 }, { semitom: 5, coluna: 7 },
  { semitom: 6, coluna: 8 }, { semitom: 7, coluna: 9 },
  { semitom: 8, coluna: 10 }, { semitom: 9, coluna: 11 },
  { semitom: 10, coluna: 12 }, { semitom: 11, coluna: 13 },
]
const sustenidos = new Set([1, 3, 6, 8, 10])

interface Propriedades {
  entrada: EntradaNotas
  oitavaInicial?: number
  seguirMidi?: boolean
}

export function TecladoNotas({ entrada, oitavaInicial = 4, seguirMidi = false }: Propriedades) {
  const [oitava, definirOitava] = useState(oitavaInicial)
  const teclasLocais = useRef(new Map<string, number>())
  const { tocarNaTela, ultima } = entrada

  useEffect(() => {
    const ativas = teclasLocais.current
    return () => {
      for (const [origem, nota] of ativas) tocarNaTela(nota, 'soltar', origem)
      ativas.clear()
    }
  }, [tocarNaTela])

  useEffect(() => {
    if (seguirMidi && ultima?.fonte === 'midi') definirOitava(oitavaMidi(ultima.nota))
  }, [seguirMidi, ultima])

  function pressionar(nota: number, origem: string) {
    if (teclasLocais.current.has(origem)) return

    teclasLocais.current.set(origem, nota)
    tocarNaTela(nota, 'pressionar', origem)
  }

  function soltar(origem: string) {
    const nota = teclasLocais.current.get(origem)
    if (nota === undefined) return

    teclasLocais.current.delete(origem)
    tocarNaTela(nota, 'soltar', origem)
  }

  return (
    <div className="teclado-notas" aria-label="Teclado de notas" role="group">
      <div className="teclado-altura">
        <button type="button" disabled={oitava <= -1} onClick={() => definirOitava((valor) => valor - 1)} aria-label="Oitava abaixo">−</button>
        <output>Oitava {oitava}</output>
        <button type="button" disabled={oitava >= 9} onClick={() => definirOitava((valor) => valor + 1)} aria-label="Oitava acima">+</button>
      </div>
      <div className="teclado-teclas">
        {teclas.map(({ semitom, coluna }) => {
          const nota = (oitava + 1) * 12 + semitom
          const nome = nomeNotaMidi(nota)
          if (!nome) return null

          const origemTeclado = `teclado-${nota}`
          const marcado = entrada.pressionadas.some((ativa) => ativa.nota === nota)
          return (
            <button
              key={nota}
              type="button"
              aria-label={nome}
              data-pressionada={marcado || undefined}
              className={sustenidos.has(semitom) ? 'tecla-sustenido' : 'tecla-natural'}
              style={{ gridColumn: `${coluna} / span 2` }}
              onPointerDown={(evento) => {
                if (evento.button !== 0) return
                evento.currentTarget.setPointerCapture(evento.pointerId)
                pressionar(nota, `ponteiro-${evento.pointerId}`)
              }}
              onPointerUp={(evento) => soltar(`ponteiro-${evento.pointerId}`)}
              onPointerCancel={(evento) => soltar(`ponteiro-${evento.pointerId}`)}
              onLostPointerCapture={(evento) => soltar(`ponteiro-${evento.pointerId}`)}
              onKeyDown={(evento) => {
                if (evento.key !== ' ' && evento.key !== 'Enter') return
                evento.preventDefault()
                pressionar(nota, origemTeclado)
              }}
              onKeyUp={(evento) => {
                if (evento.key !== ' ' && evento.key !== 'Enter') return
                evento.preventDefault()
                soltar(origemTeclado)
              }}
              onBlur={() => soltar(origemTeclado)}
              onClick={(evento) => {
                if (evento.detail !== 0) return
                pressionar(nota, origemTeclado)
                soltar(origemTeclado)
              }}
            >{notasDaOitava[semitom]}</button>
          )
        })}
      </div>
    </div>
  )
}
