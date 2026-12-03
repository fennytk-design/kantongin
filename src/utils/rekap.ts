import {
  addDays,
  addMonths,
  addWeeks,
  addYears,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  endOfYear,
  startOfMonth,
  startOfWeek,
  startOfYear,
  subDays,
} from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { format } from 'date-fns';
import type { Entri } from './ledger';
import { toISO } from './format';

export type Periode = 'hari' | 'minggu' | 'bulan' | 'tahun';

export interface Rentang {
  mulai: string;
  akhir: string;
  label: string;
}

const OPSI_MINGGU = { weekStartsOn: 1 as const, locale: idLocale };

export function rentang(p: Periode, acuan: Date): Rentang {
  if (p === 'hari') {
    const s = toISO(acuan);
    return { mulai: s, akhir: s, label: format(acuan, 'EEEE, d MMM yyyy', { locale: idLocale }) };
  }
  if (p === 'minggu') {
    const a = startOfWeek(acuan, OPSI_MINGGU);
    const b = endOfWeek(acuan, OPSI_MINGGU);
    const label =
      format(a, 'd MMM', { locale: idLocale }) + ' – ' + format(b, 'd MMM yyyy', { locale: idLocale });
    return { mulai: toISO(a), akhir: toISO(b), label };
  }
  if (p === 'bulan') {
    const a = startOfMonth(acuan);
    const b = endOfMonth(acuan);
    return { mulai: toISO(a), akhir: toISO(b), label: format(acuan, 'MMMM yyyy', { locale: idLocale }) };
  }
  const a = startOfYear(acuan);
  const b = endOfYear(acuan);
  return { mulai: toISO(a), akhir: toISO(b), label: format(acuan, 'yyyy') };
}

export function geser(p: Periode, acuan: Date, arah: 1 | -1): Date {
  if (p === 'hari') return addDays(acuan, arah);
  if (p === 'minggu') return addWeeks(acuan, arah);
  if (p === 'bulan') return addMonths(acuan, arah);
  return addYears(acuan, arah);
}

export interface RingkasanPeriode {
  keluar: number;
  masuk: number;
  perKategori: { kategoriId: string; total: number }[];
  daftar: Entri[];
}

export function ringkas(entri: Entri[], mulai: string, akhir: string): RingkasanPeriode {
  const daftar = entri.filter((e) => e.tanggal >= mulai && e.tanggal <= akhir);
  let keluar = 0;
  let masuk = 0;
  const kat = new Map<string, number>();
  for (const e of daftar) {
    if (e.tipe === 'keluar') {
      keluar += e.nominal;
      kat.set(e.kategoriId, (kat.get(e.kategoriId) ?? 0) + e.nominal);
    } else {
      masuk += e.nominal;
    }
  }
  const perKategori = [...kat.entries()]
    .map(([kategoriId, total]) => ({ kategoriId, total }))
    .sort((a, b) => b.total - a.total);
  return { keluar, masuk, perKategori, daftar };
}

export interface TitikTren {
  label: string;
  nilai: number;
  aktif: boolean;
}

/** Batang tren pengeluaran. Hari: 7 hari terakhir. Minggu: 7 hari. Bulan: tiap hari. Tahun: 12 bulan. */
export function tren(entri: Entri[], p: Periode, acuan: Date): TitikTren[] {
  const keluar = entri.filter((e) => e.tipe === 'keluar');
  const perHari = new Map<string, number>();
  const perBulan = new Map<string, number>();
  for (const e of keluar) {
    perHari.set(e.tanggal, (perHari.get(e.tanggal) ?? 0) + e.nominal);
    const b = e.tanggal.slice(0, 7);
    perBulan.set(b, (perBulan.get(b) ?? 0) + e.nominal);
  }

  if (p === 'tahun') {
    const tahun = acuan.getFullYear();
    return Array.from({ length: 12 }, (_, i) => {
      const kunci = `${tahun}-${String(i + 1).padStart(2, '0')}`;
      return {
        label: format(new Date(tahun, i, 1), 'MMM', { locale: idLocale }),
        nilai: perBulan.get(kunci) ?? 0,
        aktif: i === acuan.getMonth(),
      };
    });
  }

  let hari: Date[];
  if (p === 'hari') hari = eachDayOfInterval({ start: subDays(acuan, 6), end: acuan });
  else if (p === 'minggu')
    hari = eachDayOfInterval({ start: startOfWeek(acuan, OPSI_MINGGU), end: endOfWeek(acuan, OPSI_MINGGU) });
  else hari = eachDayOfInterval({ start: startOfMonth(acuan), end: endOfMonth(acuan) });

  const kunciAcuan = toISO(acuan);
  return hari.map((d) => {
    const k = toISO(d);
    return {
      label: p === 'bulan' ? String(d.getDate()) : format(d, 'EEE', { locale: idLocale }),
      nilai: perHari.get(k) ?? 0,
      aktif: p === 'bulan' ? false : k === kunciAcuan,
    };
  });
}

/** Persentase perubahan dibanding periode sebelumnya, null jika tidak ada pembanding. */
export function selisihPersen(sekarang: number, sebelumnya: number): number | null {
  if (sebelumnya <= 0) return null;
  return ((sekarang - sebelumnya) / sebelumnya) * 100;
}
