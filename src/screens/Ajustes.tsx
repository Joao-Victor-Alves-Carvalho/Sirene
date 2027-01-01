import { useState, type ChangeEvent } from 'react'
import { betaAtivo, recursosBeta } from '../lib/beta'
import { noAndroid, sistemaNativo } from '../lib/nativo'
import { importarProgresso, mergeProgress, type Progresso, type Tema } from '../lib/progresso'
import type { EntradaNotas } from '../lib/usarEntradaNotas'
import { SobreAndroid } from './SobreAndroid'
import { Teclado } from './Teclado'

interface Propriedades {
  dados: Progresso
  entrada: EntradaNotas
  midiAtivo: boolean
  atualizar: (alterar: (atual: Progresso) => Progresso) => void
}

export function Ajustes({ dados, atualizar, entrada, midiAtivo }: Propriedades) {
  const [mostrarTeclado, definirMostrarTeclado] = useState(false)
  const [mensagem, definirMensagem] = useState('')
  const [backup, definirBackup] = useState<Record<string, unknown>>()

  async function exportar() {
    const conteudo = JSON.stringify(dados, null, 2)
    if (noAndroid) {
      try {
        const { salvo } = await sistemaNativo.salvarTexto({ nome: 'sirene-backup.json', tipo: 'application/json', conteudo })
        definirMensagem(salvo ? 'Backup salvo.' : '')
      } catch {
        definirMensagem('Não foi possível salvar o backup nesse lugar. Escolha outra pasta.')
      }
      return
    }

    const arquivo = new Blob([conteudo], { type: 'application/json' })
    const url = URL.createObjectURL(arquivo)
    const link = document.createElement('a')
    link.href = url
    link.download = 'sirene-backup.json'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function lerBackup(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.currentTarget.files?.[0]
    evento.currentTarget.value = ''
    if (!arquivo) return

    definirBackup(undefined)
    definirMensagem('')
    try {
      definirBackup(importarProgresso(await arquivo.text()))
    } catch {
      definirMensagem('Não foi possível abrir esse arquivo. Escolha um backup JSON do Sirene.')
    }
  }

  return (
    <>
      <h1>Ajustes</h1>
      <section className="painel">
        <h2>Aparência</h2>
        <label className="campo">
          Tema
          <select value={dados.ajustes.tema} onChange={(evento) => {
            const tema = evento.target.value as Tema
            atualizar((atual) => ({ ...atual, ajustes: { ...atual.ajustes, tema } }))
          }}>
            <option value="sistema">Seguir o sistema</option>
            <option value="claro">Claro</option>
            <option value="escuro">Escuro</option>
          </select>
        </label>
      </section>
      {recursosBeta.length > 0 && (
        <section className="painel">
          <h2>Recursos em teste</h2>
          {recursosBeta.map(({ id, nome }) => (
            <label className="interruptor" key={id}>
              <input type="checkbox" checked={betaAtivo(id, dados.ajustes.betas)} onChange={(evento) => {
                const ligado = evento.target.checked
                atualizar((atual) => ({
                  ...atual,
                  ajustes: { ...atual.ajustes, betas: { ...atual.ajustes.betas, [id]: ligado } },
                }))
              }} />
              {nome}
            </label>
          ))}
        </section>
      )}
      <details className="painel secao-teclado" onToggle={(evento) => definirMostrarTeclado(evento.currentTarget.open)}>
        <summary>Teclado</summary>
        {mostrarTeclado && <Teclado entrada={entrada} midiAtivo={midiAtivo} />}
      </details>
      <section className="painel">
        <h2>Backup</h2>
        <p>O arquivo JSON inclui progresso, repertório e ajustes. Os áudios do Acervo, as partituras importadas e o Caderno ficam fora do backup.</p>
        <button type="button" onClick={() => void exportar()}>Exportar backup</button>
        <label className="campo">
          Selecionar backup para importar
          <input type="file" accept=".json,application/json" onChange={(evento) => void lerBackup(evento)} />
        </label>
        {backup && (
          <>
            <p>As tentativas e o repertório deste aparelho e do backup serão reunidos. Os ajustes que vierem no arquivo serão aplicados.</p>
            <div className="acoes">
              <button type="button" onClick={() => {
                atualizar((atual) => mergeProgress(atual, backup))
                definirBackup(undefined)
                definirMensagem('Backup mesclado.')
              }}>Mesclar backup</button>
              <button type="button" onClick={() => definirBackup(undefined)}>Cancelar</button>
            </div>
          </>
        )}
        <output>{mensagem}</output>
      </section>
      {noAndroid && <SobreAndroid />}
    </>
  )
}
