import { useMemo, useRef, useState } from 'react'
import {
  ANDAMENTO_MAXIMO, ANDAMENTO_MINIMO, andamentoPorToques, compassos, limitarAndamento, subdivisoes,
  type Batida, type ConfigMetronomo, type Subdivisao,
} from '../../lib/metronomo'
import { usarMetronomo } from '../../lib/usarMetronomo'

const proxima: Record<Batida, Batida> = { forte: 'normal', normal: 'muda', muda: 'forte' }
const nomes: Record<Batida, string> = { forte: 'forte', normal: 'normal', muda: 'sem som' }

export function Metronomo({ bpmInicial = 72, compassoInicial = '4/4' }: { bpmInicial?: number; compassoInicial?: string }) {
  const padrao = compassos.find(({ id }) => id === compassoInicial) ?? compassos[2]
  const [compasso, definirCompasso] = useState(padrao.id)
  const [bpm, definirBpm] = useState(bpmInicial)
  const [batidas, definirBatidas] = useState<readonly Batida[]>(padrao.batidas)
  const [subdivisao, definirSubdivisao] = useState<Subdivisao>(padrao.subdivisao)
  const [silencio, definirSilencio] = useState(false)
  const [acelerar, definirAcelerar] = useState(false)
  const [ate, definirAte] = useState(limitarAndamento(bpmInicial + 24))
  const toques = useRef<number[]>([])
  const config = useMemo((): ConfigMetronomo => ({
    bpm, batidas, subdivisao,
    ...(silencio && { silencio: { toca: 2, cala: 1 } }),
    ...(acelerar && { aceleracao: { passo: 4, compassos: 4, ate } }),
  }), [bpm, batidas, subdivisao, silencio, acelerar, ate])
  const { situacao, posicao, iniciar, parar } = usarMetronomo(config)
  const tocando = situacao === 'tocando' || situacao === 'iniciando'

  function marcarToque() {
    toques.current = [...toques.current.slice(-7), performance.now()]
    const novo = andamentoPorToques(toques.current)
    if (novo) definirBpm(novo)
  }

  return (
    <section className="painel" aria-labelledby="titulo-metronomo">
      <h2 id="titulo-metronomo">Metrônomo</h2>
      <div className="andamento">
        <button type="button" aria-label="Diminuir 1 bpm" onClick={() => definirBpm(limitarAndamento(bpm - 1))}>−</button>
        <output aria-label="Andamento"><strong>{posicao?.bpm ?? bpm}</strong> bpm</output>
        <button type="button" aria-label="Aumentar 1 bpm" onClick={() => definirBpm(limitarAndamento(bpm + 1))}>+</button>
      </div>
      <input type="range" aria-label="Andamento em batidas por minuto" min={ANDAMENTO_MINIMO} max={ANDAMENTO_MAXIMO} value={bpm}
        onChange={(e) => definirBpm(e.currentTarget.valueAsNumber)} />
      <div className="acoes">
        <button type="button" className="acao-principal" onClick={() => { if (tocando) parar(); else void iniciar() }}>{tocando ? 'Parar' : 'Iniciar'}</button>
        <button type="button" onClick={marcarToque}>Bater o andamento</button>
      </div>
      <div className="batidas" role="group" aria-label="Batidas do compasso. Toque para mudar o acento.">
        {batidas.map((batida, i) => (
          <button key={i} type="button" data-batida={batida} data-agora={posicao?.batida === i || undefined} aria-label={`Batida ${i + 1}, ${nomes[batida]}`}
            onClick={() => definirBatidas(batidas.map((item, j) => i === j ? proxima[item] : item))}>{i + 1}</button>
        ))}
      </div>
      <p className="legenda-batidas">{posicao?.calado ? 'Compasso em silêncio. Mantenha o pulso por dentro.' : 'Toque em uma batida para deixá-la forte, normal ou sem som.'}</p>
      <div className="opcoes-tocar-grade">
        <label className="campo">Compasso
          <select value={compasso} onChange={(e) => {
            const novo = compassos.find(({ id }) => id === e.currentTarget.value)!
            definirCompasso(novo.id)
            definirBatidas(novo.batidas)
            definirSubdivisao(novo.subdivisao)
          }}>{compassos.map(({ id, nome }) => <option key={id} value={id}>{nome}</option>)}</select>
        </label>
        <label className="campo">Dentro da batida
          <select value={subdivisao} onChange={(e) => definirSubdivisao(Number(e.currentTarget.value) as Subdivisao)}>
            {subdivisoes.map(({ valor, nome }) => <option key={valor} value={valor}>{nome}</option>)}
          </select>
        </label>
      </div>
      <label className="interruptor"><input type="checkbox" checked={silencio} onChange={(e) => definirSilencio(e.currentTarget.checked)} /> Calar um compasso a cada três</label>
      <label className="interruptor"><input type="checkbox" checked={acelerar} onChange={(e) => definirAcelerar(e.currentTarget.checked)} /> Subir 4 bpm a cada quatro compassos</label>
      {acelerar && <label className="campo">Subir até
        <input type="number" inputMode="numeric" min={ANDAMENTO_MINIMO} max={ANDAMENTO_MAXIMO} value={ate}
          onChange={(e) => { if (!Number.isNaN(e.currentTarget.valueAsNumber)) definirAte(e.currentTarget.valueAsNumber) }} onBlur={() => definirAte(limitarAndamento(ate))} />
      </label>}
      {situacao === 'falhou' && <p role="status">Não deu para ligar o som. Toque em Iniciar de novo.</p>}
    </section>
  )
}
