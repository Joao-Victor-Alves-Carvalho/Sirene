import { useState, type ReactNode } from 'react'
import type { Pratica } from '../../content/modelo'
import type { Tentativa } from '../../lib/aprendizado'
import type { EntradaNotas } from '../../lib/usarEntradaNotas'
import { usarMicrofoneNotas } from '../../lib/usarMicrofoneNotas'
import { MostrarPratica } from '../MostrarPratica'

const sortear = () => Math.floor(Math.random() * 2 ** 32)

/** Uma pergunta nova de cada vez, sem contagem e sem fim marcado. */
export function PraticaGerada({ titulo, opcoes, configuracao, gerar, entrada, tentativas, registrar }: {
  titulo: string
  opcoes: ReactNode
  /** Muda quando a pessoa troca uma opção, para a pergunta acompanhar. */
  configuracao: string
  gerar: (semente: number) => Pratica
  entrada: EntradaNotas
  tentativas: readonly Tentativa[]
  registrar: (tentativa: Tentativa) => void
}) {
  const [semente, definirSemente] = useState(sortear)
  const microfone = usarMicrofoneNotas(entrada.tocarMicrofone, true)
  return (
    <>
      <section className="painel" aria-labelledby="titulo-gerada">
        <h2 id="titulo-gerada">{titulo}</h2>
        {opcoes}
      </section>
      <MostrarPratica key={`${configuracao}/${semente}`} pratica={gerar(semente)} tentativas={tentativas} entrada={entrada} registrar={registrar}
        microfone={microfone} proximo={() => definirSemente(sortear())} rotuloProximo="Próxima" />
    </>
  )
}
