import Link from "next/link";
import { Api } from "@/components/ui";
import { ID_PROGRAM, PROGRAMS } from "@/lib/program";

const LANGKAH = [
  { judul: "Timbang badan", isi: "Berat badan wajib diisi sebelum latihan. Tidak ada timbangan? Isi perkiraanmu." },
  { judul: "Pilih program", isi: "Full Body 13 menit, Fat Burn 15 menit, Kaki dan Bokong 15 menit, atau Lengan 12 menit. Semua gerakan tanpa alat." },
  { judul: "Foto awal", isi: "Timer baru jalan setelah foto awal diambil, jadi jam mulainya tercatat." },
  { judul: "Ikuti gerakan", isi: "Tiap gerakan ada contoh animasinya, hitung mundur, dan jeda istirahat." },
  { judul: "Foto bukti, lalu kirim", isi: "Tiga foto badan (depan, kiri, kanan) dan mood sesudah latihan." },
  { judul: "Pemantau mengecek", isi: "Temanmu melihat durasi dan fotonya, lalu menyetujui atau minta ulang." },
];

const ATURAN = [
  "Sesi hanya sah kalau durasi minimal tercapai: 10,5 menit untuk Program A, 12,5 menit untuk Program B, 12 menit untuk Program C, 9 menit untuk Program D.",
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

      {/* Cara kerja: urutan sungguhan, jadi bernomor dan bergaris seperti linimasa */}
      <section aria-labelledby="judul-cara" className="mt-16 grid gap-6 md:grid-cols-[16rem_1fr] md:gap-12">
        <h2 id="judul-cara" className="angka text-4xl font-extrabold md:text-5xl">
          Cara kerjanya
        </h2>
        <ol className="relative">
          {LANGKAH.map((l, i) => (
            <li key={l.judul} className="relative flex gap-5 pb-7 last:pb-0">
              {i < LANGKAH.length - 1 && (
                <span aria-hidden="true" className="absolute top-10 bottom-0 left-[1.125rem] w-0.5 bg-tinta/15" />
              )}
              <span className="angka relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-tinta text-xl font-extrabold text-kertas">
                {i + 1}
              </span>
              <div className="pt-1">
                <h3 className="text-lg font-bold">{l.judul}</h3>
                <p className="mt-1 max-w-prose text-tinta-2">{l.isi}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Dua peran */}
      <section aria-labelledby="judul-peran" className="mt-16 border-t border-tinta/15 pt-10">
        <h2 id="judul-peran" className="angka text-4xl font-extrabold md:text-5xl">
          Satu yang latihan, satu yang memantau
        </h2>
        <div className="mt-6 grid gap-6 md:grid-cols-2 md:gap-0 md:divide-x md:divide-tinta/15">
          <div className="md:pr-8">
            <h3 className="text-xl font-bold">Yang latihan</h3>
            <p className="mt-1 max-w-prose text-tinta-2">
              Atur jadwal, ikuti programnya, kirim bukti. Streak naik setiap jadwal yang beres. Pengingat datang 30
              menit sebelum jadwal.
            </p>
          </div>
          <div className="md:pl-8">
            <h3 className="text-xl font-bold">Pemantau</h3>
            <p className="mt-1 max-w-prose text-tinta-2">
              Tersambung lewat kode 6 huruf dari temanmu. Dapat notifikasi saat dia mulai dan selesai latihan, lalu
              setujui atau minta ulang sesinya.
            </p>
          </div>
        </div>
      </section>

      {/* Program */}
      <section aria-labelledby="judul-program" className="mt-16 border-t border-tinta/15 pt-10">
        <h2 id="judul-program" className="angka text-4xl font-extrabold md:text-5xl">
          Empat program, tanpa alat
        </h2>
        <div className="mt-6 grid gap-10 md:grid-cols-2">
          {ID_PROGRAM.map((id) => {
            const p = PROGRAMS[id];
            const gerakan = [...new Set(p.gerakan.map((g) => g.nama.replace(/ \(sisi \d\)/, "")))];
            return (
              <article key={id}>
                <div className="flex items-end gap-4 border-b-2 border-tinta pb-3">
                  <span className="angka text-7xl leading-none font-extrabold">{p.menit}&prime;</span>
                  <div>
                    <h3 className="text-xl font-bold">
                      Program {id}: {p.judul}
                    </h3>
                    <p className="text-tinta-2">{p.ringkas}</p>
                  </div>
                </div>
                <ul className="mt-3 columns-2 gap-6 text-sm">
                  {gerakan.map((g) => (
                    <li key={g} className="break-inside-avoid border-b border-tinta/10 py-1.5">
                      {g}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
        <p className="mt-4 text-tinta-2">Gerakan yang melompat punya versi tanpa lompatan, dan push-up punya versi bertumpu lutut.</p>
      </section>

      {/* Aturan */}
      <section aria-labelledby="judul-aturan" className="mt-16 grid gap-6 border-t border-tinta/15 pt-10 md:grid-cols-[16rem_1fr] md:gap-12">
        <h2 id="judul-aturan" className="angka text-4xl font-extrabold md:text-5xl">
          Aturannya jelas dari awal
        </h2>
        <ul className="divide-y divide-tinta/10 border-y border-tinta/10">
          {ATURAN.map((a) => (
            <li key={a} className="max-w-prose py-3">
              {a}
            </li>
          ))}
        </ul>
      </section>

      {/* Penutup */}
      <section className="mt-16 border-t border-tinta/15 pt-10">
        <h2 className="angka text-4xl font-extrabold md:text-5xl">Pasang di layar utama HP</h2>
        <p className="mt-3 max-w-xl text-tinta-2">
          Elevo jalan di browser, tanpa download dari Play Store atau App Store. Buka di Chrome (Android) atau Safari
          (iPhone), lalu pilih <strong className="text-tinta">Tambahkan ke Layar Utama</strong> supaya notifikasi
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
