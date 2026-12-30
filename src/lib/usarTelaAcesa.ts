import { useEffect } from 'react'
import { noAndroid, sistemaNativo } from './nativo'

/** Mantém a tela acesa enquanto as mãos estão no teclado ou a voz está em uso. */
export function usarTelaAcesa(acesa: boolean) {
  useEffect(() => {
    if (!acesa) return
    if (noAndroid) {
      void sistemaNativo.manterTelaAcesa({ acesa: true }).catch(() => {})
      return () => { void sistemaNativo.manterTelaAcesa({ acesa: false }).catch(() => {}) }
    }

    let trava: WakeLockSentinel | undefined
    let ativo = true
    // O navegador solta a trava sempre que a página sai da frente.
    async function pedir() {
      if (document.visibilityState !== 'visible') return
      try {
        const nova = await navigator.wakeLock?.request('screen')
        if (ativo) trava = nova
        else await nova?.release()
      } catch {
        // Sem a trava, a tela segue o tempo configurado no aparelho.
      }
    }
    void pedir()
    document.addEventListener('visibilitychange', pedir)
    return () => {
      ativo = false
      document.removeEventListener('visibilitychange', pedir)
      void trava?.release().catch(() => {})
    }
  }, [acesa])
}
