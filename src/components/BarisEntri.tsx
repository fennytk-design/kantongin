import type { DataApp } from '../types';
import { infoKategori, type Entri } from '../utils/ledger';
import { rp, tgl } from '../utils/format';
import { IkonBulat } from './ui';

export function BarisEntri({
  data,
  entri,
  tampilTanggal = true,
  onKlik,
}: {
  data: DataApp;
  entri: Entri;
  tampilTanggal?: boolean;
  onKlik?: (e: Entri) => void;
}) {
  const kat = infoKategori(data, entri.kategoriId);
  const kantong = data.kantong.find((k) => k.id === entri.kantongId)?.nama;
  const sub = [kat.nama, tampilTanggal ? tgl(entri.tanggal, 'd MMM') : null, kantong].filter(Boolean).join(' · ');
  const isi = (
    <>
      <IkonBulat>{kat.emoji}</IkonBulat>
      <span className="baris-teks">
        <strong>{entri.judul}</strong>
        <small>{sub}</small>
      </span>
      <span className={'baris-nominal ' + (entri.tipe === 'masuk' ? 'masuk' : '')}>
        {entri.tipe === 'masuk' ? '+' : '−'}
        {rp(entri.nominal)}
      </span>
    </>
  );
  return onKlik ? (
    <button type="button" className="baris" onClick={() => onKlik(entri)}>
      {isi}
    </button>
  ) : (
    <div className="baris">{isi}</div>
  );
}
