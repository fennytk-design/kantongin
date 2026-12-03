import { format, parseISO } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';

export function uid(): string {
  try {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  } catch {
    /* abaikan, pakai cadangan di bawah */
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

export function rp(n: number): string {
  const bulat = Math.round(n);
  return (bulat < 0 ? '-' : '') + 'Rp' + Math.abs(bulat).toLocaleString('id-ID');
}

/** 1.500.000 -> 1,5jt ; 250.000 -> 250rb (untuk sumbu grafik dan ringkasan kecil) */
export function rpRingkas(n: number): string {
  const a = Math.abs(n);
  const tanda = n < 0 ? '-' : '';
  if (a >= 1_000_000_000) return tanda + (a / 1_000_000_000).toFixed(1).replace('.', ',').replace(',0', '') + 'M';
  if (a >= 1_000_000) return tanda + (a / 1_000_000).toFixed(1).replace('.', ',').replace(',0', '') + 'jt';
  if (a >= 1_000) return tanda + Math.round(a / 1_000) + 'rb';
  return tanda + Math.round(a);
}

export function toISO(d: Date): string {
  return format(d, 'yyyy-MM-dd');
}

export function hariIni(): string {
  return toISO(new Date());
}

export function tgl(s: string, pola = 'd MMM yyyy'): string {
  if (!s) return '';
  return format(parseISO(s), pola, { locale: idLocale });
}

export function parseAngka(s: string): number {
  const digit = s.replace(/\D/g, '');
  return digit ? Number(digit) : 0;
}

export function formatAngka(n: number): string {
  return n ? n.toLocaleString('id-ID') : '';
}

export function persen(bagian: number, total: number): number {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, (bagian / total) * 100));
}
