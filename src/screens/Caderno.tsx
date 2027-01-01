import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { excluirFolha, guardarFolha, listarFolhas, type FolhaCaderno } from '../lib/caderno'
import { prepararTexto } from '../lib/cifras'
import { extensoesFolha, lerFolha } from '../lib/importarFolha'

const ordenar = (folhas: FolhaCaderno[]) => [...folhas].sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'))

function descreverTom(tom: number) {
  if (tom === 0) return 'Tom original'
  const semitons = tom > 6 ? 12 - tom : tom
  return `${tom > 6 ? '−' : '+'}${semitons} ${semitons === 1 ? 'semitom' : 'semitons'}`
}

function Folha({ folha, voltar, editar, mudarTom, excluir }: {
  folha: FolhaCaderno
  voltar: () => void
  editar: () => void
  mudarTom: (semitons: number) => void
  excluir: () => void
}) {
  const [tamanho, definirTamanho] = useState(1.15)
  const [bemol, definirBemol] = useState(false)
  const [rolando, definirRolando] = useState(false)
  const [ritmo, definirRitmo] = useState(20)
  const [confirmar, definirConfirmar] = useState(false)
  const titulo = useRef<HTMLHeadingElement>(null)
  const linhas = prepararTexto(folha.texto, folha.tom, bemol)
  const temCifra = linhas.some(({ cifra }) => cifra)

  useEffect(() => titulo.current?.focus(), [])
  useEffect(() => {
    if (!rolando) return
    let quadro = 0
    let anterior = performance.now()
    let posicao = window.scrollY
    function rolar(agora: number) {
      // Acompanha o dedo quando o leitor muda a página durante a rolagem.
      if (Math.abs(window.scrollY - posicao) > 4) posicao = window.scrollY
      posicao += Math.min(100, agora - anterior) / 1000 * ritmo
      anterior = agora
      window.scrollTo({ top: posicao, behavior: 'instant' })
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1) definirRolando(false)
      else quadro = requestAnimationFrame(rolar)
    }
    quadro = requestAnimationFrame(rolar)
    return () => cancelAnimationFrame(quadro)
  }, [rolando, ritmo])

  return (
    <>
      <button type="button" className="estudo-voltar" onClick={voltar}>Voltar ao Caderno</button>
      <h1 ref={titulo} tabIndex={-1}>{folha.titulo}</h1>
      <div className="painel ferramentas-caderno">
        {temCifra && <div className="acoes" role="group" aria-label="Tom">
          <button type="button" aria-label="Baixar meio tom" onClick={() => mudarTom(11)}>−</button>
          <output>{descreverTom(folha.tom)}</output>
          <button type="button" aria-label="Subir meio tom" onClick={() => mudarTom(1)}>+</button>
          <button type="button" aria-pressed={bemol} onClick={() => definirBemol(!bemol)}>Usar bemóis</button>
        </div>}
        <div className="acoes" role="group" aria-label="Leitura">
          <button type="button" aria-label="Diminuir letra" disabled={tamanho <= 0.85} onClick={() => definirTamanho(tamanho - 0.15)}>A−</button>
          <button type="button" aria-label="Aumentar letra" disabled={tamanho >= 2} onClick={() => definirTamanho(tamanho + 0.15)}>A+</button>
          <button type="button" aria-pressed={rolando} onClick={() => definirRolando(!rolando)}>{rolando ? 'Parar rolagem' : 'Rolar sozinho'}</button>
          <label className="campo">Velocidade
            <input type="range" min={6} max={60} value={ritmo} onChange={(e) => definirRitmo(e.currentTarget.valueAsNumber)} />
          </label>
        </div>
      </div>
      <div className="painel folha-caderno" role="region" tabIndex={0} aria-label={`Letra e cifra de ${folha.titulo}`} style={{ fontSize: `${tamanho}rem` }}>
        {linhas.map(({ texto, cifra }, indice) => <div key={indice} className={cifra ? 'linha-cifra' : undefined}>{texto || '\u00a0'}</div>)}
      </div>
      <div className="acoes">
        <button type="button" onClick={editar}>Editar</button>
        {confirmar ? <>
          <button type="button" onClick={excluir}>Confirmar exclusão</button>
          <button type="button" onClick={() => definirConfirmar(false)}>Cancelar exclusão</button>
        </> : <button type="button" onClick={() => definirConfirmar(true)}>Excluir</button>}
      </div>
    </>
  )
}

export function Caderno({ folhaInicial }: { folhaInicial?: string }) {
  const [folhas, definirFolhas] = useState<FolhaCaderno[]>([])
  const [aberta, definirAberta] = useState(folhaInicial)
  const [rascunho, definirRascunho] = useState<Pick<FolhaCaderno, 'titulo' | 'texto'> & { id?: string }>()
  const [aviso, definirAviso] = useState('')
  const folha = folhas.find(({ id }) => id === aberta)
  const atuais = useRef(folhas)
  useEffect(() => { atuais.current = folhas }, [folhas])

  useEffect(() => {
    let ativo = true
    listarFolhas().then(
      (lista) => { if (ativo) definirFolhas(ordenar(lista)) },
      () => { if (ativo) definirAviso('Não foi possível abrir o Caderno neste aparelho.') },
    )
    return () => { ativo = false }
  }, [])

  async function guardar(nova: FolhaCaderno) {
    try {
      await guardarFolha(nova)
      definirFolhas((lista) => ordenar([...lista.filter(({ id }) => id !== nova.id), nova]))
      definirAviso('')
      return true
    } catch {
      definirAviso('Não foi possível salvar. Confira o espaço do aparelho e tente de novo.')
      return false
    }
  }

  // A tela muda antes de gravar, para dois toques seguidos somarem dois semitons.
  function mudarTom(id: string, semitons: number) {
    const atual = atuais.current.find((item) => item.id === id)
    if (!atual) return
    const nova = { ...atual, tom: (atual.tom + semitons) % 12 }
    atuais.current = atuais.current.map((item) => item.id === id ? nova : item)
    definirFolhas(atuais.current)
    void guardarFolha(nova).catch(() => definirAviso('Não foi possível guardar o tom escolhido.'))
  }

  async function salvar(evento: FormEvent) {
    evento.preventDefault()
    if (!rascunho) return
    const id = rascunho.id ?? crypto.randomUUID()
    const tom = folhas.find((item) => item.id === id)?.tom ?? 0
    if (await guardar({ id, titulo: rascunho.titulo.trim(), texto: rascunho.texto, tom, atualizadaEm: Date.now() })) {
      definirRascunho(undefined)
      definirAberta(id)
    }
  }

  async function excluir(id: string) {
    try {
      await excluirFolha(id)
      definirFolhas((lista) => lista.filter((item) => item.id !== id))
      definirAberta(undefined)
      definirAviso('Folha excluída.')
    } catch {
      definirAviso('Não foi possível excluir. Tente de novo.')
    }
  }

  async function importar(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.currentTarget.files?.[0]
    evento.currentTarget.value = ''
    if (!arquivo) return
    try {
      definirRascunho(lerFolha(arquivo.name, await arquivo.text()))
      definirAviso('Confira o texto antes de salvar.')
    } catch {
      definirAviso('Não consegui ler esse arquivo. Use um texto simples ou ChordPro.')
    }
  }

  const retorno = aviso && <p role="status" className="aviso">{aviso}</p>

  if (rascunho) return (
    <>
      <h1>{rascunho.id ? 'Editar folha' : 'Nova folha'} <small className="beta">beta</small></h1>
      {retorno}
      <form className="painel editor-caderno" onSubmit={(evento) => void salvar(evento)}>
        <label className="campo">Título
          <input type="text" required pattern=".*\S.*" maxLength={120} value={rascunho.titulo} onChange={(e) => definirRascunho({ ...rascunho, titulo: e.currentTarget.value })} />
        </label>
        <label className="campo">Letra, cifra ou anotações
          <textarea required rows={16} spellCheck={false} value={rascunho.texto} onChange={(e) => definirRascunho({ ...rascunho, texto: e.currentTarget.value })} />
        </label>
        <p>Deixe os acordes em uma linha acima da letra para poder mudar o tom.</p>
        <div className="acoes">
          <button className="acao-principal">Salvar</button>
          <button type="button" onClick={() => definirRascunho(undefined)}>Cancelar</button>
        </div>
      </form>
    </>
  )

  if (folha) return (
    <>
      {retorno}
      <Folha key={folha.id} folha={folha} voltar={() => definirAberta(undefined)}
        editar={() => definirRascunho({ id: folha.id, titulo: folha.titulo, texto: folha.texto })}
        mudarTom={(semitons) => mudarTom(folha.id, semitons)} excluir={() => void excluir(folha.id)} />
    </>
  )

  return (
    <>
      <h1>Caderno <small className="beta">beta</small></h1>
      {retorno}
      <section className="painel">
        <h2>Letras e cifras</h2>
        <p>Cole aqui o que você está estudando. Os textos ficam só neste aparelho e fora do backup.</p>
        <button type="button" className="acao-principal" onClick={() => {
          definirAviso('')
          definirRascunho({ titulo: '', texto: '' })
        }}>Nova folha</button>
        <label className="campo">Importar de um arquivo
          <input type="file" accept={[...extensoesFolha, 'text/plain'].join(',')} onChange={(e) => void importar(e)} />
        </label>
        <p>Aceita texto simples e ChordPro, com os acordes entre colchetes.</p>
        {folhas.length > 0 && <ul className="lista-licoes">
          {folhas.map(({ id, titulo }) => <li key={id}><button type="button" onClick={() => {
            definirAviso('')
            definirAberta(id)
          }}>{titulo}</button></li>)}
        </ul>}
      </section>
    </>
  )
}
