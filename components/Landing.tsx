import Link from "next/link";
import { Api, Figur } from "@/components/ui";
import { PROGRAMS } from "@/lib/program";

const LANGKAH = [
  { judul: "Pilih program", isi: "Program A 13 menit atau Program B 15 menit. Semua gerakan tanpa alat." },
  { judul: "Foto awal", isi: "Timer baru jalan setelah foto awal diambil, jadi jam mulainya tercatat." },
  { judul: "Ikuti gerakan", isi: "Tiap gerakan ada contoh animasinya, hitung mundur, dan jeda istirahat." },
  { judul: "Foto bukti, lalu kirim", isi: "Tiga foto badan (depan, kiri, kanan), berat badan, dan mood sesudah latihan." },
  { judul: "Pemantau mengecek", isi: "Temanmu melihat durasi dan fotonya, lalu menyetujui atau minta ulang." },
];

const ATURAN = [
  "Sesi hanya sah kalau durasi minimal tercapai: 10,5 menit untuk Program A, 12,5 menit untuk Program B.",
  "Sesi yang belum dikirim sampai pukul 23.59 jadi tidak sah.",
  "Rest day tidak memutus streak. Kamu juga punya 2 kartu bolong tiap bulan.",
  "Foto hanya bisa dilihat kamu dan pemantaumu, dan terhapus otomatis setelah 6 bulan.",
];

// Contoh minggu di panel hero: s = sah, h = hari ini, r = rest day, n = nanti.
const CONTOH_MINGGU = [
  ["Sen", "s"],
  ["Sel", "s"],
  ["Rab", "h"],
  ["Kam", "r"],
  ["Jum", "n"],
  ["Sab", "n"],
  ["Min", "r"],
] as const;

export default function Landing({ tamu = true }: { tamu?: boolean }) {
  return (
    <div className="mx-auto w-full max-w-5xl px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-16">
      <header className="flex items-center justify-between">
        <p className="angka text-3xl font-extrabold">elevo</p>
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

      {/* Hero */}
      <section className="matras-garis mt-5 grid gap-8 overflow-hidden rounded-[2rem] px-6 pt-8 pb-7 text-kertas md:grid-cols-[1.3fr_1fr] md:px-10 md:py-12">
        <div>
          <h1 className="angka text-[3.6rem] font-extrabold md:text-[5.5rem]">
            Latihan 13 menit. Temanmu yang ngecek.
          </h1>
          <p className="mt-5 max-w-md text-lg text-kertas/80">
            Elevo untuk latihan bodyweight di rumah. Kamu latihan sambil foto bukti, temanmu memastikan kamu
            benar-benar latihan. Bolos jadi lebih susah.
          </p>
          {tamu && (
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/masuk?mode=daftar"
                className="rounded-2xl bg-api px-6 py-4 text-lg font-bold text-tinta shadow-[0_5px_0_var(--color-api-gelap)] transition active:translate-y-1 active:shadow-none"
              >
                Buat akun gratis
              </Link>
              <Link href="/masuk" className="rounded-2xl border-2 border-white/25 px-6 py-4 text-lg font-bold">
                Sudah punya akun
              </Link>
            </div>
          )}
        </div>

        {/* Contoh layar streak */}
        <figure className="self-end rounded-3xl bg-white/[0.06] p-5 ring-1 ring-white/10" aria-label="Contoh tampilan streak">
          <div className="flex items-end justify-between">
            <div>
              <p className="angka text-8xl font-extrabold">30</p>
              <p className="mt-1 font-bold">hari jadwal beruntun</p>
            </div>
            <Api nyala className="h-24 w-auto" />
          </div>
          <ol className="mt-5 grid grid-cols-7 gap-1.5" aria-hidden="true">
            {CONTOH_MINGGU.map(([h, k]) => (
              <li key={h} className="text-center">
                <span className={`text-xs ${k === "h" ? "font-bold text-api" : "text-kertas/60"}`}>{h}</span>
                <span
                  className={`mt-1 block aspect-square rounded-lg ${
                    k === "s"
                      ? "bg-api"
                      : k === "h"
                        ? "bg-white/10 ring-2 ring-api"
                        : k === "r"
                          ? "border-2 border-dashed border-white/20"
                          : "bg-white/10"
                  }`}
                />
              </li>
            ))}
          </ol>
        </figure>
      </section>

      {/* Cara kerja */}
      <section aria-labelledby="judul-cara" className="mt-16">
        <h2 id="judul-cara" className="angka text-5xl font-extrabold">
          Cara kerjanya
        </h2>
        <ol className="mt-6 grid gap-3 md:grid-cols-5">
          {LANGKAH.map((l, i) => (
            <li key={l.judul} className="flex gap-4 rounded-3xl bg-kertas p-5 md:flex-col md:gap-2">
              <span className="angka w-8 shrink-0 text-5xl font-extrabold text-api-gelap">{i + 1}</span>
              <div>
                <h3 className="text-lg font-bold">{l.judul}</h3>
                <p className="mt-1 text-tinta-2">{l.isi}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Dua peran */}
      <section aria-labelledby="judul-peran" className="mt-16">
        <h2 id="judul-peran" className="angka text-5xl font-extrabold">
          Satu yang latihan, satu yang memantau
        </h2>
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          <div className="flex gap-4 rounded-3xl bg-kertas p-5">
            <Figur gerak className="h-28 w-auto shrink-0" />
            <div>
              <h3 className="text-xl font-bold">Yang latihan</h3>
              <p className="mt-1 text-tinta-2">
                Atur jadwal, ikuti programnya, kirim bukti. Streak naik setiap jadwal yang beres. Pengingat datang 30
                menit sebelum jadwal.
              </p>
            </div>
          </div>
          <div className="flex gap-4 rounded-3xl bg-kertas p-5">
            <svg viewBox="0 0 24 24" className="h-28 w-20 shrink-0 text-tinta" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" />
              <circle cx="12" cy="12" r="3" fill="var(--color-api)" stroke="none" />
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

      {/* Program */}
      <section aria-labelledby="judul-program" className="mt-16">
        <h2 id="judul-program" className="angka text-5xl font-extrabold">
          Dua program, tanpa alat
        </h2>
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          {(["A", "B"] as const).map((id) => {
            const p = PROGRAMS[id];
            const gerakan = [...new Set(p.gerakan.map((g) => g.nama.replace(/ \(sisi \d\)/, "")))];
            return (
              <article key={id} className="rounded-3xl bg-kertas p-5">
                <div className="flex items-end gap-4">
                  <span className="angka text-7xl font-extrabold">{p.menit}&prime;</span>
                  <div>
                    <h3 className="text-xl font-bold">
                      Program {id}: {p.judul}
                    </h3>
                    <p className="text-tinta-2">{p.ringkas}</p>
                  </div>
                </div>
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {gerakan.map((g) => (
                    <li key={g} className="rounded-full bg-matras px-3 py-1 text-sm">
                      {g}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
        <p className="mt-3 text-tinta-2">Gerakan yang melompat punya versi tanpa lompatan.</p>
      </section>

      {/* Aturan */}
      <section aria-labelledby="judul-aturan" className="mt-16">
        <h2 id="judul-aturan" className="angka text-5xl font-extrabold">
          Aturannya jelas dari awal
        </h2>
        <ul className="mt-6 grid gap-3 md:grid-cols-2">
          {ATURAN.map((a) => (
            <li key={a} className="flex gap-3 rounded-3xl bg-kertas p-5">
              <svg viewBox="0 0 16 16" className="mt-1 h-5 w-5 shrink-0" fill="none" stroke="var(--color-sah)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3.5 8.5l3 3 6-7" />
              </svg>
              <span>{a}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Penutup */}
      <section className="matras-garis mt-16 rounded-[2rem] px-6 py-8 text-kertas md:px-10">
        <h2 className="angka text-5xl font-extrabold">Pasang di layar utama HP</h2>
        <p className="mt-3 max-w-xl text-kertas/80">
          Elevo jalan di browser, tanpa download dari Play Store atau App Store. Buka di Chrome (Android) atau Safari
          (iPhone), lalu pilih <strong className="text-kertas">Tambahkan ke Layar Utama</strong> supaya notifikasi
          pengingat bisa masuk.
        </p>
        {tamu && (
          <Link
            href="/masuk?mode=daftar"
            className="mt-6 inline-block rounded-2xl bg-api px-6 py-4 text-lg font-bold text-tinta shadow-[0_5px_0_var(--color-api-gelap)] transition active:translate-y-1 active:shadow-none"
          >
            Buat akun gratis
          </Link>
        )}
      </section>

      <footer className="mt-10 text-center text-sm text-tinta-2">Animasi gerakan: ExerciseDB</footer>
    </div>
  );
}
