package id.bacatanaman.app;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import androidx.core.content.ContextCompat;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import android.webkit.WebView;

public class MainActivity extends BridgeActivity {

    /** Layar pembuka paling lama ditahan sekian milidetik, supaya HP lambat tidak terlihat macet. */
    private static final long BATAS_PEMBUKA = 2500;

    private volatile boolean siap = false;

    @Override
    protected void onCreate(Bundle keadaan) {
        SplashScreen pembuka = SplashScreen.installSplashScreen(this);
        long mulai = SystemClock.uptimeMillis();
        pembuka.setKeepOnScreenCondition(() -> !siap && SystemClock.uptimeMillis() - mulai < BATAS_PEMBUKA);
        registerPlugin(PerangkatPlugin.class);
        super.onCreate(keadaan);
        Bilah.siapkan(getWindow());
        int bunga = ContextCompat.getColor(this, R.color.bunga);
        Bilah.warnai(getWindow(), bunga, bunga);
        // Saat menyala, Capacitor menjadwalkan latar jendela kembali putih. Yang ini masuk antrean sesudahnya, sebelum halaman pertama tampil.
        new Handler(Looper.getMainLooper()).post(() -> Bilah.warnai(getWindow(), bunga, bunga));
        if (bridge == null) return;
        bridge.addWebViewListener(
            new WebViewListener() {
                @Override
                public void onPageCommitVisible(WebView tampilan, String alamat) {
                    siap = true;
                }
            }
        );
    }
}
