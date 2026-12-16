"use client";

import { useEffect, useState } from "react";
import { useAkun, useWajibMasuk } from "@/components/Akun";
import { Memuat, Shell } from "@/components/ui";
import * as repo from "@/lib/repo";
import type { JenisSaran, Saran } from "@/lib/repo";
import { pesanError } from "@/lib/supabase";

const MAKS = 1000;
const KUNCI_DEMO = "elevo.saran";

const JENIS: { id: JenisSaran; label: string; contoh: string; warna: string; ikon: React.ReactNode }[] = [
  {
    id: "ide",
    label: "Ide fitur",
    contoh: "Contoh: tambah program 20 menit untuk akhir pekan.",
    warna: "bg-api/20 text-api-teks",
    ikon: (
      <>
        <path d="M9 18h6M10 21h4" />
        <path d="M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z" />
      </>
    ),
  },
  {
    id: "masalah",
    label: "Ada masalah",
    contoh: "Ceritakan yang terjadi: di halaman mana, apa yang kamu tekan, dan apa yang muncul.",
    warna: "bg-bata/15 text-bata",
    ikon: (
      <>
        <path d="M12 3.5 2.5 20h19z" />
        <path d="M12 10v4.5M12 17.5v.5" />
      </>
    ),
  },
  {
    id: "lainnya",
    label: "Lainnya",
    contoh: "Tulis apa saja tentang Elevo.",
    warna: "bg-sah/15 text-sah",
    ikon: <path d="M4 5h16v11H9l-5 4z" />,
  },
];

const STATUS: Record<Saran["status"], { teks: string; gaya: string }> = {
  baru: { teks: "Terkirim", gaya: "bg-matras text-tinta-2" },
  dibaca: { teks: "Sudah dibaca", gaya: "bg-tinta/10 text-tinta" },
  dikerjakan: { teks: "Sedang dikerjakan", gaya: "bg-api/25 text-api-teks" },
  selesai: { teks: "Selesai", gaya: "bg-sah/15 text-sah" },
};

function Ikon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6"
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

export default function KotakSaran() {
  const a = useAkun();
  const boleh = useWajibMasuk();
  const [jenis, setJenis] = useState<JenisSaran>("ide");
  const [isi, setIsi] = useState("");
  const [daftar, setDaftar] = useState<Saran[] | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const [baruId, setBaruId] = useState<string | null>(null);

  useEffect(() => {
    if (!boleh) return;
    if (a.demo) return setDaftar(JSON.parse(localStorage.getItem(KUNCI_DEMO) ?? "[]"));
    repo
      .saranSaya()
      .then(setDaftar)
      .catch((e) => {
        setDaftar([]);
        setGalat(pesanError(e));
      });
  }, [a.demo, boleh]);

  if (!boleh || !daftar) return <Memuat />;

  const pilihan = JENIS.find((j) => j.id === jenis)!;
  const bersih = isi.trim();

  const kirim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bersih.length < 3) return;
    setSibuk(true);
    setGalat("");
    try {
      let s: Saran;
      if (a.demo) {
        s = { id: crypto.randomUUID(), jenis, isi: bersih, status: "baru", dibuat_at: new Date().toISOString() };
        localStorage.setItem(KUNCI_DEMO, JSON.stringify([s, ...daftar]));
      } else {
        s = await repo.kirimSaran(jenis, bersih);
      }
      setDaftar([s, ...daftar]);
      setBaruId(s.id);
      setIsi("");
    } catch (err) {
      setGalat(pesanError(err));
    }
    setSibuk(false);
  };

  return (
    <Shell sempit>
      <h1 className="angka text-5xl font-extrabold">Kotak saran</h1>
      <p className="mt-2 text-tinta-2">
        Ada ide fitur, atau ada yang tidak jalan? Tulis di sini. Pembuat Elevo membaca setiap saran, dan statusnya
        muncul di bawah.
      </p>

      <form onSubmit={kirim} className="mt-6">
        <fieldset>
          <legend className="font-bold">Jenis saran</legend>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {JENIS.map((j) => {
              const aktif = jenis === j.id;
              return (
                <label
                  key={j.id}
                  className={`flex cursor-pointer flex-col items-center gap-2 rounded-3xl p-3 text-center text-sm font-bold transition has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-api ${
                    aktif ? "bg-kertas ring-3 ring-tinta" : "bg-kertas/55 text-tinta-2 hover:bg-kertas"
                  }`}
                >
                  <input
                    type="radio"
                    name="jenis"
                    value={j.id}
                    checked={aktif}
                    onChange={() => setJenis(j.id)}
                    className="sr-only"
                  />
                  <span
                    className={`grid h-11 w-11 place-items-center rounded-2xl transition-transform ${j.warna} ${
                      aktif ? "scale-110" : ""
                    }`}
                  >
                    <Ikon>{j.ikon}</Ikon>
                  </span>
                  {j.label}
                </label>
              );
            })}
          </div>
        </fieldset>

        <label htmlFor="isi-saran" className="mt-6 block font-bold">
          Saranmu
        </label>
        <textarea
          id="isi-saran"
          value={isi}
          onChange={(e) => {
            setIsi(e.target.value.slice(0, MAKS));
            setBaruId(null);
          }}
          rows={5}
          placeholder={pilihan.contoh}
          className="mt-2 w-full resize-y rounded-2xl bg-kertas px-4 py-3 text-lg outline-none placeholder:text-anatomi focus:ring-3 focus:ring-api"
        />
        <div className="mt-1 flex justify-between text-sm text-tinta-2">
          <span>{bersih.length > 0 && bersih.length < 3 ? "Tulis minimal 3 huruf." : " "}</span>
          <span className={isi.length > MAKS * 0.9 ? "font-bold text-bata" : ""}>
            {isi.length}/{MAKS}
          </span>
        </div>

        {galat && (
          <p className="mt-3 text-bata" role="alert">
            {galat}
          </p>
        )}

        <button
          type="submit"
          disabled={sibuk || bersih.length < 3}
          className="mt-4 w-full rounded-2xl bg-api px-5 py-4 text-lg font-bold text-tinta shadow-[0_5px_0_var(--color-api-gelap)] transition active:translate-y-1 active:shadow-none disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
        >
          {sibuk ? "Mengirim…" : "Kirim saran"}
        </button>

        <div className="lipat" data-buka={!!baruId} aria-live="polite">
          <div>
            {baruId && (
              <p className="mt-4 flex items-center gap-3 rounded-2xl bg-sah/15 p-4 font-bold text-sah">
                <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
                Saran terkirim. Terima kasih sudah membantu Elevo jadi lebih baik.
              </p>
            )}
          </div>
        </div>
      </form>

      <section aria-labelledby="judul-saranku" className="mt-12">
        <h2 id="judul-saranku" className="angka text-3xl font-extrabold">
          Saranmu
        </h2>
        {daftar.length === 0 ? (
          <p className="mt-3 rounded-3xl bg-kertas p-5 text-tinta-2">
            Belum ada saran. Saran yang kamu kirim muncul di sini beserta statusnya.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {daftar.map((s) => {
              const j = JENIS.find((x) => x.id === s.jenis)!;
              return (
                <li
                  key={s.id}
                  className={`rounded-3xl bg-kertas p-4 transition-shadow ${s.id === baruId ? "ring-3 ring-sah" : ""}`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${j.warna}`}>
                      <Ikon>{j.ikon}</Ikon>
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold">{j.label}</p>
                      <p className="text-xs text-tinta-2">
                        {new Date(s.dibuat_at).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "long",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${STATUS[s.status].gaya}`}>
                      {STATUS[s.status].teks}
                    </span>
                  </div>
                  <p className="mt-3 whitespace-pre-line">{s.isi}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </Shell>
  );
}
