import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { formatAngka, parseAngka } from '../utils/format';

/* ---------- Sheet (jendela dari bawah) ---------- */
export function Sheet({
  buka,
  tutup,
  judul,
  children,
}: {
  buka: boolean;
  tutup: () => void;
  judul: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!buka) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && tutup();
    document.addEventListener('keydown', onKey);
    const lama = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = lama;
    };
  }, [buka, tutup]);

  if (!buka) return null;
  return (
    <div className="sheet-latar" onMouseDown={(e) => e.target === e.currentTarget && tutup()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={judul}>
        <div className="sheet-kepala">
          <h2>{judul}</h2>
          <button className="ikon-tombol" onClick={tutup} aria-label="Tutup">
            <X size={20} />
          </button>
        </div>
        <div className="sheet-isi">{children}</div>
      </div>
    </div>
  );
}

/* ---------- Form ---------- */
export function Field({
  label,
  bantuan,
  grup,
  children,
}: {
  label: string;
  bantuan?: string;
  /** true jika isinya beberapa tombol/pilihan (bukan satu kolom isian) */
  grup?: boolean;
  children: ReactNode;
}) {
  const isi = (
    <>
      <span className="field-label">{label}</span>
      {children}
      {bantuan && <span className="bantuan">{bantuan}</span>}
    </>
  );
  return grup ? (
    <div className="field" role="group" aria-label={label}>
      {isi}
    </div>
  ) : (
    <label className="field">{isi}</label>
  );
}

export function InputRupiah({
  nilai,
  ubah,
  autoFocus,
  placeholder = '0',
  label = 'Nominal',
}: {
  nilai: number;
  ubah: (n: number) => void;
  autoFocus?: boolean;
  placeholder?: string;
  label?: string;
}) {
  return (
    <div className="rupiah">
      <span>Rp</span>
      <input
        inputMode="numeric"
        aria-label={label}
        value={formatAngka(nilai)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        onChange={(e) => ubah(parseAngka(e.target.value))}
      />
    </div>
  );
}

/** Pilihan satu dari beberapa, tampil sebagai pil (cocok untuk 2-4 pilihan). */
export function Segmen<T extends string>({
  nilai,
  pilihan,
  ubah,
  label,
}: {
  nilai: T;
  pilihan: { id: T; label: string }[];
  ubah: (v: T) => void;
  label?: string;
}) {
  return (
    <div className="segmen" role="tablist" aria-label={label}>
      {pilihan.map((p) => (
        <button
          key={p.id}
          type="button"
          role="tab"
          aria-selected={nilai === p.id}
          className={nilai === p.id ? 'aktif' : ''}
          onClick={() => ubah(p.id)}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- Tampilan ---------- */
export function ProgressBar({ persen, label }: { persen: number; label?: string }) {
  const p = Math.max(0, Math.min(100, persen));
  return (
    <div className="progres" role="progressbar" aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="progres-isi" style={{ width: `${p}%` }} />
    </div>
  );
}

export function Kosong({ emoji, judul, teks, aksi }: { emoji: string; judul: string; teks?: string; aksi?: ReactNode }) {
  return (
    <div className="kosong">
      <div className="kosong-emoji" aria-hidden>
        {emoji}
      </div>
      <strong>{judul}</strong>
      {teks && <p>{teks}</p>}
      {aksi}
    </div>
  );
}

export function Lencana({ nada = 'netral', children }: { nada?: 'netral' | 'bahaya' | 'peringatan' | 'sukses' | 'gelap'; children: ReactNode }) {
  return <span className={`lencana lencana-${nada}`}>{children}</span>;
}

export function JudulBagian({ children, aksi }: { children: ReactNode; aksi?: ReactNode }) {
  return (
    <div className="judul-bagian">
      <h3>{children}</h3>
      {aksi}
    </div>
  );
}

export function IkonBulat({ children, nada = 'terang' }: { children: ReactNode; nada?: 'terang' | 'gelap' | 'lime' }) {
  return (
    <span className={`ikon-bulat ikon-${nada}`} aria-hidden>
      {children}
    </span>
  );
}
