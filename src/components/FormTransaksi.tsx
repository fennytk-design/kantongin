import { useState } from 'react';
import { METODE_BAYAR } from '../constants';
import { useKeuangan } from '../store/useKeuangan';
import type { Pemasukan, Pengeluaran, Transfer } from '../types';
import { hariIni, rp } from '../utils/format';
import { Field, InputRupiah } from './ui';
import { PilihKantong, PilihKategori, PilihMetode } from './Pilihan';
import { AlertTriangle } from 'lucide-react';

interface Props<T> {
  awal?: T;
  onSelesai: (pesan: string) => void;
}

function kantongAwal(data: ReturnType<typeof useKeuangan>['data']): string {
  return (data.kantong.find((k) => !k.titipan) ?? data.kantong[0])?.id ?? '';
}

export function FormPengeluaran({ awal, onSelesai }: Props<Pengeluaran>) {
  const { data, tambah, ubah, hapus } = useKeuangan();
  const [nominal, setNominal] = useState(awal?.nominal ?? 0);
  const [tanggal, setTanggal] = useState(awal?.tanggal ?? hariIni());
  const [kategoriId, setKategoriId] = useState(awal?.kategoriId ?? data.kategori[0]?.id ?? '');
  const [catatan, setCatatan] = useState(awal?.catatan ?? '');
  const [metode, setMetode] = useState(awal?.metode ?? 'Tunai');
  const [kantongId, setKantongId] = useState(awal?.kantongId ?? kantongAwal(data));
  const [galat, setGalat] = useState('');
  const [tanyaTitipan, setTanyaTitipan] = useState(false);

  const kantong = data.kantong.find((k) => k.id === kantongId);

  function simpan(jadikanHutang: boolean) {
    if (nominal <= 0) return setGalat('Isi nominal pengeluaran dulu ya.');
    if (!kantong) return setGalat('Pilih kantong dulu. Kalau belum ada, buat di tab Dompet.');
    if (!kategoriId) return setGalat('Pilih kategori dulu.');
    const isi = { tanggal, nominal, kategoriId, catatan: catatan.trim(), metode, kantongId };

    if (awal) {
      ubah('pengeluaran', awal.id, isi);
      return onSelesai('Perubahan disimpan');
    }

    tambah('pengeluaran', isi);
    if (jadikanHutang && kantong.titipan) {
      tambah('hutang', {
        arah: 'saya',
        jenis: 'orang',
        nama: kantong.pemilik || kantong.nama,
        pokok: nominal,
        bunga: 0,
        tanggalMulai: tanggal,
        catatan: `Memakai uang titipan: ${catatan.trim() || 'pengeluaran'}`,
        kantongPulihId: kantong.id,
      });
      return onSelesai(`Dicatat, dan jadi hutang ke ${kantong.pemilik || kantong.nama}`);
    }
    onSelesai('Pengeluaran dicatat');
  }

  function kirim(e: React.FormEvent) {
    e.preventDefault();
    setGalat('');
    if (!awal && kantong?.titipan && !tanyaTitipan && nominal > 0) {
      setTanyaTitipan(true);
      return;
    }
    simpan(false);
  }

  return (
    <form className="form" onSubmit={kirim}>
      <Field label="Nominal">
        <InputRupiah nilai={nominal} ubah={setNominal} autoFocus={!awal} />
      </Field>
      <Field label="Kategori" grup>
        <PilihKategori data={data} nilai={kategoriId} ubah={setKategoriId} />
      </Field>
      <Field label="Catatan (opsional)">
        <input value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Misal: makan siang di kantin" maxLength={80} />
      </Field>
      <div className="dua-kolom">
        <Field label="Tanggal">
          <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} required />
        </Field>
        <Field label="Metode bayar">
          <PilihMetode nilai={metode} ubah={setMetode} daftar={METODE_BAYAR} />
        </Field>
      </div>
      <Field label="Uang diambil dari" bantuan="Pilih kantong yang dipakai. Saldonya otomatis berkurang.">
        <PilihKantong
          data={data}
          nilai={kantongId}
          ubah={(v) => {
            setKantongId(v);
            setTanyaTitipan(false);
          }}
        />
      </Field>

      {tanyaTitipan && kantong?.titipan && (
        <div className="peringatan" role="alert">
          <AlertTriangle size={20} aria-hidden />
          <div>
            <strong>Ini uang titipan {kantong.pemilik || ''}</strong>
            <p>
              Kamu mau pakai {rp(nominal)} dari kantong titipan. Mau dicatat sebagai hutang ke{' '}
              {kantong.pemilik || 'pemiliknya'} supaya tidak lupa dikembalikan?
            </p>
            <div className="baris-tombol">
              <button type="button" className="tombol tombol-gelap" onClick={() => simpan(true)}>
                Catat + jadikan hutang
              </button>
              <button type="button" className="tombol tombol-garis" onClick={() => simpan(false)}>
                Catat saja
              </button>
            </div>
            <p className="bantuan">Atau ganti pilihan kantong di atas.</p>
          </div>
        </div>
      )}

      {galat && (
        <p className="galat" role="alert">
          {galat}
        </p>
      )}
      {!tanyaTitipan && (
        <div className="baris-tombol">
          <button className="tombol tombol-utama" type="submit">
            {awal ? 'Simpan perubahan' : 'Simpan pengeluaran'}
          </button>
          {awal && (
            <button
              type="button"
              className="tombol tombol-bahaya"
              onClick={() => {
                if (confirm('Hapus pengeluaran ini? Saldo kantong akan kembali.')) {
                  hapus('pengeluaran', awal.id);
                  onSelesai('Pengeluaran dihapus');
                }
              }}
            >
              Hapus
            </button>
          )}
        </div>
      )}
    </form>
  );
}

export function FormPemasukan({ awal, onSelesai }: Props<Pemasukan>) {
  const { data, tambah, ubah, hapus } = useKeuangan();
  const [nominal, setNominal] = useState(awal?.nominal ?? 0);
  const [tanggal, setTanggal] = useState(awal?.tanggal ?? hariIni());
  const [catatan, setCatatan] = useState(awal?.catatan ?? '');
  const [kantongId, setKantongId] = useState(awal?.kantongId ?? kantongAwal(data));
  const [galat, setGalat] = useState('');

  function kirim(e: React.FormEvent) {
    e.preventDefault();
    if (nominal <= 0) return setGalat('Isi nominal pemasukan dulu ya.');
    if (!data.kantong.some((k) => k.id === kantongId)) return setGalat('Pilih kantong tujuan dulu.');
    const isi = { tanggal, nominal, catatan: catatan.trim(), kantongId };
    if (awal) {
      ubah('pemasukan', awal.id, isi);
      return onSelesai('Perubahan disimpan');
    }
    tambah('pemasukan', isi);
    onSelesai('Pemasukan dicatat');
  }

  return (
    <form className="form" onSubmit={kirim}>
      <Field label="Nominal">
        <InputRupiah nilai={nominal} ubah={setNominal} autoFocus={!awal} />
      </Field>
      <Field label="Dari mana? (opsional)">
        <input value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Misal: gaji, uang saku, hasil jualan" maxLength={80} />
      </Field>
      <Field label="Tanggal">
        <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} required />
      </Field>
      <Field label="Masuk ke kantong">
        <PilihKantong data={data} nilai={kantongId} ubah={setKantongId} />
      </Field>
      {galat && (
        <p className="galat" role="alert">
          {galat}
        </p>
      )}
      <div className="baris-tombol">
        <button className="tombol tombol-utama" type="submit">
          {awal ? 'Simpan perubahan' : 'Simpan pemasukan'}
        </button>
        {awal && (
          <button
            type="button"
            className="tombol tombol-bahaya"
            onClick={() => {
              if (confirm('Hapus pemasukan ini? Saldo kantong akan menyesuaikan.')) {
                hapus('pemasukan', awal.id);
                onSelesai('Pemasukan dihapus');
              }
            }}
          >
            Hapus
          </button>
        )}
      </div>
    </form>
  );
}

export function FormTransfer({ awal, onSelesai, dariAwal }: Props<Transfer> & { dariAwal?: string }) {
  const { data, tambah, ubah, hapus } = useKeuangan();
  const [nominal, setNominal] = useState(awal?.nominal ?? 0);
  const [tanggal, setTanggal] = useState(awal?.tanggal ?? hariIni());
  const [catatan, setCatatan] = useState(awal?.catatan ?? '');
  const [dariId, setDariId] = useState(awal?.dariId ?? dariAwal ?? kantongAwal(data));
  const [keId, setKeId] = useState(
    awal?.keId ?? data.kantong.find((k) => k.id !== (dariAwal ?? kantongAwal(data)))?.id ?? '',
  );
  const [galat, setGalat] = useState('');

  function kirim(e: React.FormEvent) {
    e.preventDefault();
    if (nominal <= 0) return setGalat('Isi nominal transfer dulu ya.');
    if (!dariId || !keId) return setGalat('Pilih kantong asal dan tujuan.');
    if (dariId === keId) return setGalat('Kantong asal dan tujuan tidak boleh sama.');
    const isi = { tanggal, nominal, dariId, keId, catatan: catatan.trim() };
    if (awal) {
      ubah('transfer', awal.id, isi);
      return onSelesai('Perubahan disimpan');
    }
    tambah('transfer', isi);
    onSelesai('Transfer dicatat');
  }

  return (
    <form className="form" onSubmit={kirim}>
      <Field label="Nominal">
        <InputRupiah nilai={nominal} ubah={setNominal} autoFocus={!awal} />
      </Field>
      <Field label="Dari kantong">
        <PilihKantong data={data} nilai={dariId} ubah={setDariId} label="Dari kantong" />
      </Field>
      <Field label="Ke kantong" bantuan="Bisa antar kantong dalam satu akun, atau antar akun (misal Jago ke BNI).">
        <PilihKantong data={data} nilai={keId} ubah={setKeId} label="Ke kantong" />
      </Field>
      <div className="dua-kolom">
        <Field label="Tanggal">
          <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} required />
        </Field>
        <Field label="Catatan (opsional)">
          <input value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Misal: tambah uang saku" maxLength={80} />
        </Field>
      </div>
      {galat && (
        <p className="galat" role="alert">
          {galat}
        </p>
      )}
      <div className="baris-tombol">
        <button className="tombol tombol-utama" type="submit">
          {awal ? 'Simpan perubahan' : 'Simpan transfer'}
        </button>
        {awal && (
          <button
            type="button"
            className="tombol tombol-bahaya"
            onClick={() => {
              if (confirm('Hapus transfer ini?')) {
                hapus('transfer', awal.id);
                onSelesai('Transfer dihapus');
              }
            }}
          >
            Hapus
          </button>
        )}
      </div>
    </form>
  );
}
