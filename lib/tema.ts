"use client";

import { useEffect, useState } from "react";
import { KUNCI_TEMA as KUNCI } from "./tema-skrip";

export type Tema = "terang" | "gelap" | "sistem";

const WARNA_BAR = { terang: "#e3e9ed", gelap: "#0d1821" };

export function bacaTema(): Tema {
  if (typeof window === "undefined") return "sistem";
  const t = localStorage.getItem(KUNCI);
  return t === "terang" || t === "gelap" ? t : "sistem";
}

function terapkan(t: Tema) {
  const gelap = t === "gelap" || (t === "sistem" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("gelap", gelap);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", gelap ? WARNA_BAR.gelap : WARNA_BAR.terang);
  window.dispatchEvent(new Event("elevo-tema"));
}

export function simpanTema(t: Tema) {
  localStorage.setItem(KUNCI, t);
  terapkan(t);
}

/** Ikuti perubahan mode HP selama pilihan "Ikuti HP" aktif. Dipanggil sekali di AkunProvider. */
export function pantauTemaSistem() {
  terapkan(bacaTema());
  const mq = matchMedia("(prefers-color-scheme: dark)");
  const ubah = () => bacaTema() === "sistem" && terapkan("sistem");
  mq.addEventListener("change", ubah);
  return () => mq.removeEventListener("change", ubah);
}

export function useTema() {
  const [tema, setTema] = useState<Tema>("sistem");
  useEffect(() => {
    const baca = () => setTema(bacaTema());
    baca();
    window.addEventListener("elevo-tema", baca);
    return () => window.removeEventListener("elevo-tema", baca);
  }, []);
  return [tema, (t: Tema) => simpanTema(t)] as const;
}
