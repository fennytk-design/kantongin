import type { DataApp, Kantong } from '../types';

/**
 * Saldo setiap kantong dihitung ulang dari semua catatan, bukan disimpan.
 * Dengan begitu saldo tidak pernah "melenceng" dari riwayat transaksi.
 */
export function hitungSaldoKantong(d: DataApp): Record<string, number> {
  const s: Record<string, number> = {};
  for (const k of d.kantong) s[k.id] = k.saldoAwal;
  const tambah = (id: string | undefined, n: number) => {
    if (id && id in s) s[id] += n;
  };

  d.pemasukan.forEach((x) => tambah(x.kantongId, x.nominal));
  d.pengeluaran.forEach((x) => tambah(x.kantongId, -x.nominal));
  d.transfer.forEach((x) => {
    tambah(x.dariId, -x.nominal);
    tambah(x.keId, x.nominal);
  });

  const hutangMap = new Map(d.hutang.map((h) => [h.id, h]));
  d.hutang.forEach((h) => {
    if (h.kantongCairId) tambah(h.kantongCairId, h.arah === 'saya' ? h.pokok : -h.pokok);
  });
  d.cicilan.forEach((c) => {
    const h = hutangMap.get(c.hutangId);
    if (!h) return;
    if (h.arah === 'saya') {
      tambah(c.kantongId, -c.nominal);
      tambah(h.kantongPulihId, c.nominal); // bayar balik uang titipan
    } else {
      tambah(c.kantongId, c.nominal);
    }
  });

  d.penyesuaian.forEach((x) => tambah(x.kantongId, x.selisih));
  return s;
}

export function hitungSaldoAkun(d: DataApp, saldoKantong: Record<string, number>): Record<string, number> {
  const s: Record<string, number> = {};
  for (const a of d.akun) s[a.id] = 0;
  for (const k of d.kantong) {
    if (k.akunId in s) s[k.akunId] += saldoKantong[k.id] ?? 0;
  }
  return s;
}

/** Jumlah setoran wishlist (yang belum dibeli) per kantong: uang yang sudah "diklaim" item wishlist. */
export function dijatahkanPerKantong(d: DataApp): Record<string, number> {
  const aktif = new Set(d.wishlist.filter((w) => !w.arsip).map((w) => w.id));
  const hasil: Record<string, number> = {};
  for (const s of d.setoran) {
    if (!aktif.has(s.wishlistId)) continue;
    hasil[s.kantongId] = (hasil[s.kantongId] ?? 0) + s.nominal;
  }
  return hasil;
}

export interface RingkasanSaldo {
  uangku: number;
  titipan: number;
  total: number;
  dijatahkan: number;
}

export function ringkasanSaldo(d: DataApp, saldoKantong = hitungSaldoKantong(d)): RingkasanSaldo {
  let uangku = 0;
  let titipan = 0;
  for (const k of d.kantong) {
    const v = saldoKantong[k.id] ?? 0;
    if (k.titipan) titipan += v;
    else uangku += v;
  }
  const jatah = dijatahkanPerKantong(d);
  let dijatahkan = 0;
  for (const k of d.kantong) if (!k.titipan) dijatahkan += jatah[k.id] ?? 0;
  return { uangku, titipan, total: uangku + titipan, dijatahkan };
}

export function terkumpulWishlist(d: DataApp, wishlistId: string): number {
  return d.setoran.filter((s) => s.wishlistId === wishlistId).reduce((a, s) => a + s.nominal, 0);
}

/** Apakah kantong sudah dipakai di catatan mana pun (kalau ya, sebaiknya tidak dihapus). */
export function kantongDipakai(d: DataApp, kantongId: string): boolean {
  return (
    d.pengeluaran.some((x) => x.kantongId === kantongId) ||
    d.pemasukan.some((x) => x.kantongId === kantongId) ||
    d.transfer.some((x) => x.dariId === kantongId || x.keId === kantongId) ||
    d.cicilan.some((x) => x.kantongId === kantongId) ||
    d.setoran.some((x) => x.kantongId === kantongId) ||
    d.rencana.some((x) => x.kantongId === kantongId) ||
    d.penyesuaian.some((x) => x.kantongId === kantongId) ||
    d.hutang.some((h) => h.kantongCairId === kantongId || h.kantongPulihId === kantongId)
  );
}

export function kantongDenganAkun(d: DataApp, k: Kantong): string {
  const akun = d.akun.find((a) => a.id === k.akunId);
  return akun ? `${k.nama} · ${akun.nama}` : k.nama;
}
