export type JenisAkun = 'bank' | 'ewallet' | 'tunai';

export interface Akun {
  id: string;
  nama: string;
  jenis: JenisAkun;
}

/** Kantong = peruntukan uang (Uang Saku, Gaji, Titipan Mama...). Disimpan di satu akun. */
export interface Kantong {
  id: string;
  nama: string;
  akunId: string;
  saldoAwal: number;
  titipan: boolean;
  pemilik?: string;
}

export interface Kategori {
  id: string;
  nama: string;
  emoji: string;
}

export interface Pengeluaran {
  id: string;
  tanggal: string; // yyyy-MM-dd
  nominal: number;
  kategoriId: string;
  catatan: string;
  metode: string;
  kantongId: string;
}

export interface Pemasukan {
  id: string;
  tanggal: string;
  nominal: number;
  catatan: string;
  kantongId: string;
}

export interface Transfer {
  id: string;
  tanggal: string;
  nominal: number;
  dariId: string; // kantong asal
  keId: string; // kantong tujuan
  catatan: string;
}

/** saya = aku berhutang ke orang lain; orang = orang lain berhutang ke aku (piutang) */
export type ArahHutang = 'saya' | 'orang';
export type JenisPemberi = 'orang' | 'bank' | 'paylater' | 'lainnya';

export interface Hutang {
  id: string;
  arah: ArahHutang;
  jenis: JenisPemberi;
  nama: string;
  pokok: number;
  bunga: number; // total bunga/biaya tambahan (opsional, 0 jika tidak ada)
  tanggalMulai: string;
  jatuhTempo?: string;
  catatan: string;
  /** Jika diisi, uang pinjaman dianggap masuk (arah saya) / keluar (arah orang) di kantong ini pada tanggalMulai. */
  kantongCairId?: string;
  /** Jika diisi (hutang karena memakai uang titipan), setiap cicilan juga mengembalikan saldo kantong titipan ini. */
  kantongPulihId?: string;
}

export interface Cicilan {
  id: string;
  hutangId: string;
  tanggal: string;
  nominal: number;
  metode: string;
  kantongId: string;
}

export type Prioritas = 'tinggi' | 'sedang' | 'rendah';

export interface Wishlist {
  id: string;
  nama: string;
  target: number;
  prioritas: Prioritas;
  catatan: string;
  tenggat?: string;
  arsip: boolean;
  dibeliPada?: string;
}

/** Setoran wishlist = catatan jatah saja, saldo kantong tidak berubah. */
export interface Setoran {
  id: string;
  wishlistId: string;
  tanggal: string;
  nominal: number;
  kantongId: string;
}

export interface Rencana {
  id: string;
  tanggal: string;
  nominal: number;
  keterangan: string;
  kantongId: string;
  status: 'rencana' | 'selesai';
  hutangId?: string;
  kategoriId?: string;
  metode?: string;
}

/** Selisih hasil "cek cocokkan saldo" dengan saldo asli di bank/e-wallet. */
export interface Penyesuaian {
  id: string;
  tanggal: string;
  kantongId: string;
  selisih: number;
  catatan: string;
}

export interface PengaturanApp {
  nama: string;
}

export interface DataApp {
  versi: 1;
  pengaturan: PengaturanApp;
  akun: Akun[];
  kantong: Kantong[];
  kategori: Kategori[];
  pengeluaran: Pengeluaran[];
  pemasukan: Pemasukan[];
  transfer: Transfer[];
  hutang: Hutang[];
  cicilan: Cicilan[];
  wishlist: Wishlist[];
  setoran: Setoran[];
  rencana: Rencana[];
  penyesuaian: Penyesuaian[];
}

export type Koleksi = Exclude<keyof DataApp, 'versi' | 'pengaturan'>;

export type Halaman =
  | 'beranda'
  | 'rekap'
  | 'catat'
  | 'kalender'
  | 'dompet'
  | 'hutang'
  | 'wishlist'
  | 'pengaturan';
