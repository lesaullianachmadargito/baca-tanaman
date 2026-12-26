package id.bacatanaman.app;

import android.content.res.Configuration;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.os.Build;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.view.Window;
import android.view.accessibility.AccessibilityManager;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONException;

/**
 * Tiga hal yang tidak bisa dilakukan halaman web sendiri: menggetarkan HP dengan kuat yang berubah-ubah,
 * mewarnai bidang di balik bilah status pada WebView lama, dan mengetahui apakah pembaca layar menyala.
 */
@CapacitorPlugin(name = "Perangkat")
public class PerangkatPlugin extends Plugin {

    /** Pola yang lebih panjang dari ini ditolak, supaya kesalahan di halaman tidak membuat HP bergetar terus. */
    private static final int LAMA_TERPANJANG = 30_000;

    private int warnaAtas;
    private int warnaBawah;

    /** Sampai halaman pertama memberi tahu warnanya, bilahnya sewarna dengan layar pembuka. */
    @Override
    public void load() {
        warnaAtas = warnaBawah = ContextCompat.getColor(getContext(), R.color.bunga);
    }

    private Vibrator penggetar() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            VibratorManager m = getContext().getSystemService(VibratorManager.class);
            return m == null ? null : m.getDefaultVibrator();
        }
        return getContext().getSystemService(Vibrator.class);
    }

    @PluginMethod
    public void kemampuan(PluginCall call) {
        Vibrator v = penggetar();
        boolean ada = v != null && v.hasVibrator();
        JSObject hasil = new JSObject();
        hasil.put("getar", ada);
        hasil.put("kuat", ada && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && v.hasAmplitudeControl());
        call.resolve(hasil);
    }

    /** `waktu`: lama tiap penggal dalam milidetik. `kuat`: 0 sampai 255 untuk tiap penggal, 0 berarti diam. */
    @PluginMethod
    public void getar(PluginCall call) {
        JSArray w = call.getArray("waktu");
        JSArray k = call.getArray("kuat");
        Vibrator v = penggetar();
        if (w == null || k == null || w.length() == 0 || w.length() != k.length()) {
            call.reject("Pola getar tidak lengkap.");
            return;
        }
        if (v == null || !v.hasVibrator()) {
            call.resolve();
            return;
        }
        long[] waktu = new long[w.length()];
        int[] kuat = new int[k.length()];
        long lama = 0;
        boolean bergetar = false;
        try {
            for (int i = 0; i < waktu.length; i++) {
                waktu[i] = Math.max(0, w.getLong(i));
                kuat[i] = Math.max(0, Math.min(255, k.getInt(i)));
                lama += waktu[i];
                bergetar |= waktu[i] > 0 && kuat[i] > 0;
            }
        } catch (JSONException e) {
            call.reject("Pola getar tidak terbaca.");
            return;
        }
        if (lama > LAMA_TERPANJANG) {
            call.reject("Pola getar terlalu panjang.");
            return;
        }
        v.cancel();
        if (bergetar) mainkan(v, waktu, kuat);
        call.resolve();
    }

    private void mainkan(Vibrator v, long[] waktu, int[] kuat) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            v.vibrate(polaLama(waktu, kuat), -1);
            return;
        }
        VibrationEffect efek = VibrationEffect.createWaveform(waktu, kuat, -1);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            v.vibrate(efek, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_MEDIA));
        } else {
            v.vibrate(efek, new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
        }
    }

    /** Android 7 hanya mengenal pola diam, getar, diam, getar. Penggal berurutan yang sama sifatnya digabung. */
    static long[] polaLama(long[] waktu, int[] kuat) {
        long[] pola = new long[waktu.length + 1];
        int n = 0;
        boolean getar = false;
        for (int i = 0; i < waktu.length; i++) {
            if ((kuat[i] > 0) != getar) {
                n++;
                getar = !getar;
            }
            pola[n] += waktu[i];
        }
        return java.util.Arrays.copyOf(pola, n + 1);
    }

    @PluginMethod
    public void henti(PluginCall call) {
        Vibrator v = penggetar();
        if (v != null) v.cancel();
        call.resolve();
    }

    /** Capacitor mengembalikan latar jendela ke putih dan ikon bilah ke gelap setiap kali pengaturan HP berubah, misalnya saat mode malam menyala. */
    @Override
    protected void handleOnConfigurationChanged(Configuration baru) {
        super.handleOnConfigurationChanged(baru);
        Window jendela = getActivity().getWindow();
        jendela.getDecorView().post(() -> Bilah.warnai(jendela, warnaAtas, warnaBawah));
    }

    @PluginMethod
    public void pembaca(PluginCall call) {
        AccessibilityManager m = getContext().getSystemService(AccessibilityManager.class);
        call.resolve(new JSObject().put("nyala", m != null && m.isEnabled()));
    }

    @PluginMethod
    public void latar(PluginCall call) {
        int atas;
        int bawah;
        try {
            atas = Color.parseColor(call.getString("atas", "#ffffff"));
            bawah = Color.parseColor(call.getString("bawah", "#ffffff"));
        } catch (IllegalArgumentException e) {
            call.reject("Warna tidak dikenal");
            return;
        }
        getActivity().runOnUiThread(() -> {
            warnaAtas = atas;
            warnaBawah = bawah;
            Bilah.warnai(getActivity().getWindow(), atas, bawah);
            call.resolve();
        });
    }

    @Override
    protected void handleOnPause() {
        Vibrator v = penggetar();
        if (v != null) v.cancel();
    }
}
