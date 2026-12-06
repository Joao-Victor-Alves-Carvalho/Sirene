export function Inicio() {
  return (
    <>
      <section className="capa" aria-labelledby="titulo">
        <img className="emblema" src={`${import.meta.env.BASE_URL}icones/lira.svg`} alt="" width="112" height="112" />
        <h1 id="titulo">Sirène</h1>
        <p className="slogan" lang="en">The Art of Music</p>
      </section>
      <section className="painel">
        <h2>Minha prática</h2>
        <p>Um espaço para ouvir, experimentar e aprender música no seu ritmo.</p>
        <a className="acao" href="#acervo">Abrir o Acervo <span aria-hidden="true">→</span></a>
      </section>
    </>
  )
}
