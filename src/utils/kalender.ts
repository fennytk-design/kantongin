import { addDays, parseISO } from 'date-fns';
import type { DataApp } from '../types';
import { hariIni, toISO } from './format';
import { infoHutang } from './hutang';
import { ringkasanSaldo, terkumpulWishlist } from './saldo';

export type JenisKejadian =
  | 'pengeluaran'
  | 'pemasukan'
  | 'cicilan'
  | 'setoran'
  | 'transfer'
  | 'rencana'
  | 'hutang-tempo'
  | 'piutang-tempo'
  | 'wishlist-tenggat';

export interface Kejadian {
  key: string;
  jenis: JenisKejadian;
  /** true = sudah terjadi, false = akan terjadi / belum dibayar */
  selesai: boolean;
  /** jadwal yang tanggalnya sudah lewat tapi belum diselesaikan */
  terlewat: boolean;
  arah: 'keluar' | 'masuk' | 'netral';
  judul: string;
  detail?: string;
  nominal: number;
  rencanaId?: string;
  hutangId?: string;
  wishlistId?: string;
}

/** Gabungkan semua jenis kejadian ke satu bentuk per tanggal, supaya kalender tidak perlu tahu asal datanya. */
export function kejadianPerTanggal(d: DataApp, hari = hariIni()): Record<string, Kejadian[]> {
  const peta: Record<string, Kejadian[]> = {};
  const taruh = (tanggal: string, k: Kejadian) => {
    (peta[tanggal] ??= []).push(k);
  };
  const namaKantong = (id: string) => d.kantong.find((k) => k.id === id)?.nama ?? '';
  const namaKategori = (id?: string) => d.kategori.find((k) => k.id === id)?.nama;
  const hutangMap = new Map(d.hutang.map((h) => [h.id, h]));

  for (const p of d.pengeluaran) {
    taruh(p.tanggal, {
      key: 'p' + p.id,
      jenis: 'pengeluaran',
      selesai: true,
      terlewat: false,
      arah: 'keluar',
      judul: p.catatan || namaKategori(p.kategoriId) || 'Pengeluaran',
      detail: `${namaKategori(p.kategoriId) ?? ''} · ${namaKantong(p.kantongId)}`,
      nominal: p.nominal,
    });
  }
  for (const m of d.pemasukan) {
    taruh(m.tanggal, {
      key: 'm' + m.id,
      jenis: 'pemasukan',
      selesai: true,
      terlewat: false,
      arah: 'masuk',
      judul: m.catatan || 'Pemasukan',
      detail: namaKantong(m.kantongId),
      nominal: m.nominal,
    });
  }
  for (const c of d.cicilan) {
    const h = hutangMap.get(c.hutangId);
    if (!h) continue;
    taruh(c.tanggal, {
      key: 'c' + c.id,
      jenis: 'cicilan',
      selesai: true,
      terlewat: false,
      arah: h.arah === 'saya' ? 'keluar' : 'masuk',
      judul: h.arah === 'saya' ? `Cicilan ${h.nama}` : `${h.nama} membayar`,
      detail: `${c.metode} · ${namaKantong(c.kantongId)}`,
      nominal: c.nominal,
      hutangId: h.id,
    });
  }
  const wishMap = new Map(d.wishlist.map((w) => [w.id, w]));
  for (const s of d.setoran) {
    const w = wishMap.get(s.wishlistId);
    if (!w) continue;
    taruh(s.tanggal, {
      key: 's' + s.id,
      jenis: 'setoran',
      selesai: true,
      terlewat: false,
      arah: 'netral',
      judul: `Nabung: ${w.nama}`,
      detail: `Dijatahkan dari ${namaKantong(s.kantongId)}`,
      nominal: s.nominal,
      wishlistId: w.id,
    });
  }
  for (const t of d.transfer) {
    taruh(t.tanggal, {
      key: 't' + t.id,
      jenis: 'transfer',
      selesai: true,
      terlewat: false,
      arah: 'netral',
      judul: `Transfer ${namaKantong(t.dariId)} → ${namaKantong(t.keId)}`,
      detail: t.catatan || undefined,
      nominal: t.nominal,
    });
  }

  // yang akan terjadi
  for (const r of d.rencana) {
    if (r.status !== 'rencana') continue;
    const h = r.hutangId ? hutangMap.get(r.hutangId) : undefined;
    taruh(r.tanggal, {
      key: 'r' + r.id,
      jenis: 'rencana',
      selesai: false,
      terlewat: r.tanggal < hari,
      arah: 'keluar',
      judul: r.keterangan || (h ? `Bayar ${h.nama}` : 'Pembayaran'),
      detail: `Dari ${namaKantong(r.kantongId)}`,
      nominal: r.nominal,
      rencanaId: r.id,
      hutangId: r.hutangId,
    });
  }
  for (const h of d.hutang) {
    if (!h.jatuhTempo) continue;
    const info = infoHutang(h, d.cicilan, hari);
    if (info.sisa <= 0) continue;
    taruh(h.jatuhTempo, {
      key: 'h' + h.id,
      jenis: h.arah === 'saya' ? 'hutang-tempo' : 'piutang-tempo',
      selesai: false,
      terlewat: h.jatuhTempo < hari,
      arah: h.arah === 'saya' ? 'keluar' : 'masuk',
      judul: h.arah === 'saya' ? `Jatuh tempo: ${h.nama}` : `${h.nama} harus bayar`,
      detail: `Sisa ${info.sisa.toLocaleString('id-ID')} dari ${info.total.toLocaleString('id-ID')}`,
      nominal: info.sisa,
      hutangId: h.id,
    });
  }
  for (const w of d.wishlist) {
    if (w.arsip || !w.tenggat) continue;
    const kurang = w.target - terkumpulWishlist(d, w.id);
    if (kurang <= 0) continue;
    taruh(w.tenggat, {
      key: 'w' + w.id,
      jenis: 'wishlist-tenggat',
      selesai: false,
      terlewat: w.tenggat < hari,
      arah: 'netral',
      judul: `Target wishlist: ${w.nama}`,
      detail: 'Masih kurang dari target',
      nominal: kurang,
      wishlistId: w.id,
    });
  }

  return peta;
}

export interface RingkasanMendatang {
  /** kewajiban yang jatuh dalam N hari ke depan (termasuk yang sudah terlewat tapi belum dibayar) */
  jumlah7Hari: number;
  daftar7Hari: Kejadian[];
  /** semua rencana + hutang jatuh tempo yang belum dibayar */
  jumlahSemua: number;
  saldoSetelahSemua: number;
  saldoSetelah7Hari: number;
  uangku: number;
}

export function ringkasanMendatang(d: DataApp, hari = hariIni(), hariKedepan = 7): RingkasanMendatang {
  const batas = toISO(addDays(parseISO(hari), hariKedepan));
  const peta = kejadianPerTanggal(d, hari);

  // hutang yang sudah punya rencana sendiri tidak dihitung dua kali
  const hutangDenganRencana = new Set(
    d.rencana.filter((r) => r.status === 'rencana' && r.hutangId).map((r) => r.hutangId as string),
  );

  const kewajiban: { tanggal: string; k: Kejadian }[] = [];
  for (const [tanggal, daftar] of Object.entries(peta)) {
    for (const k of daftar) {
      if (k.selesai || k.arah !== 'keluar') continue;
      if (k.jenis === 'hutang-tempo' && k.hutangId && hutangDenganRencana.has(k.hutangId)) continue;
      kewajiban.push({ tanggal, k });
    }
  }

  const dekat = kewajiban.filter((x) => x.tanggal <= batas).sort((a, b) => (a.tanggal < b.tanggal ? -1 : 1));
  const jumlah7Hari = dekat.reduce((a, x) => a + x.k.nominal, 0);
  const jumlahSemua = kewajiban.reduce((a, x) => a + x.k.nominal, 0);
  const { uangku } = ringkasanSaldo(d);

  return {
    jumlah7Hari,
    daftar7Hari: dekat.map((x) => x.k),
    jumlahSemua,
    saldoSetelahSemua: uangku - jumlahSemua,
    saldoSetelah7Hari: uangku - jumlah7Hari,
    uangku,
  };
}
