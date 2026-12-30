package app.sirene.musica;

import android.media.AudioManager;
import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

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
                    if (tela != null && tela.canGoBack()) tela.goBack();
                    // Encerrar a atividade cortaria a música. Voltar na primeira tela só guarda o app.
                    else moveTaskToBack(true);
                }
            }
        );
    }
}
