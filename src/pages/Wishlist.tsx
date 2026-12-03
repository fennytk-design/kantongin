import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PRIORITAS } from '../constants';
import { PilihKantong } from '../components/Pilihan';
import { useToast } from '../components/Toast';
import { Field, IkonBulat, InputRupiah, JudulBagian, Kosong, Lencana, ProgressBar, Segmen, Sheet } from '../components/ui';
import { useKeuangan } from '../store/useKeuangan';
import type { Prioritas, Wishlist as TipeWishlist } from '../types';
import { hariIni, persen, rp, tgl } from '../utils/format';
import { terkumpulWishlist } from '../utils/saldo';

const URUT_PRIORITAS: Record<Prioritas, number> = { tinggi: 0, sedang: 1, rendah: 2 };
const NADA_PRIORITAS = { tinggi: 'bahaya', sedang: 'peringatan', rendah: 'netral' } as const;

export function Wishlist() {
  const { data, hapus } = useKeuangan();
  const [form, setForm] = useState<{ awal?: TipeWishlist } | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  const aktif = useMemo(
    () =>
      data.wishlist
        .filter((w) => !w.arsip)
        .map((w) => ({ w, terkumpul: terkumpulWishlist(data, w.id) }))
        .sort((a, b) => URUT_PRIORITAS[a.w.prioritas] - URUT_PRIORITAS[b.w.prioritas] || persen(b.terkumpul, b.w.target) - persen(a.terkumpul, a.w.target)),
    [data],
  );
  const arsip = data.wishlist.filter((w) => w.arsip);
  const totalTarget = aktif.reduce((a, x) => a + x.w.target, 0);
  const totalTerkumpul = aktif.reduce((a, x) => a + Math.min(x.terkumpul, x.w.target), 0);
  const detail = detailId ? data.wishlist.find((w) => w.id === detailId) : undefined;

  return (
    <section className="halaman">
      <header className="kepala-halaman">
        <h1>Wishlist</h1>
        <button className="tombol tombol-kecil tombol-gelap" onClick={() => setForm({})}>
          <Plus size={16} aria-hidden /> Tambah
        </button>
      </header>

      {aktif.length > 0 && (
        <div className="kartu-saldo">
          <div className="kartu-saldo-atas">
            <span>Terkumpul dari target</span>
          </div>
          <div className="kartu-saldo-angka">{rp(totalTerkumpul)}</div>
          <p className="piutang-baris">
            dari target {rp(totalTarget)} · {Math.round(persen(totalTerkumpul, totalTarget))}%
          </p>
          <p className="catatan-gelap">Ini hanya catatan jatah. Uangnya tetap ada di kantong, tidak dipindahkan.</p>
        </div>
      )}

      {aktif.length === 0 ? (
        <div className="kartu">
          <Kosong
            emoji="🎁"
            judul="Belum ada wishlist"
            teks="Tulis barang atau hal yang kamu inginkan beserta budgetnya, lalu catat berapa yang sudah kamu sisihkan."
            aksi={
              <button className="tombol tombol-gelap" onClick={() => setForm({})}>
                Tambah wishlist
              </button>
            }
          />
        </div>
      ) : (
        aktif.map(({ w, terkumpul }) => {
          const p = persen(terkumpul, w.target);
          return (
            <button key={w.id} className="kartu kartu-klik" onClick={() => setDetailId(w.id)}>
              <div className="kartu-klik-isi">
                <IkonBulat nada={p >= 100 ? 'lime' : 'terang'}>{p >= 100 ? '✅' : '🎁'}</IkonBulat>
                <span className="baris-teks">
                  <strong>{w.nama}</strong>
                  <small>
                    Target {rp(w.target)}
                    {w.tenggat ? ` · sampai ${tgl(w.tenggat, 'd MMM yyyy')}` : ''}
                  </small>
                </span>
                <Lencana nada={NADA_PRIORITAS[w.prioritas]}>{PRIORITAS.find((x) => x.id === w.prioritas)?.label}</Lencana>
              </div>
              <ProgressBar persen={p} label={`Progres ${w.nama}`} />
              <div className="hutang-angka">
                <span>
                  {rp(terkumpul)} terkumpul · {Math.round(p)}%
                </span>
                <strong>{p >= 100 ? 'Siap dibeli!' : `Kurang ${rp(w.target - terkumpul)}`}</strong>
              </div>
            </button>
          );
        })
      )}

      {arsip.length > 0 && (
        <>
          <JudulBagian>Sudah terbeli</JudulBagian>
          <div className="kartu daftar">
            {arsip.map((w) => (
              <div key={w.id} className="baris">
                <IkonBulat>🛒</IkonBulat>
                <span className="baris-teks">
                  <strong>{w.nama}</strong>
                  <small>{w.dibeliPada ? `Dibeli ${tgl(w.dibeliPada)}` : 'Sudah dibeli'}</small>
                </span>
                <button
                  className="ikon-tombol"
                  aria-label={`Hapus ${w.nama} dari arsip`}
                  onClick={() => {
                    if (confirm('Hapus dari arsip wishlist?')) hapus('wishlist', w.id);
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      <FormWishSheet keadaan={form} tutup={() => setForm(null)} />
      <DetailWish
        wish={detail}
        tutup={() => setDetailId(null)}
        ubah={() => {
          if (detail) setForm({ awal: detail });
          setDetailId(null);
        }}
      />
    </section>
  );

}

/* ---------- Form wishlist ---------- */
function FormWishSheet({ keadaan, tutup }: { keadaan: { awal?: TipeWishlist } | null; tutup: () => void }) {
  return (
    <Sheet buka={!!keadaan} tutup={tutup} judul={keadaan?.awal ? 'Ubah wishlist' : 'Tambah wishlist'}>
      {keadaan && <IsiFormWish key={keadaan.awal?.id ?? 'baru'} awal={keadaan.awal} tutup={tutup} />}
    </Sheet>
  );
}

function IsiFormWish({ awal, tutup }: { awal?: TipeWishlist; tutup: () => void }) {
  const { tambah, ubah } = useKeuangan();
  const toast = useToast();
  const [nama, setNama] = useState(awal?.nama ?? '');
  const [target, setTarget] = useState(awal?.target ?? 0);
  const [prioritas, setPrioritas] = useState<Prioritas>(awal?.prioritas ?? 'sedang');
  const [tenggat, setTenggat] = useState(awal?.tenggat ?? '');
  const [catatan, setCatatan] = useState(awal?.catatan ?? '');
  const [galat, setGalat] = useState('');

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!nama.trim()) return setGalat('Tulis barang atau hal yang kamu inginkan.');
        if (target <= 0) return setGalat('Isi budget targetnya.');
        const isi = { nama: nama.trim(), target, prioritas, tenggat: tenggat || undefined, catatan: catatan.trim() };
        if (awal) ubah('wishlist', awal.id, isi);
        else tambah('wishlist', { ...isi, arsip: false });
        toast('Wishlist disimpan');
        tutup();
      }}
    >
      <Field label="Barang / hal yang diinginkan">
        <input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Misal: pen tablet, tiket konser" maxLength={60} autoFocus />
      </Field>
      <Field label="Budget target">
        <InputRupiah nilai={target} ubah={setTarget} label="Budget target" />
      </Field>
      <Field label="Seberapa penting?" grup>
        <Segmen nilai={prioritas} ubah={setPrioritas} pilihan={PRIORITAS} />
      </Field>
      <Field label="Ingin tercapai sebelum (opsional)">
        <input type="date" value={tenggat} onChange={(e) => setTenggat(e.target.value)} />
      </Field>
      <Field label="Catatan / link (opsional)">
        <input value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Misal: link toko, warna, tipe" maxLength={160} />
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

/* ---------- Detail: setoran & beli ---------- */
function DetailWish({ wish, tutup, ubah }: { wish?: TipeWishlist; tutup: () => void; ubah: () => void }) {
  return (
    <Sheet buka={!!wish} tutup={tutup} judul={wish ? wish.nama : 'Wishlist'}>
      {wish && <IsiDetailWish key={wish.id} wish={wish} tutup={tutup} ubah={ubah} />}
    </Sheet>
  );
}

function IsiDetailWish({ wish, tutup, ubah }: { wish: TipeWishlist; tutup: () => void; ubah: () => void }) {
  const { data, tambah, ubah: ubahItem, hapus } = useKeuangan();
  const toast = useToast();
  const terkumpul = terkumpulWishlist(data, wish.id);
  const p = persen(terkumpul, wish.target);
  const riwayat = data.setoran.filter((s) => s.wishlistId === wish.id).sort((a, b) => (a.tanggal < b.tanggal ? 1 : -1));

  const kantongBiasa = (data.kantong.find((k) => !k.titipan) ?? data.kantong[0])?.id ?? '';
  const [mode, setMode] = useState<'tidak' | 'setor' | 'beli'>('tidak');
  const [nominal, setNominal] = useState(0);
  const [tanggal, setTanggal] = useState(hariIni());
  const [kantongId, setKantongId] = useState(kantongBiasa);
  const [harga, setHarga] = useState(wish.target);
  const [galat, setGalat] = useState('');

  return (
    <div className="form">
      <ProgressBar persen={p} label="Progres wishlist" />
      <div className="hutang-angka">
        <span>
          {rp(terkumpul)} dari {rp(wish.target)} · {Math.round(p)}%
        </span>
        <strong>{p >= 100 ? 'Siap dibeli!' : `Kurang ${rp(wish.target - terkumpul)}`}</strong>
      </div>
      {wish.tenggat && <p className="bantuan">Ingin tercapai sebelum {tgl(wish.tenggat)}</p>}
      {wish.catatan && <p className="bantuan">{wish.catatan}</p>}

      {mode === 'tidak' && (
        <div className="baris-tombol">
          <button className="tombol tombol-utama" onClick={() => { setNominal(0); setMode('setor'); }}>
            Tambah tabungan
          </button>
          <button className="tombol tombol-garis" onClick={() => setMode('beli')}>
            Sudah dibeli
          </button>
        </div>
      )}

      {mode === 'setor' && (
        <form
          className="form kotak"
          onSubmit={(e) => {
            e.preventDefault();
            if (nominal <= 0) return setGalat('Isi nominal yang disisihkan.');
            if (!kantongId) return setGalat('Pilih kantong asal jatah ini.');
            tambah('setoran', { wishlistId: wish.id, tanggal, nominal, kantongId });
            toast('Tabungan wishlist dicatat');
            setMode('tidak');
          }}
        >
          <Field label="Berapa yang disisihkan?" bantuan="Hanya catatan jatah. Saldo kantong tidak berkurang.">
            <InputRupiah nilai={nominal} ubah={setNominal} autoFocus />
          </Field>
          <div className="dua-kolom">
            <Field label="Tanggal">
              <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} required />
            </Field>
            <Field label="Dari kantong">
              <PilihKantong data={data} nilai={kantongId} ubah={setKantongId} />
            </Field>
          </div>
          {galat && (
            <p className="galat" role="alert">
              {galat}
            </p>
          )}
          <div className="baris-tombol">
            <button className="tombol tombol-utama" type="submit">
              Simpan
            </button>
            <button type="button" className="tombol tombol-garis" onClick={() => setMode('tidak')}>
              Batal
            </button>
          </div>
        </form>
      )}

      {mode === 'beli' && (
        <form
          className="form kotak"
          onSubmit={(e) => {
            e.preventDefault();
            if (harga <= 0) return setGalat('Isi harga belinya.');
            if (!kantongId) return setGalat('Pilih kantong untuk membayar.');
            tambah('pengeluaran', { tanggal, nominal: harga, kategoriId: 'belanja', catatan: `Beli: ${wish.nama}`, metode: 'Lainnya', kantongId });
            ubahItem('wishlist', wish.id, { arsip: true, dibeliPada: tanggal });
            toast('Selamat, wishlist terbeli! 🎉');
            tutup();
          }}
        >
          <p className="bantuan">Ini akan dicatat sebagai pengeluaran (kategori Belanja), lalu wishlist dipindah ke arsip.</p>
          <Field label="Harga akhir">
            <InputRupiah nilai={harga} ubah={setHarga} autoFocus />
          </Field>
          <div className="dua-kolom">
            <Field label="Tanggal beli">
              <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} required />
            </Field>
            <Field label="Dibayar dari kantong">
              <PilihKantong data={data} nilai={kantongId} ubah={setKantongId} />
            </Field>
          </div>
          {galat && (
            <p className="galat" role="alert">
              {galat}
            </p>
          )}
          <div className="baris-tombol">
            <button className="tombol tombol-utama" type="submit">
              Catat pembelian
            </button>
            <button type="button" className="tombol tombol-garis" onClick={() => setMode('tidak')}>
              Batal
            </button>
          </div>
        </form>
      )}

      <JudulBagian>Riwayat tabungan</JudulBagian>
      {riwayat.length === 0 ? (
        <p className="kosong-kecil">Belum ada tabungan untuk item ini.</p>
      ) : (
        <ul className="riwayat">
          {riwayat.map((s) => (
            <li key={s.id}>
              <span className="baris-teks">
                <strong>{rp(s.nominal)}</strong>
                <small>
                  {tgl(s.tanggal)} · dari {data.kantong.find((k) => k.id === s.kantongId)?.nama}
                </small>
              </span>
              <button
                className="ikon-tombol"
                aria-label="Hapus setoran ini"
                onClick={() => {
                  if (confirm('Hapus catatan tabungan ini?')) hapus('setoran', s.id);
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
            if (confirm(`Hapus wishlist “${wish.nama}” beserta catatan tabungannya?`)) {
              hapus('wishlist', wish.id);
              toast('Wishlist dihapus');
              tutup();
            }
          }}
        >
          Hapus
        </button>
      </div>
    </div>
  );
}
