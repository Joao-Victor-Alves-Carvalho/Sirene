package app.sirene.musica;

/** O que a notificação e a tela bloqueada mostram. Tempos em milissegundos. */
final class EstadoReproducao {

    final String titulo;
    final String artista;
    final String album;
    final boolean tocando;
    final long posicao;
    final long duracao;
    final float velocidade;

    EstadoReproducao(String titulo, String artista, String album, boolean tocando, long posicao, long duracao, float velocidade) {
        this.titulo = titulo;
        this.artista = artista;
        this.album = album;
        this.tocando = tocando;
        this.posicao = duracao > 0 ? Math.min(posicao, duracao) : posicao;
        this.duracao = duracao;
        this.velocidade = velocidade;
    }
}
