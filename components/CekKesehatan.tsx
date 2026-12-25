"use client";

import { useEffect, useState } from "react";
import { useAkun } from "@/components/Akun";
import { Tombol } from "@/components/ui";
import { CEK_HARIAN, SKRINING, bacaDemo, hasilHarian, simpanDemo, skriningBerlaku } from "@/lib/kesehatan";
import { pesanError, sb } from "@/lib/supabase";

/**
 * Langkah pertama sesi latihan. Kalau skrining setahunan belum ada atau kedaluwarsa, isi itu dulu.
 * Setelah itu cek kondisi hari ini. onLanjut(ringan) memulai sesi, ringan = versi tanpa lompat.
 */
export function CekKesehatan({ onLanjut, onKeluar }: { onLanjut: (ringan: boolean) => void; onKeluar: () => void }) {
  const a = useAkun();
  const [status, setStatus] = useState<{ at: string | null; ya: boolean | null } | null>(null);

  useEffect(() => {
    setStatus(a.demo ? bacaDemo() : { at: a.profil?.kesehatan_at ?? null, ya: a.profil?.kesehatan_ya ?? null });
  }, [a.demo, a.profil]);

  if (!status) return null;
  if (!skriningBerlaku(status.at)) return <Skrining onSelesai={(ya) => setStatus({ at: new Date().toISOString(), ya })} />;
  return <CekHarian riwayatYa={!!status.ya} onLanjut={onLanjut} onKeluar={onKeluar} />;
}

function YaTidak({ nilai, ubah, label }: { nilai: boolean | undefined; ubah: (v: boolean) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="mt-3 grid grid-cols-2 gap-2.5">
      {[
        [true, "Ya"],
        [false, "Tidak"],
      ].map(([v, t]) => {
        const aktif = nilai === v;
        return (
          <button
            key={t as string}
            type="button"
            role="radio"
            aria-checked={aktif}
            onClick={() => ubah(v as boolean)}
            className={`min-h-11 cursor-pointer rounded-2xl py-2.5 text-sm font-bold transition ${
              aktif
                ? v
                  ? "bg-bata text-white ring-2 ring-bata"
                  : "bg-sah text-white ring-2 ring-sah"
                : "bg-matras text-tinta-2 ring-1 ring-garis hover:text-tinta"
            }`}
          >
            {t as string}
          </button>
        );
      })}
    </div>
  );
}

/** Skrining awal, delapan pertanyaan ya atau tidak. */
function Skrining({ onSelesai }: { onSelesai: (ya: boolean) => void }) {
  const a = useAkun();
  const [jawab, setJawab] = useState<(boolean | undefined)[]>(SKRINING.map(() => undefined));
  const [hasil, setHasil] = useState<boolean | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const lengkap = jawab.every((j) => j !== undefined);
  const adaYa = jawab.some((j) => j === true);

  const simpan = async () => {
    setSibuk(true);
    setGalat("");
    try {
      if (a.demo) simpanDemo(adaYa);
      else {
        const { error } = await sb()
          .from("profiles")
          .update({ kesehatan_at: new Date().toISOString(), kesehatan_ya: adaYa })
          .eq("id", a.profil!.id);
        if (error) throw error;
      }
      setHasil(adaYa);
    } catch (e) {
      setGalat(pesanError(e));
    }
    setSibuk(false);
  };

  if (hasil !== null) {
    return (
      <div className="flex flex-1 flex-col">
        {hasil ? (
          <div className="rounded-3xl bg-bata-lembut p-5">
            <p className="angka text-3xl font-extrabold">Tanya dokter dulu, ya</p>
            <p className="mt-2">
              Ada jawaban &quot;ya&quot;. Itu bukan berarti kamu tidak boleh latihan, tapi sebaiknya tanya dokter dulu
              latihan apa yang aman untukmu, terutama yang melompat.
            </p>
            <p className="mt-2 text-tinta-2">
              Sampai cek ini diisi ulang, Elevo selalu memulai dengan versi tanpa lompat. Kamu bisa mengisi ulang di
              Settings kalau dokter sudah mengizinkan.
            </p>
          </div>
        ) : (
          <div className="rounded-3xl bg-sah-lembut p-5">
            <p className="angka text-3xl font-extrabold">Siap latihan</p>
            <p className="mt-2">
              Semua jawabanmu &quot;tidak&quot;. Cek ini diulang setahun sekali. Kalau kondisimu berubah, isi ulang di
              Settings.
            </p>
          </div>
        )}
        <Tombol className="mt-auto" onClick={() => onSelesai(hasil)}>
          Lanjut ke cek hari ini
        </Tombol>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <p className="text-tinta-2">
        Sekali setahun, sebelum latihan pertama. Jawab dengan jujur, jawabannya tidak dikirim ke pemantau.
      </p>
      <ol className="mt-5 grid gap-3">
        {SKRINING.map((t, i) => (
          <li key={t} className="rounded-3xl bg-kertas p-4">
            <p className="flex gap-3">
              <span className="angka text-2xl leading-none font-extrabold text-api-teks">{i + 1}</span>
              <span>{t}</span>
            </p>
            <YaTidak
              label={`Pertanyaan ${i + 1}`}
              nilai={jawab[i]}
              ubah={(v) => setJawab((j) => j.map((x, k) => (k === i ? v : x)))}
            />
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-tinta-2">Pertanyaan 1 sampai 7 dari kuesioner kesiapan aktivitas fisik PAR-Q+.</p>
      {galat && (
        <p className="mt-3 text-bata" role="alert">
          {galat}
        </p>
      )}
      <Tombol className="mt-6" disabled={!lengkap || sibuk} onClick={simpan}>
        {sibuk ? "Menyimpan…" : lengkap ? "Simpan jawaban" : `Jawab semua dulu (${jawab.filter((j) => j !== undefined).length}/${SKRINING.length})`}
      </Tombol>
    </div>
  );
}

/** Cek kondisi hari ini. Centang yang sedang dirasakan. */
function CekHarian({
  riwayatYa,
  onLanjut,
  onKeluar,
}: {
  riwayatYa: boolean;
  onLanjut: (ringan: boolean) => void;
  onKeluar: () => void;
}) {
  const [cek, setCek] = useState<string[]>([]);
  const hasil = hasilHarian(cek);
  const saran = CEK_HARIAN.filter((c) => cek.includes(c.id) && c.saran).map((c) => c.saran);
  const ringan = riwayatYa || hasil === "ringan";

  return (
    <div className="flex flex-1 flex-col">
      <p className="text-tinta-2">Centang kalau kamu sedang merasakannya hari ini. Kalau tidak ada, langsung lanjut.</p>
      <ul className="mt-5 grid gap-2">
        {CEK_HARIAN.map((c) => {
          const ok = cek.includes(c.id);
          return (
            <li key={c.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={ok}
                onClick={() => setCek((x) => (ok ? x.filter((y) => y !== c.id) : [...x, c.id]))}
                className={`flex w-full items-center gap-3 rounded-2xl p-4 text-left transition-colors ${
                  ok ? "bg-bata-lembut" : "bg-kertas hover:bg-garis"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg border-2 ${ok ? "border-bata bg-bata text-white" : "border-anatomi"}`}
                >
                  {ok && (
                    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m4 10.5 4 4 8-9" />
                    </svg>
                  )}
                </span>
                <span className="font-bold">{c.tanya}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <div aria-live="polite" className="mt-5">
        {hasil === "berhenti" && (
          <div className="rounded-3xl bg-bata p-5 text-white">
            <p className="angka text-3xl font-extrabold">Jangan latihan hari ini</p>
            <p className="mt-2">
              Istirahat dan perhatikan keluhannya. Kalau nyeri dada tidak hilang dalam beberapa menit, atau disertai
              keringat dingin, telepon <strong>119</strong> atau minta orang terdekat membawamu ke IGD.
            </p>
          </div>
        )}
        {hasil === "istirahat" && (
          <div className="rounded-3xl bg-bata-lembut p-5">
            <p className="angka text-3xl font-extrabold">Istirahat dulu hari ini</p>
            <p className="mt-2">
              Badanmu butuh tenaga untuk sembuh. Kalau hari ini jadwal latihan, kartu bolong otomatis menjaga streakmu
              (2 kartu tiap bulan).
            </p>
          </div>
        )}
        {(hasil === "ringan" || hasil === "aman") && (riwayatYa || saran.length > 0) && (
          <div className="grid gap-2 rounded-3xl bg-api-lembut p-5">
            {riwayatYa && (
              <p>Cek kesehatanmu ada jawaban &quot;ya&quot;, jadi latihan dimulai dengan versi tanpa lompat. Sudah tanya dokter?</p>
            )}
            {saran.map((s) => (
              <p key={s}>{s}</p>
            ))}
          </div>
        )}
      </div>

      {hasil === "berhenti" || hasil === "istirahat" ? (
        <Tombol className="mt-auto" varian="kedua" onClick={onKeluar}>
          Kembali ke beranda
        </Tombol>
      ) : (
        <Tombol className="mt-auto" onClick={() => onLanjut(ringan)}>
          {cek.length === 0 ? "Tidak ada, lanjut" : "Lanjut dengan versi ringan"}
        </Tombol>
      )}
    </div>
  );
}
