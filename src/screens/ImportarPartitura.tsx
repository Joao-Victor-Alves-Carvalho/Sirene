import { useEffect, useEffectEvent, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import type { MusicaTocar } from '../content/repertorioTocar'
import { formatosPartitura, montarMusicaImportada, sugerirMaosPartitura, type ArquivoPartitura, type MaosImportadas, type PistaImportada } from '../lib/partituraImportada'
import type { RespostaLeituraPartitura } from '../lib/leituraPartitura.worker'
import { noAndroid } from '../lib/nativo'
import { guardarMusicaLocal } from '../lib/repertorioLocal'

interface Preparacao {
  arquivo: ArquivoPartitura
  titulo: string
  maos: MaosImportadas
}

interface Propriedades {
  recebida?: File
  aoAbrirRecebida: () => void
  aoImportar: (musica: MusicaTocar) => void
  pedirPersistencia: () => Promise<void>
}

// O seletor do Android não conhece .musicxml nem .mxl e deixaria esses arquivos desativados.
const tiposAceitos = noAndroid ? '*/*' : formatosPartitura.join(',')

function opcaoPista({ id, nome, notas }: PistaImportada) {
  return <option value={id} key={id}>{nome} · {notas.length} {notas.length === 1 ? 'nota' : 'notas'}</option>
}

export function ImportarPartitura({ recebida, aoAbrirRecebida, aoImportar, pedirPersistencia }: Propriedades) {
  const [preparacao, definirPreparacao] = useState<Preparacao>()
  const [ocupado, definirOcupado] = useState(false)
  const [aviso, definirAviso] = useState('')
  const [aberto, definirAberto] = useState(false)
  const cancelarLeitura = useRef<() => void>(undefined)

  useEffect(() => () => cancelarLeitura.current?.(), [])

  function selecionar(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.currentTarget.files?.[0]
    evento.currentTarget.value = ''
    if (arquivo) ler(arquivo)
  }

  function ler(arquivo: File) {
    cancelarLeitura.current?.()
    definirPreparacao(undefined)
    definirAviso('')
    if (arquivo.size > 2_000_000) {
      definirAviso('Escolha uma partitura de até 2 MB.')
      return
    }

    definirOcupado(true)

    try {
      const leitor = new Worker(new URL('../lib/leituraPartitura.worker.ts', import.meta.url), { type: 'module' })
      function encerrar() {
        window.clearTimeout(prazo)
        leitor.terminate()
        cancelarLeitura.current = undefined
      }

      function falhar(mensagem: string) {
        encerrar()
        definirOcupado(false)
        definirAviso(mensagem)
      }

      const prazo = window.setTimeout(() => falhar('A leitura demorou demais. Tente exportar só as faixas que quer estudar.'), 10_000)
      cancelarLeitura.current = encerrar
      leitor.onerror = () => falhar('O leitor de partituras não abriu. Reabra o Sirène para tentar de novo.')
      leitor.onmessage = ({ data }: MessageEvent<RespostaLeituraPartitura>) => {
        if ('erro' in data) return falhar(data.erro)

        encerrar()
        definirOcupado(false)
        definirPreparacao({
          arquivo: data.arquivo,
          titulo: (data.arquivo.tituloOriginal || arquivo.name.replace(/\.(?:midi?|musicxml|mxl|xml)$/i, '')).slice(0, 120),
          maos: sugerirMaosPartitura(data.arquivo.pistas),
        })
      }
      leitor.postMessage(arquivo)
    } catch {
      cancelarLeitura.current?.()
      definirOcupado(false)
      definirAviso('Não consegui abrir o leitor de partituras neste navegador.')
    }
  }

  const abrirRecebida = useEffectEvent((arquivo: File) => {
    definirAberto(true)
    ler(arquivo)
    aoAbrirRecebida()
  })
  useEffect(() => { if (recebida) abrirRecebida(recebida) }, [recebida])

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!preparacao || !preparacao.titulo.trim()) return

    definirOcupado(true)
    definirAviso('')
    void pedirPersistencia()
    try {
      const musica = montarMusicaImportada(preparacao.arquivo, preparacao.titulo, preparacao.maos)
      await guardarMusicaLocal(musica)
      definirPreparacao(undefined)
      aoImportar(musica)
      definirAviso('Música importada. Escolha um trecho para praticar.')
    } catch {
      definirAviso('Não consegui salvar a música no aparelho. Confira o armazenamento e tente de novo.')
    } finally {
      definirOcupado(false)
    }
  }

  return (
    <details className="painel importar-partitura" open={aberto} onToggle={(evento) => definirAberto(evento.currentTarget.open)}>
      <summary>Importar partitura <small className="beta">beta</small></summary>
      <div className="importar-partitura-conteudo">
        <p>Toque na Cascata ou na Pauta com arquivos MusicXML (.musicxml, .mxl, .xml) ou MIDI (.mid, .midi). A partitura fica neste aparelho.</p>
        <label className="campo">Arquivo de partitura
          <input type="file" accept={tiposAceitos} disabled={ocupado} onChange={selecionar} />
        </label>
        {preparacao && (
          <form className="importar-partitura-conteudo" onSubmit={(evento) => void salvar(evento)}>
            <label className="campo">Nome da música
              <input type="text" value={preparacao.titulo} maxLength={120} required disabled={ocupado}
                onChange={(evento) => definirPreparacao({ ...preparacao, titulo: evento.currentTarget.value })} />
            </label>
            <label className="campo">Faixa da mão direita
              <select value={preparacao.maos.direita} disabled={ocupado} onChange={(evento) => {
                const direita = evento.currentTarget.value
                const esquerda = direita === preparacao.maos.esquerda ? 'dividir' : preparacao.maos.esquerda
                definirPreparacao({ ...preparacao, maos: { direita, esquerda } })
              }}>
                {preparacao.arquivo.pistas.map(opcaoPista)}
              </select>
            </label>
            <label className="campo">Faixa da mão esquerda
              <select value={preparacao.maos.esquerda} disabled={ocupado} onChange={(evento) =>
                definirPreparacao({ ...preparacao, maos: { ...preparacao.maos, esquerda: evento.currentTarget.value } })}>
                <option value="dividir">Dividir a faixa escolhida no Dó 4</option>
                <option value="nenhuma">Usar só a mão direita</option>
                {preparacao.arquivo.pistas.filter(({ id }) => id !== preparacao.maos.direita)
                  .map(opcaoPista)}
              </select>
            </label>
            <div className="acoes">
              <button type="submit" className="acao-principal" disabled={ocupado}>Salvar no aparelho</button>
              <button type="button" disabled={ocupado} onClick={() => definirPreparacao(undefined)}>Cancelar</button>
            </div>
          </form>
        )}
        <p role="status">{aviso || (ocupado ? 'Preparando música…' : '')}</p>
      </div>
    </details>
  )
}
