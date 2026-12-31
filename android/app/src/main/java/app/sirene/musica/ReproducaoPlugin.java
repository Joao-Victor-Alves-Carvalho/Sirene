package app.sirene.musica;

import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Liga o player do Acervo aos controles do sistema. A WebView toca o áudio, e o serviço mantém o app
 * ativo com a tela apagada e mostra a notificação de mídia.
 */
@CapacitorPlugin(name = "SireneReproducao")
public class ReproducaoPlugin extends Plugin {

    @Override
    public void load() {
        ServicoReproducao.ouvinte = (acao, posicao) -> {
            JSObject comando = new JSObject();
            comando.put("acao", acao);
            if (posicao >= 0) comando.put("posicao", posicao / 1000.0);
            notifyListeners("comando", comando);
        };
    }

    @PluginMethod
    public void atualizar(PluginCall chamada) {
        EstadoReproducao estado = new EstadoReproducao(
            chamada.getString("titulo", "Sirène"),
            chamada.getString("artista", ""),
            chamada.getString("album", ""),
            Boolean.TRUE.equals(chamada.getBoolean("tocando", false)),
            milissegundos(chamada.getDouble("posicao", 0.0)),
            milissegundos(chamada.getDouble("duracao", 0.0)),
            chamada.getDouble("velocidade", 1.0).floatValue()
        );
        getBridge().executeOnMainThread(() -> {
            ServicoReproducao.estado = estado;
            ServicoReproducao servico = ServicoReproducao.atual;
            try {
                if (servico != null) servico.aplicar();
                else if (estado.tocando) {
                    ContextCompat.startForegroundService(getContext(), new Intent(getContext(), ServicoReproducao.class));
                }
                chamada.resolve();
            } catch (IllegalStateException falha) {
                // O Android recusa iniciar o serviço quando o app já está em segundo plano.
                chamada.reject("Controles do sistema indisponíveis.", falha);
            }
        });
    }

    @PluginMethod
    public void definirCapa(PluginCall chamada) {
        String imagem = chamada.getString("imagem", "");
        Bitmap capa = null;
        try {
            byte[] bytes = Base64.decode(imagem.substring(imagem.indexOf(',') + 1), Base64.DEFAULT);
            capa = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
        } catch (IllegalArgumentException falha) {
            // Sem capa legível, a notificação mostra só o texto.
        }
        Bitmap definida = capa;
        getBridge().executeOnMainThread(() -> {
            ServicoReproducao.capa = definida;
            if (ServicoReproducao.atual != null) ServicoReproducao.atual.aplicar();
            chamada.resolve();
        });
    }

    @PluginMethod
    public void encerrar(PluginCall chamada) {
        getBridge().executeOnMainThread(() -> {
            encerrarServico();
            chamada.resolve();
        });
    }

    private static void encerrarServico() {
        ServicoReproducao.estado = null;
        if (ServicoReproducao.atual != null) ServicoReproducao.atual.encerrar();
    }

    private static long milissegundos(Double segundos) {
        return segundos == null || segundos.isNaN() || segundos.isInfinite() ? 0 : Math.max(0, Math.round(segundos * 1000));
    }

    @Override
    protected void handleOnDestroy() {
        ServicoReproducao.ouvinte = null;
        encerrarServico();
    }
}
