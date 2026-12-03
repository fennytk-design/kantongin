# Catatan Keuangan

Aplikasi web pencatat keuangan pribadi: pengeluaran dan pemasukan, rekap per hari / minggu / bulan / tahun, akun dan kantong (termasuk uang titipan), hutang dan piutang, wishlist, serta kalender pembayaran.

Dibuat dengan React + Vite. **Tidak butuh server dan tidak butuh database**: semua data tersimpan di browser perangkatmu.

## Isi project

```
package.json, package-lock.json   daftar library
vite.config.ts, tsconfig.json     pengaturan build
netlify.toml                      pengaturan Netlify (sudah siap, tidak perlu diisi manual)
index.html, public/               halaman dasar dan ikon
src/
  App.tsx, main.tsx, index.css    kerangka, navigasi, tampilan
  types.ts, constants.ts          bentuk data, kategori bawaan, metode bayar
  store/                          penyimpanan data (localStorage) dan data contoh
  utils/                          hitungan saldo, hutang, rekap, kalender (+ tes)
  pages/                          Beranda, Catat, Rekap, Kalender, Dompet, Hutang, Wishlist, Pengaturan
  components/                     bagian tampilan yang dipakai ulang
```

## Cara online-kan (GitHub lalu Netlify)

Urutannya: **GitHub dulu, baru Netlify.** Database (misalnya Neon) tidak diperlukan.

### 1. Upload ke GitHub

1. Daftar / masuk di github.com.
2. Klik **+** di pojok kanan atas, lalu **New repository**. Nama: `catatan-keuangan`. Pilih **Public** (atau Private, Netlify tetap bisa membacanya). Jangan centang opsi apa pun, lalu **Create repository**.
3. Di halaman repo yang kosong, klik link **uploading an existing file**.
4. Buka folder hasil ekstrak zip ini, tekan **Ctrl + A** (pilih semua isi folder), lalu drag ke kotak upload GitHub. Yang di-drag adalah **isi** folder, bukan folder pembungkusnya. Jangan upload `node_modules` atau `dist` kalau ada.
5. Tunggu semua file selesai naik, scroll ke bawah, klik **Commit changes**.
6. Cek: di halaman repo, `package.json` dan folder `src` harus langsung terlihat di daftar paling atas.

### 2. Hubungkan ke Netlify

1. Daftar di netlify.com dengan tombol **Sign up with GitHub**.
2. Klik **Add new site**, lalu **Import an existing project**, pilih **GitHub**, dan pilih repo `catatan-keuangan`.
3. Pengaturan build sudah terisi otomatis dari `netlify.toml`. Pastikan nilainya:
   - Build command: `npm run build`
   - Publish directory: `dist`
4. Klik **Deploy** dan tunggu 1 sampai 3 menit sampai muncul link web.
5. Buka link-nya. Di HP, pilih menu browser **Add to Home screen** supaya terasa seperti aplikasi.

### 3. Update di kemudian hari

Setiap kali ada versi baru, di repo GitHub pilih **Add file → Upload files**, drag isi folder yang baru (file yang sama akan tertimpa), lalu **Commit changes**. Netlify otomatis build ulang dan webnya ter-update dalam beberapa menit.

## Penting: soal data

- Data tersimpan di browser perangkat yang kamu pakai (localStorage), **tidak dikirim ke server mana pun**. Artinya privat, tapi tidak otomatis sinkron antar HP dan laptop.
- Kalau cache / data situs dihapus, atau ganti HP, data bisa hilang. Biasakan **Pengaturan → Unduh backup** secara berkala dan simpan file `.json`-nya di Google Drive.
- Pindah perangkat: unduh backup di perangkat lama, lalu **Impor backup** di perangkat baru.
- Memperbarui web lewat GitHub **tidak menghapus** datamu, karena data ada di browser, bukan di kode.

## Menjalankan di komputer (opsional)

Butuh Node.js 20.19 atau lebih baru (atau 22.12+).

```bash
npm install
npm run dev      # buka alamat yang muncul di terminal
npm run build    # hasilnya di folder dist
npm test         # tes logika saldo, hutang, rekap, kalender
```

## Kalau ada masalah

- **Build gagal di Netlify:** buka **Deploys**, klik deploy yang gagal, salin pesan error dari log-nya.
- **Halaman putih:** pastikan Publish directory `dist`, bukan `build` atau kosong.
- **Gambar / font tidak muncul:** semua font sudah ikut di dalam project, jadi tidak butuh internet tambahan.
