"use client";

import Link from "next/link";
import { useAkun, useWajibMasuk } from "@/components/Akun";
import { Api, Memuat, Shell } from "@/components/ui";
import { useRiwayat } from "@/components/useRiwayat";
import { HARI_JADWAL, STATUS_SAH, hitungStreak, sameDay } from "@/lib/data";
import { sb } from "@/lib/supabase";

type Item = { href: string; judul: string; isi: string; ikon: React.ReactNode; angka?: number };

const IKON = {
  mulai: <path d="M8 5.5v13l10.5-6.5z" />,
  riwayat: (
    <>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
      <path d="M3 4v4h4M12 7.5V12l3 2" />
    </>
  ),
  cek: (
    <>
      <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  jadwal: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="3" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  kode: (
    <>
      <circle cx="8" cy="12" r="3.5" />
      <path d="M11.5 12H21M17.5 12v3.5M20.5 12v2.5" />
    </>
  ),
  notif: (
    <>
      <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
    </>
  ),
  foto: (
    <>
      <path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.5v.5" />
    </>
  ),
};

function Ikon({ children, className = "h-6 w-6" }: { children: React.ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export default function Menu() {
  const a = useAkun();
  const boleh = useWajibMasuk();
  const { sesi } = useRiwayat(boleh);

  if (!boleh) return <Memuat />;

  const peran = a.demo ? "demo" : a.profil!.peran;
  const tersambung = a.demo || !!a.rekan;
  const jadwal = a.demo ? HARI_JADWAL : (peran === "teman" ? a.profil! : a.rekan)?.jadwal_hari ?? HARI_JADWAL;
  const hariIni = new Date();

  // Ringkasan minggu berjalan, Senin sampai hari ini.
  const senin = new Date(hariIni);
  senin.setHours(0, 0, 0, 0);
  senin.setDate(senin.getDate() - ((senin.getDay() + 6) % 7));
  const sah = (sesi ?? []).filter((s) => STATUS_SAH.includes(s.status));
  const mingguIni = sah.filter((s) => new Date(s.tanggal) >= senin).length;
  const targetMinggu = jadwal.length;
  const streak = sesi ? hitungStreak(sesi, jadwal, hariIni).streak : null;
  const beratTerakhir = (sesi ?? []).find((s) => s.berat !== null)?.berat ?? null;
  const perluCek = (sesi ?? []).filter((s) => s.status === "menunggu").length;
  const sudahHariIni = sah.some((s) => sameDay(new Date(s.tanggal), hariIni));

  const utama: Item[] = [
    ...(peran !== "pemantau"
      ? [
          {
            href: "/",
            judul: sudahHariIni ? "Latihan beres" : "Mulai latihan",
            isi: sudahHariIni ? "Sesi hari ini sudah terkirim" : "Pilih Program A atau B",
            ikon: IKON.mulai,
          },
        ]
      : []),
    ...(peran !== "teman"
      ? [{ href: "/pemantau", judul: "Cek sesi", isi: "Setujui atau minta ulang", ikon: IKON.cek, angka: perluCek }]
      : []),
    { href: "/riwayat", judul: "Riwayat", isi: "Semua sesi dan statusnya", ikon: IKON.riwayat },
  ];

  const atur: Item[] = a.demo
    ? [{ href: "/atur", judul: "Pengaturan demo", isi: "Hapus data contoh", ikon: IKON.jadwal }]
    : [
        ...(peran === "teman"
          ? [
              { href: "/atur#jadwal", judul: "Jadwal latihan", isi: "Hari dan jam mulai", ikon: IKON.jadwal },
              {
                href: "/atur#pemantau",
                judul: "Kode pemantau",
                isi: a.rekan ? `Tersambung dengan ${a.rekan.nama}` : "Bagikan kode ke temanmu",
                ikon: IKON.kode,
              },
            ]
          : [
              {
                href: "/atur#sambung",
                judul: a.rekan ? "Teman yang dipantau" : "Sambungkan ke teman",
                isi: a.rekan ? a.rekan.nama : "Masukkan kode 6 huruf",
                ikon: IKON.kode,
              },
            ]),
        { href: "/atur#notif", judul: "Notifikasi", isi: "Pengingat dan kabar sesi", ikon: IKON.notif },
        ...(peran === "teman"
          ? [{ href: "/atur#foto", judul: "Foto", isi: "Hapus semua foto buktimu", ikon: IKON.foto }]
          : []),
      ];

  // Item ganjil terakhir dibuat selebar dua kolom.
  const lebar = (i: number) => utama.length % 2 === 1 && i === utama.length - 1;

  return (
    <Shell>
      <header>
        <h1 className="angka text-5xl font-extrabold">Menu</h1>
        <p className="mt-1 text-tinta-2">
          {a.demo
            ? "Mode demo, data contoh"
            : `${a.profil!.nama}, ${peran === "teman" ? "yang latihan" : "pemantau"}`}
        </p>
      </header>

      {/* Ringkasan */}
      {tersambung || peran === "teman" ? (
        <section aria-label="Ringkasan" className="mt-5 grid grid-cols-2 gap-3 lg:mt-8 lg:grid-cols-4">
          <div className="matras-garis relative col-span-2 flex items-center lg:py-6 justify-between overflow-hidden rounded-3xl px-5 py-4 text-kertas">
            <div>
              <p className="angka text-6xl font-extrabold">{streak ?? "–"}</p>
              <p className="mt-1 text-kertas/70">
                hari jadwal beruntun{peran === "pemantau" && a.rekan ? `, ${a.rekan.nama}` : ""}
              </p>
            </div>
            <Api className="h-20 w-auto" />
          </div>
          <div className="rounded-3xl bg-kertas p-4">
            <p className="angka text-5xl font-extrabold">
              {sesi ? mingguIni : "–"}
              <span className="text-3xl text-anatomi">/{targetMinggu}</span>
            </p>
            <p className="mt-1 text-sm text-tinta-2">sesi minggu ini</p>
          </div>
          <div className="rounded-3xl bg-kertas p-4">
            <p className="angka text-5xl font-extrabold">
              {beratTerakhir !== null ? beratTerakhir.toFixed(1) : "–"}
              {beratTerakhir !== null && <span className="text-3xl text-anatomi"> kg</span>}
            </p>
            <p className="mt-1 text-sm text-tinta-2">berat terakhir</p>
          </div>
        </section>
      ) : (
        <Link href="/atur#sambung" className="matras-garis mt-5 block rounded-3xl p-5 text-kertas">
          <p className="angka text-3xl font-extrabold">Belum tersambung</p>
          <p className="mt-1 text-kertas/70">Minta kode 6 huruf dari temanmu, lalu masukkan di sini.</p>
        </Link>
      )}

      <div className="lg:mt-10 lg:grid lg:grid-cols-2 lg:items-start lg:gap-10">
        {/* Menu utama */}
        <nav aria-label="Menu utama" className="mt-8 grid grid-cols-2 gap-3 lg:mt-0">
          {utama.map((it, i) => (
            <Link
              key={it.href}
              href={it.href}
              className={`relative flex rounded-3xl p-4 transition-colors ${
                i === 0 ? "bg-api text-tinta" : "bg-kertas hover:bg-white"
              } ${lebar(i) ? "col-span-2 flex-row items-center gap-3" : "min-h-36 flex-col justify-between"}`}
            >
              <Ikon className="h-8 w-8">{it.ikon}</Ikon>
              <span className={lebar(i) ? "flex-1" : "mt-6"}>
                <span className="block text-lg leading-tight font-bold">{it.judul}</span>
                <span className={`block text-sm ${i === 0 ? "text-tinta/75" : "text-tinta-2"}`}>{it.isi}</span>
              </span>
              {!!it.angka && (
                <span className="angka absolute top-3 right-3 grid h-9 min-w-9 place-items-center rounded-full bg-tinta px-2 text-xl font-extrabold text-api">
                  {it.angka}
                </span>
              )}
            </Link>
          ))}
        </nav>

        <div>
          {/* Pengaturan */}
          <h2 className="angka mt-10 text-3xl font-extrabold lg:mt-0">Pengaturan</h2>
          <ul className="mt-3 overflow-hidden rounded-3xl bg-kertas">
            {[...atur, { href: "/tentang", judul: "Tentang Elevo", isi: "Cara kerja dan aturannya", ikon: IKON.info }].map(
              (it) => (
                <li key={it.href} className="border-b border-tinta/10 last:border-0">
                  <Link href={it.href} className="flex items-center gap-4 px-4 py-3.5 hover:bg-white">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-matras text-tinta">
                      <Ikon>{it.ikon}</Ikon>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold">{it.judul}</span>
                      <span className="block truncate text-sm text-tinta-2">{it.isi}</span>
                    </span>
                    <Ikon className="h-5 w-5 shrink-0 text-anatomi">
                      <path d="M9 6l6 6-6 6" />
                    </Ikon>
                  </Link>
                </li>
              ),
            )}
          </ul>
        </div>
      </div>

      {!a.demo && (
        <section className="mt-8 text-center">
          <button
            type="button"
            onClick={() => sb().auth.signOut()}
            className="w-full rounded-2xl border-2 border-tinta/15 py-3.5 font-bold"
          >
            Keluar dari akun
          </button>
          <p className="mt-2 text-sm text-tinta-2">{a.sesi?.user.email}</p>
        </section>
      )}
    </Shell>
  );
}
