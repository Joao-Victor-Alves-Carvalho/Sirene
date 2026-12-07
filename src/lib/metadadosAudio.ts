import type { DetalhesFaixa } from './biblioteca'

const tiposCapa = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
export const caminhoCapaSirene = './imagens/capa-acervo.webp'

export async function lerDetalhesAudio(arquivo: Blob): Promise<DetalhesFaixa> {
  try {
    const { parseBlob } = await import('music-metadata')
    const { common } = await parseBlob(arquivo, { duration: false, skipPostHeaders: true })
    const imagem = common.picture?.find(({ format, data }) => tiposCapa.has(format) && data.byteLength > 0 && data.byteLength <= 2_000_000)
    return {
      titulo: common.title?.trim(),
      artista: common.artist?.trim(),
      album: common.album?.trim(),
      capa: imagem ? new Blob([new Uint8Array(imagem.data)], { type: imagem.format }) : undefined,
    }
  } catch {
    // A reprodução continua para contêineres sem etiquetas ou que o leitor não reconhece.
    return {}
  }
}
