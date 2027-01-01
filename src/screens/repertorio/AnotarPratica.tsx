import { useState, type FormEvent } from 'react'
import { identificarAparelho } from '../../lib/aparelho'
import { comoFoi, instrumentos, type ComoFoi, type Instrumento, type Peca, type RegistroPratica } from '../../lib/repertorioPessoal'

/** Serve para uma peça ou para uma prática sem peça. Anotar é sempre opcional. */
export function AnotarPratica({ peca, bpmSugerido, anotar }: { peca?: Peca; bpmSugerido?: number; anotar: (registro: RegistroPratica) => void }) {
  const [trechoId, definirTrecho] = useState('')
  const [instrumento, definirInstrumento] = useState<Instrumento>(peca?.instrumento ?? 'teclado')
  const [atividade, definirAtividade] = useState('')
  const [bpm, definirBpm] = useState(bpmSugerido?.toString() ?? '')
  const [como, definirComo] = useState<ComoFoi>('quase')
  const [nota, definirNota] = useState('')
  const [aviso, definirAviso] = useState('')

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    anotar({
      id: crypto.randomUUID(), aparelhoId: identificarAparelho(), em: Date.now(), instrumento: peca?.instrumento ?? instrumento,
      atividade: atividade.trim(), como, nota: nota.trim(), ...(peca && { pecaId: peca.id }), ...(trechoId && { trechoId }), ...(bpm && { bpm: Number(bpm) }),
    })
    definirAtividade('')
    definirNota('')
    definirAviso('Prática anotada.')
  }

  return (
    <form className="formulario-peca" onSubmit={enviar} onChange={() => definirAviso('')}>
      <div className="opcoes-tocar-grade">
        {peca ? peca.trechos.length > 0 && <label className="campo">Parte
          <select value={trechoId} onChange={(e) => definirTrecho(e.currentTarget.value)}>
            <option value="">Música inteira</option>
            {peca.trechos.map(({ id, nome }) => <option key={id} value={id}>{nome}</option>)}
          </select>
        </label> : <>
          <label className="campo">O que praticou
            <input type="text" required pattern=".*\S.*" maxLength={200} value={atividade} onChange={(e) => definirAtividade(e.currentTarget.value)} />
          </label>
          <label className="campo">Instrumento
            <select value={instrumento} onChange={(e) => definirInstrumento(e.currentTarget.value as Instrumento)}>
              {instrumentos.map(({ id, nome }) => <option key={id} value={id}>{nome}</option>)}
            </select>
          </label>
        </>}
        <label className="campo">Andamento (bpm)
          <input type="number" inputMode="numeric" min={20} max={400} value={bpm} onChange={(e) => definirBpm(e.currentTarget.value)} />
        </label>
      </div>
      <div className="escolha-segmentada" role="group" aria-label="Como foi">
        {comoFoi.map(({ id, nome }) => <button key={id} type="button" aria-pressed={como === id} onClick={() => definirComo(id)}>{nome}</button>)}
      </div>
      <label className="campo">O que percebeu
        <input type="text" maxLength={1000} value={nota} onChange={(e) => definirNota(e.currentTarget.value)} />
      </label>
      <div><button>Anotar</button></div>
      <p role="status">{aviso}</p>
    </form>
  )
}
