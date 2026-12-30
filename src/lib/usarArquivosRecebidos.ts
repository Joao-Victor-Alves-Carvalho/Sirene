import { useCallback, useEffect, useRef, useState } from 'react'
import { receberArquivosCompartilhados } from './biblioteca'
import { lerArquivoNativo, noAndroid, ouvirNativo, sistemaNativo } from './nativo'
import { identificarFormatoPartitura } from './partituraImportada'

/**
 * Recebe o que o Android entrega por Compartilhar ou Abrir com. Áudios entram na mesma fila do PWA, e a
 * partitura abre no modo Tocar.
 */
export function usarArquivosRecebidos() {
  const [lote, definirLote] = useState(0)
  const [aviso, definirAviso] = useState('')
  const [partitura, definirPartitura] = useState<File>()
  const lendo = useRef(false)
  const pendente = useRef(false)

  const buscar = useCallback(async (falhas: number) => {
    pendente.current = true
    if (lendo.current) return
    lendo.current = true
    try {
      let recusados = falhas
      while (pendente.current) {
        pendente.current = false
        const { arquivos } = await sistemaNativo.listarRecebidos()
        const audios: File[] = []
        let nota: File | undefined
        for (const arquivo of arquivos) {
          try {
            const lido = await lerArquivoNativo(arquivo)
            if (identificarFormatoPartitura(lido.name)) nota = lido
            else audios.push(lido)
          } catch {
            recusados += 1
          }
        }
        if (audios.length) await receberArquivosCompartilhados(audios)
        for (const { id } of arquivos) await sistemaNativo.descartarRecebido({ id })
        if (nota) definirPartitura(nota)
        if (audios.length) definirLote((atual) => atual + 1)
        if (audios.length || nota) window.location.hash = audios.length ? 'acervo' : 'tocar'
      }
      definirAviso(recusados ? 'Não foi possível abrir todos os arquivos recebidos. Compartilhe de novo ou selecione no Acervo.' : '')
    } catch {
      definirAviso('Não foi possível guardar os arquivos recebidos. Confira o espaço do aparelho e compartilhe de novo.')
    } finally {
      lendo.current = false
    }
  }, [])

  useEffect(() => {
    if (!noAndroid) return
    const abrirAtalho = () => sistemaNativo.consumirAtalho().then(({ destino }) => {
      if (destino) window.location.hash = destino
    }).catch(() => {})
    const pararRecebidos = ouvirNativo(sistemaNativo.addListener('recebidos', ({ falhas }) => void buscar(falhas)))
    const pararAtalhos = ouvirNativo(sistemaNativo.addListener('atalho', () => void abrirAtalho()))
    void abrirAtalho()
    return () => {
      pararRecebidos()
      pararAtalhos()
    }
  }, [buscar])

  return { lote, aviso, partitura, limparPartitura: useCallback(() => definirPartitura(undefined), []) }
}
