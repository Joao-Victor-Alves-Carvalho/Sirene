import { useCallback, useEffect, useRef, useState } from 'react'
import { criarTentativa } from '../lib/aparelho'
import type { Tentativa } from '../lib/aprendizado'
import { nomeNotaMidi } from '../lib/entradaNotas'
import { avaliarSustentacao, estimarExtremoConfortavel, notasDeReferencia, type ExtensaoVocal } from '../lib/exerciciosVoz'
import { somNota, tocarSons } from '../lib/sintese'
import { usarMicrofonePitch } from '../lib/usarMicrofonePitch'

type Amostras = (number | undefined)[]

function usarColetaVocal() {
  const amostras = useRef<Amostras>(undefined)
  const prazo = useRef(0)
  const operacao = useRef(0)
  const referencia = useRef<Awaited<ReturnType<typeof tocarSons>>>(undefined)
  const [fase, definirFase] = useState<'livre' | 'referencia' | 'ouvindo'>('livre')
  const [aviso, definirAviso] = useState('')
  const receber = useCallback((frequencia: number | undefined) => amostras.current?.push(frequencia), [])
  const cancelar = useCallback(() => {
    operacao.current += 1
    window.clearTimeout(prazo.current)
    amostras.current = undefined
    referencia.current?.parar()
    referencia.current = undefined
  }, [])
  const microfone = usarMicrofonePitch(receber, true, cancelar)
  useEffect(() => cancelar, [cancelar])

  async function coletar(tempo: number, concluir: (dados: Amostras) => void, nota?: number) {
    if (microfone.situacao !== 'ouvindo' || fase !== 'livre') return
    const atual = ++operacao.current
    definirAviso('')

    function comecar() {
      if (atual !== operacao.current) return
      amostras.current = []
      definirFase('ouvindo')
      prazo.current = window.setTimeout(() => {
        const janela = amostras.current ?? []
        amostras.current = undefined
        referencia.current = undefined
        definirFase('livre')
        concluir(janela)
      }, tempo)
    }

    if (nota === undefined) {
      comecar()
      return
    }

    definirFase('referencia')
    try {
      const som = await tocarSons([somNota(nota, 0, 0.7)])
      if (atual !== operacao.current) {
        som.parar()
        return
      }
      referencia.current = som
      prazo.current = window.setTimeout(comecar, Math.max(0, som.inicioEm + 980 - performance.now()))
    } catch {
      if (atual !== operacao.current) return
      definirFase('livre')
      definirAviso('Não consegui tocar a referência. Tente de novo quando quiser.')
    }
  }

  function desligar() {
    microfone.desligar()
    definirFase('livre')
  }

  return { microfone, fase, aviso, coletar, desligar }
}

function ControleDaColeta({ coleta }: { coleta: ReturnType<typeof usarColetaVocal> }) {
  const { microfone } = coleta
  return (
    <>
      {microfone.situacao === 'desligado' || microfone.situacao === 'falhou'
        ? <button type="button" onClick={() => void microfone.ligar()}>Ativar microfone</button>
        : <button type="button" onClick={coleta.desligar}>Desligar microfone</button>}
      {microfone.situacao === 'pedindo' && <p role="status">Aguardando permissão do microfone.</p>}
      {microfone.situacao === 'falhou' && <p role="status">O microfone ficou indisponível. Confira a permissão do navegador.</p>}
      {coleta.aviso && <p role="status">{coleta.aviso}</p>}
    </>
  )
}

const retornoSustentacao = {
  'firme': 'A nota se manteve perto da referência por boa parte da escuta. Descanse antes de repetir.',
  'ajustando': 'Houve variação de altura. Ouça a referência outra vez e tente um som mais curto e confortável.',
  'pouco-som': 'Ouvi pouco som contínuo. Comece quando aparecer “Cante agora” e use uma nota confortável.',
}

export function SustentarNota({ extensao, registrar }: { extensao?: ExtensaoVocal; registrar: (tentativa: Tentativa) => void }) {
  const coleta = usarColetaVocal()
  const notas = notasDeReferencia(extensao)
  const [preferida, definirPreferida] = useState(extensao ? notas[1] : 60)
  const [resultado, definirResultado] = useState<keyof typeof retornoSustentacao>()
  const nota = preferida !== undefined && notas.includes(preferida) ? preferida : notas[0]

  function praticar() {
    definirResultado(undefined)
    void coleta.coletar(3200, (amostras) => {
      const retorno = avaliarSustentacao(amostras, nota)
      definirResultado(retorno)
      if (retorno !== 'pouco-som') registrar(criarTentativa({
        habilidade: 'voz.sustentar', resultado: retorno === 'firme' ? 'acerto' : 'com-ajuda', fonte: 'microfone', modalidade: 'executar',
      }))
    }, nota)
  }

  return (
    <section className="painel">
      <h2>Sustente a nota</h2>
      <p>Ouça a referência e espere a indicação para cantar. Sustente por alguns segundos, no volume que for confortável.</p>
      <label className="campo">Nota de referência
        <select value={nota} disabled={coleta.fase !== 'livre'} onChange={(evento) => definirPreferida(Number(evento.currentTarget.value))}>
          {notas.map((item) => <option key={item} value={item}>{nomeNotaMidi(item)}</option>)}
        </select>
      </label>
      <div className="acoes">
        <ControleDaColeta coleta={coleta} />
        <button className="acao-principal" type="button" disabled={coleta.microfone.situacao !== 'ouvindo' || coleta.fase !== 'livre'} onClick={praticar}>Tocar referência e começar</button>
      </div>
      <p role="status">
        {coleta.fase === 'referencia' ? 'Ouça a referência.' : coleta.fase === 'ouvindo' ? 'Cante agora.' : resultado ? retornoSustentacao[resultado] : ''}
      </p>
    </section>
  )
}

export function DescobrirExtensao({ extensao, salvar }: { extensao?: ExtensaoVocal; salvar: (extensao: ExtensaoVocal) => void }) {
  const coleta = usarColetaVocal()
  const [rascunho, definirRascunho] = useState<Partial<ExtensaoVocal>>(extensao ?? {})
  const [aviso, definirAviso] = useState('')
  const ocupado = coleta.microfone.situacao !== 'ouvindo' || coleta.fase !== 'livre'
  const { grave, aguda } = rascunho

  function medir(ponta: keyof ExtensaoVocal) {
    definirAviso('')
    void coleta.coletar(1500, (amostras) => {
      const nota = estimarExtremoConfortavel(amostras)
      if (nota === undefined) {
        definirAviso('Ainda não ouvi uma nota clara. Experimente uma altura mais confortável.')
        return
      }
      definirRascunho((anterior) => ({ ...anterior, [ponta]: nota }))
      definirAviso(ponta === 'grave' ? 'Nota grave registrada para conferência.' : 'Nota aguda registrada para conferência.')
    })
  }

  return (
    <section className="painel">
      <h2>Minha extensão vocal</h2>
      <p>Experimente a nota mais grave e a mais aguda que você consegue cantar com conforto. Comece a cantar e use o botão correspondente para medir. Você pode ficar em uma faixa pequena.</p>
      <ControleDaColeta coleta={coleta} />
      <div className="acoes">
        <button type="button" disabled={ocupado} onClick={() => medir('grave')}>Medir nota grave</button>
        <button type="button" disabled={ocupado} onClick={() => medir('aguda')}>Medir nota aguda</button>
      </div>
      <p>Grave {grave !== undefined ? nomeNotaMidi(grave) : 'a medir'}. Aguda {aguda !== undefined ? nomeNotaMidi(aguda) : 'a medir'}.</p>
      {grave !== undefined && aguda !== undefined && grave > aguda && <p>A nota grave precisa estar abaixo da aguda. Meça uma das notas de novo, sem forçar.</p>}
      <button className="acao-principal" type="button" disabled={grave === undefined || aguda === undefined || grave > aguda || coleta.fase !== 'livre'} onClick={() => {
        if (grave === undefined || aguda === undefined || grave > aguda) return
        salvar({ grave, aguda })
        definirAviso('Extensão salva no aparelho e disponível nos exercícios.')
      }}>Salvar extensão</button>
      <p role="status">{coleta.fase === 'ouvindo' ? 'Ouvindo sua nota…' : aviso}</p>
    </section>
  )
}
