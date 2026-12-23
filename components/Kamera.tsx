"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAkun } from "./Akun";
import { Tombol } from "./ui";

// Foto diambil langsung dari kamera, bukan dari galeri (docs/08 Kamera dan Upload.md).
// Hasil: WebP maks 1080px dengan timestamp tercetak di foto.

type Posisi = "awal" | "depan" | "kiri" | "kanan";

const PANDUAN: Record<Posisi, string> = {
  awal: "Foto awal sebelum timer jalan. Wajah dan badan atas masuk bingkai.",
  depan: "Berdiri menghadap kamera, seluruh badan masuk bingkai.",
  kiri: "Putar badan, sisi kiri menghadap kamera.",
  kanan: "Putar badan, sisi kanan menghadap kamera.",
};

function cetakTimestamp(ctx: CanvasRenderingContext2D, w: number, h: number, posisi: Posisi) {
  const teks = `Elevo  ${posisi}  ${new Date().toLocaleString("id-ID")}`;
  const ukuran = Math.round(w / 28);
  ctx.font = `700 ${ukuran}px sans-serif`;
  ctx.fillStyle = "rgba(23,42,58,0.75)";
  ctx.fillRect(0, h - ukuran * 2, w, ukuran * 2);
  ctx.fillStyle = "#f2a20c";
  ctx.fillText(teks, ukuran * 0.6, h - ukuran * 0.65);
}

function fotoContoh(posisi: Posisi) {
  const c = document.createElement("canvas");
  c.width = 810;
  c.height = 1080;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#cfd8de";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = "#9aa5ae";
  ctx.beginPath();
  ctx.arc(405, 300, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(300, 410, 210, 400);
  ctx.font = "700 44px sans-serif";
  ctx.fillStyle = "#172a3a";
  ctx.fillText("Foto contoh (mode demo)", 160, 900);
  cetakTimestamp(ctx, c.width, c.height, posisi);
  return c.toDataURL("image/webp", 0.8);
}

type Arah = "user" | "environment";

// Senter (torch) belum ada di tipe bawaan TypeScript.
type KemampuanSenter = MediaTrackCapabilities & { torch?: boolean };

const tunggu = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function Kamera({ posisi, onPakai }: { posisi: Posisi; onPakai: (dataUrl: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<"memuat" | "siap" | "gagal">("memuat");
  const [hitung, setHitung] = useState<number | null>(null);
  const [hasil, setHasil] = useState<string | null>(null);
  const [arah, setArah] = useState<Arah>("user");
  const [bisaGanti, setBisaGanti] = useState(false);
  const [adaSenter, setAdaSenter] = useState(false);
  const [flash, setFlash] = useState(false);
  const [layarPutih, setLayarPutih] = useState(false);
  const [menjepret, setMenjepret] = useState(false);
  // Foto contoh hanya untuk mencoba alur di mode demo. Di akun sungguhan bukti wajib dari kamera.
  const { demo } = useAkun();
  const cermin = arah === "user";

  const nyalakan = useCallback(async (mau: Arah) => {
    setStatus("memuat");
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: mau }, width: { ideal: 1080 } },
        audio: false,
      });
      stream.current = s;
      const track = s.getVideoTracks()[0];
      const cap = (track?.getCapabilities?.() ?? {}) as KemampuanSenter;
      setAdaSenter(mau === "environment" && cap.torch === true);
      if (video.current) {
        video.current.srcObject = s;
        await video.current.play();
      }
      // Tombol ganti kamera hanya muncul kalau HP punya lebih dari satu kamera.
      const alat = await navigator.mediaDevices.enumerateDevices().catch(() => []);
      setBisaGanti(alat.filter((a) => a.kind === "videoinput").length > 1);
      setStatus("siap");
    } catch {
      setStatus("gagal");
    }
  }, []);

  useEffect(() => {
    nyalakan(arah);
  }, [nyalakan, arah]);

  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), []);

  const senter = useCallback(async (nyala: boolean) => {
    const track = stream.current?.getVideoTracks()[0];
    if (!track) return;
    try {
      await track.applyConstraints({ advanced: [{ torch: nyala } as MediaTrackConstraintSet] });
    } catch {
      /* HP tidak mendukung senter: foto tetap diambil tanpa flash. */
    }
  }, []);

  const potret = useCallback(() => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const skala = Math.min(1, 1080 / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(v.videoWidth * skala);
    c.height = Math.round(v.videoHeight * skala);
    const ctx = c.getContext("2d")!;
    if (cermin) {
      ctx.translate(c.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(v, 0, 0, c.width, c.height);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    cetakTimestamp(ctx, c.width, c.height, posisi);
    setHasil(c.toDataURL("image/webp", 0.8));
  }, [posisi, cermin]);

  const jepret = useCallback(async () => {
    if (!flash) return potret();
    setMenjepret(true);
    if (arah === "environment" && adaSenter) {
      // Kamera belakang: nyalakan lampu HP sebentar, beri waktu kamera menyesuaikan cahaya.
      await senter(true);
      await tunggu(700);
      potret();
      await senter(false);
    } else {
      // Kamera depan: layar jadi putih terang sebagai lampu.
      setLayarPutih(true);
      await tunggu(450);
      potret();
      await tunggu(120);
      setLayarPutih(false);
    }
    setMenjepret(false);
  }, [flash, arah, adaSenter, senter, potret]);

  useEffect(() => {
    if (hitung === null) return;
    if (hitung === 0) {
      setHitung(null);
      jepret();
      return;
    }
    const t = setTimeout(() => setHitung((h) => (h ?? 1) - 1), 1000);
    return () => clearTimeout(t);
  }, [hitung, jepret]);

  // Flash tersedia di kamera depan (layar putih) dan di kamera belakang yang punya lampu.
  const flashTersedia = arah === "user" || adaSenter;
  const sibuk = status !== "siap" || hitung !== null || menjepret;

  return (
    <div>
      <p className="mb-4 text-tinta-2">{PANDUAN[posisi]}</p>
      <div className="relative aspect-[3/4] overflow-hidden rounded-[28px] bg-tinta">
        <video
          ref={video}
          playsInline
          muted
          className={`h-full w-full object-cover ${cermin ? "-scale-x-100" : ""} ${hasil ? "hidden" : ""}`}
        />
        {hasil && (
          <img src={hasil} alt={`Pratinjau foto ${posisi}`} className="h-full w-full object-cover" />
        )}
        {!hasil && status === "siap" && <Bingkai posisi={posisi} />}

        {!hasil && status === "siap" && (
          <div className="absolute inset-x-0 top-0 flex justify-between p-3">
            {flashTersedia ? (
              <TombolBulat
                label={flash ? "Matikan flash" : "Nyalakan flash"}
                aktif={flash}
                disabled={sibuk}
                onClick={() => setFlash((f) => !f)}
              >
                <IkonFlash mati={!flash} />
              </TombolBulat>
            ) : (
              <span />
            )}
            {bisaGanti && (
              <TombolBulat
                label={arah === "user" ? "Pakai kamera belakang" : "Pakai kamera depan"}
                disabled={sibuk}
                onClick={() => setArah((a) => (a === "user" ? "environment" : "user"))}
              >
                <IkonPutar />
              </TombolBulat>
            )}
          </div>
        )}

        {hitung !== null && (
          <div className="absolute inset-0 grid place-items-center bg-tinta/30" aria-live="assertive">
            <span className="angka text-[10rem] font-extrabold text-api">{hitung}</span>
          </div>
        )}
        {status === "memuat" && !hasil && (
          <p className="absolute inset-0 grid place-items-center text-kertas">Membuka kamera…</p>
        )}
        {status === "gagal" && !hasil && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center text-kertas">
            <p>
              Kamera tidak bisa dibuka. Izinkan akses kamera di browser, dan pastikan halaman dibuka lewat HTTPS.
            </p>
            <div className="flex gap-2">
              <Tombol varian="api" onClick={() => nyalakan(arah)}>Coba lagi</Tombol>
              {demo && (
                <Tombol varian="kedua" onClick={() => setHasil(fotoContoh(posisi))}>
                  Foto contoh
                </Tombol>
              )}
            </div>
          </div>
        )}
      </div>

      {!hasil && status === "siap" && (
        <p className="mt-2 text-sm text-tinta-2" aria-live="polite">
          {arah === "user" ? "Kamera depan" : "Kamera belakang"}
          {flash ? (arah === "user" ? ", flash layar menyala" : ", flash menyala") : ""}
        </p>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3">
        {hasil ? (
          <>
            <Tombol varian="kedua" onClick={() => setHasil(null)}>Ulang</Tombol>
            <Tombol onClick={() => onPakai(hasil)}>Pakai foto</Tombol>
          </>
        ) : (
          <>
            <Tombol varian="kedua" disabled={sibuk} onClick={() => setHitung(5)}>
              Timer 5 detik
            </Tombol>
            <Tombol disabled={sibuk} onClick={jepret}>
              Ambil foto
            </Tombol>
          </>
        )}
      </div>

      {layarPutih && <div className="fixed inset-0 z-[100] bg-white" aria-hidden="true" />}
    </div>
  );
}

function TombolBulat({
  label,
  aktif,
  disabled,
  onClick,
  children,
}: {
  label: string;
  aktif?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={aktif}
      disabled={disabled}
      onClick={onClick}
      className={`grid h-12 w-12 place-items-center rounded-full backdrop-blur transition active:scale-90 disabled:opacity-40 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-api ${
        aktif ? "bg-api text-tinta" : "bg-tinta/55 text-kertas"
      }`}
    >
      {children}
    </button>
  );
}

function IkonFlash({ mati }: { mati: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" fill={mati ? "none" : "currentColor"} />
      {mati && <path d="M3 3l18 18" />}
    </svg>
  );
}

function IkonPutar() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9a8 8 0 0 1 14-3l2 2" />
      <path d="M20 3v5h-5" />
      <path d="M20 15a8 8 0 0 1-14 3l-2-2" />
      <path d="M4 21v-5h5" />
    </svg>
  );
}

function Bingkai({ posisi }: { posisi: Posisi }) {
  // Garis panduan posisi badan.
  const sisi = posisi === "kiri" || posisi === "kanan";
  return (
    <svg viewBox="0 0 300 400" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      <g fill="none" stroke="#f2a20c" strokeWidth="2.5" strokeDasharray="8 8" opacity="0.8">
        {posisi === "awal" ? (
          <>
            <ellipse cx="150" cy="150" rx="62" ry="78" />
            <path d="M50 400 C60 290 240 290 250 400" />
          </>
        ) : (
          <>
            <ellipse cx="150" cy="70" rx="26" ry="32" />
            <path
              d={
                sisi
                  ? "M150 104 C122 116 128 200 136 250 L134 370 M150 104 C170 120 168 200 160 250 L164 370"
                  : "M112 112 L188 112 L196 250 L180 370 M112 112 L104 250 L120 370 M150 250 L150 370"
              }
            />
          </>
        )}
      </g>
    </svg>
  );
}
