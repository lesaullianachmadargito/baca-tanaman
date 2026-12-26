package id.bacatanaman.app;

import static org.junit.Assert.assertTrue;

import android.app.Instrumentation;
import android.app.UiAutomation;
import android.content.Intent;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.accessibility.AccessibilityNodeInfo;
import android.webkit.WebView;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.util.Locale;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.Test;
import org.junit.runner.RunWith;

/**
 * Aksesibilitas menyala terus selama uji ini, seperti saat TalkBack dipakai. Isi setiap layar harus sampai ke Android, bukan hanya judul dan bilah bawahnya.
 * Tanpa lengkapiPembaca() di cangkang.ts, sekitar 5 sampai 10 dari 100 layar tetap tidak lengkap.
 */
@RunWith(AndroidJUnit4.class)
public class PembacaLayarTest {

    private static final String[][] LAYAR = {
        { "/kamera.html", "potret satu daun" },
        { "/lab.html", "baca rekamanmu" },
        { "/setelan.html", "getaran" },
        { "/index.html", "sulur belajar" },
        { "/belajar/kenalan.html", "putri malu" },
        { "/jurnal.html", "jurnal" },
    };
    private static final int[] DIAM = { 0, 700, 2500, 4500 };
    private final Instrumentation alat = InstrumentationRegistry.getInstrumentation();
    private WebView web;

    private void tulis(String baris) {
        Bundle b = new Bundle();
        b.putString(Instrumentation.REPORT_KEY_STREAMRESULT, "\n" + baris);
        alat.sendStatus(0, b);
    }

    private String js(String kode) throws InterruptedException {
        AtomicReference<String> hasil = new AtomicReference<>("");
        CountDownLatch pintu = new CountDownLatch(1);
        alat.runOnMainSync(() -> web.evaluateJavascript(kode, (v) -> {
            hasil.set(v);
            pintu.countDown();
        }));
        pintu.await(15, TimeUnit.SECONDS);
        return hasil.get();
    }

    private static void kumpulkan(AccessibilityNodeInfo simpul, StringBuilder ke, int dalam) {
        if (simpul == null || dalam > 40 || ke.length() > 60000) return;
        if (simpul.getText() != null) ke.append(simpul.getText()).append(" | ");
        if (simpul.getContentDescription() != null) ke.append(simpul.getContentDescription()).append(" | ");
        for (int i = 0; i < simpul.getChildCount(); i++) kumpulkan(simpul.getChild(i), ke, dalam + 1);
    }

    @Test
    public void setiapLayarTerbaca() throws Exception {
        UiAutomation mata = alat.getUiAutomation(UiAutomation.FLAG_DONT_SUPPRESS_ACCESSIBILITY_SERVICES);
        Intent buka = new Intent(alat.getTargetContext(), MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        MainActivity layar = (MainActivity) alat.startActivitySync(buka);
        web = layar.getBridge().getWebView();
        SystemClock.sleep(8000);
        js("localStorage.setItem('mulai','true'); localStorage.setItem('getaran','false'); 1");
        int kosong = 0;
        int telat = 0;
        int jumlah = 0;
        long terlama = 0;
        long akhir = SystemClock.uptimeMillis() + 6 * 60000;
        while (SystemClock.uptimeMillis() < akhir) {
            String[] tuju = LAYAR[jumlah % LAYAR.length];
            int diam = DIAM[(jumlah / LAYAR.length + jumlah) % DIAM.length];
            jumlah++;
            js("sessionStorage.setItem('arah','" + (jumlah % 2 == 0 ? "tab" : "maju") + "'); location.href='" + tuju[0] + "'; 1");
            long batas = SystemClock.uptimeMillis() + 15000;
            while (!js("location.pathname + document.readyState").contains(tuju[0] + "complete") && SystemClock.uptimeMillis() < batas) SystemClock.sleep(60);
            long mulai = SystemClock.uptimeMillis();
            String isi = "";
            boolean ada = false;
            while (!ada && SystemClock.uptimeMillis() - mulai < 14000) {
                StringBuilder s = new StringBuilder();
                kumpulkan(mata.getRootInActiveWindow(), s, 0);
                isi = s.toString();
                ada = isi.toLowerCase(Locale.ROOT).contains(tuju[1]);
                if (!ada) SystemClock.sleep(150);
            }
            long lama = SystemClock.uptimeMillis() - mulai;
            if (ada) terlama = Math.max(terlama, lama);
            if (ada && lama > 2500) telat++;
            if (!ada) {
                kosong++;
                tulis("KOSONG " + tuju[0] + " ke-" + jumlah + ": " + isi.substring(0, Math.min(200, isi.length())));
            }
            SystemClock.sleep(diam);
        }
        tulis(jumlah + " layar dibaca, " + kosong + " kosong, " + telat + " lebih dari 2,5 detik, terlama " + terlama + " ms");
        assertTrue(kosong + " dari " + jumlah + " layar tidak lengkap untuk pembaca layar", jumlah > 20 && kosong == 0);
    }
}
