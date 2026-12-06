import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { formatarBytes, formatarTempo, lerDuracao } from '../lib/audio'
import { excluirFaixa, guardarFaixa, listarFaixas, renomearFaixa, type Faixa } from '../lib/biblioteca'
import { useReproducao } from '../lib/useReproducao'
import { FerramentasAcervo } from './FerramentasAcervo'

interface Propriedades {
  visivel: boolean
  ferramentasAtivas: boolean
  pedirPersistencia: () => Promise<void>
  persistenciaNegada: boolean
}

export function Acervo({ visivel, ferramentasAtivas, pedirPersistencia, persistenciaNegada }: Propriedades) {
  const [faixas, definirFaixas] = useState<Faixa[]>([])
  const [situacao, definirSituacao] = useState<'lendo' | 'pronto' | 'falhou'>('lendo')
  const [ocupado, definirOcupado] = useState(false)
  const [mensagem, definirMensagem] = useState('')
  const [edicao, definirEdicao] = useState<{ id: string; titulo: string }>()
  const [aExcluir, definirAExcluir] = useState<string>()
  const player = useReproducao(faixas, ferramentasAtivas)
  const primeiraFaixa = faixas[0]
  const bytes = faixas.reduce((total, faixa) => total + faixa.bytes, 0)

  useEffect(() => {
    let ativo = true
    listarFaixas().then(
      (lista) => {
        if (!ativo) return
        definirFaixas(lista)
        definirSituacao('pronto')
      },
      () => { if (ativo) definirSituacao('falhou') },
    )
    return () => { ativo = false }
  }, [])

  async function importar(evento: ChangeEvent<HTMLInputElement>) {
    const arquivos = Array.from(evento.currentTarget.files ?? [])
    evento.currentTarget.value = ''
    if (arquivos.length === 0) return

    void pedirPersistencia()
    definirOcupado(true)
    const falhas: string[] = []
    const adicionadas: Faixa[] = []
    try {
      for (const arquivo of arquivos) {
        definirMensagem(`Importando ${arquivo.name}…`)
        try {
          const faixa: Faixa = {
            id: crypto.randomUUID(),
            titulo: arquivo.name,
            duracao: await lerDuracao(arquivo),
            bytes: arquivo.size,
            adicionadaEm: Date.now(),
          }
          await guardarFaixa(faixa, arquivo)
          adicionadas.push(faixa)
        } catch (falha) {
          const motivo = falha instanceof DOMException && falha.name === 'QuotaExceededError'
            ? 'espaço insuficiente no aparelho'
            : 'não foi possível ler ou salvar'
          falhas.push(`${arquivo.name} (${motivo})`)
        }
      }
      definirFaixas((atuais) => [...atuais, ...adicionadas])
      const total = adicionadas.length
      const resumo = total === 1 ? 'Uma faixa importada.' : `${total} faixas importadas.`
      definirMensagem(falhas.length ? `${resumo} Confira: ${falhas.join(', ')}.` : resumo)
    } finally {
      definirOcupado(false)
    }
  }

  async function salvarTitulo(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const titulo = edicao?.titulo.trim()
    if (!edicao || !titulo) {
      definirMensagem('Escreva um título para a faixa.')
      return
    }

    definirOcupado(true)
    try {
      await renomearFaixa(edicao.id, titulo)
      definirFaixas((atuais) => atuais.map((faixa) => faixa.id === edicao.id ? { ...faixa, titulo } : faixa))
      definirEdicao(undefined)
      definirMensagem('Título salvo.')
    } catch {
      definirMensagem('Não foi possível salvar o título.')
    } finally {
      definirOcupado(false)
    }
  }

  async function excluir(id: string) {
    definirOcupado(true)
    try {
      await excluirFaixa(id)
      player.liberar(id)
      definirFaixas((atuais) => atuais.filter((faixa) => faixa.id !== id))
      definirAExcluir(undefined)
      definirMensagem('Faixa excluída do aparelho.')
    } catch {
      definirMensagem('Não foi possível excluir a faixa.')
    } finally {
      definirOcupado(false)
    }
  }

  const duracao = player.atual?.duracao ?? 0

  return (
    <div className="acervo" hidden={!visivel}
      data-operacao-pendente={ocupado || Boolean(edicao) || Boolean(aExcluir) || player.carregando || undefined}>
      <audio
        ref={player.elemento}
        preload="metadata"
        onPlay={() => player.definirTocando(true)}
        onPause={() => player.definirTocando(false)}
        onTimeUpdate={player.atualizarPosicao}
        onLoadedMetadata={player.atualizarPosicao}
        onSeeked={player.atualizarPosicao}
        onRateChange={player.atualizarPosicao}
        onEnded={player.aoTerminar}
      />
      <h1>Acervo <small className="beta">beta</small></h1>
      <section className="painel" aria-labelledby="biblioteca-titulo">
        <h2 id="biblioteca-titulo">Minha biblioteca</h2>
        <label className="campo">
          Importar áudios
          <input type="file" accept="audio/*" multiple disabled={ocupado || situacao !== 'pronto'} onChange={(evento) => void importar(evento)} />
        </label>
        <p>Espaço usado pelos áudios <strong>{formatarBytes(bytes)}</strong></p>
        {situacao === 'lendo' && <p role="status">Abrindo o Acervo…</p>}
        {situacao === 'falhou' && <p role="alert">Não foi possível abrir o armazenamento do Acervo. Reabra o app para tentar novamente.</p>}
        {persistenciaNegada && <p role="status">O navegador não concedeu armazenamento persistente. No iPhone, o sistema pode apagar dados após um período sem uso.</p>}
        <output className="mensagem-acervo">{mensagem}</output>
      </section>

      {primeiraFaixa && (
        <>
          <section className="painel player" aria-labelledby="player-titulo" aria-busy={player.carregando}>
            <h2 id="player-titulo">Reprodução</h2>
            <p className="nome-faixa">{player.atual?.titulo ?? 'Escolha uma faixa ou comece pela primeira.'}</p>
            <div className="acoes">
              <button type="button" disabled={!player.anterior || player.carregando} onClick={() => void player.tocar(player.anterior?.id)}>Anterior</button>
              <button className="acao-principal" type="button" disabled={player.carregando} onClick={() => {
                if (player.tocando) player.pausar()
                else void player.tocar(player.atual?.id ?? primeiraFaixa.id)
              }}>{player.tocando ? 'Pausar' : 'Reproduzir'}</button>
              <button type="button" disabled={!player.atual || !player.proxima || player.carregando} onClick={() => void player.tocar(player.proxima?.id)}>Próxima</button>
            </div>
            <label className="campo barra">
              Posição na faixa
              <input type="range" min="0" max={duracao || 1} step="any" disabled={!player.atual || player.carregando}
                value={Math.min(player.posicao, duracao)}
                aria-valuetext={`${formatarTempo(player.posicao)} de ${formatarTempo(duracao)}`}
                onChange={(evento) => player.buscar(evento.currentTarget.valueAsNumber)} />
            </label>
            <div className="tempos" aria-hidden="true"><span>{formatarTempo(player.posicao)}</span><span>{formatarTempo(duracao)}</span></div>
            {player.erro && <p role="status">{player.erro}</p>}
          </section>

          {ferramentasAtivas && (
            <FerramentasAcervo
              key={player.atual?.id}
              trecho={player.trecho}
              velocidade={player.velocidade}
              disponivel={Boolean(player.atual) && !player.carregando}
              marcarA={player.marcarA}
              marcarB={player.marcarB}
              limpar={player.limparLoop}
              definirVelocidade={player.definirVelocidade}
            />
          )}

          <section className="painel" aria-labelledby="faixas-titulo">
            <h2 id="faixas-titulo">Faixas</h2>
            <ul className="lista-faixas">
              {faixas.map((faixa) => (
                <li key={faixa.id}>
                  <div className="faixa-cabecalho">
                    <button type="button" className="selecionar-faixa" aria-label={`Reproduzir ${faixa.titulo}`}
                      aria-current={faixa.id === player.atual?.id ? 'true' : undefined}
                      onClick={() => void player.tocar(faixa.id)}>{faixa.titulo}</button>
                    <span>{formatarTempo(faixa.duracao)}</span>
                  </div>
                  {edicao?.id === faixa.id ? (
                    <form className="editar-faixa" onSubmit={(evento) => void salvarTitulo(evento)}>
                      <label className="campo">
                        Título da faixa
                        <input type="text" autoFocus value={edicao.titulo} required
                          onChange={(evento) => definirEdicao({ id: faixa.id, titulo: evento.currentTarget.value })} />
                      </label>
                      <div className="acoes">
                        <button type="submit" disabled={ocupado}>Salvar título</button>
                        <button type="button" disabled={ocupado} onClick={() => definirEdicao(undefined)}>Cancelar</button>
                      </div>
                    </form>
                  ) : aExcluir === faixa.id ? (
                    <>
                      <p>Excluir esta faixa do aparelho?</p>
                      <div className="acoes">
                        <button type="button" disabled={ocupado} onClick={() => void excluir(faixa.id)}>Confirmar exclusão</button>
                        <button type="button" disabled={ocupado} onClick={() => definirAExcluir(undefined)}>Cancelar</button>
                      </div>
                    </>
                  ) : (
                    <div className="acoes">
                      <button type="button" disabled={ocupado} aria-label={`Renomear ${faixa.titulo}`} onClick={() => {
                        definirAExcluir(undefined)
                        definirEdicao({ id: faixa.id, titulo: faixa.titulo })
                      }}>Renomear</button>
                      <button type="button" disabled={ocupado} aria-label={`Excluir ${faixa.titulo}`} onClick={() => {
                        definirEdicao(undefined)
                        definirAExcluir(faixa.id)
                      }}>Excluir</button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  )
}
