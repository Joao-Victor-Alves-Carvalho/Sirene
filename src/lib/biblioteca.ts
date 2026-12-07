export interface DetalhesFaixa {
  titulo?: string
  artista?: string
  album?: string
  capa?: Blob
}

export interface Faixa extends DetalhesFaixa {
  id: string
  titulo: string
  duracao: number
  bytes: number
  adicionadaEm: number
  detalhesLidos?: boolean
}

const BANCO = 'sirene.acervo'
const FAIXAS = 'faixas'
const AUDIOS = 'audios'
const COMPARTILHADOS = 'compartilhados'

export interface AudioCompartilhado {
  id: string
  arquivo: File
}

function chaveCompartilhado(id: string) {
  return [COMPARTILHADOS, id]
}

function abrirBanco(): Promise<IDBDatabase> {
  return new Promise((resolver, rejeitar) => {
    const pedido = indexedDB.open(BANCO, 1)
    pedido.onupgradeneeded = () => {
      pedido.result.createObjectStore(FAIXAS, { keyPath: 'id' })
      pedido.result.createObjectStore(AUDIOS)
    }
    pedido.onsuccess = () => resolver(pedido.result)
    pedido.onerror = () => rejeitar(pedido.error)
  })
}

async function transacao<T>(
  tabelas: string[],
  modo: IDBTransactionMode,
  executar: (operacao: IDBTransaction) => IDBRequest<T> | void,
): Promise<T | undefined> {
  const banco = await abrirBanco()
  try {
    const operacao = banco.transaction(tabelas, modo)
    return await new Promise((resolver, rejeitar) => {
      const pedido = executar(operacao)
      operacao.oncomplete = () => resolver(pedido?.result)
      operacao.onabort = () => rejeitar(operacao.error ?? new Error('Operação cancelada pelo navegador.'))
    })
  } finally {
    banco.close()
  }
}

export async function listarFaixas(): Promise<Faixa[]> {
  const faixas = await transacao<Faixa[]>([FAIXAS], 'readonly', (operacao) =>
    operacao.objectStore(FAIXAS).getAll(),
  )
  return (faixas ?? []).sort((a, b) => a.adicionadaEm - b.adicionadaEm || a.id.localeCompare(b.id))
}

export async function obterAudio(id: string): Promise<Blob | undefined> {
  return transacao<Blob>([AUDIOS], 'readonly', (operacao) => operacao.objectStore(AUDIOS).get(id))
}

export async function guardarFaixa(faixa: Faixa, arquivo: File): Promise<void> {
  await transacao([FAIXAS, AUDIOS], 'readwrite', (operacao) => {
    operacao.objectStore(FAIXAS).add(faixa)
    operacao.objectStore(AUDIOS).add(arquivo, faixa.id)
  })
}

export async function receberArquivosCompartilhados(arquivos: readonly File[]): Promise<void> {
  await transacao([AUDIOS], 'readwrite', (operacao) => {
    const audios = operacao.objectStore(AUDIOS)
    for (const arquivo of arquivos) {
      const id = crypto.randomUUID()
      audios.add({ id, arquivo } satisfies AudioCompartilhado, chaveCompartilhado(id))
    }
  })
}

export async function listarArquivosCompartilhados(): Promise<AudioCompartilhado[]> {
  return (await transacao<AudioCompartilhado[]>([AUDIOS], 'readonly', (operacao) =>
    operacao.objectStore(AUDIOS).getAll(IDBKeyRange.bound([COMPARTILHADOS], [COMPARTILHADOS, []])),
  )) ?? []
}

export async function confirmarAudioCompartilhado(faixa: Faixa, arquivo: File): Promise<void> {
  await transacao([FAIXAS, AUDIOS], 'readwrite', (operacao) => {
    const audios = operacao.objectStore(AUDIOS)
    const chavePendente = chaveCompartilhado(faixa.id)
    // A transferência é atômica. Outra aba pode já ter concluído a mesma importação.
    const pedido = audios.getKey(chavePendente)
    pedido.onsuccess = () => {
      if (pedido.result === undefined) return
      operacao.objectStore(FAIXAS).add(faixa)
      audios.add(arquivo, faixa.id)
      audios.delete(chavePendente)
    }
  })
}

export async function descartarAudioCompartilhado(id: string): Promise<void> {
  await transacao([AUDIOS], 'readwrite', (operacao) => operacao.objectStore(AUDIOS).delete(chaveCompartilhado(id)))
}

export async function salvarDetalhesFaixa(id: string, nomeArquivo: string | undefined, detalhes: DetalhesFaixa): Promise<Faixa | undefined> {
  let atualizada: Faixa | undefined
  await transacao([FAIXAS], 'readwrite', (operacao) => {
    const tabela = operacao.objectStore(FAIXAS)
    const pedido = tabela.get(id)
    pedido.onsuccess = () => {
      const faixa = pedido.result as Faixa | undefined
      if (!faixa) return

      atualizada = {
        ...faixa,
        ...detalhes,
        titulo: faixa.titulo === nomeArquivo ? detalhes.titulo ?? faixa.titulo : faixa.titulo,
        detalhesLidos: true,
      }
      tabela.put(atualizada)
    }
  })
  return atualizada
}

export async function renomearFaixa(id: string, titulo: string): Promise<void> {
  await transacao([FAIXAS], 'readwrite', (operacao) => {
    const tabela = operacao.objectStore(FAIXAS)
    const pedido = tabela.get(id)
    pedido.onsuccess = () => {
      const faixa: Faixa | undefined = pedido.result
      if (faixa) tabela.put({ ...faixa, titulo })
    }
  })
}

export async function excluirFaixa(id: string): Promise<void> {
  await transacao([FAIXAS, AUDIOS], 'readwrite', (operacao) => {
    operacao.objectStore(FAIXAS).delete(id)
    operacao.objectStore(AUDIOS).delete(id)
  })
}
