import { describe, expect, it } from 'vitest';
import { dataKosong } from '../constants';
import { dataContoh } from '../store/dataContoh';
import { normalisasi } from '../store/useKeuangan';
import { infoHutang, ringkasanHutang } from './hutang';
import { kejadianPerTanggal, ringkasanMendatang } from './kalender';
import { bangunEntri } from './ledger';
import { geser, rentang, ringkas, tren } from './rekap';
import { dijatahkanPerKantong, hitungSaldoAkun, hitungSaldoKantong, ringkasanSaldo, terkumpulWishlist } from './saldo';

const HARI = '2026-12-03';

function dasar() {
  const d = dataKosong();
  d.kantong.find((k) => k.id === 'kt-saku')!.saldoAwal = 500_000;
  d.kantong.find((k) => k.id === 'kt-titip')!.saldoAwal = 400_000;
  return d;
}

describe('saldo', () => {
  it('menghitung pengeluaran, pemasukan, dan transfer', () => {
    const d = dasar();
    d.pengeluaran.push({ id: 'a', tanggal: HARI, nominal: 20_000, kategoriId: 'makan', catatan: '', metode: 'QRIS', kantongId: 'kt-saku' });
    d.pemasukan.push({ id: 'b', tanggal: HARI, nominal: 100_000, catatan: '', kantongId: 'kt-saku' });
    d.transfer.push({ id: 'c', tanggal: HARI, nominal: 50_000, dariId: 'kt-saku', keId: 'kt-jajan', catatan: '' });
    const s = hitungSaldoKantong(d);
    expect(s['kt-saku']).toBe(500_000 - 20_000 + 100_000 - 50_000);
    expect(s['kt-jajan']).toBe(50_000);
  });

  it('memisahkan uang titipan dari uangku dan menghitung saldo akun', () => {
    const d = dasar();
    d.kantong.find((k) => k.id === 'kt-jajan')!.saldoAwal = 100_000;
    const s = hitungSaldoKantong(d);
    const r = ringkasanSaldo(d, s);
    expect(r.titipan).toBe(400_000);
    expect(r.uangku).toBe(600_000);
    expect(r.total).toBe(1_000_000);
    // BNI memegang uang jajan dan titipan Mama sekaligus
    expect(hitungSaldoAkun(d, s)['akun-bni']).toBe(500_000);
  });

  it('cicilan hutang saya mengurangi kantong, piutang menambah', () => {
    const d = dasar();
    d.hutang.push({ id: 'h1', arah: 'saya', jenis: 'orang', nama: 'A', pokok: 100_000, bunga: 0, tanggalMulai: HARI, catatan: '' });
    d.hutang.push({ id: 'h2', arah: 'orang', jenis: 'orang', nama: 'B', pokok: 100_000, bunga: 0, tanggalMulai: HARI, catatan: '' });
    d.cicilan.push({ id: 'c1', hutangId: 'h1', tanggal: HARI, nominal: 30_000, metode: 'Tunai', kantongId: 'kt-saku' });
    d.cicilan.push({ id: 'c2', hutangId: 'h2', tanggal: HARI, nominal: 20_000, metode: 'Tunai', kantongId: 'kt-saku' });
    expect(hitungSaldoKantong(d)['kt-saku']).toBe(500_000 - 30_000 + 20_000);
  });

  it('hutang karena memakai uang titipan mengembalikan saldo titipan saat dicicil', () => {
    const d = dasar();
    d.pengeluaran.push({ id: 'p', tanggal: HARI, nominal: 100_000, kategoriId: 'makan', catatan: '', metode: 'Tunai', kantongId: 'kt-titip' });
    d.hutang.push({ id: 'h', arah: 'saya', jenis: 'orang', nama: 'Mama', pokok: 100_000, bunga: 0, tanggalMulai: HARI, catatan: '', kantongPulihId: 'kt-titip' });
    expect(hitungSaldoKantong(d)['kt-titip']).toBe(300_000);
    d.cicilan.push({ id: 'c', hutangId: 'h', tanggal: HARI, nominal: 100_000, metode: 'Tunai', kantongId: 'kt-saku' });
    const s = hitungSaldoKantong(d);
    expect(s['kt-titip']).toBe(400_000);
    expect(s['kt-saku']).toBe(400_000);
  });

  it('pencairan hutang menambah saldo, penyesuaian mengubah saldo', () => {
    const d = dasar();
    d.hutang.push({ id: 'h', arah: 'saya', jenis: 'bank', nama: 'Bank', pokok: 200_000, bunga: 0, tanggalMulai: HARI, catatan: '', kantongCairId: 'kt-saku' });
    d.penyesuaian.push({ id: 'p', tanggal: HARI, kantongId: 'kt-saku', selisih: -5_000, catatan: '' });
    expect(hitungSaldoKantong(d)['kt-saku']).toBe(500_000 + 200_000 - 5_000);
  });

  it('wishlist: terkumpul dan jatah per kantong (arsip tidak dihitung)', () => {
    const d = dasar();
    d.wishlist.push({ id: 'w1', nama: 'X', target: 30_000, prioritas: 'sedang', catatan: '', arsip: false });
    d.wishlist.push({ id: 'w2', nama: 'Y', target: 50_000, prioritas: 'sedang', catatan: '', arsip: true });
    d.setoran.push({ id: 's1', wishlistId: 'w1', tanggal: HARI, nominal: 15_000, kantongId: 'kt-saku' });
    d.setoran.push({ id: 's2', wishlistId: 'w2', tanggal: HARI, nominal: 50_000, kantongId: 'kt-saku' });
    expect(terkumpulWishlist(d, 'w1')).toBe(15_000);
    expect(dijatahkanPerKantong(d)['kt-saku']).toBe(15_000);
    // setoran hanya catatan: saldo kantong tidak berubah
    expect(hitungSaldoKantong(d)['kt-saku']).toBe(500_000);
  });
});

describe('hutang', () => {
  const h = { id: 'h', arah: 'saya' as const, jenis: 'bank' as const, nama: 'Bank', pokok: 1_000_000, bunga: 100_000, tanggalMulai: '2026-10-01', catatan: '' };

  it('menghitung persen lunas dari pokok + bunga', () => {
    const cic = [{ id: 'c', hutangId: 'h', tanggal: HARI, nominal: 550_000, metode: 'Tunai', kantongId: 'x' }];
    const info = infoHutang({ ...h, jatuhTempo: '2027-01-01' }, cic, HARI);
    expect(info.total).toBe(1_100_000);
    expect(info.persen).toBeCloseTo(50);
    expect(info.sisa).toBe(550_000);
    expect(info.status).toBe('berjalan');
  });

  it('status telat, mendekati, dan lunas', () => {
    expect(infoHutang({ ...h, jatuhTempo: '2026-12-01' }, [], HARI).status).toBe('telat');
    expect(infoHutang({ ...h, jatuhTempo: '2026-12-08' }, [], HARI).status).toBe('mendekati');
    expect(infoHutang({ ...h, jatuhTempo: '2026-12-11' }, [], HARI).status).toBe('berjalan');
    const lunas = [{ id: 'c', hutangId: 'h', tanggal: HARI, nominal: 1_100_000, metode: 'Tunai', kantongId: 'x' }];
    expect(infoHutang({ ...h, jatuhTempo: '2026-12-01' }, lunas, HARI).status).toBe('lunas');
  });

  it('ringkasan per jenis pemberi', () => {
    const d = dataKosong();
    d.hutang.push({ ...h, id: 'a', jenis: 'orang', bunga: 0, pokok: 100_000 });
    d.hutang.push({ ...h, id: 'b', jenis: 'paylater', bunga: 0, pokok: 300_000 });
    d.hutang.push({ ...h, id: 'c', arah: 'orang', jenis: 'orang', bunga: 0, pokok: 50_000 });
    const r = ringkasanHutang(d, HARI);
    expect(r.perJenis.orang).toBe(100_000);
    expect(r.perJenis.paylater).toBe(300_000);
    expect(r.totalSaya).toBe(400_000);
    expect(r.totalPiutang).toBe(50_000);
  });
});

describe('rekap', () => {
  it('rentang hari/minggu/bulan/tahun (minggu mulai Senin)', () => {
    const t = new Date(2026, 11, 3); // Kamis 3 Des 2026
    expect(rentang('hari', t)).toMatchObject({ mulai: '2026-12-03', akhir: '2026-12-03' });
    expect(rentang('minggu', t)).toMatchObject({ mulai: '2026-11-30', akhir: '2026-12-06' });
    expect(rentang('bulan', t)).toMatchObject({ mulai: '2026-12-01', akhir: '2026-12-31' });
    expect(rentang('tahun', t)).toMatchObject({ mulai: '2026-01-01', akhir: '2026-12-31' });
    expect(rentang('bulan', geser('bulan', t, -1)).mulai).toBe('2026-11-01');
  });

  it('meringkas per periode dan per kategori, cicilan ikut dihitung sebagai pengeluaran', () => {
    const d = dasar();
    d.pengeluaran.push({ id: '1', tanggal: '2026-12-01', nominal: 10_000, kategoriId: 'makan', catatan: '', metode: 'Tunai', kantongId: 'kt-saku' });
    d.pengeluaran.push({ id: '2', tanggal: '2026-12-02', nominal: 30_000, kategoriId: 'makan', catatan: '', metode: 'Tunai', kantongId: 'kt-saku' });
    d.pengeluaran.push({ id: '3', tanggal: '2026-11-30', nominal: 99_000, kategoriId: 'belanja', catatan: '', metode: 'Tunai', kantongId: 'kt-saku' });
    d.pemasukan.push({ id: '4', tanggal: '2026-12-02', nominal: 200_000, catatan: '', kantongId: 'kt-saku' });
    d.hutang.push({ id: 'h', arah: 'saya', jenis: 'orang', nama: 'A', pokok: 100_000, bunga: 0, tanggalMulai: HARI, catatan: '' });
    d.cicilan.push({ id: 'c', hutangId: 'h', tanggal: '2026-12-03', nominal: 25_000, metode: 'Tunai', kantongId: 'kt-saku' });
    const e = bangunEntri(d);
    const r = ringkas(e, '2026-12-01', '2026-12-31');
    expect(r.keluar).toBe(65_000);
    expect(r.masuk).toBe(200_000);
    expect(r.perKategori[0]).toEqual({ kategoriId: 'makan', total: 40_000 });
    expect(ringkas(e, '2026-11-30', '2026-12-06').keluar).toBe(164_000);
  });

  it('tren: jumlah batang sesuai periode', () => {
    const t = new Date(2026, 11, 3);
    expect(tren([], 'hari', t)).toHaveLength(7);
    expect(tren([], 'minggu', t)).toHaveLength(7);
    expect(tren([], 'bulan', t)).toHaveLength(31);
    expect(tren([], 'tahun', t)).toHaveLength(12);
  });
});

describe('titipan', () => {
  it('mengembalikan uang titipan tidak dihitung sebagai pengeluaran kedua di rekap', () => {
    const d = dasar();
    d.pengeluaran.push({ id: 'p', tanggal: HARI, nominal: 100_000, kategoriId: 'makan', catatan: '', metode: 'Tunai', kantongId: 'kt-titip' });
    d.hutang.push({ id: 'h', arah: 'saya', jenis: 'orang', nama: 'Mama', pokok: 100_000, bunga: 0, tanggalMulai: HARI, catatan: '', kantongPulihId: 'kt-titip' });
    d.cicilan.push({ id: 'c', hutangId: 'h', tanggal: HARI, nominal: 100_000, metode: 'Tunai', kantongId: 'kt-saku' });
    expect(ringkas(bangunEntri(d), HARI, HARI).keluar).toBe(100_000);
    // tapi tetap tampil di kalender sebagai pembayaran yang terjadi
    expect(kejadianPerTanggal(d, HARI)[HARI].some((k) => k.jenis === 'cicilan')).toBe(true);
  });
});

describe('kalender', () => {
  it('menggabungkan yang sudah dan akan terjadi pada tanggal yang sama', () => {
    const d = dasar();
    d.pengeluaran.push({ id: '1', tanggal: '2026-12-10', nominal: 10_000, kategoriId: 'makan', catatan: 'x', metode: 'Tunai', kantongId: 'kt-saku' });
    d.rencana.push({ id: 'r', tanggal: '2026-12-10', nominal: 75_000, keterangan: 'Bayar kos', kantongId: 'kt-saku', status: 'rencana' });
    d.rencana.push({ id: 'r2', tanggal: '2026-12-10', nominal: 1, keterangan: 'sudah', kantongId: 'kt-saku', status: 'selesai' });
    d.hutang.push({ id: 'h', arah: 'saya', jenis: 'orang', nama: 'A', pokok: 100_000, bunga: 0, tanggalMulai: HARI, jatuhTempo: '2026-12-10', catatan: '' });
    const peta = kejadianPerTanggal(d, HARI);
    const hari = peta['2026-12-10'];
    expect(hari.filter((k) => k.selesai)).toHaveLength(1);
    expect(hari.filter((k) => !k.selesai).map((k) => k.jenis).sort()).toEqual(['hutang-tempo', 'rencana']);
  });

  it('menandai jadwal yang terlewat dan tidak menghitung hutang ganda saat sudah ada rencana', () => {
    const d = dasar();
    d.hutang.push({ id: 'h', arah: 'saya', jenis: 'orang', nama: 'A', pokok: 100_000, bunga: 0, tanggalMulai: HARI, jatuhTempo: '2026-12-05', catatan: '' });
    d.rencana.push({ id: 'r', tanggal: '2026-12-05', nominal: 100_000, keterangan: 'cicil', kantongId: 'kt-saku', status: 'rencana', hutangId: 'h' });
    d.rencana.push({ id: 'r2', tanggal: '2026-12-01', nominal: 40_000, keterangan: 'telat', kantongId: 'kt-saku', status: 'rencana' });
    d.rencana.push({ id: 'r3', tanggal: '2027-03-01', nominal: 500_000, keterangan: 'jauh', kantongId: 'kt-saku', status: 'rencana' });
    const peta = kejadianPerTanggal(d, HARI);
    expect(peta['2026-12-01'][0].terlewat).toBe(true);
    const m = ringkasanMendatang(d, HARI);
    expect(m.jumlah7Hari).toBe(140_000); // rencana hutang 100rb + rencana telat 40rb, hutang tidak dihitung dua kali
    expect(m.jumlahSemua).toBe(640_000);
    expect(m.uangku).toBe(500_000);
    expect(m.saldoSetelah7Hari).toBe(360_000);
  });

  it('piutang tidak dihitung sebagai kewajiban', () => {
    const d = dasar();
    d.hutang.push({ id: 'h', arah: 'orang', jenis: 'orang', nama: 'B', pokok: 100_000, bunga: 0, tanggalMulai: HARI, jatuhTempo: '2026-12-05', catatan: '' });
    expect(ringkasanMendatang(d, HARI).jumlah7Hari).toBe(0);
  });
});

describe('data', () => {
  it('data contoh konsisten dan bisa dinormalisasi bolak-balik', () => {
    const d = dataContoh(new Date(2026, 11, 3));
    const lagi = normalisasi(JSON.parse(JSON.stringify(d)));
    expect(lagi).not.toBeNull();
    expect(lagi!.pengeluaran.length).toBe(d.pengeluaran.length);
    const s = hitungSaldoKantong(d);
    expect(Object.values(s).every((n) => Number.isFinite(n))).toBe(true);
  });

  it('menolak file yang bukan backup', () => {
    expect(normalisasi({ foo: 1 })).toBeNull();
    expect(normalisasi(null)).toBeNull();
    expect(normalisasi('x')).toBeNull();
  });

  it('melengkapi bagian yang hilang dari backup lama', () => {
    const d = normalisasi({ versi: 1, akun: [], kantong: [] });
    expect(d).not.toBeNull();
    expect(Array.isArray(d!.pengeluaran)).toBe(true);
    expect(d!.kategori.some((k) => k.id === 'lainnya')).toBe(true);
  });
});
