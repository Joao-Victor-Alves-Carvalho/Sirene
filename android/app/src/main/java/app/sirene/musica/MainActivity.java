package app.sirene.musica;

import android.media.AudioManager;
import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    // A WebView pode pular entradas de histórico criadas pela própria página. A tela cheia do Tocar é uma delas.
    private static final String SAIR_DA_TELA_CHEIA =
        "(() => { if (!history.state?.telaCheia) return false; history.back(); return true })()";

    @Override
    public void onCreate(Bundle estado) {
        registerPlugin(MidiPlugin.class);
        registerPlugin(ReproducaoPlugin.class);
        registerPlugin(SistemaPlugin.class);
        super.onCreate(estado);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);

        getOnBackPressedDispatcher().addCallback(
            this,
            new OnBackPressedCallback(true) {
                @Override
                public void handleOnBackPressed() {
                    WebView tela = getBridge() == null ? null : getBridge().getWebView();
                    if (tela == null) moveTaskToBack(true);
                    else tela.evaluateJavascript(SAIR_DA_TELA_CHEIA, (saiu) -> {
                        if (!"true".equals(saiu)) voltarDePagina(tela);
                    });
                }
            }
        );
    }

    private void voltarDePagina(WebView tela) {
        if (tela.canGoBack()) tela.goBack();
        // Encerrar a atividade cortaria a música. Voltar na primeira tela só guarda o app.
        else moveTaskToBack(true);
    }
}
