"use client";

import { useEffect, useRef, useState } from "react";
import { GIF } from "@/lib/gif";
import { formatDurasi } from "@/lib/data";
import { PengirimBareng } from "@/lib/barengLive";
import { BATAS_SEPI, sisaSekarang, type LiveDiterima } from "@/lib/live";
import { getProgram, type ProgramId } from "@/lib/program";
import { aturSuara, bicara, bip, buka, diam, suaraNyala } from "@/lib/suara";
import { Maskot } from "./Maskot";
import { Lintasan } from "./Lintasan";
import { Figur, Tombol } from "./ui";

const SORAKAN = ["Semangat! 🔥", "Gas terus! 💪", "Dikit lagi! 👏", "Keren banget! ⚡"];

/**
 * Layar penuh Co-Workout untuk pemantau: gerakan, GIF, istirahat, jeda, dan hitung mundur
 * tersinkron otomatis dengan sesi latihan teman secara realtime.
 */
export function LatihanBareng({
  sesiId,
  demo = false,
  namaTeman,
  namaPemantau,
  programId,
  data,
  onKeluar,
}: {
  sesiId: string;
  demo?: boolean;
  namaTeman: string;
  namaPemantau: string;
  programId: ProgramId;
  data: LiveDiterima | null;
  onKeluar: () => void;
}) {
  const [kini, setKini] = useState(() => Date.now());
  const [lowImpact, setLowImpact] = useState(false);
  const [suara, setSuara] = useState(false);
  const [gifGagal, setGifGagal] = useState<string[]>([]);
  const [toast, setToast] = useState<{ teks: string; id: number } | null>(null);
  const pengirimRef = useRef<PengirimBareng | null>(null);

  useEffect(() => {
    setSuara(suaraNyala());
    const id = setInterval(() => setKini(Date.now()), 200);
    return () => clearInterval(id);
  }, []);

  // Jaga layar HP pemantau tetap menyala selama ikut latihan bareng.
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    void (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } })
      .wakeLock?.request("screen")
      .then((w) => {
        lock = w;
      })
      .catch(() => {});
    return () => {
      void lock?.release().catch(() => {});
    };
  }, []);

  // Umumkan ke layar teman bahwa pemantau ikut latihan bareng.
  useEffect(() => {
    const p = new PengirimBareng(sesiId, namaPemantau, demo);
    pengirimRef.current = p;
    return () => {
      p.tutup();
      if (pengirimRef.current === p) pengirimRef.current = null;
    };
  }, [sesiId, namaPemantau, demo]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2000);
    return () => clearTimeout(t);
  }, [toast]);

  const p = getProgram(programId);
  const l = data?.live;
  const latihan = l?.tahap === "latihan" && l.idx !== undefined;
  const selesaiLatihan = l && (l.tahap === "foto-bukti" || l.tahap === "mood-akhir" || l.tahap === "kirim");
  const keluarTeman = l?.tahap === "keluar";
  const sepi = data ? kini - data.at > BATAS_SEPI && !keluarTeman : false;
  const istirahat = Boolean(latihan && l?.fase === "istirahat");
  const dijeda = Boolean(latihan && !l?.jalan);
  const sisa = data && latihan ? Math.ceil(sepi ? (l!.sisa ?? 0) : sisaSekarang(data, kini)) : 0;
  const gerak = latihan ? p.gerakan[l!.idx!] : undefined;

  const namaTampil =
    latihan && gerak
      ? lowImpact && gerak.lowImpact
        ? gerak.lowImpact
        : (l!.nama ?? gerak.nama)
      : (l?.nama ?? "");
  const gifData = latihan ? (GIF[namaTampil] ?? (gerak ? GIF[gerak.nama] : undefined)) : undefined;
  const gif = gifData && !gifGagal.includes(gifData.url) ? gifData : undefined;
  const persen = latihan && l!.total ? Math.min(100, Math.max(0, (sisa / l!.total) * 100)) : 0;

  // Bip 3-2-1 dan suara instruktur lokal di HP pemantau (sinkron dengan perpindahan gerakan teman).
  const prevRef = useRef<{ fase?: string; idx?: number; jalan?: boolean; awal: boolean }>({ awal: true });
  useEffect(() => {
    if (!latihan || !l) return;
    const prev = prevRef.current;
    if (prev.awal) {
      if (l.jalan) {
        bip(true);
        bicara(`Ikut latihan bareng ${namaTeman}. ${namaTampil}!`);
      }
    } else if (prev.fase !== l.fase || prev.idx !== l.idx) {
      if (l.fase === "istirahat") {
        bicara(`Istirahat. Berikutnya, ${namaTampil}.`);
      } else {
        bip(true);
        bicara(`${namaTampil}. Mulai!`);
      }
    } else if (prev.jalan !== l.jalan) {
      if (!l.jalan) bicara(`${namaTeman} menjeda latihan.`);
      else bicara("Lanjut!");
    }
    prevRef.current = { fase: l.fase, idx: l.idx, jalan: l.jalan, awal: false };
  }, [latihan, l?.fase, l?.idx, l?.jalan, namaTeman, namaTampil]);

  useEffect(() => {
    if (!latihan || !l?.jalan || sepi) return;
    if (sisa > 0 && sisa <= 3) {
      bip();
      navigator.vibrate?.(50);
    }
  }, [sisa, latihan, l?.jalan, sepi]);

  const kirimSorak = (teks: string) => {
    pengirimRef.current?.kirimSorak(teks);
    setToast({ teks: `Terkirim ke ${namaTeman}: ${teks}`, id: Date.now() });
  };

  const keluar = () => {
    diam();
    onKeluar();
  };

  if (selesaiLatihan || keluarTeman) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto bg-matras p-6 text-center text-tinta">
        <div className="w-full max-w-sm rounded-3xl bg-kertas p-6 shadow-xl">
          <Maskot ekspresi={selesaiLatihan ? "bangga" : "senang"} className="mx-auto h-28 w-auto" />
          <h1 className="angka mt-3 text-4xl font-extrabold">
            {selesaiLatihan ? "Latihan bareng selesai!" : `${namaTeman} keluar sementara`}
          </h1>
          <p className="mt-2 text-sm text-tinta-2">
            {selesaiLatihan
              ? `Mantap! Kamu ikut bergerak bareng ${namaTeman} di Program ${p.id}: ${p.judul}. Sekarang ${namaTeman} sedang mengirim bukti sesi.`
              : `Sesi ${namaTeman} tersimpan dan bisa dilanjutkan hari ini.`}
          </p>
          <Tombol className="mt-6 w-full" onClick={keluar}>
            Kembali ke Monitor
          </Tombol>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`fixed inset-0 z-50 overflow-y-auto ${istirahat ? "matras-garis text-kertas" : "bg-matras text-tinta"}`}
      role="dialog"
      aria-modal="true"
      aria-label={`Ikut latihan bareng ${namaTeman}`}
    >
      <div className="mx-auto flex min-h-dvh w-full max-w-[460px] flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <header className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={keluar}
            className="min-h-10 cursor-pointer rounded-full px-3 py-1.5 text-sm font-bold opacity-80 transition hover:opacity-100"
          >
            Keluar
          </button>

          <p className="inline-flex items-center gap-2 rounded-full bg-kertas/85 px-3 py-1.5 text-xs font-bold text-tinta">
            <span className="h-2 w-2 animate-pulse rounded-full bg-bata" aria-hidden="true" />
            <span>Bareng {namaTeman}</span>
            {latihan && (
              <span className="angka text-sm font-extrabold text-api-teks">
                {Math.min((l!.ke ?? 0) + 1, l!.n ?? p.gerakan.length)}/{l!.n ?? p.gerakan.length}
              </span>
            )}
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const baru = !suara;
                aturSuara(baru);
                setSuara(baru);
                if (baru) {
                  buka();
                  bicara("Suara instruktur nyala.");
                } else {
                  diam();
                }
              }}
              aria-pressed={suara}
              aria-label={suara ? "Matikan suara instruktur" : "Nyalakan suara instruktur"}
              className={`grid h-10 w-10 cursor-pointer place-items-center rounded-full transition ${
                suara ? "bg-api text-tinta" : "bg-kertas/60 text-tinta opacity-80 hover:opacity-100"
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
                {suara ? <path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" /> : <path d="m16 9.5 5 5M21 9.5l-5 5" />}
              </svg>
            </button>
          </div>
        </header>

        <Lintasan
          className="mt-2"
          program={p}
          progres={
            latihan
              ? ((l!.ke ?? 0) + (istirahat || !l!.total ? 0 : 1 - sisa / l!.total)) / (l!.n || p.gerakan.length)
              : 0
          }
          gaya={!latihan || sepi || dijeda ? "diam" : istirahat ? "jalan" : "lari"}
        />

        {sepi && (
          <p className="tetap-terang mt-2 rounded-2xl bg-api-lembut px-3.5 py-2 text-xs font-semibold text-tinta" role="alert">
            Sinyal {namaTeman} sempat terhenti. Menunggu pembaruan otomatis…
          </p>
        )}

        {!latihan ? (
          <section className="flex flex-1 flex-col items-center justify-center py-8 text-center">
            <Maskot ekspresi="semangat" className="h-28 w-auto" />
            <p className="angka mt-4 text-4xl font-extrabold">Menunggu gerakan…</p>
            <p className="mt-2 text-sm text-tinta-2">
              Begitu {namaTeman} mulai bergerak di Program {p.id}: {p.judul}, timer & animasi langsung sinkron di sini.
            </p>
          </section>
        ) : istirahat ? (
          <section className="flex flex-1 flex-col justify-center py-4" aria-live="polite">
            <p className="text-base font-semibold text-kertas/70">Istirahat bareng {namaTeman}</p>
            <p className="angka mt-1 text-[8rem] leading-none font-extrabold text-api tabular-nums">{sisa}</p>
            <div className="mt-6 flex items-center gap-4 rounded-3xl bg-white/8 p-4 ring-1 ring-white/10">
              {gif ? (
                <div className="tetap-terang flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#f5f3ee] p-1.5">
                  <img
                    src={gif.url}
                    alt={`Contoh gerakan ${namaTampil}`}
                    onError={() => setGifGagal((x) => [...x, gif.url])}
                    className="max-h-full max-w-full object-contain mix-blend-multiply"
                  />
                </div>
              ) : (
                <Figur className="h-24 w-24 shrink-0 opacity-80" />
              )}
              <div className="min-w-0">
                <p className="text-xs font-semibold text-kertas/65">Berikutnya</p>
                <p className="angka mt-0.5 text-3xl leading-tight font-extrabold">{namaTampil}</p>
              </div>
            </div>
          </section>
        ) : (
          <section className="mt-3 flex flex-1 flex-col gap-4">
            <div className="tetap-terang relative flex h-52 w-full items-center justify-center overflow-hidden rounded-3xl bg-[#f4f2ec] p-3 ring-1 ring-white/10">
              {gif ? (
                <img
                  src={gif.url}
                  alt={`Contoh gerakan ${namaTampil}`}
                  onError={() => setGifGagal((x) => [...x, gif.url])}
                  className="max-h-full max-w-full object-contain mix-blend-multiply"
                />
              ) : (
                <Figur gerak={!dijeda} className="h-44 w-auto" />
              )}
              {lowImpact && gerak?.lowImpact && (
                <span className="absolute top-3 left-3 rounded-full bg-sah px-2.5 py-1 text-[11px] font-bold text-white">
                  Tanpa lompat
                </span>
              )}
            </div>

            <div>
              <h1 className="angka text-[2.6rem] leading-[0.98] font-extrabold text-balance">{namaTampil}</h1>
              {gerak?.tip && (
                <p className="mt-1.5 text-sm leading-relaxed text-tinta-2">
                  {lowImpact && gerak.lowImpact ? "Versi tanpa lompat. " : ""}
                  {gerak.tip}
                </p>
              )}
            </div>

            <div className="mt-auto rounded-3xl bg-kertas p-5">
              <div className="flex items-end justify-between gap-3">
                <p className="angka text-[5.5rem] leading-none font-extrabold tabular-nums" aria-label={`${sisa} detik tersisa`}>
                  {formatDurasi(sisa)}
                </p>
                <span
                  className={`mb-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                    dijeda ? "bg-matras text-tinta-2" : "bg-api-lembut text-api-teks"
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${dijeda ? "bg-tinta-2" : "bg-api"}`} aria-hidden="true" />
                  {dijeda ? `Dijeda ${namaTeman}` : "Sinkron live"}
                </span>
              </div>
              <div className="mt-4 h-3 overflow-hidden rounded-full bg-matras">
                <div className="h-full rounded-full bg-api transition-[width] duration-200" style={{ width: `${persen}%` }} />
              </div>
            </div>
          </section>
        )}

        {/* Kontrol pribadi pemantau: Tanpa lompat + kirim sorakan semangat ke layar teman */}
        <div className="mt-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setLowImpact((v) => !v)}
              aria-pressed={lowImpact}
              className={`min-h-11 cursor-pointer rounded-2xl px-4 text-xs font-bold transition ${
                lowImpact
                  ? "bg-api text-tinta"
                  : istirahat
                    ? "bg-white/12 text-kertas hover:bg-white/20"
                    : "bg-kertas text-tinta hover:bg-api-lembut"
              }`}
            >
              {lowImpact ? "✓ Tanpa lompat aktif" : "Mode tanpa lompat"}
            </button>
            <span className={`text-xs ${istirahat ? "text-kertas/65" : "text-tinta-2"}`}>
              Timer ikut kontrol {namaTeman}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Kirim semangat ke ${namaTeman}`}>
            {SORAKAN.map((teks) => (
              <button
                key={teks}
                type="button"
                onClick={() => kirimSorak(teks)}
                className={`min-h-10 flex-1 cursor-pointer rounded-2xl px-2.5 py-2 text-xs font-bold whitespace-nowrap transition active:scale-95 ${
                  istirahat ? "bg-white/12 text-kertas hover:bg-white/20" : "bg-kertas text-tinta hover:bg-api-lembut"
                }`}
              >
                {teks}
              </button>
            ))}
          </div>
        </div>

        {toast && (
          <p
            key={toast.id}
            role="status"
            className="toast fixed top-[max(4.5rem,calc(env(safe-area-inset-top)+3.5rem))] left-1/2 z-50 w-max max-w-[calc(100vw-2.5rem)] rounded-2xl bg-tinta px-5 py-3 text-center text-sm font-bold text-kertas shadow-lg"
          >
            {toast.teks}
          </p>
        )}
      </div>
    </div>
  );
}
