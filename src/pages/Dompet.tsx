import { ArrowLeftRight, Pencil, Plus, Scale } from 'lucide-react';
import { useMemo, useState } from 'react';
import { JENIS_AKUN } from '../constants';
import { FormTransfer } from '../components/FormTransaksi';
import { useToast } from '../components/Toast';
import { Field, IkonBulat, InputRupiah, JudulBagian, Lencana, Segmen, Sheet } from '../components/ui';
import { useKeuangan } from '../store/useKeuangan';
import type { Akun, JenisAkun, Kantong } from '../types';
import { hariIni, rp } from '../utils/format';
import { dijatahkanPerKantong, hitungSaldoAkun, hitungSaldoKantong, kantongDipakai, ringkasanSaldo } from '../utils/saldo';

export function Dompet() {
  const { data } = useKeuangan();
  const [formAkun, setFormAkun] = useState<{ awal?: Akun } | null>(null);
  const [formKantong, setFormKantong] = useState<{ awal?: Kantong; akunId?: string } | null>(null);
  const [cek, setCek] = useState<Akun | null>(null);
  const [transfer, setTransfer] = useState<string | null | undefined>(undefined);

  const saldoKantong = useMemo(() => hitungSaldoKantong(data), [data]);
  const saldoAkun = useMemo(() => hitungSaldoAkun(data, saldoKantong), [data, saldoKantong]);
  const ringkasan = useMemo(() => ringkasanSaldo(data, saldoKantong), [data, saldoKantong]);
  const jatah = useMemo(() => dijatahkanPerKantong(data), [data]);

  return (
    <section className="halaman">
      <header className="kepala-halaman">
        <h1>Dompet</h1>
        <button className="tombol tombol-kecil tombol-gelap" onClick={() => setTransfer(null)}>
          <ArrowLeftRight size={16} aria-hidden /> Transfer
        </button>
      </header>

      <div className="kartu-saldo">
        <div className="kartu-saldo-atas">
          <span>Total uang di semua akun</span>
        </div>
        <div className={'kartu-saldo-angka' + (ringkasan.total < 0 ? ' minus' : '')}>{rp(ringkasan.total)}</div>
        <div className="kartu-saldo-rinci">
          <div>
            <small>Uangku</small>
            <strong>{rp(ringkasan.uangku)}</strong>
          </div>
          <div>
            <small>Titipan orang lain</small>
            <strong>{rp(ringkasan.titipan)}</strong>
          </div>
        </div>
      </div>

      {data.akun.length === 0 && (
        <div className="kartu">
          <p className="kosong-kecil">Belum ada akun. Tambahkan akun pertamamu (bank, e-wallet, atau tunai).</p>
        </div>
      )}

      {data.akun.map((a) => {
        const daftar = data.kantong.filter((k) => k.akunId === a.id);
        const ikon = JENIS_AKUN.find((j) => j.id === a.jenis)?.emoji ?? '🏦';
        return (
          <div key={a.id} className="kartu akun">
            <div className="akun-kepala">
              <IkonBulat nada="gelap">{ikon}</IkonBulat>
              <span className="baris-teks">
                <strong>{a.nama}</strong>
                <small>{JENIS_AKUN.find((j) => j.id === a.jenis)?.label}</small>
              </span>
              <span className="akun-saldo">{rp(saldoAkun[a.id] ?? 0)}</span>
            </div>

            <ul className="kantong-daftar">
              {daftar.map((k) => {
                const saldo = saldoKantong[k.id] ?? 0;
                const jt = jatah[k.id] ?? 0;
                return (
                  <li key={k.id}>
                    <span className="baris-teks">
                      <strong>
                        {k.nama} {k.titipan && <Lencana nada="peringatan">Titipan {k.pemilik}</Lencana>}
                      </strong>
                      {jt > 0 && !k.titipan && <small>{rp(jt)} dijatahkan ke wishlist · bebas {rp(saldo - jt)}</small>}
                    </span>
                    <span className={'kantong-saldo' + (saldo < 0 ? ' merah' : '')}>{rp(saldo)}</span>
                    <button className="ikon-tombol" aria-label={`Ubah kantong ${k.nama}`} onClick={() => setFormKantong({ awal: k })}>
                      <Pencil size={16} />
                    </button>
                  </li>
                );
              })}
              {daftar.length === 0 && <li className="kosong-kecil">Belum ada kantong di akun ini.</li>}
            </ul>

            <div className="baris-tombol">
              <button className="tombol tombol-kecil tombol-garis" onClick={() => setFormKantong({ akunId: a.id })}>
                <Plus size={14} aria-hidden /> Kantong
              </button>
              <button className="tombol tombol-kecil tombol-garis" onClick={() => setCek(a)} disabled={daftar.length === 0}>
                <Scale size={14} aria-hidden /> Cek saldo
              </button>
              <button className="tombol tombol-kecil tombol-garis" onClick={() => setFormAkun({ awal: a })}>
                <Pencil size={14} aria-hidden /> Ubah akun
              </button>
            </div>
          </div>
        );
      })}

      <button className="tombol tombol-garis lebar" onClick={() => setFormAkun({})}>
        <Plus size={16} aria-hidden /> Tambah akun
      </button>

      <JudulBagian>Cara kerja</JudulBagian>
      <div className="kartu penjelasan">
        <p>
          <strong>Akun</strong> adalah tempat uang sebenarnya berada (Bank Jago, BNI, tunai). <strong>Kantong</strong> adalah
          peruntukan uangnya (uang saku, gaji, titipan). Satu akun boleh berisi beberapa kantong.
        </p>
        <p>
          Pakai <strong>Cek saldo</strong> untuk mencocokkan saldo di aplikasi ini dengan saldo di mobile banking.
        </p>
      </div>

      <FormAkunSheet keadaan={formAkun} tutup={() => setFormAkun(null)} />
      <FormKantongSheet keadaan={formKantong} tutup={() => setFormKantong(null)} />
      <CekSaldoSheet akun={cek} tutup={() => setCek(null)} />
      <Sheet buka={transfer !== undefined} tutup={() => setTransfer(undefined)} judul="Transfer antar kantong">
        {transfer !== undefined && <TransferIsi onSelesai={() => setTransfer(undefined)} />}
      </Sheet>
    </section>
  );
}

function TransferIsi({ onSelesai }: { onSelesai: () => void }) {
  const toast = useToast();
  return (
    <FormTransfer
      onSelesai={(p) => {
        toast(p);
        onSelesai();
      }}
    />
  );
}

/* ---------- Akun ---------- */
function FormAkunSheet({ keadaan, tutup }: { keadaan: { awal?: Akun } | null; tutup: () => void }) {
  return (
    <Sheet buka={!!keadaan} tutup={tutup} judul={keadaan?.awal ? 'Ubah akun' : 'Tambah akun'}>
      {keadaan && <IsiAkun key={keadaan.awal?.id ?? 'baru'} awal={keadaan.awal} tutup={tutup} />}
    </Sheet>
  );
}

function IsiAkun({ awal, tutup }: { awal?: Akun; tutup: () => void }) {
  const { data, tambah, ubah, hapus } = useKeuangan();
  const toast = useToast();
  const [nama, setNama] = useState(awal?.nama ?? '');
  const [jenis, setJenis] = useState<JenisAkun>(awal?.jenis ?? 'bank');
  const [galat, setGalat] = useState('');
  const punyaKantong = awal ? data.kantong.some((k) => k.akunId === awal.id) : false;

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!nama.trim()) return setGalat('Isi nama akun, misal “Bank Jago”.');
        if (awal) ubah('akun', awal.id, { nama: nama.trim(), jenis });
        else tambah('akun', { nama: nama.trim(), jenis });
        toast('Akun disimpan');
        tutup();
      }}
    >
      <Field label="Nama akun">
        <input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Misal: Bank Jago, BNI, DANA" maxLength={40} autoFocus />
      </Field>
      <Field label="Jenis" grup>
        <Segmen nilai={jenis} ubah={setJenis} pilihan={JENIS_AKUN.map((j) => ({ id: j.id, label: j.label }))} />
      </Field>
      {galat && (
        <p className="galat" role="alert">
          {galat}
        </p>
      )}
      <div className="baris-tombol">
        <button className="tombol tombol-utama" type="submit">
          Simpan
        </button>
        {awal && (
          <button
            type="button"
            className="tombol tombol-bahaya"
            onClick={() => {
              if (punyaKantong) return setGalat('Akun ini masih punya kantong. Hapus atau pindahkan kantongnya dulu.');
              if (confirm(`Hapus akun ${awal.nama}?`)) {
                hapus('akun', awal.id);
                toast('Akun dihapus');
                tutup();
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

/* ---------- Kantong ---------- */
function FormKantongSheet({ keadaan, tutup }: { keadaan: { awal?: Kantong; akunId?: string } | null; tutup: () => void }) {
  return (
    <Sheet buka={!!keadaan} tutup={tutup} judul={keadaan?.awal ? 'Ubah kantong' : 'Tambah kantong'}>
      {keadaan && <IsiKantong key={keadaan.awal?.id ?? 'baru'} awal={keadaan.awal} akunAwal={keadaan.akunId} tutup={tutup} />}
    </Sheet>
  );
}

function IsiKantong({ awal, akunAwal, tutup }: { awal?: Kantong; akunAwal?: string; tutup: () => void }) {
  const { data, tambah, ubah, hapus } = useKeuangan();
  const toast = useToast();
  const [nama, setNama] = useState(awal?.nama ?? '');
  const [akunId, setAkunId] = useState(awal?.akunId ?? akunAwal ?? data.akun[0]?.id ?? '');
  const [saldoAwal, setSaldoAwal] = useState(awal?.saldoAwal ?? 0);
  const [titipan, setTitipan] = useState(awal?.titipan ?? false);
  const [pemilik, setPemilik] = useState(awal?.pemilik ?? '');
  const [galat, setGalat] = useState('');

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!nama.trim()) return setGalat('Isi nama kantong, misal “Uang Saku”.');
        if (!akunId) return setGalat('Pilih akun tempat kantong ini disimpan.');
        if (titipan && !pemilik.trim()) return setGalat('Isi nama pemilik uang titipan, misal “Mama”.');
        const isi = { nama: nama.trim(), akunId, saldoAwal, titipan, pemilik: titipan ? pemilik.trim() : undefined };
        if (awal) ubah('kantong', awal.id, isi);
        else tambah('kantong', isi);
        toast('Kantong disimpan');
        tutup();
      }}
    >
      <Field label="Nama kantong">
        <input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Misal: Uang Saku, Gaji, Tabungan" maxLength={40} autoFocus />
      </Field>
      <Field label="Disimpan di akun">
        <select value={akunId} onChange={(e) => setAkunId(e.target.value)} aria-label="Akun">
          {data.akun.map((a) => (
            <option key={a.id} value={a.id}>
              {a.nama}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Saldo awal" bantuan="Isi sesuai uang yang ada sekarang. Setelah ini saldo berubah otomatis dari transaksi.">
        <InputRupiah nilai={saldoAwal} ubah={setSaldoAwal} label="Saldo awal" />
      </Field>
      <label className="centang">
        <input type="checkbox" checked={titipan} onChange={(e) => setTitipan(e.target.checked)} />
        <span>
          Ini uang titipan orang lain
          <small>Dipisah dari “Uangku” supaya tidak ikut terhitung sebagai uang yang boleh dipakai.</small>
        </span>
      </label>
      {titipan && (
        <Field label="Pemilik uang titipan">
          <input value={pemilik} onChange={(e) => setPemilik(e.target.value)} placeholder="Misal: Mama" maxLength={30} />
        </Field>
      )}
      {galat && (
        <p className="galat" role="alert">
          {galat}
        </p>
      )}
      <div className="baris-tombol">
        <button className="tombol tombol-utama" type="submit">
          Simpan
        </button>
        {awal && (
          <button
            type="button"
            className="tombol tombol-bahaya"
            onClick={() => {
              if (kantongDipakai(data, awal.id)) {
                return setGalat('Kantong ini sudah dipakai di transaksi, jadi tidak bisa dihapus. Kamu bisa mengubah namanya saja.');
              }
              if (confirm(`Hapus kantong ${awal.nama}?`)) {
                hapus('kantong', awal.id);
                toast('Kantong dihapus');
                tutup();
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

/* ---------- Cek cocokkan saldo ---------- */
function CekSaldoSheet({ akun, tutup }: { akun: Akun | null; tutup: () => void }) {
  return (
    <Sheet buka={!!akun} tutup={tutup} judul={akun ? `Cek saldo ${akun.nama}` : 'Cek saldo'}>
      {akun && <IsiCek key={akun.id} akun={akun} tutup={tutup} />}
    </Sheet>
  );
}

function IsiCek({ akun, tutup }: { akun: Akun; tutup: () => void }) {
  const { data, tambah } = useKeuangan();
  const toast = useToast();
  const saldoKantong = useMemo(() => hitungSaldoKantong(data), [data]);
  const daftar = data.kantong.filter((k) => k.akunId === akun.id);
  const saldoApp = daftar.reduce((a, k) => a + (saldoKantong[k.id] ?? 0), 0);
  const [asli, setAsli] = useState(0);
  const [diisi, setDiisi] = useState(false);
  const [kantongId, setKantongId] = useState((daftar.find((k) => !k.titipan) ?? daftar[0])?.id ?? '');
  const selisih = asli - saldoApp;

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!diisi || selisih === 0) return tutup();
        tambah('penyesuaian', { tanggal: hariIni(), kantongId, selisih, catatan: 'Penyesuaian saldo' });
        toast('Saldo disesuaikan');
        tutup();
      }}
    >
      <div className="dua-kartu">
        <div className="kartu mini">
          <small>Saldo di aplikasi ini</small>
          <strong>{rp(saldoApp)}</strong>
        </div>
        <div className="kartu mini">
          <small>Selisih</small>
          <strong className={!diisi ? '' : selisih === 0 ? 'hijau' : 'merah'}>{diisi ? (selisih > 0 ? '+' : '') + rp(selisih) : '—'}</strong>
        </div>
      </div>
      <Field label={`Saldo asli di ${akun.nama} sekarang`} bantuan="Lihat di mobile banking / e-wallet, lalu isi di sini.">
        <InputRupiah
          nilai={asli}
          ubah={(n) => {
            setAsli(n);
            setDiisi(true);
          }}
          label="Saldo asli"
          autoFocus
        />
      </Field>
      {diisi && selisih !== 0 && (
        <>
          <p className="bantuan">
            Selisih {rp(Math.abs(selisih))} biasanya karena ada transaksi yang lupa dicatat (atau biaya admin). Pilih kantong yang menanggung
            selisihnya, lalu sesuaikan.
          </p>
          <Field label="Sesuaikan di kantong">
            <select value={kantongId} onChange={(e) => setKantongId(e.target.value)} aria-label="Kantong untuk penyesuaian">
              {daftar.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nama}
                </option>
              ))}
            </select>
          </Field>
        </>
      )}
      {diisi && selisih === 0 && <p className="sukses">Saldonya sudah cocok. Mantap!</p>}
      <button className="tombol tombol-utama" type="submit" disabled={!diisi}>
        {diisi && selisih !== 0 ? 'Sesuaikan saldo' : 'Selesai'}
      </button>
    </form>
  );
}
