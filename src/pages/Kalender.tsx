import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { CalendarPlus, ChevronLeft, ChevronRight, Check, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { METODE_BAYAR } from '../constants';
import { useToast } from '../components/Toast';
import { Field, InputRupiah, JudulBagian, Lencana, Sheet } from '../components/ui';
import { PilihKantong, PilihKategori, PilihMetode } from '../components/Pilihan';
import { useKeuangan } from '../store/useKeuangan';
import type { Rencana } from '../types';
import { hariIni, rp, tgl, toISO } from '../utils/format';
import { infoHutang } from '../utils/hutang';
import { kejadianPerTanggal, ringkasanMendatang, type Kejadian } from '../utils/kalender';

const NAMA_HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const LABEL_JENIS: Record<Kejadian['jenis'], string> = {
  pengeluaran: 'Pengeluaran',
  pemasukan: 'Pemasukan',
  cicilan: 'Cicilan',
  setoran: 'Wishlist',
  transfer: 'Transfer',
  rencana: 'Rencana bayar',
  'hutang-tempo': 'Jatuh tempo hutang',
  'piutang-tempo': 'Jatuh tempo piutang',
  'wishlist-tenggat': 'Tenggat wishlist',
};

export function Kalender() {
  const { data, tambah, ubah, hapus } = useKeuangan();
  const toast = useToast();
  const hari = hariIni();
  const [bulan, setBulan] = useState(() => startOfMonth(new Date()));
  const [terpilih, setTerpilih] = useState(hari);
  const [formRencana, setFormRencana] = useState<{ awal?: Rencana; tanggal: string } | null>(null);
  const [bayar, setBayar] = useState<Kejadian | null>(null);

  const peta = useMemo(() => kejadianPerTanggal(data, hari), [data, hari]);
  const mendatang = useMemo(() => ringkasanMendatang(data, hari), [data, hari]);

  const sel = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(bulan, { weekStartsOn: 1 }),
        end: endOfWeek(endOfMonth(bulan), { weekStartsOn: 1 }),
      }),
    [bulan],
  );

  const kejadian = peta[terpilih] ?? [];
  const sudah = kejadian.filter((k) => k.selesai);
  const akan = kejadian.filter((k) => !k.selesai);
  const totalSudahKeluar = sudah.filter((k) => k.arah === 'keluar').reduce((a, k) => a + k.nominal, 0);
  const totalAkanKeluar = akan.filter((k) => k.arah === 'keluar').reduce((a, k) => a + k.nominal, 0);

  return (
    <section className="halaman">
      <header className="kepala-halaman">
        <h1>Kalender</h1>
        <button className="tombol tombol-kecil tombol-gelap" onClick={() => setFormRencana({ tanggal: terpilih })}>
          <CalendarPlus size={16} aria-hidden /> Rencana bayar
        </button>
      </header>

      <div className="kartu kartu-gelap-lembut">
        <div className="ringkas-mendatang">
          <div>
            <small>Harus dibayar 7 hari ke depan</small>
            <strong>{rp(mendatang.jumlah7Hari)}</strong>
          </div>
          <div>
            <small>Uangmu setelah itu</small>
            <strong className={mendatang.saldoSetelah7Hari < 0 ? 'merah' : ''}>{rp(mendatang.saldoSetelah7Hari)}</strong>
          </div>
        </div>
        {mendatang.jumlahSemua > mendatang.jumlah7Hari && (
          <p className="bantuan">
            Kalau semua rencana dan jatuh tempo terbayar: sisa uangmu {rp(mendatang.saldoSetelahSemua)}.
          </p>
        )}
      </div>

      <div className="kartu">
        <div className="navigasi-periode kecil">
          <button className="ikon-tombol bulat" onClick={() => setBulan((b) => addMonths(b, -1))} aria-label="Bulan sebelumnya">
            <ChevronLeft size={20} />
          </button>
          <strong>{format(bulan, 'MMMM yyyy', { locale: idLocale })}</strong>
          <button className="ikon-tombol bulat" onClick={() => setBulan((b) => addMonths(b, 1))} aria-label="Bulan berikutnya">
            <ChevronRight size={20} />
          </button>
        </div>

        <div className="kal-grid" role="grid" aria-label="Kalender bulanan">
          {NAMA_HARI.map((h) => (
            <div key={h} className="kal-hari" role="columnheader">
              {h}
            </div>
          ))}
          {sel.map((d) => {
            const k = toISO(d);
            const isi = peta[k] ?? [];
            const adaKeluar = isi.some((x) => x.selesai && x.arah === 'keluar');
            const adaMasuk = isi.some((x) => x.selesai && x.arah === 'masuk');
            const adaAkan = isi.some((x) => !x.selesai && !x.terlewat);
            const adaTelat = isi.some((x) => !x.selesai && x.terlewat);
            return (
              <button
                key={k}
                role="gridcell"
                className={
                  'kal-sel' +
                  (isSameMonth(d, bulan) ? '' : ' luar') +
                  (k === hari ? ' hari-ini' : '') +
                  (k === terpilih ? ' dipilih' : '')
                }
                onClick={() => {
                  setTerpilih(k);
                  if (!isSameMonth(d, bulan)) setBulan(startOfMonth(d));
                }}
                aria-label={`${tgl(k, 'd MMMM yyyy')}${isi.length ? `, ${isi.length} kejadian` : ''}`}
                aria-selected={k === terpilih}
              >
                <span>{d.getDate()}</span>
                <span className="kal-titik" aria-hidden>
                  {adaKeluar && <i className="t-keluar" />}
                  {adaMasuk && <i className="t-masuk" />}
                  {adaAkan && <i className="t-akan" />}
                  {adaTelat && <i className="t-telat" />}
                </span>
              </button>
            );
          })}
        </div>

        <ul className="legenda-kal">
          <li>
            <i className="t-keluar" /> Keluar
          </li>
          <li>
            <i className="t-masuk" /> Masuk
          </li>
          <li>
            <i className="t-akan" /> Akan dibayar
          </li>
          <li>
            <i className="t-telat" /> Terlewat
          </li>
        </ul>
      </div>

      <JudulBagian>{tgl(terpilih, 'EEEE, d MMMM yyyy')}</JudulBagian>

      <div className="kartu">
        <div className="sub-judul">
          <strong>Akan terjadi</strong>
          {totalAkanKeluar > 0 && <span>Siapkan {rp(totalAkanKeluar)}</span>}
        </div>
        {akan.length === 0 ? (
          <p className="kosong-kecil">Tidak ada jadwal pembayaran di tanggal ini.</p>
        ) : (
          akan.map((k) => (
            <div key={k.key} className="kejadian">
              <span className="baris-teks">
                <strong>{k.judul}</strong>
                <small>
                  {LABEL_JENIS[k.jenis]}
                  {k.detail ? ` · ${k.detail}` : ''}
                </small>
                {(k.jenis === 'rencana' || k.jenis === 'hutang-tempo') && (
                  <span className="kejadian-aksi">
                    <button className="tombol tombol-kecil tombol-gelap" onClick={() => setBayar(k)}>
                      <Check size={14} aria-hidden /> Tandai sudah dibayar
                    </button>
                    {k.jenis === 'rencana' && k.rencanaId && (
                      <button
                        className="tombol tombol-kecil tombol-garis"
                        aria-label="Hapus rencana"
                        onClick={() => {
                          if (confirm('Hapus rencana pembayaran ini?')) {
                            hapus('rencana', k.rencanaId as string);
                            toast('Rencana dihapus');
                          }
                        }}
                      >
                        <Trash2 size={14} aria-hidden />
                      </button>
                    )}
                  </span>
                )}
              </span>
              <span className="kejadian-kanan">
                <strong>{k.arah === 'masuk' ? '+' : ''}{rp(k.nominal)}</strong>
                {k.terlewat && <Lencana nada="bahaya">Terlewat</Lencana>}
              </span>
            </div>
          ))
        )}
      </div>

      <div className="kartu">
        <div className="sub-judul">
          <strong>Sudah terjadi</strong>
          {totalSudahKeluar > 0 && <span>Keluar {rp(totalSudahKeluar)}</span>}
        </div>
        {sudah.length === 0 ? (
          <p className="kosong-kecil">Belum ada transaksi di tanggal ini.</p>
        ) : (
          sudah.map((k) => (
            <div key={k.key} className="kejadian">
              <span className="baris-teks">
                <strong>{k.judul}</strong>
                <small>
                  {LABEL_JENIS[k.jenis]}
                  {k.detail ? ` · ${k.detail}` : ''}
                </small>
              </span>
              <span className={'kejadian-kanan ' + (k.arah === 'masuk' ? 'hijau' : '')}>
                <strong>
                  {k.arah === 'masuk' ? '+' : k.arah === 'keluar' ? '−' : ''}
                  {rp(k.nominal)}
                </strong>
              </span>
            </div>
          ))
        )}
      </div>

      <FormRencanaSheet
        keadaan={formRencana}
        tutup={() => setFormRencana(null)}
        simpan={(isi, awal) => {
          if (awal) ubah('rencana', awal.id, isi);
          else tambah('rencana', { ...isi, status: 'rencana' });
          toast('Rencana disimpan');
          setFormRencana(null);
        }}
      />

      <BayarSheet kejadian={bayar} tutup={() => setBayar(null)} />
    </section>
  );
}

/* ---------- Tambah / ubah rencana ---------- */
function FormRencanaSheet({
  keadaan,
  tutup,
  simpan,
}: {
  keadaan: { awal?: Rencana; tanggal: string } | null;
  tutup: () => void;
  simpan: (isi: Omit<Rencana, 'id' | 'status'>, awal?: Rencana) => void;
}) {
  return (
    <Sheet buka={!!keadaan} tutup={tutup} judul={keadaan?.awal ? 'Ubah rencana bayar' : 'Rencana pembayaran'}>
      {keadaan && <IsiFormRencana key={keadaan.awal?.id ?? keadaan.tanggal} keadaan={keadaan} simpan={simpan} />}
    </Sheet>
  );
}

function IsiFormRencana({
  keadaan,
  simpan,
}: {
  keadaan: { awal?: Rencana; tanggal: string };
  simpan: (isi: Omit<Rencana, 'id' | 'status'>, awal?: Rencana) => void;
}) {
  const { data } = useKeuangan();
  const awal = keadaan.awal;
  const [tanggal, setTanggal] = useState(awal?.tanggal ?? keadaan.tanggal);
  const [nominal, setNominal] = useState(awal?.nominal ?? 0);
  const [keterangan, setKeterangan] = useState(awal?.keterangan ?? '');
  const [kantongId, setKantongId] = useState(awal?.kantongId ?? (data.kantong.find((k) => !k.titipan) ?? data.kantong[0])?.id ?? '');
  const [hutangId, setHutangId] = useState(awal?.hutangId ?? '');
  const [kategoriId, setKategoriId] = useState(awal?.kategoriId ?? 'lainnya');
  const [metode, setMetode] = useState(awal?.metode ?? 'Transfer Bank');
  const [galat, setGalat] = useState('');

  const hutangAktif = data.hutang.filter((h) => h.arah === 'saya' && infoHutang(h, data.cicilan).sisa > 0);

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        if (nominal <= 0) return setGalat('Isi nominalnya dulu ya.');
        if (!keterangan.trim() && !hutangId) return setGalat('Isi keterangan, misal “Bayar kos”.');
        if (!kantongId) return setGalat('Pilih kantong sumber uangnya.');
        simpan(
          {
            tanggal,
            nominal,
            keterangan: keterangan.trim(),
            kantongId,
            hutangId: hutangId || undefined,
            kategoriId: hutangId ? undefined : kategoriId,
            metode,
          },
          awal,
        );
      }}
    >
      <Field label="Tanggal">
        <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} required />
      </Field>
      <Field label="Nominal">
        <InputRupiah nilai={nominal} ubah={setNominal} autoFocus />
      </Field>
      <Field label="Keterangan">
        <input value={keterangan} onChange={(e) => setKeterangan(e.target.value)} placeholder="Misal: bayar kos, perpanjang langganan" maxLength={80} />
      </Field>
      <Field label="Dibayar dari kantong">
        <PilihKantong data={data} nilai={kantongId} ubah={setKantongId} label="Dibayar dari kantong" />
      </Field>
      {hutangAktif.length > 0 && (
        <Field label="Ini cicilan hutang? (opsional)" bantuan="Kalau dipilih, saat ditandai sudah dibayar akan tercatat sebagai cicilan dan persen lunasnya naik.">
          <select value={hutangId} onChange={(e) => setHutangId(e.target.value)}>
            <option value="">Bukan, pengeluaran biasa</option>
            {hutangAktif.map((h) => (
              <option key={h.id} value={h.id}>
                {h.nama} · sisa {rp(infoHutang(h, data.cicilan).sisa)}
              </option>
            ))}
          </select>
        </Field>
      )}
      {!hutangId && (
        <Field label="Kategori" grup>
          <PilihKategori data={data} nilai={kategoriId} ubah={setKategoriId} />
        </Field>
      )}
      <Field label="Metode bayar">
        <PilihMetode nilai={metode} ubah={setMetode} daftar={METODE_BAYAR} />
      </Field>
      {galat && (
        <p className="galat" role="alert">
          {galat}
        </p>
      )}
      <button className="tombol tombol-utama" type="submit">
        Simpan rencana
      </button>
    </form>
  );
}

/* ---------- Tandai sudah dibayar ---------- */
function BayarSheet({ kejadian, tutup }: { kejadian: Kejadian | null; tutup: () => void }) {
  return (
    <Sheet buka={!!kejadian} tutup={tutup} judul="Tandai sudah dibayar">
      {kejadian && <IsiBayar key={kejadian.key} kejadian={kejadian} tutup={tutup} />}
    </Sheet>
  );
}

function IsiBayar({ kejadian, tutup }: { kejadian: Kejadian; tutup: () => void }) {
  const { data, tambah, ubah } = useKeuangan();
  const toast = useToast();
  const rencana = kejadian.rencanaId ? data.rencana.find((r) => r.id === kejadian.rencanaId) : undefined;
  const hutangId = rencana?.hutangId ?? kejadian.hutangId;
  const hutang = hutangId ? data.hutang.find((h) => h.id === hutangId) : undefined;

  const [tanggal, setTanggal] = useState(hariIni());
  const [nominal, setNominal] = useState(kejadian.nominal);
  const [kantongId, setKantongId] = useState(
    rencana?.kantongId ?? (data.kantong.find((k) => !k.titipan) ?? data.kantong[0])?.id ?? '',
  );
  const [metode, setMetode] = useState(rencana?.metode ?? 'Transfer Bank');
  const [galat, setGalat] = useState('');

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        if (nominal <= 0) return setGalat('Isi nominal yang dibayarkan.');
        if (!kantongId) return setGalat('Pilih kantong sumber uangnya.');
        if (hutang) {
          tambah('cicilan', { hutangId: hutang.id, tanggal, nominal, metode, kantongId });
        } else {
          tambah('pengeluaran', {
            tanggal,
            nominal,
            kategoriId: rencana?.kategoriId ?? 'lainnya',
            catatan: rencana?.keterangan ?? kejadian.judul,
            metode,
            kantongId,
          });
        }
        if (rencana) ubah('rencana', rencana.id, { status: 'selesai' });
        toast('Pembayaran dicatat');
        tutup();
      }}
    >
      <p>
        <strong>{kejadian.judul}</strong>
        <br />
        <small className="bantuan">
          {hutang ? 'Akan tercatat sebagai cicilan hutang.' : 'Akan tercatat sebagai pengeluaran.'}
        </small>
      </p>
      <Field label="Tanggal dibayar">
        <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} required />
      </Field>
      <Field label="Nominal dibayar">
        <InputRupiah nilai={nominal} ubah={setNominal} />
      </Field>
      <Field label="Dibayar dari kantong">
        <PilihKantong data={data} nilai={kantongId} ubah={setKantongId} label="Dibayar dari kantong" />
      </Field>
      <Field label="Metode bayar">
        <PilihMetode nilai={metode} ubah={setMetode} daftar={METODE_BAYAR} />
      </Field>
      {galat && (
        <p className="galat" role="alert">
          {galat}
        </p>
      )}
      <button className="tombol tombol-utama" type="submit">
        Catat pembayaran
      </button>
    </form>
  );
}

