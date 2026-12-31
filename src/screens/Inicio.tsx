import { useEffect, useRef, useState } from 'react'
import { progressoesTocar } from '../content/progressoesTocar'
import { repertorioTocar, type MusicaTocar } from '../content/repertorioTocar'
import { habilidadeDeCanto, temMelodiaCantavel } from '../lib/cantar'
import { montarMapa } from '../lib/mapaHabilidades'
import type { Progresso } from '../lib/progresso'
import { listarMusicasLocais } from '../lib/repertorioLocal'
import { montarSessao } from '../lib/sessaoInicio'

interface Propriedades {
  guiado: boolean
  dados: Progresso
  estudo: boolean
  tocar: boolean
  importarAtivo: boolean
  progressoes: boolean
  cascata: boolean
  cantar: boolean
  eco: boolean
  sustentacao: boolean
  trilhaVoz: boolean
  acervo: boolean
  acolher: () => void
}

export function Inicio({ guiado, dados, estudo, tocar, importarAtivo, progressoes, cascata, cantar, eco, sustentacao, trilhaVoz, acervo, acolher }: Propriedades) {
  const foco = useRef<HTMLHeadingElement>(null)
  const [locais, definirLocais] = useState<MusicaTocar[]>([])
  const agora = Date.now()

  useEffect(() => foco.current?.focus(), [])
  useEffect(() => {
    if (!guiado || (!tocar && !cantar) || !importarAtivo) return
    let ativa = true
    listarMusicasLocais().then((musicas) => {
      if (ativa) definirLocais(musicas)
    }, () => {})
    return () => { ativa = false }
  }, [guiado, tocar, cantar, importarAtivo])

  const sessao = guiado ? montarSessao(dados.tentativas, agora, { estudo, tocar, cantar, eco, sustentacao, trilhaVoz, acervo }) : []
  const minutos = sessao.reduce((tempo, etapa) => tempo + etapa.minutos, 0)
  const habilidadeTocada = new Set(dados.tentativas.map(({ habilidade }) => habilidade))
  const musicas = tocar ? [...repertorioTocar, ...(progressoes ? progressoesTocar : []), ...(importarAtivo ? locais.filter(
    ({ trechos }) => trechos.some(({ habilidade }) => habilidadeTocada.has(habilidade)),
  ) : [])] : []
  const canto = cantar ? [...repertorioTocar.filter(temMelodiaCantavel), ...(importarAtivo ? locais.filter(
    ({ trechos }) => trechos.some(({ habilidade }) => habilidadeTocada.has(habilidadeDeCanto(habilidade))),
  ) : [])] : []
  const mapa = guiado ? montarMapa(dados.tentativas, agora, { estudo, sustentacao, eco, canto, musicas, cascata }) : []

  return (
    <>
      <section className="capa" aria-labelledby="titulo">
        <img className="emblema" src="./icones/lira.svg" alt="" width="112" height="112" />
        <h1 ref={foco} tabIndex={-1} id="titulo">Sirène</h1>
        <p className="slogan" lang="en">The Art of Music</p>
      </section>
      {guiado ? (
        <>
          {!dados.ajustes.boasVindasVistas && <section className="painel">
            <h2>Por onde você quer começar? <small className="beta">beta</small></h2>
            <p>Experimente no seu ritmo. Aqui, errar faz parte da escuta e as habilidades crescem com a prática.</p>
            <div className="acoes">
              {estudo && <a className="acao" href="#estudo" onClick={acolher}>Aprender em Estudo</a>}
              {tocar && <a className="acao" href="#tocar" onClick={acolher}>Tocar uma partitura</a>}
              {(cantar || eco || sustentacao || trilhaVoz) && <a className="acao" href={trilhaVoz ? '#voz/trilha' : '#voz'} onClick={acolher}>Cantar em Voz</a>}
              {acervo && <a className="acao" href="#acervo" onClick={acolher}>Ouvir no Acervo</a>}
              <button type="button" onClick={acolher}>Escolher depois</button>
            </div>
          </section>}
          {sessao.length > 0 && <section className="painel">
            <h2>Sessão de hoje <small className="beta">beta</small></h2>
            <p>Cerca de {minutos} min. Escolha o que tiver vontade de praticar.</p>
            <ol className="sessao-inicio">
              {sessao.map(({ titulo, destino, minutos }) => <li key={destino}><a href={destino}>{titulo}</a> <small>{minutos} min</small></li>)}
            </ol>
          </section>}
          <section className="painel">
            <h2>Minhas habilidades <small className="beta">beta</small></h2>
            {mapa.length === 0 && <p>Ative os módulos de prática em Ajustes para acompanhar suas habilidades.</p>}
            {mapa.map(({ id, entradas }) => <details className="mapa-habilidades" key={id}>
              <summary>{id}</summary>
              <ul>
                {entradas.map(({ id, nome, linhas }) => <li key={id}>
                  <strong>{nome}</strong>
                  <dl>
                    {linhas.map((linha) => <div key={linha.nome}>
                      <dt>{linha.nome}</dt>
                      <dd>{linha.nivel}{linha.revisao && <span className="revisao-disponivel"> · Revisão disponível</span>}</dd>
                    </div>)}
                  </dl>
                </li>)}
              </ul>
            </details>)}
          </section>
        </>
      ) : <section className="painel">
        <h2>Minha prática</h2>
        <p>Um espaço para ouvir, experimentar e aprender música no seu ritmo.</p>
        {acervo && <a className="acao" href="#acervo">Abrir o Acervo <span aria-hidden="true">→</span></a>}
      </section>}
    </>
  )
}
