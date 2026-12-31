package app.sirene.musica;

import android.content.Context;
import android.content.pm.PackageManager;
import android.media.midi.MidiDevice;
import android.media.midi.MidiDeviceInfo;
import android.media.midi.MidiManager;
import android.media.midi.MidiOutputPort;
import android.media.midi.MidiReceiver;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.util.Map;
import java.util.TreeMap;

/** Lê teclados MIDI pela API do Android. A interpretação das mensagens fica em src/lib/midi.ts. */
@CapacitorPlugin(name = "SireneMidi")
public class MidiPlugin extends Plugin {

    private final Handler principal = new Handler(Looper.getMainLooper());
    private final Map<Integer, MidiDevice> abertos = new TreeMap<>();
    private MidiManager midi;
    private boolean ligado;

    private final MidiManager.DeviceCallback conexoes = new MidiManager.DeviceCallback() {
        @Override
        public void onDeviceAdded(MidiDeviceInfo aparelho) {
            abrir(aparelho);
        }

        @Override
        public void onDeviceRemoved(MidiDeviceInfo aparelho) {
            fechar(abertos.remove(aparelho.getId()));
            avisar();
        }
    };

    @Override
    public void load() {
        if (getContext().getPackageManager().hasSystemFeature(PackageManager.FEATURE_MIDI)) {
            midi = (MidiManager) getContext().getSystemService(Context.MIDI_SERVICE);
        }
    }

    @PluginMethod
    public void ligar(PluginCall chamada) {
        principal.post(() -> {
            if (midi != null && !ligado) {
                ligado = true;
                midi.registerDeviceCallback(conexoes, principal);
                for (MidiDeviceInfo aparelho : midi.getDevices()) abrir(aparelho);
            }
            JSObject resposta = aparelhos();
            resposta.put("disponivel", midi != null);
            chamada.resolve(resposta);
        });
    }

    @PluginMethod
    public void desligar(PluginCall chamada) {
        principal.post(() -> {
            encerrar();
            chamada.resolve();
        });
    }

    private void abrir(MidiDeviceInfo aparelho) {
        if (aparelho.getOutputPortCount() == 0 || abertos.containsKey(aparelho.getId())) return;

        try {
            midi.openDevice(aparelho, (conexao) -> escutar(aparelho, conexao), principal);
        } catch (IllegalArgumentException | SecurityException falha) {
            // O teclado saiu entre o aviso e a abertura, como num cabo com mau contato. Ao voltar, há novo aviso.
        }
    }

    private void escutar(MidiDeviceInfo aparelho, MidiDevice conexao) {
        if (conexao == null) return;
        if (!ligado || abertos.containsKey(aparelho.getId())) {
            fechar(conexao);
            return;
        }
        abertos.put(aparelho.getId(), conexao);
        for (int porta = 0; porta < aparelho.getOutputPortCount(); porta++) {
            MidiOutputPort saida = conexao.openOutputPort(porta);
            if (saida != null) saida.connect(new Leitor(aparelho.getId() + "." + porta));
        }
        avisar();
    }

    private void encerrar() {
        if (!ligado) return;
        ligado = false;
        midi.unregisterDeviceCallback(conexoes);
        for (MidiDevice conexao : abertos.values()) fechar(conexao);
        abertos.clear();
        avisar();
    }

    private void fechar(MidiDevice conexao) {
        if (conexao == null) return;
        try {
            conexao.close();
        } catch (IOException falha) {
            // O cabo pode ter sido retirado antes do fechamento.
        }
    }

    private JSObject aparelhos() {
        JSArray lista = new JSArray();
        for (MidiDevice conexao : abertos.values()) {
            MidiDeviceInfo dados = conexao.getInfo();
            JSObject aparelho = new JSObject();
            aparelho.put("id", String.valueOf(dados.getId()));
            aparelho.put("nome", nome(dados.getProperties()));
            lista.put(aparelho);
        }
        JSObject resposta = new JSObject();
        resposta.put("aparelhos", lista);
        return resposta;
    }

    private static String nome(Bundle dados) {
        for (String campo : new String[] {
            MidiDeviceInfo.PROPERTY_PRODUCT,
            MidiDeviceInfo.PROPERTY_NAME,
            MidiDeviceInfo.PROPERTY_MANUFACTURER
        }) {
            String valor = dados.getString(campo);
            if (valor != null && !valor.trim().isEmpty()) return valor.trim();
        }
        return "Teclado MIDI";
    }

    private void avisar() {
        notifyListeners("aparelhos", aparelhos());
    }

    @Override
    protected void handleOnDestroy() {
        encerrar();
    }

    private class Leitor extends MidiReceiver {

        private final String origem;

        Leitor(String origem) {
            this.origem = origem;
        }

        @Override
        public void onSend(byte[] bytes, int inicio, int quantidade, long instante) {
            JSArray dados = new JSArray();
            for (int i = inicio; i < inicio + quantidade; i++) {
                int valor = bytes[i] & 0xff;
                // Relógio e "active sensing" chegam dezenas de vezes por segundo e não são notas.
                if (valor < 0xf8) dados.put(valor);
            }
            if (dados.length() == 0) return;

            JSObject evento = new JSObject();
            evento.put("origem", origem);
            evento.put("dados", dados);
            evento.put("atraso", Math.max(0, (System.nanoTime() - instante) / 1_000_000.0));
            notifyListeners("mensagem", evento);
        }
    }
}
