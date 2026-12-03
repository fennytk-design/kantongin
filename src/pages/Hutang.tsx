import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { JENIS_PEMBERI, METODE_BAYAR } from '../constants';
import { PilihKantong, PilihMetode } from '../components/Pilihan';
import { useToast } from '../components/Toast';
import { Field, IkonBulat, InputRupiah, JudulBagian, Kosong, Lencana, ProgressBar, Segmen, Sheet } from '../components/ui';
import { useKeuangan } from '../store/useKeuangan';
import type { ArahHutang, Hutang as TipeHutang, JenisPemberi } from '../types';
import { hariIni, rp, tgl } from '../utils/format';
import { infoHutang, labelTenggat, ringkasanHutang, type StatusHutang } from '../utils/hutang';

type Saring = 'semua' | ArahHutang;

const NADA: Record<StatusHutang, 'netral' | 'bahaya' | 'peringatan' | 'sukses'> = {
  lunas: 'sukses',
  telat: 'bahaya',
  mendekati: 'peringatan',
  berjalan: 'netral',
};

export function Hutang() {
  const { data } = useKeuangan();
  const hari = hariIni();
  const [saring, setSaring] = useState<Saring>('semua');
  const [form, setForm] = useState<{ awal?: TipeHutang } | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  const ringkasan = useMemo(() => ringkasanHutang(data, hari), [data, hari]);
  const daftar = useMemo(() => {
    const urut: Record<StatusHutang, number> = { telat: 0, mendekati: 1, berjalan: 2, lunas: 3 };
    return data.hutang
      .filter((h) => saring === 'semua' || h.arah === saring)
      .map((h) => ({ h, info: infoHutang(h, data.cicilan, hari) }))
      .sort((a, b) => urut[a.info.status] - urut[b.info.status] || (a.info.sisaHari ?? 9999) - (b.info.sisaHari ?? 9999));
  }, [data, saring, hari]);

  const detail = detailId ? data.hutang.find((h) => h.id === detailId) : undefined;

  return (
    <section className="halaman">
      <header className="kepala-halaman">
        <h1>Hutang</h1>
        <button className="tombol tombol-kecil tombol-gelap" onClick={() => setForm({})}>
          <Plus size={16} aria-hidden /> Tambah
        </button>
      </header>

      <div className="kartu-saldo">
        <div className="kartu-saldo-atas">
          <span>Total hutangku tersisa</span>
        </div>
        <div className="kartu-saldo-angka">{rp(ringkasan.totalSaya)}</div>
        <div className="kartu-saldo-rinci kecil">
          {JENIS_PEMBERI.map((j) => (
            <div key={j.id}>
              <small>
                {j.emoji} {j.singkat}
              </small>
              <strong>{rp(ringkasan.perJenis[j.id])}</strong>
            </div>
          ))}
        </div>
        {ringkasan.totalPiutang > 0 && (
          <p className="piutang-baris">
            Orang berhutang ke aku: <strong>{rp(ringkasan.totalPiutang)}</strong>
          </p>
        )}
      </div>

      <Segmen
        label="Saring hutang"
        nilai={saring}
        ubah={setSaring}
        pilihan={[
          { id: 'semua', label: 'Semua' },
          { id: 'saya', label: 'Hutangku' },
          { id: 'orang', label: 'Piutang' },
        ]}
      />

      {daftar.length === 0 ? (
        <div className="kartu">
          <Kosong
            emoji="🤝"
            judul="Belum ada catatan hutang"
            teks="Catat hutang atau piutang beserta tenggatnya, supaya tidak ada yang terlewat."
            aksi={
              <button className="tombol tombol-gelap" onClick={() => setForm({})}>
                Tambah hutang
              </button>
            }
          />
        </div>
      ) : (
        daftar.map(({ h, info }) => {
          const jenis = JENIS_PEMBERI.find((j) => j.id === h.jenis);
          const titipan = h.kantongPulihId ? data.kantong.find((k) => k.id === h.kantongPulihId) : undefined;
          return (
            <button key={h.id} className="kartu kartu-klik hutang-kartu" onClick={() => setDetailId(h.id)}>
              <div className="kartu-klik-isi">
                <IkonBulat>{jenis?.emoji ?? '📎'}</IkonBulat>
                <span className="baris-teks">
                  <strong>{h.nama}</strong>
                  <small>
                    {h.arah === 'saya' ? 'Aku berhutang' : 'Berhutang ke aku'} · {jenis?.singkat}
                    {titipan ? ' · uang titipan' : ''}
                  </small>
                </span>
                <Lencana nada={NADA[info.status]}>{labelTenggat(info)}</Lencana>
              </div>
              <ProgressBar persen={info.persen} label={`Terlunasi ${Math.round(info.persen)} persen`} />
              <div className="hutang-angka">
                <span>
                  {Math.round(info.persen)}% lunas · {rp(info.terbayar)} dari {rp(info.total)}
                </span>
                <strong>Sisa {rp(info.sisa)}</strong>
              </div>
              {h.jatuhTempo && <small className="bantuan">Jatuh tempo {tgl(h.jatuhTempo, 'd MMM yyyy')}</small>}
            </button>
          );
        })
      )}

      <FormHutangSheet keadaan={form} tutup={() => setForm(null)} />
      <DetailSheet
        hutang={detail}
        tutup={() => setDetailId(null)}
        ubah={() => {
          if (detail) setForm({ awal: detail });
          setDetailId(null);
        }}
      />
    </section>
  );
}

/* ---------- Form hutang ---------- */
function FormHutangSheet({ keadaan, tutup }: { keadaan: { awal?: TipeHutang } | null; tutup: () => void }) {
  return (
    <Sheet buka={!!keadaan} tutup={tutup} judul={keadaan?.awal ? 'Ubah hutang' : 'Tambah hutang'}>
      {keadaan && <IsiForm key={keadaan.awal?.id ?? 'baru'} awal={keadaan.awal} tutup={tutup} />}
    </Sheet>
  );
}

function IsiForm({ awal, tutup }: { awal?: TipeHutang; tutup: () => void }) {
  const { data, tambah, ubah } = useKeuangan();
  const toast = useToast();
  const [arah, setArah] = useState<ArahHutang>(awal?.arah ?? 'saya');
  const [jenis, setJenis] = useState<JenisPemberi>(awal?.jenis ?? 'orang');
  const [nama, setNama] = useState(awal?.nama ?? '');
  const [pokok, setPokok] = useState(awal?.pokok ?? 0);
  const [bunga, setBunga] = useState(awal?.bunga ?? 0);
  const [mulai, setMulai] = useState(awal?.tanggalMulai ?? hariIni());
  const [tempo, setTempo] = useState(awal?.jatuhTempo ?? '');
  const [catatan, setCatatan] = useState(awal?.catatan ?? '');
  const [kantongCair, setKantongCair] = useState(awal?.kantongCairId ?? '');
  const [galat, setGalat] = useState('');

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!nama.trim()) return setGalat(arah === 'saya' ? 'Isi nama pemberi pinjaman.' : 'Isi nama orang yang berhutang.');
        if (pokok <= 0) return setGalat('Isi jumlah hutangnya.');
        if (tempo && tempo < mulai) return setGalat('Jatuh tempo tidak boleh sebelum tanggal mulai.');
        const isi = {
          arah,
          jenis: arah === 'orang' ? ('orang' as JenisPemberi) : jenis,
          nama: nama.trim(),
          pokok,
          bunga,
          tanggalMulai: mulai,
          jatuhTempo: tempo || undefined,
          catatan: catatan.trim(),
          kantongCairId: kantongCair || undefined,
        };
        if (awal) ubah('hutang', awal.id, isi);
        else tambah('hutang', isi);
        toast('Hutang disimpan');
        tutup();
      }}
    >
      <Field label="Jenis catatan" grup>
        <Segmen
          nilai={arah}
          ubah={setArah}
          pilihan={[
            { id: 'saya', label: 'Aku berhutang' },
            { id: 'orang', label: 'Orang berhutang ke aku' },
          ]}
        />
      </Field>
      {arah === 'saya' && (
        <Field label="Berhutang ke siapa?" grup>
          <div className="chip-grid" role="radiogroup" aria-label="Jenis pemberi pinjaman">
            {JENIS_PEMBERI.map((j) => (
              <button
                key={j.id}
                type="button"
                role="radio"
                aria-checked={jenis === j.id}
                className={'chip' + (jenis === j.id ? ' aktif' : '')}
                onClick={() => setJenis(j.id)}
              >
                {j.emoji} {j.label}
              </button>
            ))}
          </div>
        </Field>
      )}
      <Field label={arah === 'saya' ? 'Nama pemberi pinjaman' : 'Nama yang berhutang'}>
        <input
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          placeholder={arah === 'saya' ? 'Misal: Kak Dinda, BRI, Shopee PayLater' : 'Misal: Rani'}
          maxLength={50}
          autoFocus
        />
      </Field>
      <Field label="Jumlah hutang (pokok)">
        <InputRupiah nilai={pokok} ubah={setPokok} label="Jumlah hutang" />
      </Field>
      {arah === 'saya' && jenis !== 'orang' && (
        <Field label="Bunga / biaya tambahan (opsional)" bantuan="Total bunga atau biaya admin yang harus dibayar selain pokok.">
          <InputRupiah nilai={bunga} ubah={setBunga} label="Bunga" />
        </Field>
      )}
      <div className="dua-kolom">
        <Field label="Tanggal mulai">
          <input type="date" value={mulai} onChange={(e) => setMulai(e.target.value)} required />
        </Field>
        <Field label="Jatuh tempo (opsional)">
          <input type="date" value={tempo} onChange={(e) => setTempo(e.target.value)} />
        </Field>
      </div>
      <Field label="Catatan (opsional)">
        <input value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Misal: pinjam untuk beli bahan" maxLength={100} />
      </Field>
      <Field
        label={arah === 'saya' ? 'Uang pinjaman masuk ke kantong' : 'Uang dipinjamkan dari kantong'}
        bantuan="Pilih kalau uangnya baru saja dipinjam / dipinjamkan, supaya saldo ikut berubah. Kosongkan untuk hutang lama."
      >
        <PilihKantong data={data} nilai={kantongCair} ubah={setKantongCair} tanpa="Tidak dicatat di saldo" label="Kantong pencairan" />
      </Field>
      {galat && (
        <p className="galat" role="alert">
          {galat}
        </p>
      )}
      <button className="tombol tombol-utama" type="submit">
        Simpan
      </button>
    </form>
  );
}

/* ---------- Detail + cicilan ---------- */
function DetailSheet({ hutang, tutup, ubah }: { hutang?: TipeHutang; tutup: () => void; ubah: () => void }) {
  return (
    <Sheet buka={!!hutang} tutup={tutup} judul={hutang ? hutang.nama : 'Detail hutang'}>
      {hutang && <IsiDetail key={hutang.id} hutang={hutang} tutup={tutup} ubah={ubah} />}
    </Sheet>
  );
}

function IsiDetail({ hutang, tutup, ubah }: { hutang: TipeHutang; tutup: () => void; ubah: () => void }) {
  const { data, tambah, hapus } = useKeuangan();
  const toast = useToast();
  const info = infoHutang(hutang, data.cicilan);
  const riwayat = data.cicilan.filter((c) => c.hutangId === hutang.id).sort((a, b) => (a.tanggal < b.tanggal ? 1 : -1));
  const jenis = JENIS_PEMBERI.find((j) => j.id === hutang.jenis);

  const [bayar, setBayar] = useState(false);
  const [nominal, setNominal] = useState(info.sisa);
  const [tanggal, setTanggal] = useState(hariIni());
  const [metode, setMetode] = useState('Transfer Bank');
  const [kantongId, setKantongId] = useState((data.kantong.find((k) => !k.titipan) ?? data.kantong[0])?.id ?? '');
  const [galat, setGalat] = useState('');
  const saya = hutang.arah === 'saya';

  return (
    <div className="form">
      <div className="detail-hutang">
        <Lencana nada={NADA[info.status]}>{labelTenggat(info)}</Lencana>
        <ProgressBar persen={info.persen} label="Progres pelunasan" />
        <div className="hutang-angka">
          <span>{Math.round(info.persen)}% lunas</span>
          <strong>Sisa {rp(info.sisa)}</strong>
        </div>
        <dl className="rincian">
          <div>
            <dt>Jenis</dt>
            <dd>
              {saya ? 'Aku berhutang ke' : 'Berhutang ke aku:'} {jenis?.singkat.toLowerCase()}
            </dd>
          </div>
          <div>
            <dt>Pokok</dt>
            <dd>{rp(hutang.pokok)}</dd>
          </div>
          {hutang.bunga > 0 && (
            <div>
              <dt>Bunga / biaya</dt>
              <dd>{rp(hutang.bunga)}</dd>
            </div>
          )}
          <div>
            <dt>Terbayar</dt>
            <dd>{rp(info.terbayar)}</dd>
          </div>
          <div>
            <dt>Mulai</dt>
            <dd>{tgl(hutang.tanggalMulai)}</dd>
          </div>
          {hutang.jatuhTempo && (
            <div>
              <dt>Jatuh tempo</dt>
              <dd>{tgl(hutang.jatuhTempo)}</dd>
            </div>
          )}
        </dl>
        {hutang.catatan && <p className="bantuan">{hutang.catatan}</p>}
      </div>

      {info.sisa > 0 && !bayar && (
        <button className="tombol tombol-utama" onClick={() => setBayar(true)}>
          {saya ? 'Bayar cicilan' : 'Catat pembayaran diterima'}
        </button>
      )}

      {bayar && (
        <form
          className="form kotak"
          onSubmit={(e) => {
            e.preventDefault();
            if (nominal <= 0) return setGalat('Isi nominal pembayaran.');
            if (nominal > info.sisa) return setGalat(`Melebihi sisa hutang (${rp(info.sisa)}).`);
            tambah('cicilan', { hutangId: hutang.id, tanggal, nominal, metode, kantongId });
            toast(info.sisa - nominal <= 0 ? 'Lunas! 🎉' : 'Pembayaran dicatat');
            setBayar(false);
          }}
        >
          <Field label="Nominal">
            <InputRupiah nilai={nominal} ubah={setNominal} autoFocus />
          </Field>
          <div className="dua-kolom">
            <Field label="Tanggal">
              <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} required />
            </Field>
            <Field label="Lewat apa?">
              <PilihMetode nilai={metode} ubah={setMetode} daftar={METODE_BAYAR} />
            </Field>
          </div>
          <Field label={saya ? 'Dibayar dari kantong' : 'Uang diterima di kantong'}>
            <PilihKantong data={data} nilai={kantongId} ubah={setKantongId} />
          </Field>
          {hutang.kantongPulihId && (
            <p className="bantuan">Pembayaran ini juga mengembalikan saldo kantong titipan yang tadi terpakai.</p>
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
            <button type="button" className="tombol tombol-garis" onClick={() => setBayar(false)}>
              Batal
            </button>
          </div>
        </form>
      )}

      <JudulBagian>Riwayat pembayaran</JudulBagian>
      {riwayat.length === 0 ? (
        <p className="kosong-kecil">Belum ada pembayaran.</p>
      ) : (
        <ul className="riwayat">
          {riwayat.map((c) => (
            <li key={c.id}>
              <span className="baris-teks">
                <strong>{rp(c.nominal)}</strong>
                <small>
                  {tgl(c.tanggal)} · {c.metode} · {data.kantong.find((k) => k.id === c.kantongId)?.nama}
                </small>
              </span>
              <button
                className="ikon-tombol"
                aria-label="Hapus pembayaran ini"
                onClick={() => {
                  if (confirm('Hapus pembayaran ini? Saldo dan persen lunas akan menyesuaikan.')) hapus('cicilan', c.id);
                }}
              >
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="baris-tombol">
        <button className="tombol tombol-garis" onClick={ubah}>
          Ubah data
        </button>
        <button
          className="tombol tombol-bahaya"
          onClick={() => {
            if (confirm(`Hapus catatan hutang ${hutang.nama} beserta riwayat pembayarannya?`)) {
              hapus('hutang', hutang.id);
              toast('Hutang dihapus');
              tutup();
            }
          }}
        >
          Hapus hutang
        </button>
      </div>
    </div>
  );
}
