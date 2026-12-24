import Link from "next/link";
import { ApiStreak } from "@/components/ApiStreak";
import { GIF } from "@/lib/gif";
import { ID_PROGRAM, PROGRAMS } from "@/lib/program";
import { teksKalori } from "@/lib/kalori";

const LANGKAH = [
  { judul: "Timbang badan", isi: "Berat badan wajib diisi sebelum latihan. Tidak ada timbangan? Isi perkiraanmu." },
  { judul: "Pilih program", isi: "Full Body 19 menit, Fat Burn 21 menit, Legs & Glutes 21 menit, atau Arms 17 menit, sudah termasuk pemanasan dan pendinginan. Semua gerakan tanpa alat." },
  { judul: "Foto awal", isi: "Timer baru jalan setelah foto awal diambil, jadi jam mulainya tercatat." },
  { judul: "Ikuti gerakan", isi: "Tiap gerakan ada contoh animasinya, hitung mundur, dan jeda istirahat." },
  { judul: "Foto bukti, lalu kirim", isi: "Tiga foto badan (depan, kiri, kanan) dan mood sesudah latihan." },
  { judul: "Pemantau mengecek", isi: "Temanmu melihat durasi dan fotonya, lalu menyetujui atau minta ulang." },
];

const ATURAN = [
  "Sesi hanya sah kalau semua gerakan selesai sampai timer habis. Latihan intinya minimal 10,5 menit untuk Program A, 12,5 menit untuk Program B, 12 menit untuk Program C, dan 9 menit untuk Program D.",
  "Sesi yang belum dikirim sampai pukul 23.59 jadi tidak sah.",
  "Rest day tidak memutus streak. Kamu juga punya 2 kartu bolong tiap bulan.",
  "Foto hanya bisa dilihat kamu dan pemantaumu, dan terhapus otomatis setelah 6 bulan.",
];

// Ringkasan riset (reports/Efektivitas latihan Elevo dan pantangan.md).
const HASIL = [
  { angka: "300–600", satuan: "kkal sehari", judul: "Makan lebih berpengaruh", isi: "Berat turun terutama dari makan sedikit di bawah kebutuhan, sekitar 300 sampai 600 kkal sehari. Target aman 0,5 sampai 1 kg per minggu." },
  { angka: "+2.000", satuan: "langkah sehari", judul: "Jalan kaki dihitung", isi: "Tambah 2.000 sampai 3.000 langkah sehari. Pembakarannya hampir sama dengan lima sesi latihan seminggu." },
  { angka: "7–8", satuan: "jam tidur", judul: "Tidur 7 sampai 8 jam", isi: "Kurang tidur bikin lebih lapar, dan saat diet yang hilang lebih banyak otot daripada lemak." },
  { angka: "100%", satuan: "badan, bukan satu bagian", judul: "Latihan menjaga otot", isi: "Program C dan D tidak membakar lemak di paha atau lengan saja. Lemak turun dari seluruh badan, latihan menjaga ototnya tetap ada." },
];

const PANTANGAN = [
  "Minuman manis tiap hari: es teh manis, boba, kopi susu gula aren. Satu gelas bisa 30 sampai 50 gram gula.",
  "Gorengan dan camilan kemasan setiap hari. Ganti dengan tempe, tahu, telur, atau buah.",
  "Diet ekstrem, puasa berhari-hari, atau tidak makan nasi sama sekali. Ototnya ikut hilang dan berat cepat naik lagi.",
  "Obat atau teh pelangsing. BPOM sering menemukan sibutramin, yang berbahaya untuk jantung. Teh detoks hanya membuang air.",
  "Jaket sauna atau plastik saat latihan. Yang hilang cuma air, dan berbahaya di udara panas.",
  "Makan besar sebagai hadiah setelah latihan. Kalorinya biasanya lebih banyak dari yang dibakar.",
];

const BERHENTI = [
  "Nyeri atau sesak di dada, pusing berat, atau mau pingsan.",
  "Napas sesak tidak wajar, atau jantung berdebar tidak teratur.",
  "Nyeri tajam di sendi, bukan sekadar pegal otot.",
  "Sedang demam atau badan pegal karena sakit. Istirahat dulu.",
];

// Papan skor di hero: angka yang benar-benar berlaku di aplikasi.
const SKOR = [
  { angka: "4", label: "program" },
  { angka: "17–21", label: "menit per sesi" },
  { angka: "0", label: "alat" },
  { angka: "2", label: "orang: kamu dan pemantau" },
];

// Warna "nomor dada" tiap program.
const WARNA_PROGRAM = {
  A: "bg-api text-tinta",
  B: "bg-bata text-white",
  C: "bg-sah text-white",
  D: "bg-tinta text-kertas",
} as const;

const TOMBOL_UTAMA =
  "rounded-2xl bg-api px-6 py-4 text-lg font-bold text-tinta shadow-[0_5px_0_var(--color-api-gelap)] transition active:translate-y-1 active:shadow-none";

/** Lintasan lari: lajur melengkung di sudut kanan bawah hero, dengan nomor lajur dan garis start. */
function Lintasan() {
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
          <path key={r} d={`M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx} ${cy - r}`} fill="none" stroke="#fff" strokeOpacity="0.3" strokeWidth="2" />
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
        {/* garis start */}
        <path d={`M${cx - R[R.length - 1]} 262 H${cx - R[0]}`} stroke="#fff" strokeOpacity="0.55" strokeWidth="4" strokeDasharray="6 5" transform={`rotate(0)`} />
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

export default function Landing({ tamu = true }: { tamu?: boolean }) {
  return (
    <div className="mx-auto w-full max-w-5xl px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-16">
      <header className="flex items-center justify-between">
        <p className="angka text-3xl font-extrabold">Elevo</p>
        {tamu ? (
          <Link href="/masuk" className="rounded-full px-4 py-2 font-bold hover:bg-kertas">
            Masuk
          </Link>
        ) : (
          <Link href="/menu" className="rounded-full px-4 py-2 font-bold hover:bg-kertas">
            Kembali ke Menu
          </Link>
        )}
      </header>

      {/* Hero: lintasan lari */}
      <section className="matras-garis relative mt-5 isolate overflow-hidden rounded-[2rem] text-kertas">
        <div className="relative grid gap-6 px-6 pt-8 pb-6 md:grid-cols-[1.4fr_1fr] md:px-10 md:pt-12">
          <Lintasan />
          <div className="relative">
            <p className="flex items-center gap-2 text-sm font-bold text-api">
              <span aria-hidden="true" className="flex gap-1">
                <span className="h-4 w-1.5 -skew-x-12 bg-api" />
                <span className="h-4 w-1.5 -skew-x-12 bg-api/70" />
                <span className="h-4 w-1.5 -skew-x-12 bg-api/40" />
              </span>
              Latihan bodyweight di rumah
            </p>
            <h1 className="angka mt-3 text-[3.4rem] leading-[0.95] font-extrabold md:text-[5.5rem]">
              Latihan 20 menit. Temanmu yang ngecek.
            </h1>
            <p className="mt-5 max-w-md text-lg text-kertas/80">
              Kamu latihan sambil foto bukti, temanmu memastikan kamu benar-benar latihan. Bolos jadi lebih susah.
            </p>
            {tamu && (
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/masuk?mode=daftar" className={TOMBOL_UTAMA}>
                  Buat akun gratis
                </Link>
                <Link href="/masuk" className="rounded-2xl border-2 border-white/25 px-6 py-4 text-lg font-bold">
                  Sudah punya akun
                </Link>
              </div>
            )}
          </div>
          <div className="relative flex items-end justify-center md:justify-end">
            <ApiStreak streak={30} pose="sapa" className="h-44 w-auto md:h-60" />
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
              <dd className="text-sm text-kertas/70">{s.label}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Cara kerja: urutan sungguhan, digambar sebagai lajur dari start sampai finish */}
      <section aria-labelledby="judul-cara" className="mt-16">
        <h2 id="judul-cara" className="angka text-4xl font-extrabold md:text-5xl">
          Cara kerjanya
        </h2>
        <p className="mt-2 max-w-prose text-tinta-2">Dari timbangan sampai dicek pemantau, enam langkah.</p>
        <ol className="mt-6 grid gap-3 md:grid-cols-3">
          {LANGKAH.map((l, i) => (
            <li
              key={l.judul}
              className={`relative overflow-hidden rounded-3xl p-5 pr-14 ${i === LANGKAH.length - 1 ? "matras-garis text-kertas" : "bg-kertas"}`}
            >
              <span
                aria-hidden="true"
                className={`angka pointer-events-none absolute -top-3 right-3 text-[5.5rem] leading-none font-extrabold ${
                  i === LANGKAH.length - 1 ? "text-api/30" : "text-api-lembut"
                }`}
              >
                {i + 1}
              </span>
              <span className="sr-only">Langkah {i + 1}: </span>
              <h3 className="relative text-lg font-bold">
                {l.judul}
                {i === LANGKAH.length - 1 && (
                  <span className="ml-2 inline-block rounded-full bg-api px-2 py-0.5 align-middle text-xs font-bold text-tinta">
                    Finish
                  </span>
                )}
              </h3>
              <p className={`relative mt-1 ${i === LANGKAH.length - 1 ? "text-kertas/75" : "text-tinta-2"}`}>{l.isi}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Dua peran */}
      <section aria-labelledby="judul-peran" className="mt-16">
        <h2 id="judul-peran" className="angka text-4xl font-extrabold md:text-5xl">
          Satu yang latihan, satu yang memantau
        </h2>
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          <div className="flex gap-4 rounded-3xl bg-api-lembut p-5">
            <svg viewBox="0 0 24 24" className="h-10 w-10 shrink-0 text-api-teks" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9Z" />
            </svg>
            <div>
              <h3 className="text-xl font-bold">Yang latihan</h3>
              <p className="mt-1 text-tinta-2">
                Atur jadwal, ikuti programnya, kirim bukti. Streak naik setiap jadwal yang beres. Pengingat datang 30
                menit sebelum jadwal.
              </p>
            </div>
          </div>
          <div className="flex gap-4 rounded-3xl bg-sah-lembut p-5">
            <svg viewBox="0 0 24 24" className="h-10 w-10 shrink-0 text-sah" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            <div>
              <h3 className="text-xl font-bold">Pemantau</h3>
              <p className="mt-1 text-tinta-2">
                Tersambung lewat kode 6 huruf dari temanmu. Dapat notifikasi saat dia mulai dan selesai latihan, lalu
                setujui atau minta ulang sesinya.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Program: kartu bergaya nomor dada pelari */}
      <section aria-labelledby="judul-program" className="mt-16">
        <h2 id="judul-program" className="angka text-4xl font-extrabold md:text-5xl">
          Empat program, tanpa alat
        </h2>
        <p className="mt-2 max-w-prose text-tinta-2">
          Hari kaki dan hari lengan bergantian, dan urutan program kaki bergeser tiap minggu supaya tidak monoton.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {ID_PROGRAM.map((id) => {
            const p = PROGRAMS[id];
            const gerakan = [...new Set(p.gerakan.filter((g) => !g.bagian).map((g) => g.nama.replace(/ \(sisi \d\)/, "")))];
            const contoh = gerakan.filter((g) => GIF[g]).slice(0, 3);
            return (
              <article key={id} className="overflow-hidden rounded-3xl bg-kertas">
                <div className={`flex items-center gap-4 px-5 py-4 ${WARNA_PROGRAM[id]}`}>
                  <span className="angka text-7xl leading-none font-extrabold">{id}</span>
                  <div className="min-w-0">
                    <h3 className="angka text-3xl leading-tight font-extrabold">{p.judul}</h3>
                    <p className="text-sm font-bold opacity-80">{p.ringkas}</p>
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
                <ul className="grid grid-cols-3 gap-2 p-4">
                  {contoh.map((g) => (
                    <li key={g} className="tetap-terang">
                      <span className="block aspect-square overflow-hidden rounded-2xl bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={GIF[g].url} alt="" loading="lazy" className="h-full w-full object-contain mix-blend-multiply" />
                      </span>
                      <span className="mt-1 block truncate text-xs text-tinta-2">{g}</span>
                    </li>
                  ))}
                </ul>
                <details className="group border-t border-garis">
                  <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-3 font-bold [&::-webkit-details-marker]:hidden">
                    Semua {gerakan.length} gerakan
                    <svg viewBox="0 0 12 12" className="h-3 w-3 transition group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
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
          Setiap program dibuka dengan pemanasan 3 menit tanpa lompat, dan ditutup dengan peregangan 2 menit. Gerakan yang
          melompat punya versi tanpa lompatan, dan push-up punya versi bertumpu lutut. Kalori adalah perkiraan.
        </p>
      </section>

      {/* Hasil dan pantangan */}
      <section aria-labelledby="judul-hasil" className="mt-16">
        <h2 id="judul-hasil" className="angka text-4xl font-extrabold md:text-5xl">
          Supaya berat badan benar-benar turun
        </h2>
        <p className="mt-2 max-w-prose text-tinta-2">
          Latihan Elevo bagus untuk stamina, otot, dan kebiasaan. Tapi satu sesi hanya membakar sekitar 50 sampai 140 kkal,
          kira-kira setara satu gorengan. Hasilnya datang dari gabungan empat hal ini.
        </p>
        <dl className="mt-6 grid gap-3 sm:grid-cols-2">
          {HASIL.map((h) => (
            <div key={h.judul} className="rounded-3xl bg-kertas p-5">
              <p aria-hidden="true" className="flex items-baseline gap-2">
                <span className="angka text-5xl font-extrabold text-api-teks">{h.angka}</span>
                <span className="text-sm font-bold text-tinta-2">{h.satuan}</span>
              </p>
              <dt className="mt-2 font-bold">{h.judul}</dt>
              <dd className="mt-1 text-tinta-2">{h.isi}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-3xl bg-bata-lembut p-5">
            <h3 className="angka text-3xl font-extrabold">Pantangan sehari-hari</h3>
            <ul className="mt-3 space-y-3">
              {PANTANGAN.map((t) => (
                <li key={t} className="flex gap-3">
                  <span aria-hidden="true" className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-bata text-sm font-bold text-white">
                    ✕
                  </span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="overflow-hidden rounded-3xl bg-kertas">
            <Pita />
            <div className="p-5">
              <h3 className="angka text-3xl font-extrabold">Berhenti latihan kalau</h3>
              <ul className="mt-3 space-y-3">
                {BERHENTI.map((t) => (
                  <li key={t} className="flex gap-3">
                    <span aria-hidden="true" className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-api text-sm font-extrabold text-tinta">
                      !
                    </span>
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 rounded-2xl bg-matras p-3 text-sm text-tinta-2">
                Punya penyakit jantung, tekanan darah tinggi, diabetes, sedang hamil, atau sakit sendi? Tanya dokter dulu
                sebelum latihan yang melompat. Kalau keluhan di dada tidak hilang, telepon <strong className="text-tinta">119</strong>.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Aturan */}
      <section aria-labelledby="judul-aturan" className="matras-garis mt-16 rounded-[2rem] p-6 text-kertas md:p-10">
        <h2 id="judul-aturan" className="angka text-4xl font-extrabold md:text-5xl">
          Aturannya jelas dari awal
        </h2>
        <ul className="mt-5 grid gap-3 md:grid-cols-2">
          {ATURAN.map((a) => (
            <li key={a} className="flex gap-3 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
              <svg viewBox="0 0 20 20" className="mt-0.5 h-5 w-5 shrink-0 text-api" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m4 10.5 4 4 8-9" />
              </svg>
              <span className="text-kertas/85">{a}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Penutup */}
      <section className="mt-16 grid items-center gap-6 rounded-[2rem] bg-api p-6 text-tinta md:grid-cols-[1fr_auto] md:p-10">
        <div>
          <h2 className="angka text-4xl font-extrabold md:text-5xl">Pasang di layar utama HP</h2>
          <p className="mt-3 max-w-xl">
            Elevo jalan di browser, tanpa download dari Play Store atau App Store. Buka di Chrome (Android) atau Safari
            (iPhone), lalu pilih <strong>Tambahkan ke Layar Utama</strong> supaya notifikasi pengingat bisa masuk.
          </p>
          {tamu && (
            <Link
              href="/masuk?mode=daftar"
              className="mt-6 inline-block rounded-2xl bg-tinta px-6 py-4 text-lg font-bold text-white shadow-[0_5px_0_#0b1620] transition active:translate-y-1 active:shadow-none"
            >
              Buat akun gratis
            </Link>
          )}
        </div>
        <svg viewBox="0 0 80 120" className="mx-auto hidden h-36 w-auto md:block" aria-hidden="true">
          <rect x="4" y="4" width="72" height="112" rx="14" fill="#172a3a" />
          <rect x="11" y="14" width="58" height="88" rx="6" fill="#fde8bd" />
          <rect x="18" y="22" width="18" height="18" rx="5" fill="#f2a20c" />
          <rect x="44" y="22" width="18" height="18" rx="5" fill="#fff" />
          <rect x="18" y="48" width="18" height="18" rx="5" fill="#fff" />
          <rect x="44" y="48" width="18" height="18" rx="5" fill="#fff" />
        </svg>
      </section>

      <footer className="mt-10 text-center text-sm text-tinta-2">Animasi gerakan: ExerciseDB</footer>
    </div>
  );
}
