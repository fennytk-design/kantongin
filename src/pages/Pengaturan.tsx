import { ArrowLeft, Download, Plus, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { KATEGORI_DEFAULT_ID } from '../constants';
import { useToast } from '../components/Toast';
import { Field, JudulBagian } from '../components/ui';
import { dataContoh } from '../store/dataContoh';
import { normalisasi, useKeuangan } from '../store/useKeuangan';
import type { Halaman } from '../types';
import { hariIni } from '../utils/format';

export function Pengaturan({ pindah }: { pindah: (h: Halaman) => void }) {
  const { data, atur, tambah, ubah, hapus, gantiSemua, reset, penyimpananOk } = useKeuangan();
  const toast = useToast();
  const berkas = useRef<HTMLInputElement>(null);
  const [emoji, setEmoji] = useState('✨');
  const [namaKat, setNamaKat] = useState('');
  const jumlahTransaksi = data.pengeluaran.length + data.pemasukan.length + data.cicilan.length;

  function ekspor() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-catatan-keuangan-${hariIni()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Backup diunduh. Simpan filenya di Google Drive ya.');
  }

  async function impor(file: File | undefined) {
    if (!file) return;
    try {
      const teks = await file.text();
      const hasil = normalisasi(JSON.parse(teks));
      if (!hasil) {
        toast('File ini bukan backup Catatan Keuangan.');
        return;
      }
      if (confirm('Impor akan MENGGANTI semua data di perangkat ini dengan isi file backup. Lanjutkan?')) {
        gantiSemua(hasil);
        toast('Data berhasil diimpor');
      }
    } catch {
      toast('File tidak bisa dibaca. Pastikan itu file backup (.json).');
    } finally {
      if (berkas.current) berkas.current.value = '';
    }
  }

  return (
    <section className="halaman">
      <header className="kepala-halaman">
        <button className="ikon-tombol bulat" onClick={() => pindah('beranda')} aria-label="Kembali ke Beranda">
          <ArrowLeft size={20} />
        </button>
        <h1>Pengaturan</h1>
        <span />
      </header>

      <div className="kartu form">
        <Field label="Nama panggilan (untuk sapaan di Beranda)">
          <input value={data.pengaturan.nama} onChange={(e) => atur({ nama: e.target.value })} placeholder="Misal: Fenny" maxLength={30} />
        </Field>
      </div>

      <JudulBagian>Kategori pengeluaran</JudulBagian>
      <div className="kartu">
        <ul className="kategori-daftar">
          {data.kategori.map((k) => (
            <li key={k.id}>
              <span aria-hidden className="kategori-emoji">
                {k.emoji}
              </span>
              <input
                aria-label={`Nama kategori ${k.nama}`}
                value={k.nama}
                maxLength={30}
                onChange={(e) => ubah('kategori', k.id, { nama: e.target.value })}
              />
              {k.id !== KATEGORI_DEFAULT_ID ? (
                <button
                  className="ikon-tombol"
                  aria-label={`Hapus kategori ${k.nama}`}
                  onClick={() => {
                    if (confirm(`Hapus kategori “${k.nama}”? Transaksi lamanya dipindah ke “Lainnya”.`)) hapus('kategori', k.id);
                  }}
                >
                  <Trash2 size={16} />
                </button>
              ) : (
                <span className="ikon-tombol" aria-hidden />
              )}
            </li>
          ))}
        </ul>
        <form
          className="tambah-kategori"
          onSubmit={(e) => {
            e.preventDefault();
            if (!namaKat.trim()) return;
            tambah('kategori', { nama: namaKat.trim(), emoji: emoji.trim() || '📌' });
            setNamaKat('');
            toast('Kategori ditambahkan');
          }}
        >
          <input className="emoji-input" aria-label="Emoji kategori baru" value={emoji} onChange={(e) => setEmoji(Array.from(e.target.value).slice(-2).join(''))} />
          <input aria-label="Nama kategori baru" value={namaKat} onChange={(e) => setNamaKat(e.target.value)} placeholder="Kategori baru, misal: Kucing" maxLength={30} />
          <button className="tombol tombol-gelap tombol-kecil" type="submit">
            <Plus size={14} aria-hidden /> Tambah
          </button>
        </form>
      </div>

      <JudulBagian>Backup dan pindah perangkat</JudulBagian>
      <div className="kartu form">
        <p className="bantuan">
          Datamu tersimpan di browser perangkat ini saja (tidak dikirim ke server mana pun). Kalau cache browser dihapus atau ganti
          HP, data bisa hilang. Unduh backup secara berkala dan simpan di Google Drive.
        </p>
        {!penyimpananOk && (
          <p className="galat" role="alert">
            Browser ini memblokir penyimpanan, jadi data akan hilang saat halaman ditutup. Coba keluar dari mode privat.
          </p>
        )}
        <div className="baris-tombol">
          <button className="tombol tombol-utama" onClick={ekspor}>
            <Download size={16} aria-hidden /> Unduh backup
          </button>
          <button className="tombol tombol-garis" onClick={() => berkas.current?.click()}>
            <Upload size={16} aria-hidden /> Impor backup
          </button>
          <input ref={berkas} type="file" accept="application/json,.json" hidden onChange={(e) => impor(e.target.files?.[0])} />
        </div>
      </div>

      <JudulBagian>Data</JudulBagian>
      <div className="kartu form">
        <p className="bantuan">Saat ini ada {jumlahTransaksi} transaksi tercatat.</p>
        <div className="baris-tombol">
          <button
            className="tombol tombol-garis"
            onClick={() => {
              if (confirm('Muat data contoh? Ini MENGGANTI semua data yang ada sekarang (unduh backup dulu kalau perlu).')) {
                gantiSemua(dataContoh());
                toast('Data contoh dimuat. Hapus semua data kalau sudah selesai mencoba.');
                pindah('beranda');
              }
            }}
          >
            Muat data contoh
          </button>
          <button
            className="tombol tombol-bahaya"
            onClick={() => {
              if (confirm('Hapus SEMUA data di perangkat ini? Tindakan ini tidak bisa dibatalkan.')) {
                reset();
                toast('Semua data dihapus');
                pindah('beranda');
              }
            }}
          >
            Hapus semua data
          </button>
        </div>
      </div>
    </section>
  );
}
