import type { CSSProperties } from 'react'
import { formatarTempo } from '../lib/audio'
import type { Faixa } from '../lib/biblioteca'
import { caminhoCapaSirene } from '../lib/metadadosAudio'
import type { useReproducao } from '../lib/useReproducao'

type Player = ReturnType<typeof useReproducao>

const icones = {
  iniciar: 'M8 4v16l13-8z',
  pausa: 'M8 5v14M16 5v14',
  anterior: 'M6 5v14m13-14L8 12l11 7z',
  proxima: 'M18 5v14M5 5l11 7-11 7z',
  aleatorio: 'M3 6h2c6 0 7 12 13 12h3m-4-4 4 4-4 4M3 18h2c2 0 3-1 4-3m4-6c2-3 3-3 5-3h3m-4-4 4 4-4 4',
  repetir: 'M3 11V8a3 3 0 0 1 3-3h14m-4-3 4 3-4 3m5 5v3a3 3 0 0 1-3 3H4m4-3-4 3 4 3',
  fila: 'M4 6h16M4 11h16M4 16h9m3-1 5 3-5 3z',
  biblioteca: 'M4 4h4v16H4z m7 0h4v16h-4z m5 2 4-1 4 14-4 1z',
} as const

function Icone({ nome }: { nome: keyof typeof icones }) {
  return (
    <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true"
      fill={nome === 'iniciar' ? 'currentColor' : 'none'}
      stroke="currentColor" strokeWidth={nome === 'pausa' ? '3.5' : '1.7'} strokeLinecap="round" strokeLinejoin="round">
      <path d={icones[nome]} />
    </svg>
  )
}

function BotaoReproduzir({ player }: { player: Player }) {
  return (
    <button type="button" className="reprodutor-tocar" disabled={player.carregando || !player.primeira}
      aria-label={player.tocando ? 'Pausar' : 'Reproduzir'}
      onClick={() => {
        if (player.tocando) player.pausar()
        else void player.tocar(player.atual?.id ?? player.primeira)
      }}>
      <Icone nome={player.tocando ? 'pausa' : 'iniciar'} />
    </button>
  )
}

export function ReprodutorAcervo({
  player, apresentado, novo, abrirBiblioteca,
}: {
  player: Player
  apresentado?: Faixa
  novo: boolean
  abrirBiblioteca: () => void
}) {
  const duracao = player.atual?.duracao ?? apresentado?.duracao ?? 0
  const posicao = Math.min(player.posicao, duracao)
  const porcentagem = duracao ? 100 * posicao / duracao : 0
  const repeticoes = { desligada: 'desligada', fila: 'fila', faixa: 'faixa' }

  return (
    <section className={novo ? 'reprodutor-acervo' : 'painel player'} aria-labelledby="player-titulo" aria-busy={player.carregando}>
      <div className="reprodutor-cabecalho">
        <h2 id="player-titulo">{novo ? 'Tocando agora' : 'Reprodução'}</h2>
        {novo && <small className="beta">beta</small>}
      </div>
      {novo && (
        <img className="capa-acervo" src={player.capaAtual} alt="" width="320" height="320"
          onError={(evento) => {
            const imagem = evento.currentTarget
            const alternativa = new URL(caminhoCapaSirene, document.baseURI).href
            if (imagem.src !== alternativa) imagem.src = alternativa
          }} />
      )}
      <div className="infos-reprodutor">
        <p className="nome-faixa">{apresentado?.titulo ?? 'Escolha o que ouvir'}</p>
        {apresentado?.artista && <p className="reprodutor-artista">{apresentado.artista}</p>}
      </div>
      {apresentado ? (
        <>
          <label className="campo barra">
            <span className="somente-leitor">Posição na faixa</span>
            <input type="range" min="0" max={duracao || 1} step="any" disabled={!player.atual || player.carregando}
              style={{ '--posicao-faixa': `${porcentagem}%` } as CSSProperties}
              value={posicao} aria-valuetext={`${formatarTempo(posicao)} de ${formatarTempo(duracao)}`}
              onChange={(evento) => player.buscar(evento.currentTarget.valueAsNumber)} />
          </label>
          <div className="tempos" aria-hidden="true"><span>{formatarTempo(posicao)}</span><span>−{formatarTempo(duracao - posicao)}</span></div>
          <div className={novo ? 'reprodutor-controles' : 'reprodutor-controles compacto'}>
            {novo && (
              <button type="button" aria-label="Ordem aleatória" aria-pressed={player.aleatorio} onClick={player.alternarAleatorio}>
                <Icone nome="aleatorio" />
              </button>
            )}
            <button type="button" aria-label="Anterior"
              disabled={(!player.anterior && (!novo || !player.atual)) || player.carregando} onClick={player.voltar}>
              <Icone nome="anterior" />
            </button>
            <BotaoReproduzir player={player} />
            <button type="button" aria-label="Próxima"
              disabled={!player.atual || !player.proxima || player.carregando} onClick={player.avancar}>
              <Icone nome="proxima" />
            </button>
            {novo && (
              <button type="button" className="reprodutor-repetir" aria-label={`Repetição: ${repeticoes[player.repeticao]}`}
                aria-pressed={player.repeticao !== 'desligada'} onClick={player.alternarRepeticao}>
                <Icone nome="repetir" />
                {player.repeticao === 'faixa' && <span aria-hidden="true">1</span>}
              </button>
            )}
          </div>
          {novo && (
            <div className="reprodutor-atalhos">
              <details className="fila-acervo">
                <summary><Icone nome="fila" /> Fila</summary>
                {player.fila.length === 0 ? <p>A fila chegou ao fim.</p> : (
                  <ol aria-label="Próximas faixas">
                    {player.fila.map((faixa) => (
                      <li key={faixa.id}>
                        <button type="button" onClick={() => void player.tocar(faixa.id)}>
                          <span>{faixa.titulo}</span><span>{formatarTempo(faixa.duracao)}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                )}
              </details>
              <button type="button" className="atalho-biblioteca" onClick={abrirBiblioteca}><Icone nome="biblioteca" /> Biblioteca</button>
            </div>
          )}
        </>
      ) : <button type="button" className="atalho-biblioteca" onClick={abrirBiblioteca}>Importar áudios</button>}
      {player.erro && <p role="status">{player.erro}</p>}
    </section>
  )
}

export function Minirreprodutor({ player }: { player: Player }) {
  if (!player.atual) return null

  return (
    <aside className="minirreprodutor" aria-label="Reprodução do Acervo">
      <a href="#acervo">
        <img src={player.capaAtual} alt="" width="42" height="42" />
        <span><strong>{player.atual.titulo}</strong>{player.atual.artista && <small>{player.atual.artista}</small>}</span>
      </a>
      <BotaoReproduzir player={player} />
    </aside>
  )
}
