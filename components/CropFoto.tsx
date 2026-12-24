"use client";

import { useEffect, useRef, useState } from "react";
import { Tombol } from "./ui";

/** Batas zoom: bingkai paling kecil setengah lebar foto, supaya foto bukti tetap memperlihatkan badan. */
export const ZOOM_MAKS = 2;
/** Hasil crop selalu 3:4, sama seperti kotak foto di seluruh aplikasi. */
const RASIO = 3 / 4;

export type Potongan = { x: number; y: number; w: number; h: number };

/** Bingkai 3:4 terbesar di dalam foto, dibagi zoom, berpusat di (cx, cy), dan tidak keluar dari foto. */
function bingkai(lebar: number, tinggi: number, zoom: number, cx: number, cy: number): Potongan {
  const wMaks = Math.min(lebar, tinggi * RASIO);
  const w = wMaks / zoom;
  const h = w / RASIO;
  const x = Math.min(Math.max(cx - w / 2, 0), lebar - w);
  const y = Math.min(Math.max(cy - h / 2, 0), tinggi - h);
  return { x, y, w, h };
}

/**
 * Editor crop: geser bingkai dengan jari atau mouse, perbesar dengan slider atau tombol.
 * Panah keyboard juga menggeser bingkai.
 */
export function CropFoto({
  src,
  onBatal,
  onTerapkan,
}: {
  src: string;
  onBatal: () => void;
  onTerapkan: (p: Potongan) => void;
}) {
  const [ukuran, setUkuran] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1.25);
  const [pusat, setPusat] = useState<{ x: number; y: number } | null>(null);
  const wadah = useRef<HTMLDivElement>(null);
  const tarik = useRef<{ px: number; py: number; cx: number; cy: number } | null>(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      setUkuran({ w: img.naturalWidth, h: img.naturalHeight });
      setPusat({ x: img.naturalWidth / 2, y: img.naturalHeight / 2 });
    };
    img.src = src;
  }, [src]);

  if (!ukuran || !pusat) return <div className="aspect-[3/4] rounded-[28px] bg-tinta" />;
  const b = bingkai(ukuran.w, ukuran.h, zoom, pusat.x, pusat.y);
  // Simpan pusat yang sudah dijepit, supaya geser berikutnya mulai dari posisi yang terlihat.
  const pusatNyata = { x: b.x + b.w / 2, y: b.y + b.h / 2 };

  const mulai = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    tarik.current = { px: e.clientX, py: e.clientY, cx: pusatNyata.x, cy: pusatNyata.y };
  };
  const geser = (e: React.PointerEvent) => {
    const t = tarik.current;
    const kotak = wadah.current?.getBoundingClientRect();
    if (!t || !kotak) return;
    const skala = ukuran.w / kotak.width;
    setPusat({ x: t.cx + (e.clientX - t.px) * skala, y: t.cy + (e.clientY - t.py) * skala });
  };
  const lepas = () => {
    tarik.current = null;
  };
  const panah = (e: React.KeyboardEvent) => {
    const langkah = ukuran.w * 0.03;
    const arah: Record<string, [number, number]> = {
      ArrowLeft: [-langkah, 0],
      ArrowRight: [langkah, 0],
      ArrowUp: [0, -langkah],
      ArrowDown: [0, langkah],
    };
    const a = arah[e.key];
    if (!a) return;
    e.preventDefault();
    setPusat({ x: pusatNyata.x + a[0], y: pusatNyata.y + a[1] });
  };
  const ubahZoom = (z: number) => {
    setPusat(pusatNyata);
    setZoom(Math.min(ZOOM_MAKS, Math.max(1, Math.round(z * 100) / 100)));
  };

  const persen = (n: number, total: number) => `${(n / total) * 100}%`;

  return (
    <div>
      <div className="flex max-h-[70vh] justify-center overflow-hidden rounded-[28px] bg-tinta">
        <div
          ref={wadah}
          className="relative max-h-[70vh] w-full touch-none overflow-hidden select-none"
          style={{ aspectRatio: `${ukuran.w} / ${ukuran.h}`, maxWidth: `calc(70vh * ${ukuran.w / ukuran.h})` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="Foto yang sedang di-crop" className="pointer-events-none h-full w-full" draggable={false} />
          <div
            role="slider"
            tabIndex={0}
            aria-label="Posisi bingkai crop. Geser, atau pakai tombol panah."
            aria-valuetext={`Zoom ${zoom.toFixed(2)} kali`}
            aria-valuemin={1}
            aria-valuemax={ZOOM_MAKS}
            aria-valuenow={zoom}
            onPointerDown={mulai}
            onPointerMove={geser}
            onPointerUp={lepas}
            onPointerCancel={lepas}
            onKeyDown={panah}
            className="absolute cursor-move rounded-md outline-none ring-2 ring-white focus-visible:ring-4 focus-visible:ring-api"
            style={{
              left: persen(b.x, ukuran.w),
              top: persen(b.y, ukuran.h),
              width: persen(b.w, ukuran.w),
              height: persen(b.h, ukuran.h),
              boxShadow: "0 0 0 9999px rgba(10, 20, 28, 0.62)",
            }}
          >
            {/* garis sepertiga, membantu menaruh badan di tengah */}
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i} className="border-[0.5px] border-white/30" />
              ))}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => ubahZoom(zoom - 0.25)}
          disabled={zoom <= 1}
          aria-label="Perkecil"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-kertas text-xl font-bold disabled:opacity-40"
        >
          −
        </button>
        <label className="min-w-0 flex-1">
          <span className="sr-only">Zoom</span>
          <input
            type="range"
            min={1}
            max={ZOOM_MAKS}
            step={0.05}
            value={zoom}
            onChange={(e) => ubahZoom(Number(e.target.value))}
            className="w-full accent-[var(--color-api)]"
          />
        </label>
        <button
          type="button"
          onClick={() => ubahZoom(zoom + 0.25)}
          disabled={zoom >= ZOOM_MAKS}
          aria-label="Perbesar"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-kertas text-xl font-bold disabled:opacity-40"
        >
          +
        </button>
      </div>
      <p className="mt-2 text-sm text-tinta-2">
        Geser bingkainya ke badanmu. Zoom paling besar 2 kali, supaya foto bukti tetap memperlihatkan badan. Jam di foto
        tetap jam saat foto diambil.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Tombol varian="kedua" onClick={onBatal}>
          Batal
        </Tombol>
        <Tombol onClick={() => onTerapkan(b)}>Pakai crop ini</Tombol>
      </div>
    </div>
  );
}
