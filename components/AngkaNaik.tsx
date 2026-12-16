"use client";

import { useEffect, useState } from "react";

/** Angka yang menghitung naik dari 0 saat pertama tampil. Langsung tampil kalau pengguna memilih kurangi gerakan. */
export function AngkaNaik({ nilai, durasi = 900 }: { nilai: number; durasi?: number }) {
  const [tampil, setTampil] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || nilai <= 0) {
      setTampil(nilai);
      return;
    }
    let raf = 0;
    const mulai = performance.now();
    const jalan = (t: number) => {
      const k = Math.min(1, (t - mulai) / durasi);
      const halus = 1 - Math.pow(1 - k, 3);
      setTampil(Math.round(nilai * halus));
      if (k < 1) raf = requestAnimationFrame(jalan);
    };
    raf = requestAnimationFrame(jalan);
    return () => cancelAnimationFrame(raf);
  }, [nilai, durasi]);
  return <>{tampil}</>;
}
