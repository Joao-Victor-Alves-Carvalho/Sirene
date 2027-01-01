import { useState } from 'react'
import { cifraDoAcorde, formasDoAcorde, fundamentais, nomesDoAcorde, notasDoAcorde, qualidadesAcorde, type QualidadeAcorde } from '../../lib/acordes'
import { somCorda, somNota, tocarSons } from '../../lib/sintese'
import { notasDaForma, type FormaViolao } from '../../lib/violao'
import { DiagramaAcorde } from '../DiagramaAcorde'

const pretas = new Set([1, 3, 6, 8, 10])
const brancas = Array.from({ length: 24 }, (_, nota) => nota).filter((nota) => !pretas.has(nota % 12))

/** Duas oitavas de dó a si, só para ver onde a mão pousa. */
function TecladoDoAcorde({ notas, rotulo }: { notas: readonly number[]; rotulo: string }) {
  const largura = 20
  return (
    <svg className="teclado-acorde" viewBox={`0 0 ${brancas.length * largura} 92`} role="img" aria-label={rotulo}>
      {brancas.map((nota, i) => <rect key={nota} x={i * largura + 0.5} y="0.5" width={largura - 1} height="91" rx="2" className="acorde-branca" data-ativa={notas.includes(nota) || undefined} />)}
      {Array.from({ length: 24 }, (_, nota) => nota).filter((nota) => pretas.has(nota % 12)).map((nota) =>
        <rect key={nota} x={brancas.filter((branca) => branca < nota).length * largura - 6} y="0" width="12" height="56" rx="2" className="acorde-preta" data-ativa={notas.includes(nota) || undefined} />)}
    </svg>
  )
}

export function DicionarioAcordes() {
  const [classe, definirClasse] = useState(0)
  const [qualidade, definirQualidade] = useState<QualidadeAcorde>('maior')
  const [aviso, definirAviso] = useState('')
  const cifra = cifraDoAcorde(classe, qualidade)
  const nomes = nomesDoAcorde(classe, qualidade)
  const notas = notasDoAcorde(classe, qualidade)
  const formas = formasDoAcorde(classe, qualidade)

  async function ouvir(sons: Parameters<typeof tocarSons>[0]) {
    definirAviso('')
    try {
      await tocarSons(sons)
    } catch {
      definirAviso('Não deu para tocar o som. Toque de novo para tentar ouvir.')
    }
  }
  const noViolao = (forma: FormaViolao) => notasDaForma(forma.casas).map((nota, i) => somCorda(nota, i * 0.03, 1.5, 0.045))

  return (
    <>
      <section className="painel" aria-labelledby="titulo-acordes">
        <h2 id="titulo-acordes">Acordes</h2>
        <div className="opcoes-tocar-grade">
          <label className="campo">Fundamental
            <select value={classe} onChange={(e) => definirClasse(Number(e.currentTarget.value))}>
              {fundamentais.map(({ classe, cifra }) => <option key={classe} value={classe}>{cifra} · {nomesDoAcorde(classe, 'maior')[0]}</option>)}
            </select>
          </label>
          <label className="campo">Tipo
            <select value={qualidade} onChange={(e) => definirQualidade(e.currentTarget.value as QualidadeAcorde)}>
              {Object.entries(qualidadesAcorde).map(([id, { nome }]) => <option key={id} value={id}>{nome}</option>)}
            </select>
          </label>
        </div>
        <p className="cifra-acorde"><strong>{cifra}</strong> {nomes.join(', ')}</p>
        {aviso && <p role="status">{aviso}</p>}
      </section>
      <section className="painel">
        <h2>No teclado</h2>
        <TecladoDoAcorde notas={notas} rotulo={`${cifra} no teclado: ${nomes.join(', ')}`} />
        <div className="acoes">
          <button type="button" onClick={() => void ouvir(notas.map((nota) => somNota(nota + 48, 0, 1.4, 0.24 / notas.length)))}>Ouvir junto</button>
          <button type="button" onClick={() => void ouvir(notas.map((nota, i) => somNota(nota + 48, i * 0.4, 0.5)))}>Ouvir nota por nota</button>
        </div>
      </section>
      <section className="painel">
        <h2>No violão</h2>
        <div className="formas-acorde">
          {formas.map((forma, i) => <div key={i} className="forma-acorde">
            <DiagramaAcorde forma={forma} cifra={cifra} />
            <button type="button" aria-label={`Ouvir ${cifra}, posição ${i + 1}`} onClick={() => void ouvir(noViolao(forma))}>Ouvir</button>
          </div>)}
        </div>
        <p>O número na bolinha é o dedo, do indicador (1) ao mínimo (4). O × marca a corda que não soa.</p>
      </section>
    </>
  )
}
