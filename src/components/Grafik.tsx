import { rp, rpRingkas } from '../utils/format';
import type { TitikTren } from '../utils/rekap';

/** Warna irisan: deretan hijau dari tua ke muda, lalu abu untuk sisanya. */
export const WARNA_IRISAN = ['#0d241c', '#1f5c45', '#3e8b67', '#7fb896', '#b7d6be', '#d9e6c8'];
export const WARNA_SISA = '#c9cfc4';

export interface Irisan {
  label: string;
  nilai: number;
  emoji?: string;
}

/** Gabungkan irisan kecil ke "Lainnya" supaya donat tetap terbaca. */
export function ringkasIrisan(daftar: Irisan[], maks = 5): Irisan[] {
  if (daftar.length <= maks + 1) return daftar;
  const atas = daftar.slice(0, maks);
  const sisa = daftar.slice(maks).reduce((a, x) => a + x.nilai, 0);
  return [...atas, { label: 'Kategori lain', nilai: sisa, emoji: '…' }];
}

export function warnaIrisan(i: number, total: number, maks = 5): string {
  return i >= maks && total > maks + 1 ? WARNA_SISA : WARNA_IRISAN[i % WARNA_IRISAN.length];
}

export function Donat({ irisan, tengahAtas, tengahBawah }: { irisan: Irisan[]; tengahAtas: string; tengahBawah: string }) {
  const total = irisan.reduce((a, x) => a + x.nilai, 0);
  const R = 70;
  const K = 2 * Math.PI * R;
  let jalan = 0;

  return (
    <div className="donat">
      <svg viewBox="0 0 200 200" role="img" aria-label={`Pengeluaran per kategori, total ${tengahAtas}`}>
        <circle cx="100" cy="100" r={R} fill="none" stroke="#e7eadf" strokeWidth="26" />
        {total > 0 &&
          irisan.map((x, i) => {
            const panjang = (x.nilai / total) * K;
            const celah = irisan.length > 1 ? 2 : 0;
            const el = (
              <circle
                key={x.label}
                cx="100"
                cy="100"
                r={R}
                fill="none"
                stroke={warnaIrisan(i, irisan.length)}
                strokeWidth="26"
                strokeDasharray={`${Math.max(0, panjang - celah)} ${K - Math.max(0, panjang - celah)}`}
                strokeDashoffset={-jalan}
                transform="rotate(-90 100 100)"
              />
            );
            jalan += panjang;
            return el;
          })}
        <text x="100" y="97" textAnchor="middle" className="donat-angka">
          {tengahAtas}
        </text>
        <text x="100" y="118" textAnchor="middle" className="donat-label">
          {tengahBawah}
        </text>
      </svg>
    </div>
  );
}

export function BatangTren({ titik }: { titik: TitikTren[] }) {
  const maks = Math.max(1, ...titik.map((t) => t.nilai));
  const padat = titik.length > 12;
  const lebar = 320;
  const tinggi = 130;
  const dasar = 22; // ruang label
  const area = tinggi - dasar;
  const slot = lebar / titik.length;
  const lebarBatang = Math.max(3, slot * (padat ? 0.62 : 0.5));

  return (
    <svg viewBox={`0 0 ${lebar} ${tinggi}`} className="tren" role="img" aria-label={`Grafik tren pengeluaran, tertinggi ${rp(maks)}`}>
      <line x1="0" y1={area} x2={lebar} y2={area} stroke="#d9ddd0" />
      {titik.map((t, i) => {
        const h = t.nilai > 0 ? Math.max(3, (t.nilai / maks) * (area - 14)) : 0;
        const x = i * slot + (slot - lebarBatang) / 2;
        const tampilLabel = !padat || i === 0 || (i + 1) % 5 === 0;
        return (
          <g key={i}>
            <title>{`${t.label}: ${rp(t.nilai)}`}</title>
            <rect
              x={x}
              y={area - h}
              width={lebarBatang}
              height={h}
              rx={Math.min(5, lebarBatang / 2)}
              fill={t.aktif ? '#0d241c' : '#b7d6be'}
            />
            {t.aktif && t.nilai > 0 && (
              <text x={x + lebarBatang / 2} y={area - h - 5} textAnchor="middle" className="tren-nilai">
                {rpRingkas(t.nilai)}
              </text>
            )}
            {tampilLabel && (
              <text x={x + lebarBatang / 2} y={tinggi - 6} textAnchor="middle" className="tren-label">
                {t.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
