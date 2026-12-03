import { addDays, subDays } from 'date-fns';
import { dataKosong } from '../constants';
import type { DataApp } from '../types';
import { toISO } from '../utils/format';

/** Data contoh untuk mencoba tampilan. Tanggalnya dihitung dari hari ini supaya selalu terlihat "hidup". */
export function dataContoh(sekarang = new Date()): DataApp {
  const d = dataKosong();
  const t = (selisih: number) => toISO(selisih >= 0 ? addDays(sekarang, selisih) : subDays(sekarang, -selisih));
  let n = 0;
  const id = (p: string) => `${p}-contoh-${++n}`;

  d.pengaturan.nama = '';
  const saldoAwal: Record<string, number> = {
    'kt-saku': 1_100_000,
    'kt-gaji': 1_200_000,
    'kt-jajan': 450_000,
    'kt-titip': 500_000,
    'kt-tunai': 85_000,
  };
  d.kantong.forEach((k) => (k.saldoAwal = saldoAwal[k.id] ?? 0));

  const keluar = (tanggal: number, nominal: number, kategoriId: string, catatan: string, metode: string, kantongId: string) =>
    d.pengeluaran.push({ id: id('p'), tanggal: t(tanggal), nominal, kategoriId, catatan, metode, kantongId });

  keluar(0, 18_000, 'makan', 'Makan siang', 'QRIS', 'kt-saku');
  keluar(0, 12_000, 'transport', 'Bensin', 'Tunai', 'kt-tunai');
  keluar(-1, 35_000, 'makan', 'Kopi dan roti', 'GoPay', 'kt-jajan');
  keluar(-1, 150_000, 'kuliah', 'Print dan kertas tugas', 'Tunai', 'kt-saku');
  keluar(-2, 54_000, 'langganan', 'Langganan Spotify', 'DANA', 'kt-jajan');
  keluar(-3, 89_000, 'belanja', 'Kaos polos', 'ShopeePay', 'kt-jajan');
  keluar(-4, 25_000, 'makan', 'Bakso', 'Tunai', 'kt-tunai');
  keluar(-5, 100_000, 'tagihan', 'Pulsa dan paket data', 'Transfer Bank', 'kt-saku');
  keluar(-6, 20_000, 'sosial', 'Infaq Jumat', 'Tunai', 'kt-tunai');
  keluar(-8, 75_000, 'hiburan', 'Nonton bareng teman', 'QRIS', 'kt-jajan');
  keluar(-10, 210_000, 'usaha', 'Bahan packaging', 'Transfer Bank', 'kt-gaji');
  keluar(-14, 120_000, 'makan', 'Makan bareng keluarga', 'Tunai', 'kt-saku');
  keluar(-20, 60_000, 'kesehatan', 'Vitamin', 'QRIS', 'kt-saku');
  keluar(-33, 175_000, 'belanja', 'Belanja bulanan', 'QRIS', 'kt-saku');
  keluar(-38, 40_000, 'transport', 'Ojek online', 'GoPay', 'kt-jajan');
  keluar(-45, 130_000, 'makan', 'Makan dan jajan', 'QRIS', 'kt-saku');

  d.pemasukan.push(
    { id: id('m'), tanggal: t(-2), nominal: 800_000, catatan: 'Gaji kerja remote', kantongId: 'kt-gaji' },
    { id: id('m'), tanggal: t(-12), nominal: 300_000, catatan: 'Uang saku dari rumah', kantongId: 'kt-saku' },
    { id: id('m'), tanggal: t(-40), nominal: 750_000, catatan: 'Gaji kerja remote', kantongId: 'kt-gaji' },
  );

  d.transfer.push({ id: id('t'), tanggal: t(-4), nominal: 100_000, dariId: 'kt-gaji', keId: 'kt-saku', catatan: 'Tambah uang saku' });

  // hutang
  const hSaya = id('h');
  const hBank = id('h');
  const hPaylater = id('h');
  const hPiutang = id('h');
  d.hutang.push(
    { id: hSaya, arah: 'saya', jenis: 'orang', nama: 'Kak Dinda', pokok: 300_000, bunga: 0, tanggalMulai: t(-20), jatuhTempo: t(5), catatan: 'Pinjam untuk beli bahan', kantongCairId: undefined },
    { id: hBank, arah: 'saya', jenis: 'bank', nama: 'Koperasi Kampus', pokok: 1_000_000, bunga: 80_000, tanggalMulai: t(-60), jatuhTempo: t(25), catatan: 'Pinjaman modal usaha' },
    { id: hPaylater, arah: 'saya', jenis: 'paylater', nama: 'Shopee PayLater', pokok: 450_000, bunga: 0, tanggalMulai: t(-30), jatuhTempo: t(-2), catatan: 'Cicilan belanja' },
    { id: hPiutang, arah: 'orang', jenis: 'orang', nama: 'Rani', pokok: 200_000, bunga: 0, tanggalMulai: t(-15), jatuhTempo: t(10), catatan: 'Pinjam uang jajan' },
  );
  d.cicilan.push(
    { id: id('c'), hutangId: hSaya, tanggal: t(-7), nominal: 100_000, metode: 'Transfer Bank', kantongId: 'kt-saku' },
    { id: id('c'), hutangId: hBank, tanggal: t(-28), nominal: 360_000, metode: 'Transfer Bank', kantongId: 'kt-gaji' },
    { id: id('c'), hutangId: hPaylater, tanggal: t(-10), nominal: 150_000, metode: 'PayLater', kantongId: 'kt-jajan' },
    { id: id('c'), hutangId: hPiutang, tanggal: t(-3), nominal: 50_000, metode: 'Tunai', kantongId: 'kt-tunai' },
  );

  // wishlist
  const w1 = id('w');
  const w2 = id('w');
  const w3 = id('w');
  d.wishlist.push(
    { id: w1, nama: 'Pen tablet', target: 600_000, prioritas: 'tinggi', catatan: 'Untuk ilustrasi', tenggat: t(60), arsip: false },
    { id: w2, nama: 'Sepatu lari', target: 30_000, prioritas: 'sedang', catatan: '', arsip: false },
    { id: w3, nama: 'Tripod mini', target: 120_000, prioritas: 'rendah', catatan: '', tenggat: t(20), arsip: false },
  );
  d.setoran.push(
    { id: id('s'), wishlistId: w1, tanggal: t(-9), nominal: 150_000, kantongId: 'kt-gaji' },
    { id: id('s'), wishlistId: w1, tanggal: t(-2), nominal: 100_000, kantongId: 'kt-gaji' },
    { id: id('s'), wishlistId: w2, tanggal: t(-6), nominal: 15_000, kantongId: 'kt-saku' },
    { id: id('s'), wishlistId: w3, tanggal: t(-1), nominal: 40_000, kantongId: 'kt-jajan' },
  );

  // rencana pembayaran
  d.rencana.push(
    { id: id('r'), tanggal: t(2), nominal: 100_000, keterangan: 'Bayar iuran kos', kantongId: 'kt-saku', status: 'rencana', kategoriId: 'tempat', metode: 'Transfer Bank' },
    { id: id('r'), tanggal: t(5), nominal: 100_000, keterangan: 'Cicilan Kak Dinda', kantongId: 'kt-saku', status: 'rencana', hutangId: hSaya, metode: 'Transfer Bank' },
    { id: id('r'), tanggal: t(12), nominal: 54_000, keterangan: 'Perpanjang Spotify', kantongId: 'kt-jajan', status: 'rencana', kategoriId: 'langganan', metode: 'DANA' },
  );

  return d;
}
