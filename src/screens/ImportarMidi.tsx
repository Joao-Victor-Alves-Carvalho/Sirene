import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import type { MusicaTocar } from '../content/repertorioTocar'
import { montarMusicaMidi, sugerirMaosMidi, type ArquivoMidi, type MaosMidi } from '../lib/importarMidi'
import type { RespostaLeituraMidi } from '../lib/leituraMidi.worker'
import { guardarMusicaLocal } from '../lib/repertorioLocal'

interface Preparacao {
  arquivo: ArquivoMidi
  titulo: string
  maos: MaosMidi
}

interface Propriedades {
  aoImportar: (musica: MusicaTocar) => void
  pedirPersistencia: () => Promise<void>
}

export function ImportarMidi({ aoImportar, pedirPersistencia }: Propriedades) {
  const [preparacao, definirPreparacao] = useState<Preparacao>()
  const [ocupado, definirOcupado] = useState(false)
  const [aviso, definirAviso] = useState('')
  const cancelarLeitura = useRef<() => void>(undefined)

  useEffect(() => () => cancelarLeitura.current?.(), [])

  function selecionar(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.currentTarget.files?.[0]
    evento.currentTarget.value = ''
    if (!arquivo) return
    definirPreparacao(undefined)
    definirAviso('')
    if (arquivo.size > 2_000_000) {
      definirAviso('Na Cascata, escolha um arquivo MIDI de até 2 MB.')
      return
    }

    definirOcupado(true)

    try {
      const leitor = new Worker(new URL('../lib/leituraMidi.worker.ts', import.meta.url), { type: 'module' })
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
      leitor.onerror = () => falhar('O leitor de MIDI não abriu. Reabra o Sirène para tentar de novo.')
      leitor.onmessage = ({ data }: MessageEvent<RespostaLeituraMidi>) => {
        if ('erro' in data) return falhar(data.erro)

        encerrar()
        definirOcupado(false)
        definirPreparacao({
          arquivo: data.arquivo,
          titulo: arquivo.name.replace(/\.midi?$/i, '').slice(0, 120),
          maos: sugerirMaosMidi(data.arquivo.pistas),
        })
      }
      leitor.postMessage(arquivo)
    } catch {
      cancelarLeitura.current?.()
      definirOcupado(false)
      definirAviso('Não consegui abrir o leitor de MIDI neste navegador.')
    }
  }

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!preparacao || !preparacao.titulo.trim()) return

    definirOcupado(true)
    definirAviso('')
    void pedirPersistencia()
    try {
      const musica = montarMusicaMidi(preparacao.arquivo, preparacao.titulo, preparacao.maos)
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
    <details className="painel importar-midi">
      <summary>Importar MIDI <small className="beta">beta</small></summary>
      <div className="importar-midi-conteudo">
        <p>Escolha um arquivo .mid ou .midi para tocar na Cascata ou na Pauta. A partitura fica neste aparelho.</p>
        <label className="campo">Arquivo MIDI
          <input type="file" accept=".mid,.midi,audio/midi,audio/x-midi" disabled={ocupado} onChange={selecionar} />
        </label>
        {preparacao && (
          <form className="importar-midi-conteudo" onSubmit={(evento) => void salvar(evento)}>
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
                {preparacao.arquivo.pistas.map(({ id, nome, notas }) => <option value={id} key={id}>{nome} · {notas.length} notas</option>)}
              </select>
            </label>
            <label className="campo">Faixa da mão esquerda
              <select value={preparacao.maos.esquerda} disabled={ocupado} onChange={(evento) =>
                definirPreparacao({ ...preparacao, maos: { ...preparacao.maos, esquerda: evento.currentTarget.value } })}>
                <option value="dividir">Dividir a faixa escolhida no Dó 4</option>
                <option value="nenhuma">Usar só a mão direita</option>
                {preparacao.arquivo.pistas.filter(({ id }) => id !== preparacao.maos.direita)
                  .map(({ id, nome, notas }) => <option value={id} key={id}>{nome} · {notas.length} notas</option>)}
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
