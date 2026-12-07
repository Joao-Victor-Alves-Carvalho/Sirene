export function lerDuracao(arquivo: Blob): Promise<number> {
  const audio = new Audio()
  const url = URL.createObjectURL(arquivo)

  return new Promise((resolver, rejeitar) => {
    const limite = window.setTimeout(() => encerrar(), 12_000)

    function encerrar(duracao?: number) {
      window.clearTimeout(limite)
      audio.onloadedmetadata = null
      audio.ondurationchange = null
      audio.onerror = null
      audio.removeAttribute('src')
      audio.load()
      URL.revokeObjectURL(url)

      if (duracao !== undefined && Number.isFinite(duracao) && duracao > 0) {
        resolver(duracao)
      } else {
        rejeitar(new Error('Não foi possível ler a duração deste áudio.'))
      }
    }

    audio.preload = 'metadata'
    function conferirDuracao() {
      if (Number.isFinite(audio.duration) && audio.duration > 0) encerrar(audio.duration)
    }

    audio.onloadedmetadata = conferirDuracao
    audio.ondurationchange = conferirDuracao
    audio.onerror = () => encerrar()
    audio.src = url
    audio.load()
  })
}

export function formatarTempo(segundos: number): string {
  const total = Number.isFinite(segundos) ? Math.max(0, Math.floor(segundos)) : 0
  const minutos = Math.floor(total / 60)
  const resto = String(total % 60).padStart(2, '0')

  if (minutos < 60) return `${minutos}:${resto}`
  return `${Math.floor(minutos / 60)}:${String(minutos % 60).padStart(2, '0')}:${resto}`
}

const formatoBytes = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

export function formatarBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 ** 2) return `${formatoBytes.format(bytes / 1024)} KiB`
  if (bytes < 1024 ** 3) return `${formatoBytes.format(bytes / 1024 ** 2)} MiB`
  return `${formatoBytes.format(bytes / 1024 ** 3)} GiB`
}
