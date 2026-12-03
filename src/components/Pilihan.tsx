import { rp } from '../utils/format';
import type { DataApp } from '../types';
import { hitungSaldoKantong } from '../utils/saldo';
import { useMemo } from 'react';

/** Pilih kantong (sumber dana). Menampilkan nama akun dan saldo supaya jelas uangnya dari mana. */
export function PilihKantong({
  data,
  nilai,
  ubah,
  label = 'Kantong',
  tanpa,
}: {
  data: DataApp;
  nilai: string;
  ubah: (id: string) => void;
  label?: string;
  /** teks untuk pilihan kosong (mis. "Tidak dicatat"); bila ada, pilihan kosong tersedia dengan nilai '' */
  tanpa?: string;
}) {
  const saldo = useMemo(() => hitungSaldoKantong(data), [data]);
  return (
    <select aria-label={label} value={nilai} onChange={(e) => ubah(e.target.value)}>
      {tanpa !== undefined && <option value="">{tanpa}</option>}
      {data.akun.map((a) => {
        const daftar = data.kantong.filter((k) => k.akunId === a.id);
        if (daftar.length === 0) return null;
        return (
          <optgroup key={a.id} label={a.nama}>
            {daftar.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
                {k.titipan ? ' · titipan' : ''} · {rp(saldo[k.id] ?? 0)}
              </option>
            ))}
          </optgroup>
        );
      })}
    </select>
  );
}

export function PilihKategori({
  data,
  nilai,
  ubah,
}: {
  data: DataApp;
  nilai: string;
  ubah: (id: string) => void;
}) {
  return (
    <div className="chip-grid" role="radiogroup" aria-label="Kategori">
      {data.kategori.map((k) => (
        <button
          key={k.id}
          type="button"
          role="radio"
          aria-checked={nilai === k.id}
          className={'chip' + (nilai === k.id ? ' aktif' : '')}
          onClick={() => ubah(k.id)}
        >
          <span aria-hidden>{k.emoji}</span> {k.nama}
        </button>
      ))}
    </div>
  );
}

export function PilihMetode({ nilai, ubah, daftar }: { nilai: string; ubah: (m: string) => void; daftar: string[] }) {
  return (
    <select aria-label="Metode bayar" value={nilai} onChange={(e) => ubah(e.target.value)}>
      {daftar.map((m) => (
        <option key={m} value={m}>
          {m}
        </option>
      ))}
    </select>
  );
}
