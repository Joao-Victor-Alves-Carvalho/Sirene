const extensoesAudio: Readonly<Record<string, string>> = {
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.wav': 'audio/wav',
  '.flac': 'audio/flac',
  '.ogg': 'audio/ogg',
  '.oga': 'audio/ogg',
  '.opus': 'audio/ogg',
  '.aif': 'audio/aiff',
  '.aiff': 'audio/aiff',
  '.caf': 'audio/x-caf',
}

export const formatosAudio = ['audio/*', ...Object.keys(extensoesAudio)]

export function prepararArquivoAudio(arquivo: File): File {
  const extensao = /\.[a-z0-9]+$/i.exec(arquivo.name)?.[0].toLowerCase() ?? ''
  const tipo = extensoesAudio[extensao]
  if (!tipo || arquivo.type === tipo || (arquivo.type.startsWith('audio/') && !arquivo.type.startsWith('audio/x-'))) {
    return arquivo
  }
  return new File([arquivo], arquivo.name, { type: tipo, lastModified: arquivo.lastModified })
}

export const campoCompartilhado = 'audios'
export const caminhoCompartilhado = 'receber-audios'

export const destinoCompartilhamento = {
  action: './' + caminhoCompartilhado,
  method: 'POST' as const,
  enctype: 'multipart/form-data',
  params: { files: [{ name: campoCompartilhado, accept: [...formatosAudio, 'application/octet-stream'] }] },
}
