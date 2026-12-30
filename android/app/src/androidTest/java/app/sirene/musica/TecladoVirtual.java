package app.sirene.musica;

import android.media.midi.MidiDeviceService;
import android.media.midi.MidiDeviceStatus;
import android.media.midi.MidiReceiver;
import android.os.Handler;
import android.os.Looper;
import java.io.IOException;

/** Teclado de mentira para o teste: ao ser conectado, segura um acorde de dó maior. */
public class TecladoVirtual extends MidiDeviceService {

    private boolean tocou;

    @Override
    public MidiReceiver[] onGetInputPortReceivers() {
        return new MidiReceiver[0];
    }

    @Override
    public void onDeviceStatusChanged(MidiDeviceStatus situacao) {
        if (situacao.getOutputPortOpenCount(0) == 0) {
            tocou = false;
            return;
        }
        if (tocou) return;
        tocou = true;
        new Handler(Looper.getMainLooper()).postDelayed(
            () -> {
                try {
                    // As duas últimas notas omitem o comando e vêm com um byte de relógio no meio.
                    byte[] acorde = { (byte) 0x90, 60, 90, (byte) 0xfe, 64, 88, 67, 92 };
                    getOutputPortReceivers()[0].send(acorde, 0, acorde.length);
                } catch (IOException falha) {
                    throw new IllegalStateException(falha);
                }
            },
            700
        );
    }
}
