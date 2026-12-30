import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { formatarBytes, formatarTempo, lerDuracao } from '../lib/audio'
import {
  confirmarAudioCompartilhado, descartarAudioCompartilhado, excluirFaixa, guardarFaixa,
  listarArquivosCompartilhados, listarFaixas, renomearFaixa, type Faixa,
} from '../lib/biblioteca'
import { formatosAudio, prepararArquivoAudio } from '../lib/formatosAudio'
import { noAndroid } from '../lib/nativo'
import { useReproducao } from '../lib/useReproducao'
import { Minirreprodutor, ReprodutorAcervo } from './ReprodutorAcervo'
import { FerramentasAcervo } from './FerramentasAcervo'

interface Propriedades {
  loteRecebido: number
  visivel: boolean
  pausarParaVoz: boolean
  reprodutorNovo: boolean
  compartilhamentoAtivo: boolean
  ferramentasAtivas: boolean
  pedirPersistencia: () => Promise<void>
  persistenciaNegada: boolean
}

const errosCompartilhamento: Record<string, string> = {
  'sem-arquivos': 'O compartilhamento não trouxe arquivos. No gerenciador de arquivos, selecione um áudio salvo no aparelho.',
  'sem-espaco': 'Não há espaço suficiente para receber os áudios. Libere espaço e compartilhe de novo.',
  falhou: 'Não foi possível receber os áudios. Compartilhe de novo ou selecione os arquivos no Acervo.',
}

export function Acervo({ loteRecebido, visivel, pausarParaVoz, reprodutorNovo, compartilhamentoAtivo, ferramentasAtivas, pedirPersistencia, persistenciaNegada }: Propriedades) {
  const [faixas, definirFaixas] = useState<Faixa[]>([])
  const [situacao, definirSituacao] = useState<'lendo' | 'pronto' | 'falhou'>('lendo')
  const [ocupado, definirOcupado] = useState(false)
  const [retornoCompartilhamento] = useState(() => new URLSearchParams(window.location.search).get('compartilhamento'))
  const [mensagem, definirMensagem] = useState(() => {
    return retornoCompartilhamento && Object.hasOwn(errosCompartilhamento, retornoCompartilhamento)
      ? errosCompartilhamento[retornoCompartilhamento] : ''
  })
  const [reabrirBanco, definirReabrirBanco] = useState(0)
  const [buscarCompartilhados, definirBuscarCompartilhados] = useState(0)
  const [fila, definirFila] = useState<{ id: string; arquivo: File }[]>([])
  const [recebimentoPendente, definirRecebimentoPendente] = useState(false)
  const [edicao, definirEdicao] = useState<{ id: string; titulo: string }>()
  const [aExcluir, definirAExcluir] = useState<string>()
  const receberDetalhes = useCallback((atualizada: Faixa) => {
    definirFaixas((lista) => lista.map((item) => item.id === atualizada.id ? atualizada : item))
  }, [])
  const player = useReproducao(faixas, ferramentasAtivas, reprodutorNovo, receberDetalhes)
  const { pausar, tocando, carregando } = player
  useEffect(() => {
    if (pausarParaVoz && (tocando || carregando)) pausar()
  }, [pausarParaVoz, pausar, tocando, carregando])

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
  }, [reabrirBanco])

  useEffect(() => {
    if (!visivel) return
    const url = new URL(window.location.href)
    if (!url.searchParams.has('compartilhamento')) return
    url.searchParams.delete('compartilhamento')
    window.history.replaceState(window.history.state, '', url)
  }, [visivel])

  useEffect(() => {
    if (!visivel || !compartilhamentoAtivo || situacao !== 'pronto') return

    let ativo = true
    listarArquivosCompartilhados().then(
      (recebidos) => { if (ativo) definirFila(recebidos) },
      () => {
        if (!ativo) return
        definirRecebimentoPendente(true)
        definirMensagem('Não foi possível abrir os arquivos recebidos.')
      },
    )
    return () => { ativo = false }
  }, [visivel, compartilhamentoAtivo, situacao, buscarCompartilhados, loteRecebido])

  const importarArquivos = useCallback(async (
    entradas: readonly { id?: string; arquivo: File }[],
  ) => {
    if (entradas.length === 0) return

    void pedirPersistencia()
    definirOcupado(true)
    definirRecebimentoPendente(false)
    const falhas: string[] = []
    const adicionadas: Faixa[] = []
    try {
      for (const { arquivo: original, id } of entradas) {
        const arquivo = prepararArquivoAudio(original)
        definirMensagem(`Importando ${arquivo.name}…`)

        let duracao: number
        try {
          if (arquivo.size === 0) throw new Error('Arquivo vazio')
          duracao = await lerDuracao(arquivo)
        } catch {
          const motivo = arquivo.size === 0 ? 'arquivo vazio' : 'formato ilegível neste navegador'
          falhas.push(`${arquivo.name} (${motivo})`)
          if (id) {
            await descartarAudioCompartilhado(id).catch(() => definirRecebimentoPendente(true))
          }
          continue
        }

        try {
          const faixa: Faixa = {
            id: id ?? crypto.randomUUID(),
            titulo: arquivo.name,
            duracao,
            bytes: arquivo.size,
            adicionadaEm: Date.now(),
          }
          if (id) await confirmarAudioCompartilhado(faixa, arquivo)
          else await guardarFaixa(faixa, arquivo)
          adicionadas.push(faixa)
        } catch (falha) {
          const motivo = falha instanceof DOMException && falha.name === 'QuotaExceededError'
            ? 'espaço insuficiente no aparelho'
            : 'não foi possível salvar no aparelho'
          falhas.push(`${arquivo.name} (${motivo})`)
          if (id) definirRecebimentoPendente(true)
        }
      }
      definirFaixas((atuais) => [...atuais, ...adicionadas.filter(({ id }) => !atuais.some((faixa) => faixa.id === id))])
      const total = adicionadas.length
      const resumo = total === 1 ? 'Uma faixa importada.' : `${total} faixas importadas.`
      definirMensagem(falhas.length ? `${resumo} Confira: ${falhas.join(', ')}.` : resumo)
    } finally {
      definirOcupado(false)
    }
  }, [pedirPersistencia])

  useEffect(() => {
    if (!visivel || !compartilhamentoAtivo || ocupado || fila.length === 0) return
    definirFila([])
    void importarArquivos(fila)
  }, [fila, visivel, compartilhamentoAtivo, ocupado, importarArquivos])

  function selecionar(evento: ChangeEvent<HTMLInputElement>) {
    const arquivos = Array.from(evento.currentTarget.files ?? []).map((arquivo) => ({ arquivo }))
    evento.currentTarget.value = ''
    void importarArquivos(arquivos)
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

  const mostrado = player.atual ?? faixas.find((faixa) => faixa.id === player.primeira)

  function abrirBiblioteca() {
    const titulo = document.getElementById('biblioteca-titulo')
    titulo?.focus()
    titulo?.scrollIntoView({ block: 'start' })
  }

  return (<>
    <div className="acervo" hidden={!visivel}
      data-operacao-pendente={ocupado || Boolean(edicao) || Boolean(aExcluir) || player.carregando || undefined}>
      <audio
        ref={player.elemento}
        loop={player.loopNativo}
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
      {reprodutorNovo && <ReprodutorAcervo player={player} apresentado={mostrado} novo abrirBiblioteca={abrirBiblioteca} />}
      <section className="painel" aria-labelledby="biblioteca-titulo">
        <h2 id="biblioteca-titulo" tabIndex={-1}>Minha biblioteca</h2>
        <label className="campo">
          Importar áudios
          <input type="file" accept={formatosAudio.join(',')} multiple disabled={ocupado || situacao !== 'pronto'} onChange={selecionar} />
        </label>
        <details className="alternativa-importacao">
          <summary>O arquivo não aparece?</summary>
          <p>Alguns gerenciadores classificam músicas como arquivos genéricos. Selecione um arquivo de áudio salvo no aparelho, como MP3, M4A ou WAV.</p>
          <label className="campo">
            Procurar em todos os arquivos
            <input type="file" multiple disabled={ocupado || situacao !== 'pronto'} onChange={selecionar} />
          </label>
        </details>
        {compartilhamentoAtivo && <p>
          {noAndroid ? 'Você' : 'No Android com o Sirène instalado, você'} também pode selecionar uma música no gerenciador de arquivos e usar <strong>Compartilhar → Sirène</strong> <small className="beta">beta</small>.
        </p>}
        {!compartilhamentoAtivo && retornoCompartilhamento === 'recebido' && <p role="status">
          Áudios recebidos. Ative o recebimento em Ajustes para importá-los.
        </p>}
        {recebimentoPendente && compartilhamentoAtivo && <button type="button" disabled={ocupado || situacao !== 'pronto'} onClick={() => {
          definirRecebimentoPendente(false)
          definirBuscarCompartilhados((atual) => atual + 1)
        }}>Tentar receber novamente</button>}
        <p>Espaço usado pelos áudios <strong>{formatarBytes(bytes)}</strong></p>
        {situacao === 'lendo' && <p role="status">Abrindo o Acervo…</p>}
        {situacao === 'falhou' && (
          <>
            <p role="alert">Não foi possível abrir o armazenamento do Acervo.</p>
            <button type="button" onClick={() => {
              definirSituacao('lendo')
              definirReabrirBanco((atual) => atual + 1)
            }}>Tentar abrir o Acervo novamente</button>
          </>
        )}
        {persistenciaNegada && !noAndroid && <p role="status">O navegador não concedeu armazenamento persistente. No iPhone, o sistema pode apagar dados após um período sem uso.</p>}
        <output className="mensagem-acervo">{mensagem}</output>
      </section>

      {primeiraFaixa && (
        <>
          {!reprodutorNovo && <ReprodutorAcervo player={player} apresentado={mostrado} novo={false} abrirBiblioteca={abrirBiblioteca} />}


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
                      onClick={() => void player.tocar(faixa.id)}>
                      {faixa.titulo}
                      {faixa.artista && <small>{faixa.artista}</small>}
                    </button>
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
                      {reprodutorNovo && player.atual?.id !== faixa.id && (
                        <button type="button" aria-label={`Tocar ${faixa.titulo} a seguir`} onClick={() => {
                          player.tocarAseguir(faixa.id)
                          definirMensagem(`${faixa.titulo} é a próxima na fila.`)
                        }}>Tocar a seguir</button>
                      )}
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
    {reprodutorNovo && !visivel && <Minirreprodutor player={player} />}
  </>)
}
