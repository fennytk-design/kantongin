import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { BarisEntri } from '../components/BarisEntri';
import { EntriSheet } from '../components/EntriSheet';
import { BatangTren, Donat, ringkasIrisan, warnaIrisan } from '../components/Grafik';
import { Kosong, JudulBagian, Segmen } from '../components/ui';
import { useKeuangan } from '../store/useKeuangan';
import type { Halaman } from '../types';
import { rp, rpRingkas, tgl } from '../utils/format';
import { bangunEntri, infoKategori, type Entri } from '../utils/ledger';
import { geser, rentang, ringkas, tren, type Periode } from '../utils/rekap';

const PILIHAN: { id: Periode; label: string }[] = [
  { id: 'hari', label: 'Hari' },
  { id: 'minggu', label: 'Minggu' },
  { id: 'bulan', label: 'Bulan' },
  { id: 'tahun', label: 'Tahun' },
];

const JUDUL_TREN: Record<Periode, string> = {
  hari: '7 hari terakhir',
  minggu: 'Per hari minggu ini',
  bulan: 'Per hari bulan ini',
  tahun: 'Per bulan tahun ini',
};

export function Rekap({ pindah }: { pindah: (h: Halaman) => void }) {
  const { data } = useKeuangan();
  const [periode, setPeriode] = useState<Periode>('bulan');
  const [acuan, setAcuan] = useState(() => new Date());
  const [dipilih, setDipilih] = useState<Entri | null>(null);

  const entri = useMemo(() => bangunEntri(data), [data]);
  const r = useMemo(() => rentang(periode, acuan), [periode, acuan]);
  const ringkasan = useMemo(() => ringkas(entri, r.mulai, r.akhir), [entri, r]);
  const titikTren = useMemo(() => tren(entri, periode, acuan), [entri, periode, acuan]);

  const irisan = useMemo(
    () =>
      ringkasIrisan(
        ringkasan.perKategori.map((x) => {
          const info = infoKategori(data, x.kategoriId);
          return { label: info.nama, nilai: x.total, emoji: info.emoji };
        }),
      ),
    [ringkasan, data],
  );

  // kelompokkan daftar transaksi per tanggal (untuk tampilan minggu/bulan/tahun)
  const perTanggal = useMemo(() => {
    const peta = new Map<string, Entri[]>();
    for (const e of ringkasan.daftar) {
      const arr = peta.get(e.tanggal) ?? [];
      arr.push(e);
      peta.set(e.tanggal, arr);
    }
    return [...peta.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [ringkasan.daftar]);

  const adaMasa = ringkasan.daftar.length > 0;
  const selisih = ringkasan.masuk - ringkasan.keluar;

  return (
    <section className="halaman">
      <header className="kepala-halaman">
        <h1>Rekap</h1>
      </header>

      <Segmen label="Periode rekap" nilai={periode} pilihan={PILIHAN} ubah={setPeriode} />

      <div className="navigasi-periode">
        <button className="ikon-tombol bulat" onClick={() => setAcuan((a) => geser(periode, a, -1))} aria-label="Periode sebelumnya">
          <ChevronLeft size={20} />
        </button>
        <div className="navigasi-periode-teks">
          <strong>{r.label}</strong>
          <button className="tautan" onClick={() => setAcuan(new Date())}>
            Kembali ke sekarang
          </button>
        </div>
        <button className="ikon-tombol bulat" onClick={() => setAcuan((a) => geser(periode, a, 1))} aria-label="Periode berikutnya">
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="dua-kartu">
        <div className="kartu mini">
          <small>Pengeluaran</small>
          <strong>{rp(ringkasan.keluar)}</strong>
        </div>
        <div className="kartu mini">
          <small>Pemasukan</small>
          <strong className="hijau">{rp(ringkasan.masuk)}</strong>
        </div>
      </div>
      {adaMasa && (
        <p className="selisih-teks">
          Selisih periode ini: <strong className={selisih >= 0 ? 'hijau' : 'merah'}>{selisih >= 0 ? '+' : ''}{rp(selisih)}</strong>
        </p>
      )}

      {ringkasan.keluar > 0 && (
        <>
          <div className="kartu">
            <h3 className="judul-kartu">Pengeluaran per kategori</h3>
            <Donat irisan={irisan} tengahAtas={rpRingkas(ringkasan.keluar)} tengahBawah="Total keluar" />
            <ul className="legenda">
              {irisan.map((x, i) => (
                <li key={x.label}>
                  <span className="titik" style={{ background: warnaIrisan(i, irisan.length) }} aria-hidden />
                  <span className="legenda-nama">
                    {x.emoji} {x.label}
                  </span>
                  <span className="legenda-nilai">{rp(x.nilai)}</span>
                  <span className="legenda-persen">{Math.round((x.nilai / ringkasan.keluar) * 100)}%</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="kartu">
            <h3 className="judul-kartu">{JUDUL_TREN[periode]}</h3>
            <BatangTren titik={titikTren} />
          </div>
        </>
      )}

      <JudulBagian>Daftar transaksi</JudulBagian>
      {!adaMasa ? (
        <div className="kartu">
          <Kosong
            emoji="🗒️"
            judul="Belum ada transaksi di periode ini"
            teks="Coba pindah periode, atau catat transaksi baru lewat tombol +."
            aksi={
              <button className="tombol tombol-gelap" onClick={() => pindah('catat')}>
                Catat sekarang
              </button>
            }
          />
        </div>
      ) : (
        perTanggal.map(([tanggal, daftar]) => {
          const totalHari = daftar.filter((e) => e.tipe === 'keluar').reduce((a, e) => a + e.nominal, 0);
          return (
            <div key={tanggal} className="kelompok-tanggal">
              <div className="kelompok-tanggal-kepala">
                <span>{tgl(tanggal, 'EEEE, d MMM')}</span>
                {totalHari > 0 && <span>−{rp(totalHari)}</span>}
              </div>
              <div className="kartu daftar">
                {daftar.map((e) => (
                  <BarisEntri key={e.id} data={data} entri={e} tampilTanggal={false} onKlik={setDipilih} />
                ))}
              </div>
            </div>
          );
        })
      )}

      <EntriSheet entri={dipilih} tutup={() => setDipilih(null)} pindah={pindah} />
    </section>
  );
}
