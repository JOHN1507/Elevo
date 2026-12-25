"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiStreak } from "@/components/ApiStreak";
import { LAGU } from "@/lib/beat";
import { GIF } from "@/lib/gif";
import { ID_PROGRAM, PROGRAMS } from "@/lib/program";
import { teksKalori } from "@/lib/kalori";

const NAV_SEKSI = [
  { href: "#cara-kerja", label: "Cara kerja" },
  { href: "#program", label: "Program" },
  { href: "#nyala-beat", label: "Nyala Beat" },
  { href: "#panduan", label: "Panduan" },
  { href: "#aturan", label: "Aturan" },
];

const LANGKAH = [
  { judul: "Timbang badan", isi: "Berat badan wajib diisi sebelum latihan. Tidak ada timbangan? Isi perkiraanmu." },
  {
    judul: "Pilih program",
    isi: "Full Body 19 menit, Fat Burn 21 menit, Legs & Glutes 21 menit, atau Arms 17 menit, sudah termasuk pemanasan dan pendinginan. Semua tanpa alat.",
  },
  { judul: "Foto awal", isi: "Timer baru jalan setelah foto awal diambil, jadi jam mulainya tercatat jujur." },
  { judul: "Ikuti gerakan", isi: "Tiap gerakan ada contoh animasi, hitung mundur, dan jeda istirahat yang pas." },
  { judul: "Foto bukti & mood", isi: "Kirim tiga foto badan (depan, kiri, kanan) beserta mood sesudah latihan." },
  { judul: "Pemantau mengecek", isi: "Temanmu melihat durasi dan fotonya, lalu menyetujui atau minta ulang." },
];

const ATURAN = [
  {
    judul: "Durasi latihan inti penuh",
    isi: "Sesi sah kalau semua gerakan selesai sampai timer habis. Latihan inti minimal 10,5 menit (A), 12,5 menit (B), 12 menit (C), dan 9 menit (D).",
  },
  {
    judul: "Batas kirim pukul 23.59",
    isi: "Sesi yang belum dikirim sampai pukul 23.59 pada hari yang sama otomatis dianggap tidak sah.",
  },
  {
    judul: "Rest day & kartu bolong",
    isi: "Hari istirahat terjadwal tidak memutus streak. Kamu juga punya 2 kartu bolong tiap bulan.",
  },
  {
    judul: "Privasi foto terjaga",
    isi: "Foto bukti hanya bisa dilihat kamu dan pemantaumu, lalu terhapus otomatis setelah 6 bulan.",
  },
];

// Ringkasan riset (reports/Efektivitas latihan Elevo dan pantangan.md).
const HASIL = [
  {
    angka: "300–600",
    satuan: "kkal sehari",
    judul: "Makan lebih berpengaruh",
    isi: "Berat turun terutama dari makan sedikit di bawah kebutuhan, sekitar 300 sampai 600 kkal sehari. Target aman 0,5 sampai 1 kg per minggu.",
  },
  {
    angka: "+2.000",
    satuan: "langkah sehari",
    judul: "Jalan kaki dihitung",
    isi: "Tambah 2.000 sampai 3.000 langkah sehari. Pembakarannya hampir setara lima sesi latihan dalam seminggu.",
  },
  {
    angka: "7–8",
    satuan: "jam tidur",
    judul: "Tidur cukup setiap malam",
    isi: "Kurang tidur memicu rasa lapar berlebih, dan saat defisit kalori yang hilang lebih banyak otot daripada lemak.",
  },
  {
    angka: "100%",
    satuan: "seluruh badan",
    judul: "Latihan menjaga otot",
    isi: "Program C dan D tidak membakar lemak di paha atau lengan saja. Lemak turun dari seluruh badan, latihan menjaga ototnya tetap padat.",
  },
];

const PANTANGAN = [
  "Minuman manis tiap hari: es teh manis, boba, kopi susu gula aren. Satu gelas bisa 30 sampai 50 gram gula.",
  "Gorengan dan camilan kemasan setiap hari. Ganti dengan tempe, tahu, telur, atau buah.",
  "Diet ekstrem, puasa berhari-hari, atau tidak makan nasi sama sekali. Otot ikut hilang dan berat cepat naik lagi.",
  "Obat atau teh pelangsing. BPOM sering menemukan sibutramin yang berbahaya untuk jantung. Teh detoks hanya membuang air.",
  "Jaket sauna atau plastik saat latihan. Yang hilang cuma air, dan berbahaya di udara panas.",
  "Makan besar sebagai hadiah setelah latihan. Kalorinya biasanya jauh lebih banyak dari yang dibakar.",
];

const BERHENTI = [
  "Nyeri atau sesak di dada, pusing berat, atau terasa mau pingsan.",
  "Napas sesak tidak wajar, atau jantung berdebar tidak teratur.",
  "Nyeri tajam di sendi, bukan sekadar pegal otot biasa.",
  "Sedang demam atau badan pegal karena sakit. Istirahat dulu sampai pulih.",
];

// Papan skor di hero: angka yang benar-benar berlaku di aplikasi.
const SKOR = [
  { angka: "4", label: "program tanpa alat" },
  { angka: "5", label: "lagu Nyala Beat" },
  { angka: "17–21", label: "menit per sesi" },
  { angka: "2", label: "orang: kamu & pemantau" },
];

// Warna "nomor dada" tiap program.
const WARNA_PROGRAM = {
  A: "bg-api text-tinta",
  B: "bg-bata text-white",
  C: "bg-sah text-white",
  D: "bg-tinta text-kertas",
} as const;

const LANGKAH_PWA = {
  android: [
    "Buka Elevo di browser Chrome.",
    "Ketuk ikon titik tiga di pojok kanan atas.",
    "Pilih Tambahkan ke Layar Utama, lalu konfirmasi.",
  ],
  iphone: [
    "Buka Elevo di browser Safari.",
    "Ketuk tombol Bagikan (kotak dengan panah ke atas) di bawah.",
    "Pilih Tambahkan ke Layar Utama, lalu ketuk Tambah.",
  ],
} as const;

const TOMBOL_UTAMA =
  "inline-flex cursor-pointer items-center justify-center rounded-2xl bg-api px-6 py-4 text-lg font-bold text-tinta shadow-[0_5px_0_var(--color-api-gelap)] transition hover:brightness-105 active:translate-y-1 active:shadow-none";

const menit = (d: number) => `${String(Math.floor(d / 60)).padStart(2, "0")}:${String(Math.floor(d % 60)).padStart(2, "0")}`;

/** Lintasan lari: lajur melengkung di sudut kanan bawah hero, ikut melaju saat Nyala berlari. */
function Lintasan({ berlari }: { berlari: boolean }) {
  const R = [130, 165, 200, 235, 270];
  const cx = 420;
  const cy = 330;
  return (
    <svg
      viewBox="0 0 420 300"
      preserveAspectRatio="xMaxYMax meet"
      className="pointer-events-none absolute right-0 bottom-0 h-[62%] w-auto max-w-full md:h-[88%]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="lintasan-pudar" x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="1" />
        </linearGradient>
        <mask id="lintasan-mask">
          <rect width="420" height="300" fill="url(#lintasan-pudar)" />
        </mask>
      </defs>
      <g mask="url(#lintasan-mask)">
        <path
          d={`M${cx - R[R.length - 1]} ${cy} A${R[R.length - 1]} ${R[R.length - 1]} 0 0 1 ${cx} ${cy - R[R.length - 1]} V${cy - R[0]} A${R[0]} ${R[0]} 0 0 0 ${cx - R[0]} ${cy} Z`}
          fill="#d0603f"
          opacity="0.28"
        />
        {R.map((r) => (
          <path key={r} d={`M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx} ${cy - r}`} fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="2" />
        ))}
        {/* Garis putus-putus melaju di sepanjang lintasan saat Nyala sprint */}
        {berlari &&
          [148, 183, 218, 253].map((r, idx) => (
            <path
              key={r}
              d={`M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx} ${cy - r}`}
              fill="none"
              stroke="#ffd67a"
              strokeOpacity="0.45"
              strokeWidth="2.5"
              strokeDasharray="16 24"
              className="lintasan-gerak"
              style={{ animationDuration: `${0.52 + idx * 0.08}s` }}
            />
          ))}
        {R.slice(0, -1).map((r, i) => (
          <text
            key={r}
            x={cx - r - 25}
            y={292}
            fill="#fff"
            fillOpacity="0.45"
            fontSize="20"
            fontStyle="italic"
            fontWeight="800"
            fontFamily="var(--font-saira), sans-serif"
          >
            {4 - i}
          </text>
        ))}
        <path d={`M${cx - R[R.length - 1]} 262 H${cx - R[0]}`} stroke="#fff" strokeOpacity="0.55" strokeWidth="4" strokeDasharray="6 5" />
      </g>
    </svg>
  );
}

/** Pita kuning-hitam, untuk bagian keselamatan. */
function Pita() {
  return (
    <div
      aria-hidden="true"
      className="h-3 rounded-t-3xl"
      style={{ background: "repeating-linear-gradient(-45deg, #f2a20c 0 14px, #172a3a 14px 28px)" }}
    />
  );
}

const POSE_HERO = [
  { id: "lari", label: "Lari" },
  { id: "jack", label: "Jumping Jack" },
  { id: "barbel", label: "Barbel" },
] as const;

export default function Landing({ tamu = true }: { tamu?: boolean }) {
  const [filterProgram, setFilterProgram] = useState<"semua" | (typeof ID_PROGRAM)[number]>("semua");
  const [platformHp, setPlatformHp] = useState<"android" | "iphone">("android");
  const [poseHero, setPoseHero] = useState<(typeof POSE_HERO)[number]["id"]>("lari");

  // Ganti gerakan olahraga Nyala secara acak tiap beberapa detik supaya terasa hidup.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const jeda = 4200 + Math.random() * 2600;
    const t = setTimeout(() => {
      const pilihan = POSE_HERO.map((p) => p.id).filter((id) => id !== poseHero);
      setPoseHero(pilihan[Math.floor(Math.random() * pilihan.length)]);
    }, jeda);
    return () => clearTimeout(t);
  }, [poseHero]);

  const programTampil = filterProgram === "semua" ? ID_PROGRAM : [filterProgram];

  return (
    <div className="min-h-dvh pb-16">
      {/* Header lengket dengan menu lompat cepat */}
      <header className="sticky top-0 z-30 border-b border-garis bg-matras/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-5 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <Link href={tamu ? "/tentang" : "/menu"} className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-api text-tinta">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
                <path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4.5 2.7-6.5.6 2 1.5 3 2.3 3-.8-3 0-5.5 1-7.5z" />
              </svg>
            </span>
            <span className="angka text-3xl font-extrabold">Elevo</span>
          </Link>

          <nav aria-label="Menu halaman Tentang Elevo" className="hidden items-center gap-1 md:flex">
            {NAV_SEKSI.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="cursor-pointer rounded-full px-3.5 py-2 text-sm font-semibold text-tinta-2 transition hover:bg-kertas hover:text-tinta"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {tamu ? (
            <Link
              href="/masuk"
              className="inline-flex min-h-11 cursor-pointer items-center rounded-full bg-tinta px-4 py-2 text-sm font-bold text-kertas transition hover:opacity-90"
            >
              Masuk
            </Link>
          ) : (
            <Link
              href="/menu"
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-kertas px-4 py-2 text-sm font-bold text-tinta transition hover:bg-api-lembut"
            >
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12.5 5 7.5 10l5 5" />
              </svg>
              Menu
            </Link>
          )}
        </div>

        {/* Bar lompat cepat untuk layar HP */}
        <nav aria-label="Navigasi cepat mobile" className="mx-auto flex max-w-5xl gap-2 overflow-x-auto px-5 pb-2.5 md:hidden">
          {NAV_SEKSI.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="shrink-0 cursor-pointer rounded-full bg-kertas px-3.5 py-1.5 text-xs font-bold text-tinta-2 transition hover:bg-api-lembut hover:text-tinta"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-5xl px-5 pt-6">
        {/* Hero: lintasan lari dengan sorotan hangat di belakang maskot */}
        <section
          className="matras-garis relative isolate overflow-hidden rounded-[2rem] text-kertas"
          style={{
            backgroundImage:
              "radial-gradient(65% 85% at 86% 24%, rgb(242 162 12 / 0.24), transparent 65%), repeating-linear-gradient(0deg, rgb(255 255 255 / 0.028) 0 1px, transparent 1px 7px)",
          }}
        >
          <div className="relative grid gap-8 px-6 pt-8 pb-6 md:grid-cols-[1.45fr_1fr] md:px-10 md:pt-12 md:pb-8">
            <Lintasan berlari={poseHero === "lari"} />
            <div className="relative">
              <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-api ring-1 ring-white/10">
                <span aria-hidden="true" className="flex gap-1">
                  <span className="h-3 w-1 -skew-x-12 bg-api" />
                  <span className="h-3 w-1 -skew-x-12 bg-api/70" />
                  <span className="h-3 w-1 -skew-x-12 bg-api/40" />
                </span>
                Latihan bodyweight & dance cardio di rumah
              </p>
              <h1 className="angka mt-4 text-[3.2rem] leading-[0.95] font-extrabold md:text-[5.2rem]">
                Latihan 20 menit. Temanmu yang ngecek.
              </h1>
              <p className="mt-5 max-w-md text-base leading-relaxed text-kertas/80 md:text-lg">
                Kamu latihan sambil foto bukti, temanmu memastikan kamu benar-benar selesai. Bolos jadi lebih susah,
                konsisten jadi lebih ringan.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                {tamu ? (
                  <>
                    <Link href="/masuk?mode=daftar" className={TOMBOL_UTAMA}>
                      Buat akun gratis
                    </Link>
                    <Link
                      href="/masuk"
                      className="inline-flex cursor-pointer items-center justify-center rounded-2xl border-2 border-white/25 px-6 py-4 text-lg font-bold transition hover:bg-white/10"
                    >
                      Sudah punya akun
                    </Link>
                  </>
                ) : (
                  <>
                    <Link href="/latihan" className={TOMBOL_UTAMA}>
                      Mulai latihan
                    </Link>
                    <Link
                      href="/beat"
                      className="inline-flex cursor-pointer items-center justify-center rounded-2xl border-2 border-white/25 px-6 py-4 text-lg font-bold transition hover:bg-white/10"
                    >
                      Coba Nyala Beat
                    </Link>
                  </>
                )}
              </div>
            </div>
            <div className="relative flex flex-col items-center justify-end gap-3 md:items-end">
              <div key={poseHero} className="nyala-ganti">
                <div className={poseHero === "lari" ? "nyala-sprint" : undefined}>
                  <ApiStreak
                    streak={30}
                    pose={poseHero}
                    className="h-48 w-auto drop-shadow-[0_16px_26px_rgba(0,0,0,0.4)] md:h-64"
                  />
                </div>
              </div>
              <div
                className="inline-flex gap-1 rounded-full bg-black/45 p-1 ring-1 ring-white/15 backdrop-blur-sm"
                role="group"
                aria-label="Pilih gaya olahraga Nyala"
              >
                {POSE_HERO.map((p) => {
                  const aktif = poseHero === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPoseHero(p.id)}
                      aria-pressed={aktif}
                      className={`cursor-pointer rounded-full px-3 py-1 text-xs font-bold transition ${
                        aktif ? "bg-api text-tinta" : "text-kertas/75 hover:text-kertas"
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Papan skor */}
          <dl className="relative grid grid-cols-2 border-t border-white/15 bg-black/25 md:grid-cols-4">
            {SKOR.map((s, i) => (
              <div
                key={s.label}
                className={`px-5 py-4 md:px-8 ${i % 2 === 1 ? "border-l border-white/15" : ""} ${i > 1 ? "border-t border-white/15 md:border-t-0" : ""} ${i === 2 ? "md:border-l" : ""}`}
              >
                <dt className="sr-only">{s.label}</dt>
                <dd className="angka text-4xl font-extrabold text-api md:text-5xl">{s.angka}</dd>
                <dd className="mt-0.5 text-sm text-kertas/75">{s.label}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Cara kerja: enam langkah berurutan dari timbangan sampai dicek pemantau */}
        <section id="cara-kerja" aria-labelledby="judul-cara" className="mt-16 scroll-mt-28">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="judul-cara" className="angka text-4xl font-extrabold md:text-5xl">
                Cara kerjanya
              </h2>
              <p className="mt-2 max-w-prose text-tinta-2">Dari timbangan sampai disetujui pemantau, enam langkah berurutan.</p>
            </div>
          </div>
          <ol className="mt-6 grid gap-3.5 md:grid-cols-3">
            {LANGKAH.map((l, i) => {
              const akhir = i === LANGKAH.length - 1;
              return (
                <li
                  key={l.judul}
                  className={`relative overflow-hidden rounded-3xl p-5 pr-14 transition duration-200 ${
                    akhir ? "matras-garis text-kertas" : "bg-kertas hover:-translate-y-0.5"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`angka pointer-events-none absolute -top-2 right-3 text-[5.25rem] leading-none font-extrabold ${
                      akhir ? "text-api/30" : "text-api-lembut"
                    }`}
                  >
                    {i + 1}
                  </span>
                  <span className="sr-only">Langkah {i + 1}: </span>
                  <h3 className="relative text-lg font-bold">
                    {l.judul}
                    {akhir && (
                      <span className="ml-2 inline-block rounded-full bg-api px-2.5 py-0.5 align-middle text-xs font-bold text-tinta">
                        Finish
                      </span>
                    )}
                  </h3>
                  <p className={`relative mt-1.5 text-sm leading-relaxed ${akhir ? "text-kertas/80" : "text-tinta-2"}`}>{l.isi}</p>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Dua peran */}
        <section aria-labelledby="judul-peran" className="mt-16">
          <h2 id="judul-peran" className="angka text-4xl font-extrabold md:text-5xl">
            Satu yang latihan, satu yang memantau
          </h2>
          <p className="mt-2 max-w-prose text-tinta-2">Saling jaga komitmen supaya semangat tidak cuma bertahan di minggu pertama.</p>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-3xl bg-api-lembut p-6">
              <div className="flex items-center gap-3.5">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-api text-tinta">
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9Z" />
                  </svg>
                </span>
                <div>
                  <h3 className="text-xl font-bold">Yang latihan</h3>
                  <p className="text-xs font-semibold text-api-teks">Fokus gerak, kumpulkan streak</p>
                </div>
              </div>
              <ul className="mt-4 space-y-2 text-sm text-tinta-2">
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-api-teks" aria-hidden="true" />
                  <span>Atur jadwal sendiri, dapat pengingat 30 menit sebelum mulai.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-api-teks" aria-hidden="true" />
                  <span>Ikuti animasi gerakan, kirim foto bukti, dan pantau progres berat badan.</span>
                </li>
              </ul>
            </div>

            <div className="rounded-3xl bg-sah-lembut p-6">
              <div className="flex items-center gap-3.5">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sah text-white">
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </span>
                <div>
                  <h3 className="text-xl font-bold">Pemantau</h3>
                  <p className="text-xs font-semibold text-sah">Penjaga konsistensi dari jarak jauh</p>
                </div>
              </div>
              <ul className="mt-4 space-y-2 text-sm text-tinta-2">
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sah" aria-hidden="true" />
                  <span>Tersambung instan lewat kode 6 huruf dari temanmu.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sah" aria-hidden="true" />
                  <span>Dapat notifikasi saat latihan dimulai & selesai, lalu setujui atau minta ulang.</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Program: kartu bergaya nomor dada pelari + filter cepat */}
        <section id="program" aria-labelledby="judul-program" className="mt-16 scroll-mt-28">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="judul-program" className="angka text-4xl font-extrabold md:text-5xl">
                Empat program, tanpa alat
              </h2>
              <p className="mt-2 max-w-prose text-tinta-2">
                Hari kaki dan hari lengan bergantian, urutan program kaki bergeser tiap minggu supaya tidak monoton.
              </p>
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter program latihan">
              {(["semua", ...ID_PROGRAM] as const).map((kode) => {
                const aktif = filterProgram === kode;
                return (
                  <button
                    key={kode}
                    type="button"
                    onClick={() => setFilterProgram(kode)}
                    aria-pressed={aktif}
                    className={`min-h-10 cursor-pointer rounded-full px-4 py-1.5 text-sm font-bold transition ${
                      aktif ? "bg-tinta text-kertas" : "bg-kertas text-tinta-2 hover:bg-api-lembut hover:text-tinta"
                    }`}
                  >
                    {kode === "semua" ? "Semua" : `Program ${kode}`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`mt-6 grid gap-4 ${programTampil.length > 1 ? "md:grid-cols-2" : "max-w-2xl"}`}>
            {programTampil.map((id) => {
              const p = PROGRAMS[id];
              const gerakan = [...new Set(p.gerakan.filter((g) => !g.bagian).map((g) => g.nama.replace(/ \(sisi \d\)/, "")))];
              const contoh = gerakan.filter((g) => GIF[g]).slice(0, 3);
              return (
                <article key={id} className="overflow-hidden rounded-3xl bg-kertas transition duration-200 hover:-translate-y-0.5">
                  <div className={`flex items-center gap-4 px-5 py-4 ${WARNA_PROGRAM[id]}`}>
                    <span className="angka text-7xl leading-none font-extrabold">{id}</span>
                    <div className="min-w-0">
                      <h3 className="angka text-3xl leading-tight font-extrabold">{p.judul}</h3>
                      <p className="text-sm font-bold opacity-85">{p.ringkas}</p>
                    </div>
                  </div>
                  <dl className="grid grid-cols-3 divide-x divide-garis border-b border-garis text-center">
                    <div className="py-3">
                      <dt className="text-xs text-tinta-2">Durasi</dt>
                      <dd className="angka text-2xl font-extrabold">{p.menit} min</dd>
                    </div>
                    <div className="py-3">
                      <dt className="text-xs text-tinta-2">Gerakan inti</dt>
                      <dd className="angka text-2xl font-extrabold">{gerakan.length}</dd>
                    </div>
                    <div className="py-3">
                      <dt className="text-xs text-tinta-2">Kalori, 65 kg</dt>
                      <dd className="angka text-2xl font-extrabold">{teksKalori(p).replace(" kcal", "")}</dd>
                    </div>
                  </dl>
                  <ul className="grid grid-cols-3 gap-2.5 p-4">
                    {contoh.map((g) => (
                      <li key={g} className="tetap-terang">
                        <span className="block aspect-square overflow-hidden rounded-2xl bg-white p-1">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={GIF[g].url} alt="" loading="lazy" className="h-full w-full object-contain mix-blend-multiply" />
                        </span>
                        <span className="mt-1.5 block truncate text-xs font-medium text-tinta-2">{g}</span>
                      </li>
                    ))}
                  </ul>
                  <details className="group border-t border-garis">
                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-5 py-3 text-sm font-bold transition hover:bg-matras/50 [&::-webkit-details-marker]:hidden">
                      Lihat semua {gerakan.length} gerakan
                      <svg
                        viewBox="0 0 12 12"
                        className="h-3.5 w-3.5 transition duration-200 group-open:rotate-180"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                      >
                        <path d="m2 4 4 4 4-4" />
                      </svg>
                    </summary>
                    <ul className="columns-2 gap-6 px-5 pb-4 text-sm">
                      {gerakan.map((g) => (
                        <li key={g} className="break-inside-avoid border-b border-garis py-1.5">
                          {g}
                        </li>
                      ))}
                    </ul>
                  </details>
                </article>
              );
            })}
          </div>
          <p className="mt-4 max-w-prose text-sm text-tinta-2">
            Setiap program dibuka dengan pemanasan 3 menit tanpa lompat dan ditutup peregangan 2 menit. Gerakan yang
            melompat punya versi tanpa lompatan, dan push-up punya versi bertumpu lutut.
          </p>
        </section>

        {/* Sorotan fitur baru: Nyala Beat */}
        <section
          id="nyala-beat"
          aria-labelledby="judul-beat"
          className="matras-garis mt-16 scroll-mt-28 overflow-hidden rounded-[2rem] p-6 text-kertas md:p-10"
          style={{
            backgroundImage:
              "radial-gradient(70% 90% at 100% 0%, rgb(139 92 246 / 0.22), transparent 60%), radial-gradient(60% 80% at 0% 100%, rgb(242 162 12 / 0.18), transparent 60%), repeating-linear-gradient(0deg, rgb(255 255 255 / 0.028) 0 1px, transparent 1px 7px)",
          }}
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl">
              <span className="inline-block rounded-full bg-api px-3 py-1 text-xs font-bold text-tinta">
                Mode bonus · Beta
              </span>
              <h2 id="judul-beat" className="angka mt-3 text-4xl font-extrabold md:text-5xl">
                Nyala Beat, kardio seperti main game
              </h2>
              <p className="mt-2 text-kertas/80">
                Kamera depan membaca gerak tangan dan squat langsung di HP-mu tanpa merekam video. Pilih dari 5 lagu
                berdurasi ~4 menit dengan genre, melodi, dan pola gerak berbeda.
              </p>
            </div>
            {!tamu && (
              <Link href="/beat" className={TOMBOL_UTAMA}>
                Main Nyala Beat
              </Link>
            )}
          </div>

          <ul className="mt-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {LAGU.map((l) => (
              <li
                key={l.id}
                className="flex flex-col justify-between rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10"
              >
                <div>
                  <span className="inline-block h-1.5 w-8 rounded-full" style={{ backgroundColor: l.warna }} aria-hidden="true" />
                  <p className="mt-2.5 font-bold text-kertas">{l.judul}</p>
                  <p className="text-xs text-kertas/70">{l.genre}</p>
                </div>
                <div className="mt-4 flex items-baseline justify-between border-t border-white/10 pt-2.5">
                  <span className="angka text-2xl font-extrabold" style={{ color: l.warnaMuda }}>
                    {l.bpm}
                  </span>
                  <span className="text-xs text-kertas/65">{menit(l.durasi)}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Hasil dan pantangan */}
        <section id="panduan" aria-labelledby="judul-hasil" className="mt-16 scroll-mt-28">
          <h2 id="judul-hasil" className="angka text-4xl font-extrabold md:text-5xl">
            Supaya berat badan benar-benar turun
          </h2>
          <p className="mt-2 max-w-prose text-tinta-2">
            Latihan Elevo bagus untuk stamina, otot, dan kebiasaan. Tapi satu sesi membakar sekitar 50 sampai 140 kkal,
            kira-kira setara satu gorengan. Hasil nyata datang dari gabungan empat hal ini.
          </p>
          <dl className="mt-6 grid gap-3.5 sm:grid-cols-2">
            {HASIL.map((h) => (
              <div key={h.judul} className="rounded-3xl bg-kertas p-6 transition duration-200 hover:-translate-y-0.5">
                <p aria-hidden="true" className="flex items-baseline gap-2">
                  <span className="angka text-5xl font-extrabold text-api-teks">{h.angka}</span>
                  <span className="text-sm font-bold text-tinta-2">{h.satuan}</span>
                </p>
                <dt className="mt-2.5 text-lg font-bold">{h.judul}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-tinta-2">{h.isi}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="rounded-3xl bg-bata-lembut p-6">
              <h3 className="angka text-3xl font-extrabold">Pantangan sehari-hari</h3>
              <p className="mt-1 text-sm text-tinta-2">Kebiasaan kecil yang diam-diam menahan hasil latihanmu.</p>
              <ul className="mt-4 space-y-3 text-sm">
                {PANTANGAN.map((t) => (
                  <li key={t} className="flex gap-3">
                    <span aria-hidden="true" className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-bata text-white">
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                        <path d="M4.5 4.5 11.5 11.5M11.5 4.5 4.5 11.5" />
                      </svg>
                    </span>
                    <span className="leading-relaxed">{t}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="overflow-hidden rounded-3xl bg-kertas">
              <Pita />
              <div className="p-6">
                <h3 className="angka text-3xl font-extrabold">Berhenti latihan kalau</h3>
                <p className="mt-1 text-sm text-tinta-2">Keselamatan selalu lebih penting dari streak.</p>
                <ul className="mt-4 space-y-3 text-sm">
                  {BERHENTI.map((t) => (
                    <li key={t} className="flex gap-3">
                      <span aria-hidden="true" className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-api text-tinta">
                        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                          <path d="M8 4v4.5M8 11.5v.5" />
                        </svg>
                      </span>
                      <span className="leading-relaxed">{t}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-5 rounded-2xl bg-matras p-4 text-sm leading-relaxed text-tinta-2">
                  Punya penyakit jantung, tekanan darah tinggi, diabetes, sedang hamil, atau sakit sendi? Tanya dokter dulu
                  sebelum latihan yang melompat. Kalau keluhan di dada tidak hilang, telepon{" "}
                  <strong className="font-extrabold text-tinta">119</strong>.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Aturan */}
        <section id="aturan" aria-labelledby="judul-aturan" className="matras-garis mt-16 scroll-mt-28 rounded-[2rem] p-6 text-kertas md:p-10">
          <h2 id="judul-aturan" className="angka text-4xl font-extrabold md:text-5xl">
            Aturannya jelas dari awal
          </h2>
          <p className="mt-2 max-w-prose text-kertas/75">Tidak ada trik tersembunyi — ini kesepakatan yang sama-sama kita pegang.</p>
          <ul className="mt-6 grid gap-3.5 md:grid-cols-2">
            {ATURAN.map((a) => (
              <li key={a.judul} className="flex gap-3.5 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
                <svg
                  viewBox="0 0 20 20"
                  className="mt-0.5 h-5 w-5 shrink-0 text-api"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m4 10.5 4 4 8-9" />
                </svg>
                <div>
                  <p className="font-bold text-kertas">{a.judul}</p>
                  <p className="mt-1 text-sm leading-relaxed text-kertas/80">{a.isi}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Penutup: panduan pasang PWA interaktif Android / iPhone */}
        <section className="mt-16 grid items-center gap-8 rounded-[2rem] bg-api p-6 text-tinta md:grid-cols-[1.2fr_auto] md:p-10">
          <div>
            <h2 className="angka text-4xl font-extrabold md:text-5xl">Pasang di layar utama HP</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed md:text-base">
              Elevo jalan langsung di browser tanpa download dari Play Store atau App Store. Pasang ke layar utama
              supaya pengingat latihan bisa masuk.
            </p>

            <div className="mt-5 inline-flex gap-1.5 rounded-2xl bg-tinta/12 p-1" role="tablist" aria-label="Pilih jenis HP">
              {(
                [
                  ["android", "Android (Chrome)"],
                  ["iphone", "iPhone (Safari)"],
                ] as const
              ).map(([kode, label]) => {
                const aktif = platformHp === kode;
                return (
                  <button
                    key={kode}
                    type="button"
                    role="tab"
                    aria-selected={aktif}
                    onClick={() => setPlatformHp(kode)}
                    className={`min-h-10 cursor-pointer rounded-xl px-4 py-2 text-sm font-bold transition ${
                      aktif ? "bg-tinta text-white" : "text-tinta hover:bg-tinta/10"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <ol className="mt-4 space-y-2 text-sm font-semibold">
              {LANGKAH_PWA[platformHp].map((teks, idx) => (
                <li key={teks} className="flex items-start gap-2.5">
                  <span className="angka grid h-6 w-6 shrink-0 place-items-center rounded-full bg-tinta text-sm font-extrabold text-api">
                    {idx + 1}
                  </span>
                  <span className="pt-0.5">{teks}</span>
                </li>
              ))}
            </ol>

            {tamu && (
              <Link
                href="/masuk?mode=daftar"
                className="mt-6 inline-block cursor-pointer rounded-2xl bg-tinta px-6 py-4 text-lg font-bold text-white shadow-[0_5px_0_#0b1620] transition hover:opacity-95 active:translate-y-1 active:shadow-none"
              >
                Buat akun gratis
              </Link>
            )}
          </div>

          <svg viewBox="0 0 92 140" className="mx-auto hidden h-44 w-auto drop-shadow-[0_14px_20px_rgba(23,42,58,0.22)] md:block" aria-hidden="true">
            <rect x="6" y="4" width="80" height="132" rx="16" fill="#172a3a" />
            <rect x="34" y="10" width="24" height="3.5" rx="1.75" fill="#4b5d6b" />
            <rect x="13" y="19" width="66" height="102" rx="8" fill="#fde8bd" />
            <rect x="21" y="28" width="21" height="21" rx="6" fill="#f2a20c" />
            <path d="M31.5 32.5c.8 2.6 4 4 4 7.3a4 4 0 0 1-8 0c0-2 1.3-3 1.8-4.3.4 1.3 1 2 1.5 2-.5-2 0-3.6.7-5z" fill="#172a3a" />
            <rect x="50" y="28" width="21" height="21" rx="6" fill="#ffffff" />
            <rect x="21" y="57" width="21" height="21" rx="6" fill="#ffffff" />
            <rect x="50" y="57" width="21" height="21" rx="6" fill="#ffffff" />
            <rect x="21" y="88" width="50" height="22" rx="6" fill="#172a3a" fillOpacity="0.12" />
            <rect x="33" y="126" width="26" height="3.5" rx="1.75" fill="#4b5d6b" />
          </svg>
        </section>

        <footer className="mt-10 text-center text-sm text-tinta-2">Animasi gerakan: ExerciseDB</footer>
      </main>
    </div>
  );
}
