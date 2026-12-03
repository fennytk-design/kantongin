import { useCallback, useEffect, useState } from 'react';
import { NavBawah } from './components/NavBawah';
import { ToastProvider } from './components/Toast';
import { Beranda } from './pages/Beranda';
import { Catat, type ModeCatat } from './pages/Catat';
import { Dompet } from './pages/Dompet';
import { Hutang } from './pages/Hutang';
import { Kalender } from './pages/Kalender';
import { Pengaturan } from './pages/Pengaturan';
import { Rekap } from './pages/Rekap';
import { Wishlist } from './pages/Wishlist';
import { KeuanganProvider } from './store/useKeuangan';
import type { Halaman } from './types';

export default function App() {
  const [halaman, setHalaman] = useState<Halaman>('beranda');
  const [modeCatat, setModeCatat] = useState<ModeCatat>('keluar');

  const pindah = useCallback((h: Halaman) => setHalaman(h), []);
  const bukaCatat = useCallback((m: ModeCatat) => {
    setModeCatat(m);
    setHalaman('catat');
  }, []);

  // setiap pindah halaman, mulai dari atas
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [halaman]);

  return (
    <KeuanganProvider>
      <ToastProvider>
        <div className="app">
          <main>
            {halaman === 'beranda' && <Beranda pindah={pindah} bukaCatat={bukaCatat} />}
            {halaman === 'rekap' && <Rekap pindah={pindah} />}
            {halaman === 'catat' && <Catat mode={modeCatat} ubahMode={setModeCatat} pindah={pindah} />}
            {halaman === 'kalender' && <Kalender />}
            {halaman === 'dompet' && <Dompet />}
            {halaman === 'hutang' && <Hutang />}
            {halaman === 'wishlist' && <Wishlist />}
            {halaman === 'pengaturan' && <Pengaturan pindah={pindah} />}
          </main>
          <NavBawah
            halaman={halaman}
            pindah={(h) => (h === 'catat' ? bukaCatat('keluar') : pindah(h))}
          />
        </div>
      </ToastProvider>
    </KeuanganProvider>
  );
}
