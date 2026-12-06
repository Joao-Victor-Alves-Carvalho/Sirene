export function EmPreparo({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <section className="painel">
      <h1>{titulo}</h1>
      <p>{texto}</p>
    </section>
  )
}
