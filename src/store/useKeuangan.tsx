import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { KATEGORI_DEFAULT_ID, dataKosong } from '../constants';
import type { DataApp, Koleksi, PengaturanApp } from '../types';
import { uid } from '../utils/format';

const KUNCI = 'catatan-keuangan:v1';

const KOLEKSI: Koleksi[] = [
  'akun',
  'kantong',
  'kategori',
  'pengeluaran',
  'pemasukan',
  'transfer',
  'hutang',
  'cicilan',
  'wishlist',
  'setoran',
  'rencana',
  'penyesuaian',
];

/** Rapikan data dari penyimpanan / file backup: pastikan semua bagian ada dan berbentuk benar. */
export function normalisasi(mentah: unknown): DataApp | null {
  if (!mentah || typeof mentah !== 'object') return null;
  const m = mentah as Record<string, unknown>;
  if (m.versi !== 1) return null;
  const dasar = dataKosong();
  const hasil: DataApp = { ...dasar };
  for (const k of KOLEKSI) {
    const v = m[k];
    (hasil as unknown as Record<string, unknown>)[k] = Array.isArray(v) ? v : [];
  }
  const peng = m.pengaturan as Partial<PengaturanApp> | undefined;
  hasil.pengaturan = { nama: typeof peng?.nama === 'string' ? peng.nama : '' };
  if (!hasil.kategori.some((k) => k.id === KATEGORI_DEFAULT_ID)) {
    hasil.kategori.push({ id: KATEGORI_DEFAULT_ID, nama: 'Lainnya', emoji: '📌' });
  }
  return hasil;
}

function muat(): { data: DataApp; barukah: boolean } {
  try {
    const mentah = localStorage.getItem(KUNCI);
    if (mentah) {
      const data = normalisasi(JSON.parse(mentah));
      if (data) return { data, barukah: false };
    }
  } catch {
    /* penyimpanan diblokir atau rusak: mulai dari data kosong */
  }
  return { data: dataKosong(), barukah: true };
}

type Item<K extends Koleksi> = DataApp[K][number];

interface Konteks {
  data: DataApp;
  barukah: boolean;
  penyimpananOk: boolean;
  tambah: <K extends Koleksi>(k: K, item: Omit<Item<K>, 'id'> & { id?: string }) => string;
  ubah: <K extends Koleksi>(k: K, id: string, perubahan: Partial<Item<K>>) => void;
  hapus: (k: Koleksi, id: string) => void;
  atur: (p: Partial<PengaturanApp>) => void;
  gantiSemua: (d: DataApp) => void;
  reset: () => void;
}

const Ctx = createContext<Konteks | null>(null);

export function KeuanganProvider({ children }: { children: ReactNode }) {
  const awal = useRef(muat());
  const [data, setData] = useState<DataApp>(awal.current.data);
  const [penyimpananOk, setPenyimpananOk] = useState(true);
  const [barukah, setBarukah] = useState(awal.current.barukah);

  useEffect(() => {
    try {
      localStorage.setItem(KUNCI, JSON.stringify(data));
      setPenyimpananOk(true);
    } catch {
      setPenyimpananOk(false);
    }
  }, [data]);

  const tambah = useCallback<Konteks['tambah']>((k, item) => {
    const id = (item as { id?: string }).id ?? uid();
    setData((prev) => ({ ...prev, [k]: [...(prev[k] as unknown[]), { ...item, id }] }));
    setBarukah(false);
    return id;
  }, []);

  const ubah = useCallback<Konteks['ubah']>((k, id, perubahan) => {
    setData((prev) => ({
      ...prev,
      [k]: (prev[k] as { id: string }[]).map((x) => (x.id === id ? { ...x, ...perubahan } : x)),
    }));
  }, []);

  const hapus = useCallback<Konteks['hapus']>((k, id) => {
    setData((prev) => {
      const berikut: DataApp = { ...prev, [k]: (prev[k] as { id: string }[]).filter((x) => x.id !== id) };
      if (k === 'hutang') {
        berikut.cicilan = prev.cicilan.filter((c) => c.hutangId !== id);
        berikut.rencana = prev.rencana.filter((r) => r.hutangId !== id);
      }
      if (k === 'wishlist') {
        berikut.setoran = prev.setoran.filter((s) => s.wishlistId !== id);
      }
      if (k === 'kategori') {
        berikut.pengeluaran = prev.pengeluaran.map((p) =>
          p.kategoriId === id ? { ...p, kategoriId: KATEGORI_DEFAULT_ID } : p,
        );
        berikut.rencana = prev.rencana.map((r) =>
          r.kategoriId === id ? { ...r, kategoriId: KATEGORI_DEFAULT_ID } : r,
        );
      }
      return berikut;
    });
  }, []);

  const atur = useCallback((p: Partial<PengaturanApp>) => {
    setData((prev) => ({ ...prev, pengaturan: { ...prev.pengaturan, ...p } }));
  }, []);

  const gantiSemua = useCallback((d: DataApp) => {
    setData(d);
    setBarukah(false);
  }, []);

  const reset = useCallback(() => {
    setData(dataKosong());
    setBarukah(true);
  }, []);

  const nilai = useMemo(
    () => ({ data, barukah, penyimpananOk, tambah, ubah, hapus, atur, gantiSemua, reset }),
    [data, barukah, penyimpananOk, tambah, ubah, hapus, atur, gantiSemua, reset],
  );

  return <Ctx.Provider value={nilai}>{children}</Ctx.Provider>;
}

export function useKeuangan(): Konteks {
  const c = useContext(Ctx);
  if (!c) throw new Error('useKeuangan harus dipakai di dalam KeuanganProvider');
  return c;
}
