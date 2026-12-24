"use client";

import Link from "next/link";
import { useWajibMasuk } from "@/components/Akun";
import { MaskotBicara } from "@/components/Maskot";
import { Memuat, Shell } from "@/components/ui";
import { BATAS, LARANGAN, TUKAR, tipsHariIni } from "@/lib/makan";

// Isi Piringku (Kemenkes): separuh piring sayur dan buah, separuhnya lagi makanan pokok dan lauk.
// Sayur 2/3 dari separuh pertama, makanan pokok 2/3 dari separuh kedua.
const PIRING = [
  { nama: "Sayur", porsi: "1/3 piring", sudut: 120, warna: "#3f9b6e", teks: "#ffffff", contoh: "bayam, kangkung, sawi, buncis" },
  { nama: "Buah", porsi: "1/6 piring", sudut: 60, warna: "#f17e69", teks: "#ffffff", contoh: "pisang, pepaya, jeruk, semangka" },
  { nama: "Lauk", porsi: "1/6 piring", sudut: 60, warna: "#c8763a", teks: "#ffffff", contoh: "telur, tempe, tahu, ayam, ikan" },
  { nama: "Nasi", porsi: "1/3 piring", sudut: 120, warna: "#f2e6c9", teks: "#172a3a", contoh: "nasi, kentang, jagung, ubi" },
];

const rad = (d: number) => ((d - 90) * Math.PI) / 180;

function irisan(mulai: number, sudut: number, r: number) {
  const x1 = 50 + r * Math.cos(rad(mulai));
  const y1 = 50 + r * Math.sin(rad(mulai));
  const x2 = 50 + r * Math.cos(rad(mulai + sudut));
  const y2 = 50 + r * Math.sin(rad(mulai + sudut));
  return `M50 50L${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 ${sudut > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}Z`;
}

/** Piring Isi Piringku. Label ada di dalam irisan, jadi tidak bergantung pada warna saja. */
function Piring() {
  let mulai = 0;
  return (
    <svg
      viewBox="0 0 100 100"
      className="h-auto w-full max-w-[17rem]"
      role="img"
      aria-label="Isi piring: sepertiga sayur, seperenam buah, seperenam lauk, sepertiga nasi"
    >
      <circle cx="50" cy="50" r="48" fill="#ffffff" stroke="#d5dde2" strokeWidth="1" />
      <circle cx="50" cy="50" r="43" fill="none" stroke="#e8edf0" strokeWidth="0.8" />
      {PIRING.map((b) => {
        const d = irisan(mulai, b.sudut, 40);
        const tengah = mulai + b.sudut / 2;
        mulai += b.sudut;
        const lx = 50 + 25 * Math.cos(rad(tengah));
        const ly = 50 + 25 * Math.sin(rad(tengah));
        return (
          <g key={b.nama}>
            <path d={d} fill={b.warna} stroke="#ffffff" strokeWidth="1.4" />
            <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fontSize="6.2" fontWeight="700" fill={b.teks}>
              {b.nama}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function Makan() {
  const boleh = useWajibMasuk();
  if (!boleh) return <Memuat />;

  return (
    <Shell sempit>
      <header className="flex flex-col gap-4">
        <div>
          <h1 className="angka text-5xl font-extrabold">Food</h1>
          <p className="mt-2 text-tinta-2">
            Berat badan turun terutama dari makan, bukan dari latihan saja. Di sini cara makan yang gampang dijalankan,
            tanpa harus berhenti makan yang kamu suka.
          </p>
        </div>
        <MaskotBicara ekspresi="senang" kalimat={[tipsHariIni(), "Tukar pelan-pelan. Satu kebiasaan dulu minggu ini."]} />
        <Link
          href="/atur#makan"
          className="group flex items-center gap-3 rounded-2xl bg-sah-lembut px-4 py-3 font-bold"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0 text-sah" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 8 2.5 8h-17S6 15 6 9z" />
            <path d="M10 20.5a2 2 0 0 0 4 0" />
          </svg>
          <span className="flex-1">Set meal reminders</span>
          <span className="hidden text-sm font-normal text-tinta-2 group-hover:text-tinta sm:inline">Breakfast, lunch, dinner</span>
        </Link>
      </header>

      {/* Piring */}
      <section aria-labelledby="judul-piring" className="mt-8 rounded-3xl bg-kertas p-5">
        <h2 id="judul-piring" className="angka text-3xl font-extrabold">
          Your plate
        </h2>
        <p className="mt-1 text-tinta-2">Panduan Isi Piringku dari Kemenkes, untuk sekali makan.</p>
        <div className="mt-5 grid items-center gap-6 sm:grid-cols-[17rem_1fr]">
          <div className="tetap-terang flex justify-center">
            <Piring />
          </div>
          <ul className="grid gap-3">
            {PIRING.map((b) => (
              <li key={b.nama} className="flex gap-3">
                <span
                  className="mt-1 h-4 w-4 shrink-0 rounded-full ring-1 ring-tinta/15"
                  style={{ background: b.warna }}
                  aria-hidden="true"
                />
                <span>
                  <span className="font-bold">{b.nama}</span> <span className="text-tinta-2">{b.porsi}</span>
                  <span className="block text-sm text-tinta-2">{b.contoh}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-5 border-t border-garis pt-4 text-sm text-tinta-2">
          Minumnya air putih. Selama diet, lauk protein jangan dikurangi, karena itu yang menjaga otot tetap ada.
        </p>
      </section>

      {/* Tukar */}
      <section aria-labelledby="judul-tukar" className="mt-4 rounded-3xl bg-kertas p-5">
        <h2 id="judul-tukar" className="angka text-3xl font-extrabold">
          Swap, don&apos;t ban
        </h2>
        <p className="mt-1 text-tinta-2">Larangan total biasanya cepat gagal. Ganti saja dengan yang lebih ringan.</p>
        <ul className="mt-4 divide-y divide-garis">
          {TUKAR.map((t) => (
            <li key={t.dari} className="py-4">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-tinta-2 line-through decoration-bata decoration-2">{t.dari}</span>
                <svg
                  viewBox="0 0 16 16"
                  className="h-4 w-4 shrink-0 self-center text-sah"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 8h10M9 4l4 4-4 4" />
                </svg>
                <span className="sr-only">ganti dengan</span>
                <span className="font-bold">{t.ke}</span>
              </p>
              <p className="mt-1 text-sm text-tinta-2">{t.kenapa}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Batas harian */}
      <section aria-labelledby="judul-batas" className="matras-garis mt-4 rounded-3xl p-5 text-kertas">
        <h2 id="judul-batas" className="angka text-3xl font-extrabold">
          Daily limits
        </h2>
        <p className="mt-1 text-kertas/70">Batas Kemenkes per orang per hari, sudah termasuk yang ada di makanan jadi.</p>
        <dl className="mt-5 grid grid-cols-3 gap-3">
          {BATAS.map((b) => (
            <div key={b.nama}>
              <dt className="font-bold">{b.nama}</dt>
              <dd className="angka text-6xl font-extrabold text-api">{b.angka}</dd>
              <dd className="text-sm text-kertas/70">
                {b.satuan}
                <span className="block">{b.gram}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Larangan */}
      <section aria-labelledby="judul-larangan" className="mt-4 rounded-3xl bg-bata-lembut p-5">
        <h2 id="judul-larangan" className="angka text-3xl font-extrabold">
          Hard no
        </h2>
        <p className="mt-1 text-tinta-2">Yang ini jangan dicoba, walaupun kelihatannya cepat.</p>
        <ul className="mt-4 grid gap-4">
          {LARANGAN.map((l) => (
            <li key={l.judul} className="flex gap-3">
              <svg
                viewBox="0 0 24 24"
                className="mt-0.5 h-5 w-5 shrink-0 text-bata"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M5.8 5.8l12.4 12.4" />
              </svg>
              <span>
                <span className="block font-bold">{l.judul}</span>
                <span className="block text-sm text-tinta-2">{l.isi}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Sekitar latihan */}
      <section aria-labelledby="judul-latihan" className="mt-4 rounded-3xl bg-kertas p-5">
        <h2 id="judul-latihan" className="angka text-3xl font-extrabold">
          Around your workout
        </h2>
        <ul className="mt-3 grid gap-3 text-tinta-2">
          <li>
            <strong className="text-tinta">Sebelum latihan pagi.</strong> Latihan sebelum sarapan boleh, hasil beratnya
            sama saja dengan sesudah makan. Kalau gampang pusing, makan pisang atau roti dulu, dan minum segelas air.
          </li>
          <li>
            <strong className="text-tinta">Sesudah latihan.</strong> Makan seperti biasa, ada proteinnya. Tidak perlu
            minuman olahraga atau makan ekstra.
          </li>
          <li>
            <strong className="text-tinta">Udara panas.</strong> Minum sedikit-sedikit sebelum dan sesudah latihan,
            terutama kalau keringat banyak.
          </li>
        </ul>
        <p className="mt-4 border-t border-garis pt-4 text-sm text-tinta-2">
          Punya diabetes, sedang hamil atau menyusui, atau pernah punya gangguan makan? Atur pola makan bersama dokter
          atau ahli gizi, jangan dari panduan umum ini.
        </p>
      </section>
    </Shell>
  );
}
