import { useKeuangan } from '../store/useKeuangan';
import type { Halaman } from '../types';
import type { Entri } from '../utils/ledger';
import { rp, tgl } from '../utils/format';
import { FormPemasukan, FormPengeluaran } from './FormTransaksi';
import { useToast } from './Toast';
import { Sheet } from './ui';

/** Lihat / ubah / hapus satu entri dari daftar transaksi. */
export function EntriSheet({
  entri,
  tutup,
  pindah,
}: {
  entri: Entri | null;
  tutup: () => void;
  pindah: (h: Halaman) => void;
}) {
  const { data } = useKeuangan();
  const toast = useToast();
  const selesai = (pesan: string) => {
    toast(pesan);
    tutup();
  };

  const pengeluaran = entri?.asal === 'pengeluaran' ? data.pengeluaran.find((p) => p.id === entri.refId) : undefined;
  const pemasukan = entri?.asal === 'pemasukan' ? data.pemasukan.find((p) => p.id === entri.refId) : undefined;

  const judul = entri?.asal === 'pemasukan' ? 'Ubah pemasukan' : entri?.asal === 'cicilan' ? 'Detail cicilan' : 'Ubah pengeluaran';

  return (
    <Sheet buka={!!entri} tutup={tutup} judul={judul}>
      {pengeluaran && <FormPengeluaran key={pengeluaran.id} awal={pengeluaran} onSelesai={selesai} />}
      {pemasukan && <FormPemasukan key={pemasukan.id} awal={pemasukan} onSelesai={selesai} />}
      {entri?.asal === 'cicilan' && (
        <div className="form">
          <p>
            <strong>{entri.judul}</strong>
            <br />
            {rp(entri.nominal)} · {tgl(entri.tanggal)}
            {entri.metode ? ` · ${entri.metode}` : ''}
          </p>
          <p className="bantuan">Cicilan dikelola dari tab Hutang, supaya persen lunasnya ikut terhitung.</p>
          <button
            className="tombol tombol-utama"
            onClick={() => {
              tutup();
              pindah('hutang');
            }}
          >
            Buka tab Hutang
          </button>
        </div>
      )}
    </Sheet>
  );
}
