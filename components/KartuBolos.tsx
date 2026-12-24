"use client";

import { useEffect, useState } from "react";
import { Maskot } from "@/components/Maskot";
import { ALASAN, bolosDemo, hariBolos, kunciTanggal, simpanBolosDemo, type Alasan } from "@/lib/bolos";
import type { Sesi } from "@/lib/data";
import * as repo from "@/lib/repo";
import { pesanError } from "@/lib/supabase";

/**
 * Nyala sedih di beranda: "Kenapa kemarin gak workout?" untuk hari jadwal terakhir yang terlewat.
 * Alasannya disimpan, dan pemantau bisa melihatnya.
 */
export function KartuBolos({
  sesi,
  jadwal,
  demo,
  temanId,
  sejak,
}: {
  sesi: Sesi[];
  jadwal: number[];
  demo: boolean;
  temanId?: string;
  sejak: Date | null;
}) {
  const [dijawab, setDijawab] = useState<string[] | null>(null);
  const [alasan, setAlasan] = useState<Alasan | null>(null);
  const [catatan, setCatatan] = useState("");
  const [terkirim, setTerkirim] = useState<Alasan | null>(null);
  const [tutup, setTutup] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");

  useEffect(() => {
    if (demo) setDijawab(bolosDemo().map((b) => b.tanggal));
    else if (temanId)
      repo
        .daftarBolos(temanId)
        .then((x) => setDijawab(x.map((b) => b.tanggal)))
        .catch(() => setDijawab([]));
  }, [demo, temanId]);

  if (!dijawab || tutup) return null;
  const hari = terkirim ? null : hariBolos(sesi, jadwal, dijawab, sejak);
  if (!hari && !terkirim) return null;

  const kemarin = new Date();
  kemarin.setDate(kemarin.getDate() - 1);
  const kapan = hari && hari.toDateString() === kemarin.toDateString()
    ? "kemarin"
    : `hari ${hari?.toLocaleDateString("id-ID", { weekday: "long" })}`;

  const kirim = async () => {
    if (!alasan || !hari) return;
    setSibuk(true);
    setGalat("");
    const b = { tanggal: kunciTanggal(hari), alasan, catatan: catatan.trim() || null };
    try {
      if (demo) simpanBolosDemo(b);
      else await repo.isiBolos(temanId!, b);
      setTerkirim(alasan);
    } catch (e) {
      setGalat(pesanError(e));
    }
    setSibuk(false);
  };

  if (terkirim) {
    const a = ALASAN.find((x) => x.id === terkirim)!;
    return (
      <section aria-label="Balasan Nyala" className="mt-5 flex items-center gap-4 rounded-3xl bg-sah-lembut p-4">
        <Maskot ekspresi="semangat" className="h-20 w-auto shrink-0" />
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="font-bold">Makasih sudah jujur.</p>
          <p className="mt-1 text-tinta-2">{a.balasan}</p>
          <button type="button" onClick={() => setTutup(true)} className="mt-2 text-sm font-bold underline">
            Oke, tutup
          </button>
        </div>
      </section>
    );
  }

  return (
    <section id="bolos" aria-labelledby="judul-bolos" className="mt-5 scroll-mt-6 overflow-hidden rounded-3xl bg-bata-lembut">
      <div className="flex items-center gap-4 p-4 pb-2">
        <Maskot ekspresi="sedih" className="h-24 w-auto shrink-0" />
        <div className="min-w-0">
          <h3 id="judul-bolos" className="angka text-3xl leading-tight font-extrabold">
            Kenapa {kapan} gak workout?
          </h3>
          <p className="mt-1 text-sm text-tinta-2">Nyala nungguin kamu. Ceritain alasannya, pemantaumu juga bisa lihat.</p>
        </div>
      </div>
      <div className="p-4 pt-2">
        <div role="radiogroup" aria-labelledby="judul-bolos" className="flex flex-wrap gap-2">
          {ALASAN.map((x) => (
            <button
              key={x.id}
              type="button"
              role="radio"
              aria-checked={alasan === x.id}
              onClick={() => setAlasan(x.id)}
              className={`rounded-full px-4 py-2 font-bold transition-colors ${
                alasan === x.id ? "bg-tinta text-kertas" : "bg-kertas hover:bg-garis"
              }`}
            >
              {x.label}
            </button>
          ))}
        </div>
        <div className="lipat" data-buka={!!alasan}>
          <div>
            <label htmlFor="catatan-bolos" className="mt-3 block text-sm font-bold">
              Cerita sedikit (boleh kosong)
            </label>
            <input
              id="catatan-bolos"
              maxLength={200}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Misalnya: flu dari Senin"
              className="mt-1 w-full rounded-2xl bg-kertas px-4 py-3 outline-none placeholder:text-anatomi focus:ring-3 focus:ring-api"
            />
          </div>
        </div>
        {galat && (
          <p className="mt-2 text-bata" role="alert">
            {galat}
          </p>
        )}
        <button
          type="button"
          disabled={!alasan || sibuk}
          onClick={kirim}
          className="mt-3 w-full rounded-2xl bg-tinta py-3 font-bold text-kertas disabled:opacity-40"
        >
          {sibuk ? "Mengirim…" : "Kirim alasan"}
        </button>
      </div>
    </section>
  );
}
