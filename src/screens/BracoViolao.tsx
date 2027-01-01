import { useEffect, useRef, useState } from 'react'
import { nomeNotaMidi } from '../lib/entradaNotas'
import type { EntradaNotas } from '../lib/usarEntradaNotas'
import { CASAS_DO_BRACO, nomesCordas, notaNaCasa, type CasasPorCorda } from '../lib/violao'

const VISIVEIS = 5
const ordem = [5, 4, 3, 2, 1, 0]

/** O braço tocável, como numa tablatura: a primeira corda em cima. Cada casa entra como uma nota comum. */
export function BracoViolao({ entrada, mostrarNomes = false, marcadas }: {
  entrada: EntradaNotas
  mostrarNomes?: boolean
  /** Posições do acorde, para guiar sem dizer o nome das notas. */
  marcadas?: CasasPorCorda
}) {
  const maior = Math.max(0, ...(marcadas ?? []).map((casa) => casa ?? 0))
  const [inicio, definirInicio] = useState(maior > VISIVEIS - 1 ? Math.min(CASAS_DO_BRACO - VISIVEIS + 1, maior - VISIVEIS + 2) : 1)
  const dedos = useRef(new Map<string, number>())
  const { tocarNaTela } = entrada

  useEffect(() => {
    const ativos = dedos.current
    return () => {
      for (const [origem, nota] of ativos) tocarNaTela(nota, 'soltar', origem)
      ativos.clear()
    }
  }, [tocarNaTela])

  function pressionar(nota: number, origem: string) {
    soltar(origem)
    dedos.current.set(origem, nota)
    tocarNaTela(nota, 'pressionar', origem)
  }
  function soltar(origem: string) {
    const nota = dedos.current.get(origem)
    if (nota === undefined) return
    dedos.current.delete(origem)
    tocarNaTela(nota, 'soltar', origem)
  }

  const casas = [0, ...Array.from({ length: VISIVEIS - 1 }, (_, i) => inicio + i)]
  return (
    <div className="braco-violao" role="group" aria-label="Braço do violão">
      <div className="teclado-altura">
        <button type="button" disabled={inicio <= 1} aria-label="Casas anteriores" onClick={() => definirInicio(Math.max(1, inicio - 3))}>−</button>
        <output>Casas {inicio} a {inicio + VISIVEIS - 2}</output>
        <button type="button" disabled={inicio >= CASAS_DO_BRACO - VISIVEIS + 2} aria-label="Próximas casas"
          onClick={() => definirInicio(Math.min(CASAS_DO_BRACO - VISIVEIS + 2, inicio + 3))}>+</button>
      </div>
      <div className="braco-grade">
        {ordem.map((corda) => casas.map((casa) => {
          const nota = notaNaCasa(corda, casa)
          const origem = `braco-${corda}-${casa}`
          return (
            <button key={origem} type="button" data-solta={casa === 0 || undefined} data-corda={corda}
              data-pressionada={entrada.pressionadas.some((ativa) => ativa.fonte === 'tela' ? ativa.origem.startsWith(origem) : ativa.nota === nota) || undefined}
              data-marcada={marcadas?.[corda] === casa || undefined}
              aria-label={`${nomesCordas[corda].split(',')[0]}, ${casa === 0 ? 'solta' : `casa ${casa}`}${mostrarNomes ? `, ${nomeNotaMidi(nota)}` : ''}`}
              onPointerDown={(e) => {
                if (e.button !== 0) return
                e.currentTarget.setPointerCapture(e.pointerId)
                pressionar(nota, `${origem}-${e.pointerId}`)
              }}
              onPointerUp={(e) => soltar(`${origem}-${e.pointerId}`)}
              onPointerCancel={(e) => soltar(`${origem}-${e.pointerId}`)}
              onLostPointerCapture={(e) => soltar(`${origem}-${e.pointerId}`)}
              onClick={(e) => {
                if (e.detail !== 0) return
                pressionar(nota, `${origem}-tecla`)
                soltar(`${origem}-tecla`)
              }}>
              <span>{mostrarNomes ? nomeNotaMidi(nota).split(' ')[0] : ''}</span>
            </button>
          )
        }))}
        {casas.map((casa) => <small key={casa} aria-hidden="true">{casa === 0 ? 'solta' : casa}</small>)}
      </div>
    </div>
  )
}
