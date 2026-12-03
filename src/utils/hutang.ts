import { differenceInCalendarDays, parseISO } from 'date-fns';
import type { Cicilan, DataApp, Hutang, JenisPemberi } from '../types';
import { hariIni } from './format';

export type StatusHutang = 'lunas' | 'telat' | 'mendekati' | 'berjalan';

export interface InfoHutang {
  total: number;
  terbayar: number;
  sisa: number;
  persen: number;
  status: StatusHutang;
  /** hari menuju jatuh tempo (negatif = sudah lewat), null jika tidak ada tenggat */
  sisaHari: number | null;
}

export const BATAS_MENDEKATI = 7;

export function infoHutang(h: Hutang, semuaCicilan: Cicilan[], hari = hariIni()): InfoHutang {
  const total = h.pokok + (h.bunga || 0);
  const terbayar = semuaCicilan.filter((c) => c.hutangId === h.id).reduce((a, c) => a + c.nominal, 0);
  const sisa = Math.max(0, total - terbayar);
  const persen = total > 0 ? Math.min(100, (terbayar / total) * 100) : 0;
  const sisaHari = h.jatuhTempo ? differenceInCalendarDays(parseISO(h.jatuhTempo), parseISO(hari)) : null;

  let status: StatusHutang = 'berjalan';
  if (total > 0 && sisa === 0) status = 'lunas';
  else if (sisaHari !== null && sisaHari < 0) status = 'telat';
  else if (sisaHari !== null && sisaHari <= BATAS_MENDEKATI) status = 'mendekati';

  return { total, terbayar, sisa, persen, status, sisaHari };
}

export function labelTenggat(info: InfoHutang): string {
  if (info.status === 'lunas') return 'Lunas';
  if (info.sisaHari === null) return 'Tanpa tenggat';
  if (info.sisaHari < 0) return `Telat ${Math.abs(info.sisaHari)} hari`;
  if (info.sisaHari === 0) return 'Jatuh tempo hari ini';
  return `${info.sisaHari} hari lagi`;
}

export interface RingkasanHutang {
  totalSaya: number;
  perJenis: Record<JenisPemberi, number>;
  totalPiutang: number;
  jumlahAktif: number;
}

export function ringkasanHutang(d: DataApp, hari = hariIni()): RingkasanHutang {
  const perJenis: Record<JenisPemberi, number> = { orang: 0, bank: 0, paylater: 0, lainnya: 0 };
  let totalSaya = 0;
  let totalPiutang = 0;
  let jumlahAktif = 0;
  for (const h of d.hutang) {
    const info = infoHutang(h, d.cicilan, hari);
    if (info.sisa <= 0) continue;
    jumlahAktif += 1;
    if (h.arah === 'saya') {
      totalSaya += info.sisa;
      perJenis[h.jenis] += info.sisa;
    } else {
      totalPiutang += info.sisa;
    }
  }
  return { totalSaya, perJenis, totalPiutang, jumlahAktif };
}
