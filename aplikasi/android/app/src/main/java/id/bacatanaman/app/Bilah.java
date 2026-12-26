package id.bacatanaman.app;

import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.drawable.Drawable;
import android.os.Build;
import android.view.Window;
import androidx.core.graphics.ColorUtils;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

/** Warna di balik bilah status dan bilah navigasi, beserta terang gelapnya ikon di atasnya. */
final class Bilah {

    /** Sebelum Android 8, tombol navigasi selalu putih, jadi bidang di baliknya harus gelap. */
    private static final int GELAP = Color.parseColor("#0b3b34");

    private Bilah() {}

    /**
     * Membuat kedua bilah tembus pandang, supaya yang terlihat adalah warna dari {@link #warnai}.
     * Tanpa warna yang ditentukan sendiri, Android 15 memaksa tombol navigasi menjadi gelap karena latar temanya putih.
     */
    @SuppressWarnings("deprecation")
    static void siapkan(Window jendela) {
        jendela.setStatusBarColor(Color.TRANSPARENT);
        jendela.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            jendela.setStatusBarContrastEnforced(false);
            jendela.setNavigationBarContrastEnforced(false);
        }
    }

    static void warnai(Window jendela, int atas, int bawah) {
        int dasar = Build.VERSION.SDK_INT < Build.VERSION_CODES.O && terang(bawah) ? GELAP : bawah;
        jendela.getDecorView().setBackground(new DuaWarna(atas, dasar));
        WindowInsetsControllerCompat ikon = WindowCompat.getInsetsController(jendela, jendela.getDecorView());
        ikon.setAppearanceLightStatusBars(terang(atas));
        ikon.setAppearanceLightNavigationBars(terang(dasar));
    }

    private static boolean terang(int warna) {
        return ColorUtils.calculateLuminance(warna) > 0.4;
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
