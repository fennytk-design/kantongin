import { AlertTriangle, ArrowLeftRight, CalendarClock, Eye, EyeOff, Gift, HandCoins, Plus, Settings, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { subMonths } from 'date-fns';
import { BarisEntri } from '../components/BarisEntri';
import { EntriSheet } from '../components/EntriSheet';
import { IkonBulat, JudulBagian, ProgressBar } from '../components/ui';
import { useKeuangan } from '../store/useKeuangan';
import type { Halaman } from '../types';
import { hariIni, persen, rp } from '../utils/format';
import { ringkasanHutang, infoHutang } from '../utils/hutang';
import { ringkasanMendatang } from '../utils/kalender';
import { bangunEntri, infoKategori, type Entri } from '../utils/ledger';
import { rentang, ringkas, selisihPersen } from '../utils/rekap';
import { hitungSaldoKantong, ringkasanSaldo, terkumpulWishlist } from '../utils/saldo';
import type { ModeCatat } from './Catat';

export function Beranda({ pindah, bukaCatat }: { pindah: (h: Halaman) => void; bukaCatat: (m: ModeCatat) => void }) {
  const { data, barukah } = useKeuangan();
  const [sembunyi, setSembunyi] = useState(false);
  const [dipilih, setDipilih] = useState<Entri | null>(null);

  const hari = hariIni();
  const saldoKantong = useMemo(() => hitungSaldoKantong(data), [data]);
  const saldo = useMemo(() => ringkasanSaldo(data, saldoKantong), [data, saldoKantong]);
  const entri = useMemo(() => bangunEntri(data), [data]);

  const bulanIni = useMemo(() => {
    const r = rentang('bulan', new Date());
    return ringkas(entri, r.mulai, r.akhir);
  }, [entri]);
  const bulanLalu = useMemo(() => {
    const r = rentang('bulan', subMonths(new Date(), 1));
    return ringkas(entri, r.mulai, r.akhir);
  }, [entri]);
  const hariIniRingkas = useMemo(() => ringkas(entri, hari, hari), [entri, hari]);
  const delta = selisihPersen(bulanIni.keluar, bulanLalu.keluar);

  const mendatang = useMemo(() => ringkasanMendatang(data, hari), [data, hari]);
  const hutangMasalah = useMemo(
    () =>
      data.hutang
        .map((h) => ({ h, info: infoHutang(h, data.cicilan, hari) }))
        .filter((x) => x.h.arah === 'saya' && (x.info.status === 'telat' || x.info.status === 'mendekati'))
        .sort((a, b) => (a.info.sisaHari ?? 0) - (b.info.sisaHari ?? 0)),
    [data, hari],
  );
  const rh = useMemo(() => ringkasanHutang(data, hari), [data, hari]);

  const wishAktif = useMemo(
    () =>
      data.wishlist
        .filter((w) => !w.arsip)
        .map((w) => ({ w, terkumpul: terkumpulWishlist(data, w.id) }))
        .sort((a, b) => persen(b.terkumpul, b.w.target) - persen(a.terkumpul, a.w.target))
        .slice(0, 2),
    [data],
  );

  const insight = useMemo(() => {
    if (bulanIni.keluar <= 0 || bulanIni.perKategori.length === 0) return null;
    const teratas = bulanIni.perKategori[0];
    const info = infoKategori(data, teratas.kategoriId);
    const bagian = Math.round((teratas.total / bulanIni.keluar) * 100);
    if (delta !== null && delta <= 0) {
      return { emoji: '🌱', judul: `Pengeluaran bulan ini ${Math.abs(Math.round(delta))}% lebih rendah dari bulan lalu`, teks: `Terbesar: ${info.nama} (${bagian}%).` };
    }
    return { emoji: '💡', judul: `Terbesar bulan ini: ${info.nama} (${bagian}%)`, teks: `${rp(teratas.total)} dari total ${rp(bulanIni.keluar)}.` };
  }, [bulanIni, delta, data]);

  const nilai = (n: number) => (sembunyi ? 'Rp•••••' : rp(n));
  const sapaan = data.pengaturan.nama ? `Halo, ${data.pengaturan.nama}` : 'Halo';
  const belumAdaSaldo = data.kantong.every((k) => k.saldoAwal === 0) && entri.length === 0;

  return (
    <section className="halaman">
      <header className="kepala-beranda">
        <div>
          <h1>{sapaan} 👋</h1>
          <p>Yuk catat keuanganmu hari ini</p>
        </div>
        <button className="ikon-tombol bulat" onClick={() => pindah('pengaturan')} aria-label="Pengaturan">
          <Settings size={20} />
        </button>
      </header>

      <div className="kartu-saldo">
        <div className="kartu-saldo-atas">
          <span>Uangku</span>
          <button className="ikon-tombol gelap" onClick={() => setSembunyi((s) => !s)} aria-label={sembunyi ? 'Tampilkan saldo' : 'Sembunyikan saldo'}>
            {sembunyi ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        <div className={'kartu-saldo-angka' + (saldo.uangku < 0 ? ' minus' : '')}>{nilai(saldo.uangku)}</div>
        <div className="kartu-saldo-bawah">
          {delta !== null ? (
            <span className={'delta ' + (delta <= 0 ? 'baik' : 'buruk')}>
              {delta > 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(1).replace('.', ',')}% pengeluaran vs bulan lalu
            </span>
          ) : (
            <span className="delta">Belum ada pembanding bulan lalu</span>
          )}
        </div>
        {(saldo.titipan !== 0 || saldo.dijatahkan > 0) && (
          <div className="kartu-saldo-rinci">
            {saldo.titipan !== 0 && (
              <div>
                <small>Titipan orang lain</small>
                <strong>{nilai(saldo.titipan)}</strong>
              </div>
            )}
            {saldo.dijatahkan > 0 && (
              <div>
                <small>Dijatahkan ke wishlist</small>
                <strong>{nilai(saldo.dijatahkan)}</strong>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="aksi-cepat">
        <button onClick={() => bukaCatat('keluar')}>
          <IkonBulat nada="lime">
            <Plus size={20} />
          </IkonBulat>
          Catat
        </button>
        <button onClick={() => bukaCatat('transfer')}>
          <IkonBulat>
            <ArrowLeftRight size={20} />
          </IkonBulat>
          Transfer
        </button>
        <button onClick={() => pindah('hutang')}>
          <IkonBulat>
            <HandCoins size={20} />
          </IkonBulat>
          Hutang
        </button>
        <button onClick={() => pindah('wishlist')}>
          <IkonBulat>
            <Gift size={20} />
          </IkonBulat>
          Wishlist
        </button>
      </div>

      {belumAdaSaldo && (
        <div className="kartu kartu-mulai">
          <strong>Mulai dari Dompet</strong>
          <p>Isi saldo awal tiap kantong (Uang Saku, Uang Jajan, dll.) supaya saldo di aplikasi sama dengan saldo aslimu. Setelah itu tinggal catat.</p>
          <button className="tombol tombol-gelap" onClick={() => pindah('dompet')}>
            Buka Dompet
          </button>
          {barukah && <p className="bantuan">Mau lihat dulu cara kerjanya? Di Pengaturan ada tombol “Muat data contoh”.</p>}
        </div>
      )}

      {hutangMasalah.length > 0 && (
        <button className="banner banner-bahaya" onClick={() => pindah('hutang')}>
          <AlertTriangle size={20} aria-hidden />
          <span>
            <strong>
              {hutangMasalah[0].info.status === 'telat'
                ? `${hutangMasalah[0].h.nama} sudah lewat tenggat`
                : `${hutangMasalah[0].h.nama} jatuh tempo ${hutangMasalah[0].info.sisaHari === 0 ? 'hari ini' : `${hutangMasalah[0].info.sisaHari} hari lagi`}`}
            </strong>
            <small>
              Sisa {rp(hutangMasalah[0].info.sisa)}
              {hutangMasalah.length > 1 ? ` · ${hutangMasalah.length - 1} hutang lain perlu perhatian` : ''}
            </small>
          </span>
        </button>
      )}

      <div className="dua-kartu">
        <div className="kartu mini">
          <small>Hari ini keluar</small>
          <strong>{nilai(hariIniRingkas.keluar)}</strong>
        </div>
        <div className="kartu mini">
          <small>Bulan ini keluar</small>
          <strong>{nilai(bulanIni.keluar)}</strong>
        </div>
      </div>

      {mendatang.jumlah7Hari > 0 && (
        <button className="kartu kartu-klik" onClick={() => pindah('kalender')}>
          <div className="kartu-klik-isi">
            <IkonBulat nada="gelap">
              <CalendarClock size={18} />
            </IkonBulat>
            <span className="baris-teks">
              <strong>Harus dibayar 7 hari ke depan</strong>
              <small>
                {mendatang.daftar7Hari.length} pembayaran · saldo setelahnya {nilai(mendatang.saldoSetelah7Hari)}
              </small>
            </span>
            <span className="baris-nominal">{nilai(mendatang.jumlah7Hari)}</span>
          </div>
        </button>
      )}

      {insight && (
        <div className="insight">
          <IkonBulat nada="lime">
            <span>{insight.emoji}</span>
          </IkonBulat>
          <div>
            <strong>{insight.judul}</strong>
            <p>{insight.teks}</p>
          </div>
        </div>
      )}

      {wishAktif.length > 0 && (
        <>
          <JudulBagian
            aksi={
              <button className="tautan" onClick={() => pindah('wishlist')}>
                Lihat semua
              </button>
            }
          >
            Wishlist
          </JudulBagian>
          <div className="kartu">
            {wishAktif.map(({ w, terkumpul }) => (
              <div key={w.id} className="wish-mini">
                <div className="wish-mini-atas">
                  <strong>{w.nama}</strong>
                  <span>
                    {rp(terkumpul)} / {rp(w.target)}
                  </span>
                </div>
                <ProgressBar persen={persen(terkumpul, w.target)} label={`Progres ${w.nama}`} />
              </div>
            ))}
          </div>
        </>
      )}

      {rh.jumlahAktif > 0 && (
        <div className="kartu ringkas-hutang">
          <div>
            <small>Hutangku tersisa</small>
            <strong>{nilai(rh.totalSaya)}</strong>
          </div>
          {rh.totalPiutang > 0 && (
            <div>
              <small>Piutang (orang berhutang)</small>
              <strong>{nilai(rh.totalPiutang)}</strong>
            </div>
          )}
        </div>
      )}

      <JudulBagian
        aksi={
          <button className="tautan" onClick={() => pindah('rekap')}>
            Lihat semua
          </button>
        }
      >
        Transaksi terbaru
      </JudulBagian>
      <div className="kartu daftar">
        {entri.length === 0 ? (
          <p className="kosong-kecil">
            <Sparkles size={16} aria-hidden /> Belum ada transaksi. Tekan tombol + untuk mencatat yang pertama.
          </p>
        ) : (
          entri.slice(0, 5).map((e) => <BarisEntri key={e.id} data={data} entri={e} onKlik={setDipilih} />)
        )}
      </div>

      <EntriSheet entri={dipilih} tutup={() => setDipilih(null)} pindah={pindah} />
    </section>
  );
}
