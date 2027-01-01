import type { PraticaRitmo as ModeloRitmo } from '../content/modelo'
import { medirRitmo, type EventoNota } from '../lib/entradaNotas'
import { analisarRitmo, descreverRitmo } from '../lib/praticaRitmo'
import { somNota } from '../lib/sintese'
import { usarEnsaio } from '../lib/usarEnsaio'
import type { EntradaNotas } from '../lib/usarEntradaNotas'
import { GradeRitmo } from './GradeRitmo'

interface Propriedades {
  pratica: ModeloRitmo
  entrada: EntradaNotas
  verificar: (correto: boolean, fonte: EventoNota['fonte'], retorno?: string) => void
}

export function descreverPadrao(pulsos: readonly number[]) {
  const nomes: Record<string, string> = { '0': '', '0.25': ' e um quarto', '0.33': ' e um terço', '0.5': ' e meio', '0.67': ' e dois terços', '0.75': ' e três quartos' }
  return pulsos.map((pulso) => `${Math.floor(pulso) + 1}${nomes[String(Math.round(pulso % 1 * 100) / 100)] ?? ''}`).join(', ')
}

export function PraticaRitmo({ pratica, entrada, verificar }: Propriedades) {
  const pulso = 60 / pratica.bpm
  const { fase, aviso, ouvir, praticar } = usarEnsaio({
    bpm: pratica.bpm, ultimoPulso: pratica.pulso.at(-1) ?? 0, acompanhar: pratica.acompanhar, entrada,
    aoTerminar: (eventos, inicio) => {
      const analise = analisarRitmo(medirRitmo(eventos, inicio), pratica.pulso, pratica.bpm)
      verificar(analise.confere, eventos.some(({ fonte }) => fonte === 'midi') ? 'midi' : 'tela', descreverRitmo(analise))
    },
  })

  function marcarPulso() {
    entrada.tocarNaTela(60, 'pressionar', 'pulso')
    entrada.tocarNaTela(60, 'soltar', 'pulso')
  }

  return (
    <>
      <GradeRitmo vozes={[{ ataques: pratica.pulso, movimentos: pratica.movimentos }]} partes={pratica.partes} acordes={pratica.acordes}
        rotulo={`Toques nos pulsos ${descreverPadrao(pratica.pulso)}${pratica.acordes ? `. Acordes: ${pratica.acordes.map(({ pulso, cifra }) => `${cifra} no ${pulso + 1}`).join(', ')}` : ''}`} />
      <div className="acoes">
        <button type="button" disabled={fase !== 'livre'} onClick={() => void ouvir(pratica.pulso.map((batida) => somNota(67, batida * pulso, 0.14)))}>Ouvir o padrão</button>
        <button type="button" disabled={fase !== 'livre'} onClick={() => void praticar()}>Iniciar tentativa</button>
      </div>
      <p role="status">
        {fase === 'preparar' ? 'Escute as quatro batidas de preparação.'
          : fase === 'tocar' ? 'Sua vez.' : 'Toque na tela ou pressione uma tecla MIDI para marcar cada batida.'}
      </p>
      <button type="button" className="toque-ritmo" disabled={fase === 'livre'}
        onPointerDown={(evento) => { if (evento.button === 0) marcarPulso() }}
        onClick={(evento) => { if (evento.detail === 0) marcarPulso() }}>Marcar batida</button>
      {aviso && <p role="status">{aviso}</p>}
    </>
  )
}
