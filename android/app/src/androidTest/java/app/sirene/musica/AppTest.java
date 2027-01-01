package app.sirene.musica;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import android.app.NotificationManager;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.media.session.MediaController;
import android.net.Uri;
import android.os.SystemClock;
import android.provider.MediaStore;
import android.view.WindowInsets;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.uiautomator.By;
import androidx.test.uiautomator.UiDevice;
import androidx.test.uiautomator.UiObject2;
import androidx.test.uiautomator.Until;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.OutputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;

/** Exercita o APK num tablet: telas, MIDI, compartilhamento, tela bloqueada, microfone e backup. */
@RunWith(AndroidJUnit4.class)
public class AppTest {

    private final Context contexto = InstrumentationRegistry.getInstrumentation().getTargetContext();
    private final UiDevice aparelho = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation());
    private ActivityScenario<MainActivity> tela;

    @Before
    public void abrir() throws Exception {
        aparelho.wakeUp();
        aparelho.executeShellCommand("wm dismiss-keyguard");
        aparelho.setOrientationLandscape();
        tela = ActivityScenario.launch(MainActivity.class);
        esperar("document.querySelector('.navegacao') !== null");
    }

    @After
    public void fechar() throws Exception {
        tela.close();
        aparelho.unfreezeRotation();
    }

    @Test
    public void mostraTodasAsTelasNasDuasOrientacoes() throws Exception {
        for (String orientacao : new String[] { "paisagem", "retrato" }) {
            if (orientacao.equals("retrato")) aparelho.setOrientationPortrait();
            else aparelho.setOrientationLandscape();
            SystemClock.sleep(1500);
            for (String pagina : new String[] { "inicio", "estudo", "pratica", "repertorio", "tocar", "caderno", "voz", "acervo", "ajustes" }) {
                js("location.hash = '" + pagina + "'");
                SystemClock.sleep(900);
                fotografar(orientacao + "-" + pagina);
                assertEquals(pagina, "true", js("document.documentElement.scrollWidth <= innerWidth"));
            }
        }
    }

    @Test
    public void mantemOCabecalhoForaDaBarraDeStatus() throws Exception {
        double margem = Double.parseDouble(js(
            "(() => { const e = document.createElement('div'); e.style.paddingTop = 'env(safe-area-inset-top)'; document.body.append(e);" +
            " const m = parseFloat(getComputedStyle(e).paddingTop) * devicePixelRatio; e.remove(); return m })()"
        ));
        tela.onActivity((atividade) -> {
            WindowInsets bordas = atividade.getWindow().getDecorView().getRootWindowInsets();
            int barra = bordas.getInsets(WindowInsets.Type.statusBars()).top;
            int[] lugar = new int[2];
            atividade.getBridge().getWebView().getLocationInWindow(lugar);
            assertTrue("barra " + barra + ", página " + lugar[1] + ", margem " + margem, lugar[1] + margem >= barra - 1);
            assertTrue("A margem foi aplicada duas vezes.", lugar[1] + margem <= barra * 1.5 + 1);
        });
    }

    @Test
    public void praticaEmTelaCheiaESaiPeloGestoDeVoltar() throws Exception {
        js("location.hash = 'tocar'");
        esperar("document.querySelector('.area-tocar .acao-principal') !== null");
        tocar("document.querySelector('.area-tocar .acao-principal')");
        esperar("document.querySelector('.tela-cheia') !== null");
        esperar("document.querySelector('.tela-cheia').innerText.includes('Toque a próxima nota.')");
        SystemClock.sleep(800);
        // Na primeira tela cheia, o Android mostra um aviso próprio que fica com o gesto de voltar até ser fechado.
        UiObject2 aviso = aparelho.wait(Until.findObject(By.res("android", "ok")), 5_000);
        if (aviso != null) aviso.click();
        SystemClock.sleep(500);
        fotografar("pratica");
        aparelho.pressBack();
        esperar("document.querySelector('.tela-cheia') === null && location.hash === '#tocar'");
    }

    @Test
    public void reconheceTecladoMidiSemPedirPermissao() throws Exception {
        js("location.hash = 'ajustes'");
        esperar("document.querySelector('.secao-teclado') !== null");
        js("document.querySelector('.secao-teclado').open = true");
        esperar("document.body.innerText.includes('Detectado: Teclado virtual')");
        esperar("document.body.innerText.includes('Dó 4, Mi 4, Sol 4')");
        js("document.querySelector('.secao-teclado').scrollIntoView()");
        fotografar("midi");
    }

    @Test
    public void recebeAudioETocaComATelaBloqueada() throws Exception {
        Uri audio = criarAudio();
        Intent envio = new Intent(contexto, MainActivity.class)
            .setAction(Intent.ACTION_SEND)
            .setType("audio/wav")
            .putExtra(Intent.EXTRA_STREAM, audio)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        envio.setClipData(ClipData.newRawUri("", audio));
        contexto.startActivity(envio);
        esperar("location.hash === '#acervo' && document.querySelector('.selecionar-faixa') !== null");
        assertTrue(js("document.querySelector('.selecionar-faixa').innerText").contains("sirene-teste.wav"));

        js("document.querySelector('.selecionar-faixa').click()");
        esperar("document.querySelector('audio').currentTime > 0.5");
        aguardar("serviço de reprodução", () -> ServicoReproducao.atual != null && ServicoReproducao.estado.tocando);
        assertTrue(ServicoReproducao.estado.titulo, ServicoReproducao.estado.titulo.contains("sirene-teste"));
        aguardar("capa na notificação", () -> ServicoReproducao.capa != null);
        assertEquals(1, contexto.getSystemService(NotificationManager.class).getActiveNotifications().length);
        fotografar("acervo-tocando");
        aparelho.openNotification();
        SystemClock.sleep(1500);
        fotografar("notificacao");
        aparelho.pressBack();

        aparelho.pressHome();
        aparelho.sleep();
        SystemClock.sleep(1000);
        double antes = Double.parseDouble(js("document.querySelector('audio').currentTime"));
        SystemClock.sleep(6000);
        double depois = Double.parseDouble(js("document.querySelector('audio').currentTime"));
        assertTrue("O áudio parou com a tela apagada: " + antes + " → " + depois, depois - antes > 4);

        MediaController controle = ServicoReproducao.atual.controle();
        controle.getTransportControls().pause();
        esperar("document.querySelector('audio').paused");
        controle.getTransportControls().seekTo(20_000);
        controle.getTransportControls().play();
        esperar("!document.querySelector('audio').paused && document.querySelector('audio').currentTime >= 20");
        aparelho.wakeUp();
        SystemClock.sleep(1000);
        fotografar("tela-bloqueada");
        aparelho.executeShellCommand("wm dismiss-keyguard");
        controle.getTransportControls().pause();
        esperar("document.querySelector('audio').paused");
    }

    @Test
    public void ouveOMicrofoneNoAfinador() throws Exception {
        js("location.hash = 'voz/afinador'");
        esperar("document.querySelector('.acao-principal') !== null");
        js("document.querySelector('.acao-principal').click()");
        esperar("document.body.innerText.includes('Microfone ligado')");
        fotografar("afinador");
    }

    @Test
    public void salvaBackupPeloSeletorDoAndroid() throws Exception {
        js("location.hash = 'ajustes'");
        String botao = "[...document.querySelectorAll('button')].find((b) => b.textContent === 'Exportar backup')";
        esperar(botao + " !== undefined");
        tocar(botao);
        UiObject2 salvar = aparelho.wait(Until.findObject(By.text(Pattern.compile("save|salvar", Pattern.CASE_INSENSITIVE))), 30_000);
        fotografar("salvar-backup");
        assertNotNull("O seletor de arquivos não abriu. " + textosNaTela(), salvar);
        salvar.click();
        esperar("document.body.innerText.includes('Backup salvo.')");
    }

    private Uri criarAudio() throws Exception {
        contexto.getContentResolver().delete(
            MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, MediaStore.MediaColumns.DISPLAY_NAME + " LIKE 'sirene-teste%'", null
        );
        int taxa = 16_000;
        int amostras = taxa * 60;
        ByteBuffer onda = ByteBuffer.allocate(44 + amostras * 2).order(ByteOrder.LITTLE_ENDIAN);
        onda.put("RIFF".getBytes()).putInt(36 + amostras * 2).put("WAVEfmt ".getBytes()).putInt(16);
        onda.putShort((short) 1).putShort((short) 1).putInt(taxa).putInt(taxa * 2).putShort((short) 2).putShort((short) 16);
        onda.put("data".getBytes()).putInt(amostras * 2);
        for (int i = 0; i < amostras; i++) onda.putShort((short) (6000 * Math.sin(2 * Math.PI * 440 * i / taxa)));

        ContentValues dados = new ContentValues();
        dados.put(MediaStore.MediaColumns.DISPLAY_NAME, "sirene-teste.wav");
        dados.put(MediaStore.MediaColumns.MIME_TYPE, "audio/wav");
        Uri endereco = contexto.getContentResolver().insert(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, dados);
        assertNotNull(endereco);
        try (OutputStream saida = contexto.getContentResolver().openOutputStream(endereco)) {
            saida.write(onda.array());
        }
        return endereco;
    }

    private interface Condicao {
        boolean vale() throws Exception;
    }

    private void aguardar(String nome, Condicao condicao) throws Exception {
        long limite = SystemClock.uptimeMillis() + 20_000;
        while (!condicao.vale()) {
            if (SystemClock.uptimeMillis() > limite) {
                fotografar("falha-" + SystemClock.uptimeMillis());
                throw new AssertionError("Não aconteceu: " + nome + "\nPágina: " +
                    js("[location.hash, history.length, JSON.stringify(history.state), document.visibilityState].join(' ')") +
                    "\nTela: " + textosNaTela());
            }
            SystemClock.sleep(150);
        }
    }

    private void esperar(String expressao) throws Exception {
        aguardar(expressao, () -> "true".equals(js(expressao)));
    }

    private String js(String expressao) throws Exception {
        AtomicReference<String> resposta = new AtomicReference<>();
        CountDownLatch pronto = new CountDownLatch(1);
        tela.onActivity((atividade) ->
            atividade.getBridge().getWebView().evaluateJavascript(expressao, (valor) -> {
                resposta.set(valor);
                pronto.countDown();
            })
        );
        assertTrue("A página não respondeu: " + expressao, pronto.await(15, TimeUnit.SECONDS));
        return resposta.get();
    }

    /** Toca de verdade na tela. O Chromium trata cliques feitos por script como se ninguém tivesse tocado. */
    private void tocar(String elemento) throws Exception {
        js(elemento + ".scrollIntoView({ block: 'center', behavior: 'instant' })");
        SystemClock.sleep(500);
        String[] ponto = js(
            "(() => { const r = " + elemento + ".getBoundingClientRect();" +
            " return [(r.x + r.width / 2) * devicePixelRatio, (r.y + r.height / 2) * devicePixelRatio].join(' ') })()"
        ).replace("\"", "").split(" ");
        int[] lugar = new int[2];
        tela.onActivity((atividade) -> atividade.getBridge().getWebView().getLocationOnScreen(lugar));
        aparelho.click(lugar[0] + (int) Double.parseDouble(ponto[0]), lugar[1] + (int) Double.parseDouble(ponto[1]));
    }

    private String textosNaTela() throws Exception {
        ByteArrayOutputStream janela = new ByteArrayOutputStream();
        aparelho.dumpWindowHierarchy(janela);
        StringBuilder textos = new StringBuilder(aparelho.getCurrentPackageName()).append(':');
        Matcher achados = Pattern.compile(" (?:text|content-desc)=\"([^\"]+)\"").matcher(janela.toString("UTF-8"));
        while (achados.find()) textos.append(' ').append(achados.group(1)).append(" |");
        return textos.toString();
    }

    private void fotografar(String nome) {
        File pasta = contexto.getExternalFilesDir("telas");
        aparelho.takeScreenshot(new File(pasta, nome + ".png"));
    }
}
