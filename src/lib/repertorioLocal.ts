import type { MusicaTocar } from '../content/repertorioTocar'

const BANCO = 'sirene.repertorio'
const TABELA = 'musicas'

function abrirBanco(): Promise<IDBDatabase> {
  return new Promise((resolver, rejeitar) => {
    const abertura = indexedDB.open(BANCO, 1)
    abertura.onupgradeneeded = () => abertura.result.createObjectStore(TABELA, { keyPath: 'id' })
    abertura.onsuccess = () => resolver(abertura.result)
    abertura.onerror = () => rejeitar(abertura.error)
  })
}

async function acessar<T>(modo: IDBTransactionMode, executar: (musicas: IDBObjectStore) => IDBRequest<T>): Promise<T> {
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

export const listarMusicasLocais = () => acessar<MusicaTocar[]>('readonly', (musicas) => musicas.getAll())
export const guardarMusicaLocal = (musica: MusicaTocar) => acessar('readwrite', (musicas) => musicas.put(musica))
export const excluirMusicaLocal = (id: string) => acessar('readwrite', (musicas) => musicas.delete(id))
