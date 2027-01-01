import { useCallback, useEffect, useState } from 'react'
import { usarEntradaNotas } from './lib/usarEntradaNotas'
import { usarArquivosRecebidos } from './lib/usarArquivosRecebidos'
import { usarAtualizacao } from './lib/usarAtualizacao'
import { usarTablet } from './lib/usarTablet'
import { usarTelaAcesa } from './lib/usarTelaAcesa'
import { ajustarBarrasDoSistema, noAndroid } from './lib/nativo'
import { carregarProgresso, registrarTentativa, salvarProgresso, type Progresso } from './lib/progresso'
import { lerFerramenta } from './lib/ferramentasPratica'
import type { Tentativa } from './lib/aprendizado'
import { betaAtivo } from './lib/beta'
import type { Atalho } from './content/modelo'
import { Acervo } from './screens/Acervo'
import { Caderno } from './screens/Caderno'
import { Ajustes } from './screens/Ajustes'
import { Estudo } from './screens/Estudo'
import { EmPreparo } from './screens/EmPreparo'
import { Pratica, type LugarDePratica } from './screens/Pratica'
import { Repertorio } from './screens/Repertorio'
import { Inicio } from './screens/Inicio'
import { Tocar } from './screens/Tocar'
import { Simbolo } from './screens/Simbolo'
import { Voz } from './screens/Voz'

const itens = {
  inicio: { nome: 'Início', icone: 'M3 11l9-8 9 8v9H3z M9 20v-6h6v6' },
  estudo: { nome: 'Estudo', icone: 'M3 19V5h6l3 2 3-2h6v14h-6l-3 2-3-2z M12 7v14' },
  pratica: { nome: 'Prática', icone: 'M8 3h8l4 18H4z M12 16l5-11 M6 16h12' },
  repertorio: { nome: 'Repertório', icone: 'M5 3h14v18H5z M9 3v18 M12.5 8h3.5 M12.5 12h3.5' },
  tocar: { nome: 'Tocar', icone: 'M3 5h18v14H3z M9 5v14 M15 5v14 M7.5 5v8h3V5 M13.5 5v8h3V5' },
  voz: { nome: 'Voz', icone: 'M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0z M5 10v1a7 7 0 0 0 14 0v-1 M12 18v4 M8 22h8' },
  acervo: { nome: 'Acervo', icone: 'M4 4h5v16H4z M9 4h5v16H9z M15 6l4-1 4 14-4 1z' },
  caderno: { nome: 'Caderno', icone: 'M6 3h13v18H6z M3 7h4 M3 12h4 M3 17h4 M10 8h6 M10 12h6' },
  ajustes: { nome: 'Ajustes', icone: 'M3 6h18 M3 12h18 M3 18h18 M8 3v6 M16 9v6 M10 15v6' },
} as const
type Pagina = keyof typeof itens

function paginaAtual(rota: string): Pagina {
  const nome = rota.split('/')[0].slice(1)
  return Object.hasOwn(itens, nome) ? nome as Pagina : 'inicio'
}

export function App() {
  const [rota, definirRota] = useState(() => window.location.hash)
  const pagina = paginaAtual(rota)
  const destino = rota.split('/')[1]
  const [salvamento, definirSalvamento] = useState(() => ({ ...carregarProgresso(), alterado: false }))
  const [espaco, definirEspaco] = useState<'pendente' | 'concedido' | 'negado'>('pendente')
  const dados = salvamento.dados
  const acervoAtivo = betaAtivo('acervo', dados.ajustes.betas)
  const inicioGuiado = betaAtivo('inicio-guiado', dados.ajustes.betas)
  const importarPartituraAtivo = betaAtivo('repertorio-midi', dados.ajustes.betas)
  const estudoAtivo = betaAtivo('estudo-fundamentos', dados.ajustes.betas)
  const tocarAtivo = betaAtivo('modo-tocar', dados.ajustes.betas)
  const cascataAtiva = betaAtivo('modo-cascata', dados.ajustes.betas)
  const afinadorAtivo = betaAtivo('afinador-voz', dados.ajustes.betas)
  const sustentacaoAtiva = betaAtivo('voz-sustentar', dados.ajustes.betas)
  const extensaoAtiva = betaAtivo('voz-extensao', dados.ajustes.betas)
  const trilhaVozAtiva = betaAtivo('voz-trilha', dados.ajustes.betas)
  const cantarAtivo = betaAtivo('voz-cantar', dados.ajustes.betas)
  const ecoAtivo = betaAtivo('voz-eco', dados.ajustes.betas)
  const vozAtiva = cantarAtivo || ecoAtivo || afinadorAtivo || sustentacaoAtiva || extensaoAtiva || trilhaVozAtiva
  const midiAtivo = betaAtivo('teclado-midi', dados.ajustes.betas)
  const entrada = usarEntradaNotas(midiAtivo)
  const progressoesAtivas = betaAtivo('tocar-progressoes', dados.ajustes.betas)
  const cadernoAtivo = betaAtivo('caderno', dados.ajustes.betas)
  const telaGrande = usarTablet()
  const layoutTablet = betaAtivo('layout-tablet', dados.ajustes.betas) && telaGrande
  const percursosAtivos = estudoAtivo && betaAtivo('estudo-percursos', dados.ajustes.betas)
  const praticaLivre = betaAtivo('pratica-livre', dados.ajustes.betas)
  const repertorioAtivo = betaAtivo('repertorio-pessoal', dados.ajustes.betas)
  // No celular a barra tem cinco lugares. Com um dos dois novos desligado, Voz e Acervo voltam para ela.
  const principais: Pagina[] = ['inicio', 'estudo', praticaLivre ? 'pratica' : 'voz', repertorioAtivo ? 'repertorio' : 'acervo', 'ajustes']
  const diretos = layoutTablet ? ([['tocar', tocarAtivo], ['voz', vozAtiva], ['caderno', cadernoAtivo], ['acervo', acervoAtivo]] as const)
    .filter(([id, ativo]) => ativo && !principais.includes(id)).map(([id]) => id) : []
  const pais: Partial<Record<Pagina, Pagina>> = {
    tocar: praticaLivre ? 'pratica' : 'estudo', voz: praticaLivre ? 'pratica' : undefined,
    caderno: repertorioAtivo ? 'repertorio' : 'estudo', acervo: repertorioAtivo ? 'repertorio' : undefined,
  }
  const pai = diretos.some((id) => id === pagina) ? undefined : pais[pagina]
  const lugarTocar: LugarDePratica = { destino: '#tocar', nome: 'Tocar', resumo: 'Partituras e progressões, com Cascata e Pauta.' }
  const lugarVoz: LugarDePratica = { destino: '#voz', nome: 'Voz', resumo: 'Cantar, eco, afinador e cuidados.' }
  const lugarCaderno: LugarDePratica = { destino: '#caderno', nome: 'Caderno', resumo: 'Letras e cifras, com mudança de tom.' }
  const lugarAcervo: LugarDePratica = { destino: '#acervo', nome: 'Acervo', resumo: 'Áudios do aparelho, com loop e velocidade.' }
  const lugarPartituras: LugarDePratica = { destino: '#tocar', nome: 'Partituras', resumo: 'Importe MIDI ou MusicXML e toque.' }
  const atalhosDoEstudo: Atalho[] = [
    ...(tocarAtivo && !praticaLivre && !layoutTablet ? [{ rotulo: 'Tocar', destino: '#tocar' as const }] : []),
    ...(cadernoAtivo && !repertorioAtivo && !layoutTablet ? [{ rotulo: 'Caderno', destino: '#caderno' as const }] : []),
  ]
  const alcancavel = useCallback((alvo: string) => {
    const [lugar, parte] = alvo.slice(1).split('/')
    return lugar === 'pratica' ? praticaLivre && (!parte || lerFerramenta(parte) !== undefined) : lugar === 'repertorio' ? repertorioAtivo
      : lugar === 'tocar' ? tocarAtivo && (progressoesAtivas || !parte?.startsWith('progressao')) : lugar === 'caderno' ? cadernoAtivo : lugar === 'acervo' ? acervoAtivo : true
  }, [praticaLivre, repertorioAtivo, tocarAtivo, progressoesAtivas, cadernoAtivo, acervoAtivo])
  const atualizar = useCallback((alterar: (atual: Progresso) => Progresso) => {
    definirSalvamento((atual) => ({ dados: alterar(atual.dados), aviso: '', alterado: true }))
  }, [])
  const escolherPercurso = useCallback((percurso: string) => {
    atualizar((atual) => atual.ajustes.percurso === percurso ? atual : { ...atual, ajustes: { ...atual.ajustes, percurso } })
  }, [atualizar])
  const versaoInstalada = usarAtualizacao()
  const recebidos = usarArquivosRecebidos()
  usarTelaAcesa(pagina === 'tocar' || pagina === 'voz' || pagina === 'estudo' || pagina === 'caderno' || pagina === 'pratica' || pagina === 'repertorio')

  useEffect(() => {
    const mudarPagina = () => definirRota(window.location.hash)
    window.addEventListener('hashchange', mudarPagina)
    return () => window.removeEventListener('hashchange', mudarPagina)
  }, [])

  useEffect(() => {
    if (!salvamento.alterado) return

    try {
      salvarProgresso(salvamento.dados)
    } catch {
      definirSalvamento((atual) => ({
        ...atual,
        aviso: 'Não foi possível salvar no aparelho. Exporte um backup em Ajustes antes de fechar o app.',
      }))
    }
  }, [salvamento.dados, salvamento.alterado])

  useEffect(() => {
    const sistema = window.matchMedia('(prefers-color-scheme: dark)')
    const aplicar = () => {
      const tema = dados.ajustes.tema === 'sistema' ? (sistema.matches ? 'escuro' : 'claro') : dados.ajustes.tema
      document.documentElement.dataset.renTheme = tema === 'escuro' ? 'dark' : 'light'
      for (const meta of document.querySelectorAll('meta[name="theme-color"]')) meta.setAttribute('content', tema === 'escuro' ? '#1F2124' : '#FFFDF8')
      ajustarBarrasDoSistema(tema)
    }
    aplicar()
    sistema.addEventListener('change', aplicar)
    return () => sistema.removeEventListener('change', aplicar)
  }, [dados.ajustes.tema])

  const protegerDados = useCallback(async () => {
    try {
      const protegido = await navigator.storage?.persist?.()
      definirEspaco(protegido ? 'concedido' : 'negado')
    } catch {
      definirEspaco('negado')
    }
  }, [])

  const registrar = (tentativa: Tentativa) => atualizar((atual) => registrarTentativa(atual, tentativa))

  return (
    <div className={layoutTablet ? 'aplicativo adaptavel' : 'aplicativo'} data-pagina={pagina}>
      <a className="pular" href="#conteudo" onClick={(evento) => {
        evento.preventDefault()
        document.getElementById('conteudo')?.focus()
      }}>Ir para o conteúdo</a>
      <header className="cabecalho">
        <a href="#inicio" aria-label="Sirene, início">
          <Simbolo tamanho={38} />
          Sirene
        </a>
      </header>
      <main id="conteudo" tabIndex={-1} data-operacao-pendente={pagina === 'ajustes' || pagina === 'caderno' || (pagina === 'pratica' && praticaLivre) || (pagina === 'repertorio' && repertorioAtivo) || (pagina === 'tocar' && tocarAtivo) || (pagina === 'estudo' && estudoAtivo) || (pagina === 'voz' && vozAtiva) || undefined}>
        <p role="status" className={versaoInstalada ? 'aviso-versao' : 'somente-leitor'}>
          {versaoInstalada ? 'Nova versão instalada' : ''}
        </p>
        {recebidos.aviso && <p role="status" className="aviso">{recebidos.aviso}</p>}
        {salvamento.aviso && <p role="status" className="aviso">{salvamento.aviso}</p>}
        {pai && <a className="acao voltar-tocar" href={`#${pai}`}>{{ pratica: 'Voltar à Prática', repertorio: 'Voltar ao Repertório' }[pai as string] ?? 'Voltar a Estudo'}</a>}
        {pagina === 'inicio' && <Inicio percursosAtivos={percursosAtivos} praticaLivre={praticaLivre} repertorioAtivo={repertorioAtivo} guiado={inicioGuiado} dados={dados} estudo={estudoAtivo} tocar={tocarAtivo}
          importarAtivo={importarPartituraAtivo} progressoes={progressoesAtivas} cascata={cascataAtiva} cantar={cantarAtivo} eco={ecoAtivo} sustentacao={sustentacaoAtiva} trilhaVoz={trilhaVozAtiva}
          acervo={acervoAtivo} acolher={() => atualizar((atual) => ({ ...atual, ajustes: { ...atual.ajustes, boasVindasVistas: true } }))} />}
        {estudoAtivo ? (
          <div className="estudo-tela" hidden={pagina !== 'estudo'}>
            <Estudo percursosAtivos={percursosAtivos} atalhos={atalhosDoEstudo} alcancavel={alcancavel} escolherPercurso={escolherPercurso} ativo={pagina === 'estudo'} destino={pagina === 'estudo' ? destino : undefined} dados={dados} entrada={entrada}
              registrar={registrar} />
          </div>
        ) : pagina === 'estudo' && (
          <>
            <EmPreparo titulo="Estudo" texto="As lições estão desligadas. Você pode ligá-las em Ajustes." />
            {atalhosDoEstudo.map(({ rotulo, destino }) => <a className="acao" key={destino} href={destino}>{rotulo}</a>)}
          </>
        )}
        {pagina === 'pratica' && (praticaLivre
          ? <Pratica destino={destino} outros={[...(tocarAtivo ? [lugarTocar] : []), ...(vozAtiva ? [lugarVoz] : [])]} entrada={entrada} tentativas={dados.tentativas} registrar={registrar} />
          : <EmPreparo titulo="Prática" texto="A prática livre está desligada. Você pode ligá-la em Ajustes." />)}
        {pagina === 'repertorio' && (repertorioAtivo
          ? <Repertorio destino={destino} repertorio={dados.repertorio} praticaAtiva={praticaLivre}
            materiais={[...(tocarAtivo && importarPartituraAtivo ? [lugarPartituras] : []), ...(cadernoAtivo ? [lugarCaderno] : []), ...(acervoAtivo ? [lugarAcervo] : [])]}
            mudar={(alterar) => atualizar((atual) => ({ ...atual, repertorio: alterar(atual.repertorio) }))} />
          : <EmPreparo titulo="Repertório" texto="O repertório pessoal está desligado. Você pode ligá-lo em Ajustes. Suas fichas continuam guardadas." />)}
        {pagina === 'tocar' && (tocarAtivo ? (
          <Tocar key={destino} musicaInicial={destino} partituraRecebida={recebidos.partitura} aoAbrirPartitura={recebidos.limparPartitura} entrada={entrada} tentativas={dados.tentativas} cascataAtiva={cascataAtiva} telaCheiaAtiva={layoutTablet} progressoesAtivas={progressoesAtivas} importarPartituraAtivo={importarPartituraAtivo} pedirPersistencia={protegerDados}
            registrar={registrar} />
        ) : <EmPreparo titulo="Tocar" texto="O modo Tocar está desligado. Você pode ligá-lo em Ajustes." />)}
        {pagina === 'caderno' && (cadernoAtivo ? <Caderno key={destino} folhaInicial={destino} /> : <EmPreparo titulo="Caderno" texto="O Caderno está desligado. Você pode ligá-lo em Ajustes." />)}
        {pagina === 'voz' && (vozAtiva ? (
          <Voz key={rota} ferramentaInicial={destino} afinadorAtivo={afinadorAtivo} sustentacaoAtiva={sustentacaoAtiva} extensaoAtiva={extensaoAtiva} trilhaAtiva={trilhaVozAtiva}
            cantarAtivo={cantarAtivo} ecoAtivo={ecoAtivo} importarAtivo={importarPartituraAtivo} tentativas={dados.tentativas} extensao={dados.extensaoVocal}
            registrar={registrar}
            salvarExtensao={(extensao) => atualizar((atual) => ({ ...atual, extensaoVocal: extensao }))} />
        ) : <EmPreparo titulo="Voz" texto="As ferramentas de Voz podem ser ligadas em Ajustes." />)}
        {acervoAtivo
          ? <Acervo loteRecebido={recebidos.lote} reprodutorNovo={betaAtivo('acervo-reprodutor', dados.ajustes.betas)} compartilhamentoAtivo={betaAtivo('acervo-compartilhar', dados.ajustes.betas)} ferramentasAtivas={betaAtivo('acervo-estudo', dados.ajustes.betas)} visivel={pagina === 'acervo'} pausarParaVoz={pagina === 'voz' && vozAtiva} pedirPersistencia={protegerDados} persistenciaNegada={espaco === 'negado'} />
          : pagina === 'acervo' && <EmPreparo titulo="Acervo" texto="O Acervo está desligado. Você pode ligá-lo em Ajustes." />}
        {pagina === 'ajustes' && (
          <>
            <Ajustes dados={dados} atualizar={atualizar} entrada={entrada} midiAtivo={midiAtivo} />
            {!noAndroid && <section className="painel">
              <h2>Armazenamento no aparelho</h2>
              <p>Peça ao navegador para preservar seus dados locais.</p>
              <button type="button" onClick={() => void protegerDados()}>Pedir armazenamento persistente</button>
              {espaco === 'concedido' && <p role="status">Armazenamento persistente concedido.</p>}
              {espaco === 'negado' && <p role="status">O navegador não concedeu armazenamento persistente. No iPhone, o sistema pode apagar os dados após um período sem uso.</p>}
            </section>}
          </>
        )}
      </main>
      <nav className="navegacao" aria-label="Navegação principal">
        {[...principais.slice(0, -1), ...diretos, principais[principais.length - 1]].map((id) => (
          <a key={id} href={`#${id}`} data-direto={diretos.some((item) => item === id) || undefined} aria-current={pagina === id || pai === id ? 'page' : undefined}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={itens[id].icone} />
            </svg>
            {itens[id].nome}
          </a>
        ))}
      </nav>
    </div>
  )
}
