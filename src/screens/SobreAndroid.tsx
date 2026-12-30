import { useState } from 'react'
import { versaoDoApp } from '../lib/usarAtualizacao'
import { buscarVersaoPublicada, enderecoApk, versaoMaisNova } from '../lib/versaoNova'

export function SobreAndroid() {
  const [busca, definirBusca] = useState<'parada' | 'buscando' | 'atual' | 'falhou'>('parada')
  const [nova, definirNova] = useState('')

  async function procurar() {
    definirBusca('buscando')
    try {
      const publicada = await buscarVersaoPublicada()
      const haNova = publicada !== undefined && versaoMaisNova(publicada, versaoDoApp)
      definirNova(haNova ? publicada : '')
      definirBusca(haNova ? 'parada' : 'atual')
    } catch {
      definirBusca('falhou')
    }
  }

  return (
    <section className="painel">
      <h2>App Android</h2>
      <p>Versão {versaoDoApp}. Progresso, músicas e partituras ficam guardados no app. Desinstalar o Sirène apaga esses dados, então exporte um backup antes.</p>
      <button type="button" disabled={busca === 'buscando'} onClick={() => void procurar()}>
        {busca === 'buscando' ? 'Procurando…' : 'Procurar atualização'}
      </button>
      <div role="status">
        {busca === 'atual' && <p>Você já tem a versão mais recente.</p>}
        {busca === 'falhou' && <p>Não foi possível consultar agora. Confira a internet e tente de novo.</p>}
        {nova && <p>A versão {nova} está pronta. Instale por cima desta para manter seus dados.</p>}
      </div>
      {nova && <a className="acao" href={enderecoApk} target="_blank" rel="noreferrer">Baixar a versão {nova}</a>}
    </section>
  )
}
