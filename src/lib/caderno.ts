const BANCO = 'sirene.caderno'
const TABELA = 'folhas'

export interface FolhaCaderno {
  id: string
  titulo: string
  texto: string
  tom: number
  atualizadaEm: number
}

function abrirBanco(): Promise<IDBDatabase> {
  return new Promise((resolver, rejeitar) => {
    const abertura = indexedDB.open(BANCO, 1)
    abertura.onupgradeneeded = () => abertura.result.createObjectStore(TABELA, { keyPath: 'id' })
    abertura.onsuccess = () => resolver(abertura.result)
    abertura.onerror = () => rejeitar(abertura.error)
  })
}

async function acessar<T>(modo: IDBTransactionMode, executar: (folhas: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const banco = await abrirBanco()
  try {
    return await new Promise((resolver, rejeitar) => {
      const transacao = banco.transaction(TABELA, modo)
      const pedido = executar(transacao.objectStore(TABELA))
      transacao.oncomplete = () => resolver(pedido.result)
      transacao.onabort = () => rejeitar(transacao.error ?? new Error('O armazenamento foi interrompido.'))
    })
  } finally {
    banco.close()
  }
}

export const listarFolhas = () => acessar<FolhaCaderno[]>('readonly', (folhas) => folhas.getAll())
export const guardarFolha = (folha: FolhaCaderno) => acessar('readwrite', (folhas) => folhas.put(folha))
export const excluirFolha = (id: string) => acessar('readwrite', (folhas) => folhas.delete(id))
