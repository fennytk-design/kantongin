import { useState } from 'react';
import { FormPemasukan, FormPengeluaran, FormTransfer } from '../components/FormTransaksi';
import { useToast } from '../components/Toast';
import { Segmen } from '../components/ui';
import type { Halaman } from '../types';

export type ModeCatat = 'keluar' | 'masuk' | 'transfer';

export function Catat({ mode, pindah, ubahMode }: { mode: ModeCatat; pindah: (h: Halaman) => void; ubahMode: (m: ModeCatat) => void }) {
  const toast = useToast();
  // key berubah setiap selesai menyimpan, supaya form kembali kosong
  const [putaran, setPutaran] = useState(0);

  const selesai = (pesan: string) => {
    toast(pesan);
    setPutaran((n) => n + 1);
    pindah('beranda');
  };

  return (
    <section className="halaman">
      <header className="kepala-halaman">
        <h1>Catat</h1>
      </header>
      <Segmen
        label="Jenis catatan"
        nilai={mode}
        ubah={ubahMode}
        pilihan={[
          { id: 'keluar', label: 'Pengeluaran' },
          { id: 'masuk', label: 'Pemasukan' },
          { id: 'transfer', label: 'Transfer' },
        ]}
      />
      <div className="kartu">
        {mode === 'keluar' && <FormPengeluaran key={'k' + putaran} onSelesai={selesai} />}
        {mode === 'masuk' && <FormPemasukan key={'m' + putaran} onSelesai={selesai} />}
        {mode === 'transfer' && <FormTransfer key={'t' + putaran} onSelesai={selesai} />}
      </div>
    </section>
  );
}
