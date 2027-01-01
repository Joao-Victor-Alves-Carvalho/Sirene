import { useState, type FormEvent } from 'react'
import { FORMATO_REFERENCIA } from '../../lib/referenciaExterna'
import { estadosPeca, instrumentos, type EstadoPeca, type Instrumento, type Peca } from '../../lib/repertorioPessoal'

export function FormularioPeca({ peca, salvar, cancelar }: { peca?: Peca; salvar: (peca: Peca) => void; cancelar: () => void }) {
  const [titulo, definirTitulo] = useState(peca?.titulo ?? '')
  const [autoria, definirAutoria] = useState<Peca['autoria']>(peca?.autoria ?? 'propria')
  const [instrumento, definirInstrumento] = useState<Instrumento>(peca?.instrumento ?? 'teclado')
  const [estado, definirEstado] = useState<EstadoPeca>(peca?.estado ?? 'estudando')
  const [tom, definirTom] = useState(peca?.tom ?? '')
  const [alvo, definirAlvo] = useState(peca?.andamentoAlvo?.toString() ?? '')
  const [dificuldades, definirDificuldades] = useState(peca?.dificuldades ?? '')
  const [anotacoes, definirAnotacoes] = useState(peca?.anotacoes ?? '')
  const [projeto, definirProjeto] = useState(peca?.referencia?.titulo ?? '')
  const [idProjeto, definirIdProjeto] = useState(peca?.referencia?.projeto ?? '')

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    const base = peca ?? { id: crypto.randomUUID(), criadaEm: Date.now(), trechos: [], vinculos: [] }
    salvar({
      ...base, titulo: titulo.trim(), autoria, instrumento, estado, tom: tom.trim(), dificuldades, anotacoes, atualizadaEm: Date.now(),
      andamentoAlvo: alvo ? Number(alvo) : undefined,
      referencia: projeto.trim() ? {
        ...(peca?.referencia ?? { formato: FORMATO_REFERENCIA, origem: 'serenity' as const }), titulo: projeto.trim(), projeto: idProjeto.trim() || undefined,
      } : undefined,
    })
  }

  return (
    <form className="painel formulario-peca" onSubmit={enviar}>
      <label className="campo">Título
        <input type="text" required pattern=".*\S.*" maxLength={120} value={titulo} onChange={(e) => definirTitulo(e.currentTarget.value)} />
      </label>
      <div className="opcoes-tocar-grade">
        <label className="campo">Autoria
          <select value={autoria} onChange={(e) => definirAutoria(e.currentTarget.value as Peca['autoria'])}>
            <option value="propria">Minha</option><option value="outra">De outra pessoa</option>
          </select>
        </label>
        <label className="campo">Instrumento
          <select value={instrumento} onChange={(e) => definirInstrumento(e.currentTarget.value as Instrumento)}>
            {instrumentos.map(({ id, nome }) => <option key={id} value={id}>{nome}</option>)}
          </select>
        </label>
        <label className="campo">Estado
          <select value={estado} onChange={(e) => definirEstado(e.currentTarget.value as EstadoPeca)}>
            {estadosPeca.map(({ id, nome }) => <option key={id} value={id}>{nome}</option>)}
          </select>
        </label>
        <label className="campo">Tom
          <input type="text" maxLength={40} value={tom} onChange={(e) => definirTom(e.currentTarget.value)} />
        </label>
        <label className="campo">Andamento desejado (bpm)
          <input type="number" inputMode="numeric" min={20} max={400} value={alvo} onChange={(e) => definirAlvo(e.currentTarget.value)} />
        </label>
      </div>
      <label className="campo">O que está difícil
        <textarea rows={3} maxLength={2000} value={dificuldades} onChange={(e) => definirDificuldades(e.currentTarget.value)} />
      </label>
      <label className="campo">Anotações
        <textarea rows={4} maxLength={4000} value={anotacoes} onChange={(e) => definirAnotacoes(e.currentTarget.value)} />
      </label>
      <details open={Boolean(projeto) || undefined}>
        <summary>Projeto no Serenity</summary>
        <p>Guarde o nome para encontrar o projeto depois. O Sirene ainda não troca arquivos com o Serenity.</p>
        <div className="opcoes-tocar-grade">
          <label className="campo">Nome do projeto
            <input type="text" maxLength={120} value={projeto} onChange={(e) => definirProjeto(e.currentTarget.value)} />
          </label>
          <label className="campo">Identificador, se houver
            <input type="text" maxLength={200} value={idProjeto} onChange={(e) => definirIdProjeto(e.currentTarget.value)} />
          </label>
        </div>
      </details>
      <div className="acoes">
        <button className="acao-principal">Salvar</button>
        <button type="button" onClick={cancelar}>Cancelar</button>
      </div>
    </form>
  )
}
