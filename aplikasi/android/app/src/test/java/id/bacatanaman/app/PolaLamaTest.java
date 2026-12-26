package id.bacatanaman.app;

import static org.junit.Assert.assertArrayEquals;

import org.junit.Test;

/** Android 7 membaca pola getar sebagai diam, getar, diam, getar. */
public class PolaLamaTest {

    @Test
    public void polaDimulaiDenganDiam() {
        assertArrayEquals(new long[] { 0, 40 }, PerangkatPlugin.polaLama(new long[] { 40 }, new int[] { 255 }));
        assertArrayEquals(new long[] { 30, 40 }, PerangkatPlugin.polaLama(new long[] { 30, 40 }, new int[] { 0, 255 }));
    }

    @Test
    public void penggalSejenisDigabung() {
        assertArrayEquals(new long[] { 20, 50, 10, 5 }, PerangkatPlugin.polaLama(new long[] { 20, 30, 20, 10, 5 }, new int[] { 0, 90, 200, 0, 10 }));
    }
}
