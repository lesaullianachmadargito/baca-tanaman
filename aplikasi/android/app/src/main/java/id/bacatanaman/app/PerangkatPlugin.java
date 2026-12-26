package id.bacatanaman.app;

import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.drawable.Drawable;
import android.media.AudioAttributes;
import android.os.Build;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.view.Window;
import androidx.core.graphics.ColorUtils;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONException;

/**
 * Dua hal yang tidak bisa dilakukan halaman web sendiri: menggetarkan HP dengan kuat yang berubah-ubah,
 * dan mewarnai bidang di balik bilah status pada WebView lama.
 */
@CapacitorPlugin(name = "Perangkat")
public class PerangkatPlugin extends Plugin {

    /** Pola yang lebih panjang dari ini ditolak, supaya kesalahan di halaman tidak membuat HP bergetar terus. */
    private static final int LAMA_TERPANJANG = 30_000;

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
            Window jendela = getActivity().getWindow();
            jendela.getDecorView().setBackground(new DuaWarna(atas, bawah));
            WindowInsetsControllerCompat bilah = WindowCompat.getInsetsController(jendela, jendela.getDecorView());
            bilah.setAppearanceLightStatusBars(ColorUtils.calculateLuminance(atas) > 0.4);
            bilah.setAppearanceLightNavigationBars(ColorUtils.calculateLuminance(bawah) > 0.4);
            call.resolve();
        });
    }

    @Override
    protected void handleOnPause() {
        Vibrator v = penggetar();
        if (v != null) v.cancel();
    }

    /** Separuh atas mengisi bidang di balik bilah status, separuh bawah di balik bilah navigasi. Tengahnya selalu tertutup halaman. */
    private static final class DuaWarna extends Drawable {

        private final Paint cat = new Paint();
        private final int atas;
        private final int bawah;

        DuaWarna(int atas, int bawah) {
            this.atas = atas;
            this.bawah = bawah;
        }

        @Override
        public void draw(Canvas kanvas) {
            Rect b = getBounds();
            cat.setColor(atas);
            kanvas.drawRect(b.left, b.top, b.right, b.exactCenterY(), cat);
            cat.setColor(bawah);
            kanvas.drawRect(b.left, b.exactCenterY(), b.right, b.bottom, cat);
        }

        @Override
        public void setAlpha(int alfa) {}

        @Override
        public void setColorFilter(ColorFilter saringan) {}

        @Override
        public int getOpacity() {
            return PixelFormat.OPAQUE;
        }
    }
}
