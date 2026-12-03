import { KAT_CICILAN, KAT_MASUK, KAT_PIUTANG } from '../constants';
import type { DataApp } from '../types';

/**
 * Entri = bentuk seragam dari semua uang yang masuk/keluar (pengeluaran, pemasukan, cicilan).
 * Transfer antar kantong dan setoran wishlist TIDAK termasuk, karena uangnya tidak keluar dari kepemilikanmu.
 */
export interface Entri {
  id: string;
  tipe: 'keluar' | 'masuk';
  tanggal: string;
  nominal: number;
  judul: string;
  kategoriId: string;
  kantongId: string;
  asal: 'pengeluaran' | 'pemasukan' | 'cicilan';
  refId: string;
  metode?: string;
}

export function infoKategori(d: DataApp, id: string): { nama: string; emoji: string } {
  if (id === KAT_CICILAN) return { nama: 'Cicilan Hutang', emoji: '💳' };
  if (id === KAT_MASUK) return { nama: 'Pemasukan', emoji: '💰' };
  if (id === KAT_PIUTANG) return { nama: 'Piutang Diterima', emoji: '🤝' };
  const k = d.kategori.find((x) => x.id === id);
  return k ? { nama: k.nama, emoji: k.emoji } : { nama: 'Tanpa kategori', emoji: '📌' };
}

export function bangunEntri(d: DataApp): Entri[] {
  const hasil: Entri[] = [];

  for (const p of d.pengeluaran) {
    hasil.push({
      id: 'p-' + p.id,
      tipe: 'keluar',
      tanggal: p.tanggal,
      nominal: p.nominal,
      judul: p.catatan || infoKategori(d, p.kategoriId).nama,
      kategoriId: p.kategoriId,
      kantongId: p.kantongId,
      asal: 'pengeluaran',
      refId: p.id,
      metode: p.metode,
    });
  }

  for (const m of d.pemasukan) {
    hasil.push({
      id: 'm-' + m.id,
      tipe: 'masuk',
      tanggal: m.tanggal,
      nominal: m.nominal,
      judul: m.catatan || 'Pemasukan',
      kategoriId: KAT_MASUK,
      kantongId: m.kantongId,
      asal: 'pemasukan',
      refId: m.id,
    });
  }

  const hutangMap = new Map(d.hutang.map((h) => [h.id, h]));
  for (const c of d.cicilan) {
    const h = hutangMap.get(c.hutangId);
    if (!h) continue;
    // Mengembalikan uang titipan yang tadi terpakai bukan pengeluaran baru: belanjanya sudah tercatat
    // saat uang titipan dipakai. Pembayarannya tetap terlihat di riwayat hutang dan kalender.
    if (h.arah === 'saya' && h.kantongPulihId) continue;
    const keluar = h.arah === 'saya';
    hasil.push({
      id: 'c-' + c.id,
      tipe: keluar ? 'keluar' : 'masuk',
      tanggal: c.tanggal,
      nominal: c.nominal,
      judul: keluar ? `Cicilan: ${h.nama}` : `Dibayar oleh ${h.nama}`,
      kategoriId: keluar ? KAT_CICILAN : KAT_PIUTANG,
      kantongId: c.kantongId,
      asal: 'cicilan',
      refId: c.id,
      metode: c.metode,
    });
  }

  // terbaru di atas; untuk tanggal yang sama, entri yang dibuat belakangan tidak bisa dibedakan, jadi stabil saja
  hasil.sort((a, b) => (a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : 0));
  return hasil;
}
