import { CalendarDays, Home, PieChart, Plus, Wallet } from 'lucide-react';
import type { Halaman } from '../types';

const ITEM: { id: Halaman; label: string; Ikon: typeof Home }[] = [
  { id: 'beranda', label: 'Beranda', Ikon: Home },
  { id: 'rekap', label: 'Rekap', Ikon: PieChart },
  { id: 'catat', label: 'Catat', Ikon: Plus },
  { id: 'kalender', label: 'Kalender', Ikon: CalendarDays },
  { id: 'dompet', label: 'Dompet', Ikon: Wallet },
];

export function NavBawah({ halaman, pindah }: { halaman: Halaman; pindah: (h: Halaman) => void }) {
  return (
    <nav className="nav" aria-label="Navigasi utama">
      {ITEM.map(({ id, label, Ikon }) =>
        id === 'catat' ? (
          <button key={id} className="nav-tengah" onClick={() => pindah('catat')} aria-label="Catat transaksi baru">
            <Ikon size={26} strokeWidth={2.6} />
          </button>
        ) : (
          <button
            key={id}
            className={'nav-item' + (halaman === id ? ' aktif' : '')}
            onClick={() => pindah(id)}
            aria-current={halaman === id ? 'page' : undefined}
          >
            <Ikon size={22} />
            <span>{label}</span>
          </button>
        ),
      )}
    </nav>
  );
}
