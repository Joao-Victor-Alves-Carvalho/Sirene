import { useSyncExternalStore } from 'react'

/** A mesma medida do layout de tablet em estilos.css. A altura deixa de fora o celular deitado. */
const consulta = window.matchMedia('(min-width: 44rem) and (min-height: 36rem)')

function assinar(avisar: () => void) {
  consulta.addEventListener('change', avisar)
  return () => consulta.removeEventListener('change', avisar)
}

export const usarTablet = () => useSyncExternalStore(assinar, () => consulta.matches)
