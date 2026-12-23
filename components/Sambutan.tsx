"use client";

import { useEffect } from "react";
import { ApiStreak } from "@/components/ApiStreak";

const TAMPIL = 1900; // ms sebelum mulai memudar
const PUDAR = 450;

/**
 * Sambutan saat Elevo dibuka: latar diburamkan, Nyala melambai, dan sapaan sesuai jam.
 * Tampil atau tidaknya diatur oleh SKRIP_SAMBUT (kelas html.sambut), jadi komponen ini
 * hanya menutupnya setelah sebentar, atau saat diketuk atau ditekan Escape.
 */
export function Sambutan() {
  useEffect(() => {
    const html = document.documentElement;
    if (!html.classList.contains("sambut")) return;
    let t2: ReturnType<typeof setTimeout>;
    const tutup = () => {
      if (html.classList.contains("sambut-pergi")) return;
      html.classList.add("sambut-pergi");
      t2 = setTimeout(() => html.classList.remove("sambut", "sambut-pergi"), PUDAR);
    };
    const t1 = setTimeout(tutup, TAMPIL);
    const tombol = (e: KeyboardEvent) => e.key === "Escape" && tutup();
    const el = document.getElementById("sambutan");
    el?.addEventListener("click", tutup);
    addEventListener("keydown", tombol);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      el?.removeEventListener("click", tutup);
      removeEventListener("keydown", tombol);
    };
  }, []);

  return (
    <div id="sambutan" className="sambutan" role="status" aria-label="Selamat datang di Elevo">
      <div className="sambutan-isi" inert aria-hidden="true">
        <div className="sambutan-maskot">
          <ApiStreak streak={7} pose="sapa" className="h-44 w-auto" />
        </div>
        <p className="sambutan-sapa angka text-6xl font-extrabold text-tinta sm:text-7xl">
          <span data-w="pagi">Good morning</span>
          <span data-w="siang">Good afternoon</span>
          <span data-w="malam">Good evening</span>
        </p>
        <p className="sambutan-sub mt-2 text-tinta-2">Welcome to Elevo</p>
      </div>
    </div>
  );
}
