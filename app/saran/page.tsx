"use client";

import { Maskot } from "@/components/Maskot";
import { useEffect, useState } from "react";
import { useAkun, useWajibMasuk } from "@/components/Akun";
import { Memuat, Shell } from "@/components/ui";
import * as repo from "@/lib/repo";
import type { JenisSaran, Saran } from "@/lib/repo";
import { pesanError } from "@/lib/supabase";

const MAKS = 1000;
const KUNCI_DEMO = "elevo.saran";

const JENIS: { id: JenisSaran; label: string; contoh: string }[] = [
  {
    id: "ide",
    label: "Ide fitur",
    contoh: "Contoh: tambah program 20 menit untuk akhir pekan.",
  },
  {
    id: "masalah",
    label: "Ada masalah",
    contoh:
      "Ceritakan yang terjadi: di halaman mana, apa yang kamu tekan, dan apa yang muncul.",
  },
  { id: "lainnya", label: "Lainnya", contoh: "Tulis apa saja tentang Elevo." },
];

const STATUS: Record<Saran["status"], { teks: string; gaya: string }> = {
  baru: { teks: "Terkirim", gaya: "bg-matras text-tinta-2" },
  dibaca: { teks: "Sudah dibaca", gaya: "bg-tinta/10 text-tinta" },
  dikerjakan: { teks: "Sedang dikerjakan", gaya: "bg-api/25 text-api-teks" },
  selesai: { teks: "Selesai", gaya: "bg-sah/15 text-sah" },
};

const ALUR: { status: Saran["status"]; isi: string }[] = [
  { status: "baru", isi: "Saranmu sudah masuk dan menunggu dibaca." },
  { status: "dibaca", isi: "Pembuat Elevo sudah membacanya." },
  { status: "dikerjakan", isi: "Sedang dibuat atau diperbaiki." },
  { status: "selesai", isi: "Sudah ada di Elevo. Coba buka lagi aplikasinya." },
];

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
    if (a.demo)
      return setDaftar(JSON.parse(localStorage.getItem(KUNCI_DEMO) ?? "[]"));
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
        s = {
          id: crypto.randomUUID(),
          jenis,
          isi: bersih,
          status: "baru",
          dibuat_at: new Date().toISOString(),
        };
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
    <Shell lebar>
      <h1 className="angka text-5xl font-extrabold">Feedback</h1>
      <p className="mt-2 max-w-prose text-tinta-2">
        Ada ide fitur, atau ada yang tidak jalan? Tulis di sini. Pembuat Elevo
        membaca setiap saran, dan statusnya ikut berubah.
      </p>

      <div className="mt-6 grid items-start gap-4 md:grid-cols-2">
        <div className="grid gap-4">
          <form onSubmit={kirim} className="rounded-3xl bg-kertas p-5">
            <fieldset>
              <legend className="font-bold">Jenis saran</legend>
              <div className="mt-2 grid grid-cols-3 gap-1 rounded-2xl bg-matras p-1">
                {JENIS.map((j) => {
                  const aktif = jenis === j.id;
                  return (
                    <label
                      key={j.id}
                      className={`cursor-pointer rounded-xl px-2 py-3 text-center text-sm font-bold transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-api ${
                        aktif
                          ? "bg-tinta text-kertas"
                          : "text-tinta-2 hover:text-tinta"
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
              className="mt-2 w-full resize-y rounded-2xl bg-matras px-4 py-3 text-lg outline-none placeholder:text-anatomi focus:ring-3 focus:ring-api"
            />
            <div className="mt-1 flex justify-between text-sm text-tinta-2">
              <span>
                {bersih.length > 0 && bersih.length < 3
                  ? "Tulis minimal 3 huruf."
                  : " "}
              </span>
              <span
                className={isi.length > MAKS * 0.9 ? "font-bold text-bata" : ""}
              >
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
                    <svg
                      viewBox="0 0 24 24"
                      className="h-6 w-6 shrink-0"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                    Saran terkirim. Terima kasih sudah membantu Elevo jadi lebih
                    baik.
                  </p>
                )}
              </div>
            </div>
          </form>

          {/* Arti tiap status, urut dari terkirim sampai selesai */}
          <section
            aria-labelledby="judul-alur-saran"
            className="rounded-3xl bg-api-lembut p-5"
          >
            <h2 id="judul-alur-saran" className="font-bold">
              Setelah kamu kirim
            </h2>
            <ol className="mt-3 grid gap-3">
              {ALUR.map((x, i) => (
                <li key={x.status} className="flex gap-3">
                  <span className="angka grid h-8 w-8 shrink-0 place-items-center rounded-full bg-tinta text-lg font-extrabold text-kertas">
                    {i + 1}
                  </span>
                  <span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS[x.status].gaya}`}
                    >
                      {STATUS[x.status].teks}
                    </span>
                    <span className="mt-1 block text-sm text-tinta-2">
                      {x.isi}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <section
          aria-labelledby="judul-saranku"
          className="rounded-3xl bg-kertas p-5 md:sticky md:top-6"
        >
          <h2 id="judul-saranku" className="font-bold">
            Saranmu
          </h2>
          {daftar.length === 0 ? (
            <div className="mt-3 flex items-center gap-4">
              <Maskot ekspresi="senang" className="h-20 w-auto shrink-0" />
              <p className="text-tinta-2">
                Belum ada saran. Saran yang kamu kirim muncul di sini beserta
                statusnya.
              </p>
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-garis">
              {daftar.map((s) => {
                const j = JENIS.find((x) => x.id === s.jenis)!;
                return (
                  <li
                    key={s.id}
                    className={`py-4 transition-colors ${s.id === baruId ? "bg-sah/10" : ""}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold">{j.label}</p>
                        <p className="text-xs text-tinta-2">
                          {new Date(s.dibuat_at).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "long",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${STATUS[s.status].gaya}`}
                      >
                        {STATUS[s.status].teks}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-line">{s.isi}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </Shell>
  );
}
