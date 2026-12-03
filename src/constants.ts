import type { Akun, DataApp, JenisAkun, JenisPemberi, Kantong, Kategori, Prioritas } from './types';

/**
 * Kategori bawaan. Disusun dari kategori yang umum dipakai aplikasi pencatat keuangan
 * di Indonesia dan metode budgeting (kebutuhan, keinginan, tabungan, sosial/sedekah),
 * lalu disesuaikan untuk mahasiswa yang juga punya usaha. Semua bisa diubah di Pengaturan.
 */
export const KATEGORI_BAWAAN: Kategori[] = [
  { id: 'makan', nama: 'Makan & Minum', emoji: '🍜' },
  { id: 'transport', nama: 'Transport', emoji: '🛵' },
  { id: 'belanja', nama: 'Belanja', emoji: '🛍️' },
  { id: 'tagihan', nama: 'Tagihan & Pulsa', emoji: '🧾' },
  { id: 'tempat', nama: 'Tempat Tinggal', emoji: '🏠' },
  { id: 'kuliah', nama: 'Kuliah & Alat Desain', emoji: '🎓' },
  { id: 'usaha', nama: 'Usaha & Modal', emoji: '📦' },
  { id: 'langganan', nama: 'Langganan Digital', emoji: '📱' },
  { id: 'hiburan', nama: 'Hiburan & Nongkrong', emoji: '🎬' },
  { id: 'kesehatan', nama: 'Kesehatan', emoji: '💊' },
  { id: 'sosial', nama: 'Sedekah & Sosial', emoji: '🤲' },
  { id: 'lainnya', nama: 'Lainnya', emoji: '📌' },
];

export const KATEGORI_DEFAULT_ID = 'lainnya';

/** Id kategori khusus (bukan buatan pengguna) untuk entri hasil cicilan, pemasukan, dan piutang. */
export const KAT_CICILAN = '_cicilan';
export const KAT_MASUK = '_masuk';
export const KAT_PIUTANG = '_piutang';

export const METODE_BAYAR = [
  'Tunai',
  'QRIS',
  'Transfer Bank',
  'Kartu Debit',
  'DANA',
  'OVO',
  'GoPay',
  'ShopeePay',
  'LinkAja',
  'Virtual Account',
  'PayLater',
  'Lainnya',
];

export const JENIS_PEMBERI: { id: JenisPemberi; label: string; singkat: string; emoji: string }[] = [
  { id: 'orang', label: 'Orang (teman / keluarga)', singkat: 'Orang', emoji: '🧑' },
  { id: 'bank', label: 'Bank / Koperasi', singkat: 'Bank', emoji: '🏦' },
  { id: 'paylater', label: 'PayLater / Cicilan online', singkat: 'PayLater', emoji: '💳' },
  { id: 'lainnya', label: 'Lainnya', singkat: 'Lainnya', emoji: '📎' },
];

export const JENIS_AKUN: { id: JenisAkun; label: string; emoji: string }[] = [
  { id: 'bank', label: 'Bank', emoji: '🏦' },
  { id: 'ewallet', label: 'E-wallet', emoji: '📲' },
  { id: 'tunai', label: 'Tunai', emoji: '👛' },
];

export const PRIORITAS: { id: Prioritas; label: string }[] = [
  { id: 'tinggi', label: 'Tinggi' },
  { id: 'sedang', label: 'Sedang' },
  { id: 'rendah', label: 'Rendah' },
];

/** Akun dan kantong contoh. Saldo awal 0, tinggal diganti sesuai kondisi sebenarnya. */
const AKUN_AWAL: Akun[] = [
  { id: 'akun-jago', nama: 'Bank Jago', jenis: 'bank' },
  { id: 'akun-bni', nama: 'BNI', jenis: 'bank' },
  { id: 'akun-tunai', nama: 'Dompet Tunai', jenis: 'tunai' },
];

const KANTONG_AWAL: Kantong[] = [
  { id: 'kt-saku', nama: 'Uang Saku', akunId: 'akun-jago', saldoAwal: 0, titipan: false },
  { id: 'kt-gaji', nama: 'Gaji Kerja', akunId: 'akun-jago', saldoAwal: 0, titipan: false },
  { id: 'kt-jajan', nama: 'Uang Jajan', akunId: 'akun-bni', saldoAwal: 0, titipan: false },
  { id: 'kt-titip', nama: 'Titipan Mama', akunId: 'akun-bni', saldoAwal: 0, titipan: true, pemilik: 'Mama' },
  { id: 'kt-tunai', nama: 'Tunai', akunId: 'akun-tunai', saldoAwal: 0, titipan: false },
];

export function dataKosong(): DataApp {
  return {
    versi: 1,
    pengaturan: { nama: '' },
    akun: AKUN_AWAL.map((a) => ({ ...a })),
    kantong: KANTONG_AWAL.map((k) => ({ ...k })),
    kategori: KATEGORI_BAWAAN.map((k) => ({ ...k })),
    pengeluaran: [],
    pemasukan: [],
    transfer: [],
    hutang: [],
    cicilan: [],
    wishlist: [],
    setoran: [],
    rencana: [],
    penyesuaian: [],
  };
}
