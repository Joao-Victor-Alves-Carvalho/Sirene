package app.sirene.musica;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.drawable.Icon;
import android.media.AudioManager;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;

public class ServicoReproducao extends Service {

    interface Ouvinte {
        /** Posição em milissegundos, ou -1 quando a ação não busca um ponto da faixa. */
        void receber(String acao, long posicao);
    }

    static final int NOTIFICACAO = 1;
    private static final String CANAL = "reproducao";
    private static final long DESCANSO = 15 * 60 * 1000L;
    private static final long LIMITE_ENERGIA = 6 * 60 * 60 * 1000L;

    // O plugin e o serviço vivem no mesmo processo e só mexem nestes campos na thread principal.
    static ServicoReproducao atual;
    static EstadoReproducao estado;
    static Bitmap capa;
    static Ouvinte ouvinte;

    private final Handler principal = new Handler(Looper.getMainLooper());
    private final Runnable aoDescansar = this::encerrar;
    private MediaSession sessao;
    private PowerManager.WakeLock energia;
    private boolean ouvindoFones;

    private final BroadcastReceiver fones = new BroadcastReceiver() {
        @Override
        public void onReceive(Context contexto, Intent aviso) {
            enviar("pause", -1);
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        atual = this;

        NotificationChannel canal = new NotificationChannel(
            CANAL,
            getString(R.string.canal_reproducao),
            NotificationManager.IMPORTANCE_LOW
        );
        canal.setShowBadge(false);
        getSystemService(NotificationManager.class).createNotificationChannel(canal);

        energia = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "sirene:reproducao");
        energia.setReferenceCounted(false);

        sessao = new MediaSession(this, "Sirene");
        sessao.setSessionActivity(abrirApp());
        sessao.setCallback(
            new MediaSession.Callback() {
                @Override
                public void onPlay() {
                    enviar("play", -1);
                }

                @Override
                public void onPause() {
                    enviar("pause", -1);
                }

                @Override
                public void onStop() {
                    enviar("stop", -1);
                }

                @Override
                public void onSkipToPrevious() {
                    enviar("previoustrack", -1);
                }

                @Override
                public void onSkipToNext() {
                    enviar("nexttrack", -1);
                }

                @Override
                public void onSeekTo(long posicao) {
                    enviar("seekto", Math.max(0, posicao));
                }
            }
        );
        sessao.setActive(true);
    }

    @Override
    public int onStartCommand(Intent pedido, int opcoes, int numero) {
        String acao = pedido == null ? null : pedido.getAction();
        if (acao != null) enviar(acao, -1);
        // Um pedido novo pode chegar à mesma instância logo depois de ela decidir parar.
        atual = this;
        // O Android exige a notificação depois de cada início, mesmo quando a música já acabou.
        aplicar();
        if (estado == null) encerrar();
        return START_NOT_STICKY;
    }

    void aplicar() {
        EstadoReproducao agora = estado;
        if (agora == null) {
            agora = new EstadoReproducao(getString(R.string.app_name), "", "", false, 0, 0, 1);
        }

        MediaMetadata.Builder faixa = new MediaMetadata.Builder()
            .putString(MediaMetadata.METADATA_KEY_TITLE, agora.titulo)
            .putString(MediaMetadata.METADATA_KEY_ARTIST, agora.artista)
            .putString(MediaMetadata.METADATA_KEY_ALBUM, agora.album)
            .putLong(MediaMetadata.METADATA_KEY_DURATION, agora.duracao > 0 ? agora.duracao : -1);
        if (capa != null) faixa.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, capa);
        sessao.setMetadata(faixa.build());
        sessao.setPlaybackState(
            new PlaybackState.Builder()
                .setActions(
                    PlaybackState.ACTION_PLAY |
                        PlaybackState.ACTION_PAUSE |
                        PlaybackState.ACTION_PLAY_PAUSE |
                        PlaybackState.ACTION_STOP |
                        PlaybackState.ACTION_SKIP_TO_PREVIOUS |
                        PlaybackState.ACTION_SKIP_TO_NEXT |
                        PlaybackState.ACTION_SEEK_TO
                )
                .setState(
                    agora.tocando ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED,
                    agora.posicao,
                    agora.tocando ? agora.velocidade : 0
                )
                .build()
        );
        ServiceCompat.startForeground(this, NOTIFICACAO, notificacao(agora), ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        cuidarDaEnergia(agora.tocando);
    }

    private void cuidarDaEnergia(boolean tocando) {
        principal.removeCallbacks(aoDescansar);
        if (tocando) {
            energia.acquire(LIMITE_ENERGIA);
            if (!ouvindoFones) {
                ContextCompat.registerReceiver(
                    this,
                    fones,
                    new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY),
                    ContextCompat.RECEIVER_NOT_EXPORTED
                );
                ouvindoFones = true;
            }
            return;
        }
        soltarEnergia();
        principal.postDelayed(aoDescansar, DESCANSO);
    }

    private void soltarEnergia() {
        if (energia.isHeld()) energia.release();
        if (ouvindoFones) unregisterReceiver(fones);
        ouvindoFones = false;
    }

    private Notification notificacao(EstadoReproducao agora) {
        return new Notification.Builder(this, CANAL)
            .setSmallIcon(R.drawable.ic_notificacao)
            .setLargeIcon(capa)
            .setContentTitle(agora.titulo)
            .setContentText(agora.artista)
            .setContentIntent(abrirApp())
            .setCategory(Notification.CATEGORY_TRANSPORT)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setShowWhen(false)
            .addAction(botao(R.drawable.ic_anterior, R.string.acao_anterior, "previoustrack"))
            .addAction(
                agora.tocando
                    ? botao(R.drawable.ic_pausar, R.string.acao_pausar, "pause")
                    : botao(R.drawable.ic_tocar, R.string.acao_tocar, "play")
            )
            .addAction(botao(R.drawable.ic_proxima, R.string.acao_proxima, "nexttrack"))
            .setStyle(new Notification.MediaStyle().setMediaSession(sessao.getSessionToken()).setShowActionsInCompactView(0, 1, 2))
            .build();
    }

    private Notification.Action botao(int icone, int nome, String acao) {
        Intent pedido = new Intent(this, ServicoReproducao.class).setAction(acao);
        PendingIntent toque = PendingIntent.getService(this, 0, pedido, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        return new Notification.Action.Builder(Icon.createWithResource(this, icone), getString(nome), toque).build();
    }

    private PendingIntent abrirApp() {
        Intent tela = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(this, 0, tela, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static void enviar(String acao, long posicao) {
        if (ouvinte != null) ouvinte.receber(acao, posicao);
    }

    MediaController controle() {
        return sessao.getController();
    }

    void encerrar() {
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        stopSelf();
        atual = null;
    }

    @Override
    public void onTaskRemoved(Intent raiz) {
        encerrar();
    }

    @Override
    public void onDestroy() {
        principal.removeCallbacks(aoDescansar);
        soltarEnergia();
        sessao.release();
        if (atual == this) atual = null;
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent pedido) {
        return null;
    }
}
