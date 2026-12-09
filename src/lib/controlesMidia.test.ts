import { describe, expect, it, vi } from 'vitest'
import { comandosMidia } from './controlesMidia'

describe('Controles de mídia do sistema', () => {
  it('mantém as ações de faixa e a busca por posição em um único conjunto', () => {
    const acoes = { tocar: vi.fn(), pausar: vi.fn(), parar: vi.fn(), anterior: vi.fn(), proxima: vi.fn(), buscar: vi.fn() }
    const comandos = new Map(comandosMidia(() => acoes))
    expect([...comandos.keys()]).toEqual(['play', 'pause', 'stop', 'previoustrack', 'nexttrack', 'seekto'])
    comandos.get('seekto')?.({ action: 'seekto', seekTime: 57 })
    expect(acoes.buscar).toHaveBeenCalledWith(57)
  })

  it('usa a faixa atual sem remover e registrar os botões ao trocar de faixa', () => {
    const acoes = { tocar: vi.fn(), pausar: vi.fn(), parar: vi.fn(), anterior: vi.fn(), proxima: vi.fn(), buscar: vi.fn() }
    const seguinte = vi.fn()
    let atuais = acoes
    const proxima = new Map(comandosMidia(() => atuais)).get('nexttrack')
    proxima?.({ action: 'nexttrack' })
    atuais = { ...acoes, proxima: seguinte }
    proxima?.({ action: 'nexttrack' })
    expect(acoes.proxima).toHaveBeenCalledTimes(1)
    expect(seguinte).toHaveBeenCalledTimes(1)
  })
})
