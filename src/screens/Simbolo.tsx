/** O símbolo oficial, igual a public/renaissance/marca/simbolo.svg. Embutido, ele acompanha a cor do texto. */
export function Simbolo({ tamanho, className }: { tamanho: number; className?: string }) {
  return (
    <svg className={className} width={tamanho} height={tamanho} viewBox="0 0 64 64" aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="3" strokeMiterlimit="8" d="M24 36A8 8 0 0 1 40 36A16 16 0 0 1 8 36A24 24 0 0 1 56 36V56" />
      <circle fill="currentColor" cx="32" cy="36" r="3.6" />
    </svg>
  )
}
