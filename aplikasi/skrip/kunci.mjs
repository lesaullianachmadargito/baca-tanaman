// Membuat kunci tanda tangan APK, sekali saja. Kunci dan sandinya disimpan di folder pemakai, di luar repo, dan sandinya tidak dicetak.
import { spawnSync } from 'node:child_process'; import { randomBytes } from 'node:crypto'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const map = path.join(os.homedir(), '.baca-tanaman'); const berkas = path.join(map, 'baca-tanaman.jks'); const catatan = path.join(map, 'kunci.properties');
if (fs.existsSync(berkas) || fs.existsSync(catatan)) { console.log(`Kunci sudah ada di ${map}, tidak dibuat ulang.`); process.exit(0); }
fs.mkdirSync(map, { recursive: true }); const sandi = randomBytes(24).toString('base64url');
const alat = process.env.JAVA_HOME ? path.join(process.env.JAVA_HOME, 'bin', 'keytool') : 'keytool';
const h = spawnSync(alat, ['-genkeypair', '-keystore', berkas, '-alias', 'baca-tanaman', '-keyalg', 'RSA', '-keysize', '4096', '-validity', '10950', '-dname', 'CN=Baca Tanaman', '-storepass:env', 'SANDI', '-keypass:env', 'SANDI'], { env: { ...process.env, SANDI: sandi }, stdio: ['ignore', 'ignore', 'inherit'] });
if (h.status !== 0) process.exit(h.status ?? 1);
fs.writeFileSync(catatan, `berkas=${berkas.replaceAll('\\', '/')}\nnama=baca-tanaman\nsandi=${sandi}\n`, { mode: 0o600 });
console.log(`Kunci dibuat di ${map}. Simpan salinan folder itu di tempat aman: tanpa kunci yang sama, HP menolak pembaruan aplikasinya.`);
