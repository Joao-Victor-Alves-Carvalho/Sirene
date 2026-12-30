package app.sirene.musica;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.view.WindowManager;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Arquivos recebidos de outros apps, backup, atalhos e tela acesa durante a prática. */
@CapacitorPlugin(name = "SireneSistema")
public class SistemaPlugin extends Plugin {

    private static final String TRATADO = "sirene.tratado";
    private final ExecutorService copias = Executors.newSingleThreadExecutor();
    private final Map<String, JSObject> recebidos = new LinkedHashMap<>();
    private File pasta;
    private String destino;

    @Override
    public void load() {
        pasta = new File(getContext().getCacheDir(), "recebidos");
        copias.execute(() -> {
            File[] sobras = pasta.listFiles();
            if (sobras != null) for (File sobra : sobras) sobra.delete();
        });
    }

    @Override
    protected void handleOnNewIntent(Intent pedido) {
        // Reabrir pelos recentes entrega o mesmo pedido outra vez.
        if (pedido == null || pedido.getBooleanExtra(TRATADO, false) ||
            (pedido.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        pedido.putExtra(TRATADO, true);

        String atalho = pedido.getStringExtra("destino");
        if (atalho != null && atalho.matches("tocar|voz|acervo")) {
            destino = atalho;
            JSObject aviso = new JSObject();
            aviso.put("destino", atalho);
            notifyListeners("atalho", aviso);
            return;
        }

        List<Uri> arquivos = enderecos(pedido);
        if (!arquivos.isEmpty()) copias.execute(() -> copiar(arquivos));
    }

    private static List<Uri> enderecos(Intent pedido) {
        List<Uri> lista = new ArrayList<>();
        String acao = pedido.getAction();
        if (Intent.ACTION_VIEW.equals(acao) && pedido.getData() != null) lista.add(pedido.getData());
        if (Intent.ACTION_SEND.equals(acao) || Intent.ACTION_SEND_MULTIPLE.equals(acao)) {
            ClipData itens = pedido.getClipData();
            for (int i = 0; itens != null && i < itens.getItemCount(); i++) {
                if (itens.getItemAt(i).getUri() != null) lista.add(itens.getItemAt(i).getUri());
            }
        }
        // Um endereço file:// poderia apontar para os dados do próprio app.
        lista.removeIf((endereco) -> !ContentResolver.SCHEME_CONTENT.equals(endereco.getScheme()));
        return lista;
    }

    private void copiar(List<Uri> arquivos) {
        ContentResolver leitor = getContext().getContentResolver();
        int falhas = 0;
        pasta.mkdirs();
        for (Uri endereco : arquivos) {
            String id = UUID.randomUUID().toString();
            File copia = new File(pasta, id);
            try (InputStream entrada = leitor.openInputStream(endereco)) {
                if (entrada == null) throw new IOException("Arquivo indisponível");
                Files.copy(entrada, copia.toPath());
                JSObject arquivo = new JSObject();
                arquivo.put("id", id);
                arquivo.put("nome", nome(leitor, endereco));
                arquivo.put("tipo", tipo(leitor.getType(endereco)));
                arquivo.put("caminho", copia.getAbsolutePath());
                synchronized (recebidos) {
                    recebidos.put(id, arquivo);
                }
            } catch (IOException | SecurityException falha) {
                copia.delete();
                falhas++;
            }
        }
        JSObject aviso = new JSObject();
        aviso.put("falhas", falhas);
        notifyListeners("recebidos", aviso, true);
    }

    private static String tipo(String informado) {
        return informado == null ? "" : informado;
    }

    private static String nome(ContentResolver leitor, Uri endereco) {
        try (Cursor linha = leitor.query(endereco, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (linha != null && linha.moveToFirst() && linha.getString(0) != null) return linha.getString(0);
        } catch (RuntimeException falha) {
            // Alguns apps compartilham sem informar o nome.
        }
        String fim = endereco.getLastPathSegment();
        return fim == null ? "arquivo" : fim.substring(fim.lastIndexOf('/') + 1);
    }

    @PluginMethod
    public void listarRecebidos(PluginCall chamada) {
        JSArray lista = new JSArray();
        synchronized (recebidos) {
            for (JSObject arquivo : recebidos.values()) lista.put(arquivo);
        }
        JSObject resposta = new JSObject();
        resposta.put("arquivos", lista);
        chamada.resolve(resposta);
    }

    @PluginMethod
    public void descartarRecebido(PluginCall chamada) {
        JSObject arquivo;
        synchronized (recebidos) {
            arquivo = recebidos.remove(chamada.getString("id", ""));
        }
        if (arquivo != null) new File(arquivo.getString("caminho", "")).delete();
        chamada.resolve();
    }

    @PluginMethod
    public void consumirAtalho(PluginCall chamada) {
        JSObject resposta = new JSObject();
        if (destino != null) resposta.put("destino", destino);
        destino = null;
        chamada.resolve(resposta);
    }

    @PluginMethod
    public void manterTelaAcesa(PluginCall chamada) {
        boolean acesa = Boolean.TRUE.equals(chamada.getBoolean("acesa", false));
        getBridge().executeOnMainThread(() -> {
            if (acesa) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            chamada.resolve();
        });
    }

    @PluginMethod
    public void salvarTexto(PluginCall chamada) {
        Intent pedido = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(chamada.getString("tipo", "text/plain"))
            .putExtra(Intent.EXTRA_TITLE, chamada.getString("nome", "sirene.txt"));
        startActivityForResult(chamada, pedido, "gravarTexto");
    }

    @ActivityCallback
    private void gravarTexto(PluginCall chamada, ActivityResult resultado) {
        if (chamada == null) return;
        Uri lugar = resultado.getData() == null ? null : resultado.getData().getData();
        JSObject resposta = new JSObject();
        if (resultado.getResultCode() != Activity.RESULT_OK || lugar == null) {
            resposta.put("salvo", false);
            chamada.resolve(resposta);
            return;
        }
        copias.execute(() -> {
            try (OutputStream saida = getContext().getContentResolver().openOutputStream(lugar, "wt")) {
                if (saida == null) throw new IOException("Destino indisponível");
                saida.write(chamada.getString("conteudo", "").getBytes(StandardCharsets.UTF_8));
                resposta.put("salvo", true);
                chamada.resolve(resposta);
            } catch (IOException | SecurityException falha) {
                chamada.reject("Não foi possível gravar o arquivo.", falha);
            }
        });
    }

    @Override
    protected void handleOnDestroy() {
        copias.shutdown();
    }
}
