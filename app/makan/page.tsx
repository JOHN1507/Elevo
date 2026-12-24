"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useWajibMasuk } from "@/components/Akun";
import { MaskotBicara } from "@/components/Maskot";
import { Memuat, Shell } from "@/components/ui";
import { BATAS, CEKLIS_MAKAN, LARANGAN, TUKAR, tipsHariIni } from "@/lib/makan";

// Isi Piringku (Kemenkes): separuh piring sayur dan buah, separuhnya lagi makanan pokok dan lauk.
// Sayur 2/3 dari separuh pertama, makanan pokok 2/3 dari separuh kedua.
const PIRING = [
  {
    nama: "Sayur",
    porsi: "1/3 piring",
    sudut: 120,
    warna: "#3f9b6e",
    teks: "#ffffff",
    contoh: ["bayam", "kangkung", "sawi", "buncis", "wortel"],
    tips: "Ambil duluan sebelum nasi. Boleh nambah sepuasnya, asal tidak bersantan atau digoreng.",
  },
  {
    nama: "Buah",
    porsi: "1/6 piring",
    sudut: 60,
    warna: "#f17e69",
    teks: "#ffffff",
    contoh: ["pisang", "pepaya", "jeruk", "semangka", "apel"],
    tips: "Makan buahnya utuh, bukan dijus. Jus cepat habis dan gulanya cepat masuk.",
  },
  {
    nama: "Lauk",
    porsi: "1/6 piring",
    sudut: 60,
    warna: "#c8763a",
    teks: "#ffffff",
    contoh: ["telur", "tempe", "tahu", "ayam", "ikan"],
    tips: "Protein menjaga otot selama diet. Pilih yang dikukus, dibakar, atau dibacem.",
  },
  {
    nama: "Nasi",
    porsi: "1/3 piring",
    sudut: 120,
    warna: "#f2e6c9",
    teks: "#172a3a",
    contoh: ["nasi", "kentang", "jagung", "ubi", "roti"],
    tips: "Satu centong sudah cukup. Nasi tidak perlu dihapus, porsinya saja yang dijaga.",
  },
];

const rad = (d: number) => ((d - 90) * Math.PI) / 180;

function irisan(mulai: number, sudut: number, r: number) {
  const x1 = 50 + r * Math.cos(rad(mulai));
  const y1 = 50 + r * Math.sin(rad(mulai));
  const x2 = 50 + r * Math.cos(rad(mulai + sudut));
  const y2 = 50 + r * Math.sin(rad(mulai + sudut));
  return `M50 50L${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 ${sudut > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}Z`;
}

/** Piring Isi Piringku. Irisan yang dipilih menonjol keluar, yang lain memudar. */
function Piring({ aktif, pilih }: { aktif: number; pilih: (i: number) => void }) {
  let mulai = 0;
  return (
    <svg
      viewBox="0 0 100 100"
      className="h-auto w-full max-w-[18rem]"
      role="img"
      aria-label="Isi piring: sepertiga sayur, seperenam buah, seperenam lauk, sepertiga nasi"
    >
      <circle cx="50" cy="50" r="48" fill="#ffffff" stroke="#d5dde2" strokeWidth="1" />
      <circle cx="50" cy="50" r="43" fill="none" stroke="#e8edf0" strokeWidth="0.8" />
      {PIRING.map((b, i) => {
        const d = irisan(mulai, b.sudut, 40);
        const tengah = mulai + b.sudut / 2;
        mulai += b.sudut;
        const lx = 50 + 25 * Math.cos(rad(tengah));
        const ly = 50 + 25 * Math.sin(rad(tengah));
        const dx = (3 * Math.cos(rad(tengah))).toFixed(2);
        const dy = (3 * Math.sin(rad(tengah))).toFixed(2);
        const ini = i === aktif;
        return (
          <g
            key={b.nama}
            onClick={() => pilih(i)}
            className="cursor-pointer transition-[transform,opacity] duration-300 motion-reduce:transition-none"
            style={{ transform: ini ? `translate(${dx}px, ${dy}px)` : undefined, opacity: ini ? 1 : 0.45 }}
          >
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

const kunciCeklis = () => {
  const d = new Date();
  return `elevo.cekmakan.${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

/** Ceklis makan hari ini, dengan skor. Disimpan di perangkat ini, mulai kosong lagi besok. */
function CeklisHariIni() {
  const [cek, setCek] = useState<string[]>([]);
  useEffect(() => {
    try {
      setCek(JSON.parse(localStorage.getItem(kunciCeklis()) ?? "[]"));
    } catch {}
  }, []);
  const ubah = (id: string) => {
    const baru = cek.includes(id) ? cek.filter((x) => x !== id) : [...cek, id];
    setCek(baru);
    localStorage.setItem(kunciCeklis(), JSON.stringify(baru));
  };
  const n = cek.length;
  const total = CEKLIS_MAKAN.length;
  const pesan =
    n === 0
      ? "Centang yang sudah kamu lakukan hari ini."
      : n < 3
        ? "Awal yang bagus. Satu lagi?"
        : n < total
          ? "Lebih dari separuh. Mantap."
          : "Semua beres. Hari yang sempurna!";
  return (
    <section aria-labelledby="judul-ceklis" className="rounded-3xl bg-kertas p-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 id="judul-ceklis" className="angka text-3xl font-extrabold">
            Today&apos;s score
          </h2>
          <p className="mt-1 text-sm text-tinta-2" aria-live="polite">
            {pesan}
          </p>
        </div>
        <p className="angka shrink-0 text-6xl leading-none font-extrabold">
          <span className={n === total ? "text-sah" : "text-api-teks"}>{n}</span>
          <span className="text-3xl text-tinta-2">/{total}</span>
        </p>
      </div>
      <div className="mt-3 grid grid-cols-6 gap-1" aria-hidden="true">
        {CEKLIS_MAKAN.map((c, i) => (
          <span
            key={c.id}
            className={`h-2 -skew-x-12 rounded-sm transition-colors ${i < n ? (n === total ? "bg-sah" : "bg-api") : "bg-garis"}`}
          />
        ))}
      </div>
      <ul className="mt-4 grid gap-2">
        {CEKLIS_MAKAN.map((c) => {
          const ok = cek.includes(c.id);
          return (
            <li key={c.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={ok}
                onClick={() => ubah(c.id)}
                className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-colors ${
                  ok ? "bg-sah-lembut" : "bg-matras hover:bg-garis"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg border-2 transition ${
                    ok ? "border-sah bg-sah text-white" : "border-anatomi"
                  }`}
                >
                  {ok && (
                    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m4 10.5 4 4 8-9" />
                    </svg>
                  )}
                </span>
                <span className="min-w-0">
                  <span className={`block font-bold ${ok ? "text-sah" : ""}`}>{c.judul}</span>
                  <span className="block text-sm text-tinta-2">{c.isi}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-tinta-2">Tersimpan di perangkat ini, dan mulai kosong lagi besok.</p>
    </section>
  );
}

/** Kartu tukar: depan makanan yang biasa, ketuk untuk melihat penggantinya. */
function KartuTukar({ t, buka, ubah }: { t: (typeof TUKAR)[number]; buka: boolean; ubah: () => void }) {
  return (
    <li>
      <button
        type="button"
        aria-expanded={buka}
        onClick={ubah}
        className={`flex h-full min-h-36 w-full flex-col rounded-3xl p-4 text-left transition-colors ${
          buka ? "bg-sah-lembut" : "bg-kertas hover:bg-api-lembut"
        }`}
      >
        <span className={`font-bold ${buka ? "text-tinta-2 line-through decoration-bata decoration-2" : "text-lg"}`}>{t.dari}</span>
        {buka ? (
          <>
            <span className="sr-only">ganti dengan</span>
            <span className="mt-2 flex items-start gap-2 text-lg font-bold">
              <svg viewBox="0 0 16 16" className="mt-1.5 h-4 w-4 shrink-0 text-sah" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
              {t.ke}
            </span>
            <span className="mt-2 text-sm text-tinta-2">{t.kenapa}</span>
          </>
        ) : (
          <span className="mt-auto flex items-center gap-1.5 pt-4 text-sm font-bold text-api-teks">
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 6h10l-3-3M14 10H4l3 3" />
            </svg>
            Tap to swap
          </span>
        )}
      </button>
    </li>
  );
}

export default function Makan() {
  const boleh = useWajibMasuk();
  const [aktif, setAktif] = useState(0);
  const [terbuka, setTerbuka] = useState<string[]>([]);
  if (!boleh) return <Memuat />;

  const b = PIRING[aktif];
  const semuaTerbuka = terbuka.length === TUKAR.length;

  return (
    <Shell lebar>
      <header className="grid gap-4 md:grid-cols-[1fr_20rem] md:items-end">
        <div>
          <h1 className="angka text-5xl font-extrabold">Food</h1>
          <p className="mt-2 max-w-prose text-tinta-2">
            Berat badan turun terutama dari makan, bukan dari latihan saja. Di sini cara makan yang gampang dijalankan,
            tanpa harus berhenti makan yang kamu suka.
          </p>
        </div>
        <MaskotBicara ekspresi="senang" kalimat={[tipsHariIni(), "Tukar pelan-pelan. Satu kebiasaan dulu minggu ini."]} />
        <Link
          href="/atur#makan"
          className="group flex items-center gap-3 rounded-2xl bg-sah-lembut px-4 py-3 font-bold md:col-span-2"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0 text-sah" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 8 2.5 8h-17S6 15 6 9z" />
            <path d="M10 20.5a2 2 0 0 0 4 0" />
          </svg>
          <span className="flex-1">Set meal reminders</span>
          <span className="hidden text-sm font-normal text-tinta-2 group-hover:text-tinta sm:inline">Breakfast, lunch, dinner</span>
        </Link>
      </header>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {/* Piring interaktif */}
        <section aria-labelledby="judul-piring" className="rounded-3xl bg-kertas p-5">
          <h2 id="judul-piring" className="angka text-3xl font-extrabold">
            Your plate
          </h2>
          <p className="mt-1 text-sm text-tinta-2">Isi Piringku dari Kemenkes, untuk sekali makan. Ketuk tiap bagian.</p>
          <div className="tetap-terang mt-4 flex justify-center">
            <Piring aktif={aktif} pilih={setAktif} />
          </div>
          <div role="group" aria-label="Bagian piring" className="mt-4 grid grid-cols-4 gap-1.5">
            {PIRING.map((p, i) => (
              <button
                key={p.nama}
                type="button"
                aria-pressed={i === aktif}
                onClick={() => setAktif(i)}
                className={`rounded-xl px-1 py-2 text-sm font-bold transition-colors ${
                  i === aktif ? "bg-tinta text-kertas" : "bg-matras hover:bg-garis"
                }`}
              >
                <span aria-hidden="true" className="mr-1 inline-block h-2.5 w-2.5 rounded-full ring-1 ring-tinta/25" style={{ background: p.warna }} />
                {p.nama}
              </button>
            ))}
          </div>
          <div className="mt-3 rounded-2xl bg-matras p-4" aria-live="polite">
            <p className="flex items-baseline justify-between gap-2">
              <span className="angka text-2xl font-extrabold">{b.nama}</span>
              <span className="text-sm font-bold text-tinta-2">{b.porsi}</span>
            </p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {b.contoh.map((c) => (
                <li key={c} className="rounded-full bg-kertas px-2.5 py-1 text-sm">
                  {c}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-tinta-2">{b.tips}</p>
          </div>
        </section>

        <CeklisHariIni />
      </div>

      {/* Tukar */}
      <section aria-labelledby="judul-tukar" className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="judul-tukar" className="angka text-3xl font-extrabold">
              Swap, don&apos;t ban
            </h2>
            <p className="mt-1 text-tinta-2">Larangan total biasanya cepat gagal. Ketuk kartunya untuk lihat gantinya.</p>
          </div>
          <button
            type="button"
            onClick={() => setTerbuka(semuaTerbuka ? [] : TUKAR.map((t) => t.dari))}
            className="rounded-full bg-kertas px-4 py-2 text-sm font-bold hover:bg-garis"
          >
            {semuaTerbuka ? "Hide all" : "Show all"}
          </button>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {TUKAR.map((t) => (
            <KartuTukar
              key={t.dari}
              t={t}
              buka={terbuka.includes(t.dari)}
              ubah={() => setTerbuka((x) => (x.includes(t.dari) ? x.filter((y) => y !== t.dari) : [...x, t.dari]))}
            />
          ))}
        </ul>
      </section>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        {/* Batas harian */}
        <section aria-labelledby="judul-batas" className="matras-garis rounded-3xl p-5 text-kertas">
          <h2 id="judul-batas" className="angka text-3xl font-extrabold">
            Daily limits
          </h2>
          <p className="mt-1 text-sm text-kertas/70">Batas Kemenkes per orang per hari, sudah termasuk yang ada di makanan jadi.</p>
          <ul className="mt-5 grid gap-4">
            {BATAS.map((x) => (
              <li key={x.nama} className="flex items-center gap-4">
                <span className="angka w-12 text-6xl leading-none font-extrabold text-api">{x.angka}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">
                    {x.nama} <span className="font-normal text-kertas/70">({x.gram})</span>
                  </span>
                  <span className="block text-sm text-kertas/70">{x.satuan} sehari</span>
                  <span className="mt-1.5 flex gap-1" aria-hidden="true">
                    {Array.from({ length: Number(x.angka) }, (_, i) => (
                      <span key={i} className="h-3 w-6 rounded-full bg-api/80" />
                    ))}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Sekitar latihan */}
        <section aria-labelledby="judul-latihan" className="rounded-3xl bg-kertas p-5">
          <h2 id="judul-latihan" className="angka text-3xl font-extrabold">
            Around your workout
          </h2>
          <ul className="mt-3 grid gap-3">
            {[
              ["Sebelum latihan pagi", "Latihan sebelum sarapan boleh, hasil beratnya sama saja. Kalau gampang pusing, makan pisang atau roti dulu, dan minum segelas air."],
              ["Sesudah latihan", "Makan seperti biasa, ada proteinnya. Tidak perlu minuman olahraga atau makan ekstra."],
              ["Udara panas", "Minum sedikit-sedikit sebelum dan sesudah latihan, terutama kalau keringat banyak."],
            ].map(([j, isi]) => (
              <li key={j} className="rounded-2xl bg-api-lembut p-3">
                <p className="font-bold">{j}</p>
                <p className="mt-0.5 text-sm text-tinta-2">{isi}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Larangan */}
      <section aria-labelledby="judul-larangan" className="mt-4 rounded-3xl bg-bata-lembut p-5">
        <h2 id="judul-larangan" className="angka text-3xl font-extrabold">
          Hard no
        </h2>
        <p className="mt-1 text-tinta-2">Yang ini jangan dicoba, walaupun kelihatannya cepat.</p>
        <ul className="mt-4 grid gap-4 md:grid-cols-2">
          {LARANGAN.map((l) => (
            <li key={l.judul} className="flex gap-3">
              <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0 text-bata" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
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

      <p className="mt-6 text-sm text-tinta-2">
        Punya diabetes, sedang hamil atau menyusui, atau pernah punya gangguan makan? Atur pola makan bersama dokter atau
        ahli gizi, jangan dari panduan umum ini.
      </p>
    </Shell>
  );
}
