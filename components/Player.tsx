"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { GIF } from "@/lib/gif";
import type { Program } from "@/lib/program";
import { formatDurasi } from "@/lib/data";
import { Figur } from "./ui";
import { Lintasan } from "./Lintasan";
import { DETAK, type Live } from "@/lib/live";
import { aturSuara, bicara, bip, buka, diam, kataSemangat, suaraNyala } from "@/lib/suara";

// Satu gerakan per layar (docs/02 Gerakan dan Referensi.md).
// Gerakan yang di-skip masuk antrean lagi di akhir (docs/09 Aturan Sesi Sah.md).

type State = {
  antrean: number[];
  fase: "gerak" | "istirahat";
  sisa: number; // ms
  total: number; // ms, panjang fase sekarang
  jalan: boolean;
  selesai: number[];
  dilewati: number[];
};

type Aksi = { t: "tick"; dt: number } | { t: "pause" } | { t: "skip" } | { t: "ulang" };

function mulaiGerak(s: State, p: Program, antrean: number[]): State {
  const ms = p.gerakan[antrean[0]].durasi * 1000;
  return { ...s, antrean, fase: "gerak", sisa: ms, total: ms };
}

function reducer(p: Program) {
  return (s: State, a: Aksi): State => {
    if (!s.antrean.length) return s;
    switch (a.t) {
      case "pause":
        return { ...s, jalan: !s.jalan };
      case "ulang":
        return mulaiGerak({ ...s, jalan: true }, p, s.antrean);
      case "skip": {
        if (s.fase === "istirahat") return mulaiGerak(s, p, s.antrean);
        const [kepala, ...sisa] = s.antrean;
        const dilewati = s.dilewati.includes(kepala) ? s.dilewati : [...s.dilewati, kepala];
        return mulaiGerak({ ...s, dilewati }, p, [...sisa, kepala]);
      }
      case "tick": {
        if (!s.jalan) return s;
        const left = s.sisa - a.dt;
        if (left > 0) return { ...s, sisa: left };
        if (s.fase === "istirahat") return mulaiGerak(s, p, s.antrean);
        const [kepala, ...sisa] = s.antrean;
        const selesai = [...s.selesai, kepala];
        const dilewati = s.dilewati.filter((i) => i !== kepala);
        if (!sisa.length) return { ...s, antrean: [], selesai, dilewati, sisa: 0 };
        const rest = p.gerakan[kepala].istirahat * 1000;
        if (rest > 0) return { ...s, antrean: sisa, selesai, dilewati, fase: "istirahat", sisa: rest, total: rest };
        return mulaiGerak({ ...s, selesai, dilewati }, p, sisa);
      }
    }
  };
}

const kunciProgres = (id: string) => `elevo.player.${id}`;

export function hapusProgres(id: string) {
  localStorage.removeItem(kunciProgres(id));
}

export function Player({
  program,
  sesiId,
  demo,
  onSelesai,
  onKeluar,
  onLive,
  awalRingan = false,
}: {
  program: Program;
  sesiId: string;
  demo: boolean;
  onSelesai: () => void;
  onKeluar: () => void;
  /** Laporan posisi untuk pemantau live. */
  onLive?: (l: Live) => void;
  /** Mulai dengan versi tanpa lompat, dari hasil cek kesehatan. */
  awalRingan?: boolean;
}) {
  const [s, dispatch] = useReducer(reducer(program), undefined, () => {
    // Keluar di tengah jalan: lanjutkan dari gerakan terakhir, dalam keadaan pause.
    try {
      const simpanan = JSON.parse(localStorage.getItem(kunciProgres(sesiId)) ?? "null") as State | null;
      if (simpanan?.antrean?.length) return { ...simpanan, jalan: false };
    } catch {}
    return mulaiGerak(
      { antrean: [], fase: "gerak", sisa: 0, total: 0, jalan: true, selesai: [], dilewati: [] },
      program,
      program.gerakan.map((_, i) => i),
    );
  });
  useEffect(() => {
    localStorage.setItem(kunciProgres(sesiId), JSON.stringify(s));
  }, [s, sesiId]);
  const [lowImpact, setLowImpact] = useState(awalRingan);
  const lowImpactRef = useRef(lowImpact);
  lowImpactRef.current = lowImpact;
  const [cepat, setCepat] = useState(false);
  const [gifGagal, setGifGagal] = useState<string[]>([]);
  const [toast, setToast] = useState<{ teks: string; id: number } | null>(null);

  // Getar di HP yang mendukung (Android): pendek saat 3-2-1, panjang saat ganti gerakan atau istirahat.
  const detikSisa = Math.ceil(s.sisa / 1000);
  useEffect(() => {
    if (s.jalan && detikSisa > 0 && detikSisa <= 3) navigator.vibrate?.(60);
  }, [detikSisa, s.jalan]);
  useEffect(() => {
    navigator.vibrate?.(250);
  }, [s.fase, s.antrean[0]]);
  // Pantau live: lapor saat ada peristiwa (ganti gerakan, istirahat, jeda, ulang), dan detak tiap 10 detik.
  const [ulangKe, setUlangKe] = useState(0);
  const posisi = (): Live | null => {
    const i = s.antrean[0];
    if (i === undefined) return null;
    const x = program.gerakan[i];
    const sebut = (j: number) => {
      const y = program.gerakan[j];
      return lowImpact && y.lowImpact ? y.lowImpact : y.nama;
    };
    const berikutIdx = s.fase === "istirahat" ? undefined : s.antrean[1];
    return {
      tahap: "latihan",
      program: program.id,
      ke: s.selesai.length,
      n: program.gerakan.length,
      idx: i,
      nama: sebut(i),
      berikut: berikutIdx !== undefined ? sebut(berikutIdx) : undefined,
      set: x.set,
      fase: s.fase,
      sisa: Math.round(s.sisa / 100) / 10,
      total: Math.round(s.total / 1000),
      jalan: s.jalan,
      dilewati: s.dilewati.length,
      kali: cepat ? 10 : 1,
    };
  };
  const posisiRef = useRef(posisi);
  posisiRef.current = posisi;
  const onLiveRef = useRef(onLive);
  onLiveRef.current = onLive;
  useEffect(() => {
    const l = posisiRef.current();
    if (l) onLiveRef.current?.(l);
  }, [s.fase, s.antrean.join(","), s.jalan, ulangKe, lowImpact, cepat]);
  useEffect(() => {
    const id = setInterval(() => {
      const l = posisiRef.current();
      if (l) onLiveRef.current?.(l);
    }, DETAK);
    return () => clearInterval(id);
  }, []);

  // Suara instruktur. Mengikuti perubahan fase, gerakan, jeda, dan sisa detik.
  const [suara, setSuara] = useState(false);
  useEffect(() => setSuara(suaraNyala()), []);
  const lalu = useRef<{ fase: State["fase"]; idx?: number; jalan: boolean; awal: boolean }>({
    fase: s.fase,
    idx: undefined,
    jalan: s.jalan,
    awal: true,
  });
  const nSemangat = useRef(0);
  useEffect(() => {
    const L = lalu.current;
    const idxNow = s.antrean[0];
    if (idxNow === undefined) return;
    const x = program.gerakan[idxNow];
    const sebut = lowImpactRef.current && x.lowImpact ? x.lowImpact : x.nama;
    const terakhir = s.antrean.length === 1;

    if (L.awal) {
      if (s.jalan) {
        bicara(
          s.selesai.length === 0
            ? x.bagian === "pemanasan"
              ? `Ayo mulai! ${program.judul}. Pemanasan dulu tiga menit, santai saja. ${sebut}. Mulai!`
              : `Ayo mulai! ${program.judul}. Gerakan pertama, ${sebut}. Mulai!`
            : `Lanjut! ${sebut}. Mulai!`,
        );
        bip(true);
      }
    } else if (L.jalan !== s.jalan) {
      if (!s.jalan) bicara("Jeda. Tekan lanjut kalau sudah siap.");
      else bicara(s.fase === "istirahat" ? "Lanjut istirahat." : `Lanjut! ${sebut}.`);
    } else if (s.fase === "istirahat" && L.fase !== "istirahat") {
      const sebelum = program.gerakan[s.selesai[s.selesai.length - 1]];
      const gantiSet = sebelum?.set && x.set && x.set !== sebelum.set;
      bicara(
        sebelum?.bagian === "pemanasan" && !x.bagian
          ? `Pemanasan selesai, badan sudah siap. Latihan inti${x.set ? `, Set ${x.set},` : ""} dimulai dengan ${sebut}.`
          : !sebelum?.bagian && x.bagian === "pendinginan"
            ? `Latihan inti selesai, hebat! Sekarang pendinginan. Tarik napas pelan. Pertama, ${sebut}.`
            : gantiSet
              ? `Set ${sebelum.set} selesai, kerja bagus! Istirahat. Set ${x.set}, dimulai dengan ${sebut}.`
              : `Istirahat. Berikutnya, ${sebut}.`,
      );
    } else if (s.fase === "gerak" && (L.fase === "istirahat" || L.idx !== idxNow)) {
      bip(true);
      const santai = !!x.bagian;
      const akhir = terakhir ? (santai ? "Peregangan terakhir. Tahan, napas pelan." : "Gerakan terakhir! Habiskan!") : "Mulai!";
      if (L.fase === "istirahat" && L.idx === idxNow) bicara(akhir);
      else bicara(terakhir ? (santai ? `${sebut}. ${akhir}` : `Gerakan terakhir, ${sebut}! Habiskan!`) : `${sebut}. Mulai!`);
    }
    lalu.current = { fase: s.fase, idx: idxNow, jalan: s.jalan, awal: false };
    // s.sisa sengaja tidak ikut: efek ini hanya untuk peristiwa, bukan tiap detik.
  }, [s.fase, s.antrean[0], s.jalan, s.antrean.length]);

  // Hitung mundur dan semangat di tengah gerakan.
  useEffect(() => {
    if (!s.jalan || cepat) return;
    const totalDetik = Math.round(s.total / 1000);
    if (detikSisa > 0 && detikSisa <= 3) bip();
    if (s.fase !== "gerak") return;
    // Pemanasan dan pendinginan tidak perlu diteriaki semangat.
    if (program.gerakan[s.antrean[0]]?.bagian) return;
    if (totalDetik >= 30 && detikSisa === 10) bicara("Sepuluh detik lagi!");
    else if (totalDetik >= 20 && detikSisa === Math.round(totalDetik / 2)) bicara(kataSemangat(nSemangat.current++));
  }, [detikSisa]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      dispatch({ t: "tick", dt: (now - last) * (cepat ? 10 : 1) });
      last = now;
    }, 200);
    return () => clearInterval(id);
  }, [cepat]);

  const habis = s.antrean.length === 0;
  useEffect(() => {
    if (!habis) return;
    bip(true);
    bicara("Selesai! Kerja bagus hari ini. Sekarang ambil foto bukti.");
    onSelesai();
  }, [habis, onSelesai]);
  if (habis) return null;

  const n = program.gerakan.length;
  const idx = s.antrean[0];
  const g = program.gerakan[idx];
  const nama = (i: number) => {
    const x = program.gerakan[i];
    return lowImpact && x.lowImpact ? x.lowImpact : x.nama;
  };
  const istirahat = s.fase === "istirahat";
  const berikut = istirahat ? idx : s.antrean[1];
  const detik = Math.ceil(s.sisa / 1000);
  const persen = s.total ? (s.sisa / s.total) * 100 : 0;
  const ulangan = s.dilewati.includes(idx);
  const gifData = GIF[nama(idx)] ?? GIF[g.nama];
  // Offline atau server GIF tidak bisa dihubungi: pakai figur.
  const gif = gifData && !gifGagal.includes(gifData.url) ? gifData : undefined;

  return (
    <div className={`-mx-5 -mt-5 flex min-h-dvh flex-col px-5 pt-5 pb-6 ${istirahat ? "matras-garis text-kertas" : ""}`}>
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            diam();
            onKeluar();
          }}
          className="rounded-full px-3 py-2 font-bold opacity-70 hover:opacity-100">
          Keluar
        </button>
        <p className="font-bold">
          {g.bagian === "pemanasan" ? "Warm-up" : g.bagian === "pendinginan" ? "Cool-down" : g.set ? `Set ${g.set}` : `Program ${program.id}`}
          <span className="ml-3 opacity-60">
            {s.selesai.length + 1} / {n}
          </span>
        </p>
        <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => {
            const baru = !suara;
            aturSuara(baru);
            setSuara(baru);
            if (baru) {
              buka();
              bicara("Suara instruktur nyala.");
            }
          }}
          aria-pressed={suara}
          aria-label={suara ? "Matikan suara instruktur" : "Nyalakan suara instruktur"}
          title="Suara instruktur"
          className={`grid h-10 w-10 place-items-center rounded-full ${suara ? "bg-api text-tinta" : "opacity-60 hover:opacity-100"}`}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
            {suara ? <path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" /> : <path d="m16 9.5 5 5M21 9.5l-5 5" />}
          </svg>
        </button>
        {demo && <button
          type="button"
          onClick={() => setCepat((c) => !c)}
          aria-pressed={cepat}
          title="Mode demo: waktu berjalan 10 kali lebih cepat"
          className={`rounded-full px-3 py-2 text-sm font-bold ${cepat ? "bg-api text-tinta" : "opacity-60 hover:opacity-100"}`}
        >
          ×10
        </button>}
        </div>
      </header>

      {/* Lintasan lari: Nyala berlari sampai finish, checkpoint di akhir tiap set. */}
      <Lintasan
        className="mt-1"
        program={program}
        progres={(s.selesai.length + (istirahat || !s.total ? 0 : 1 - s.sisa / s.total)) / n}
        gaya={!s.jalan ? "diam" : istirahat ? "jalan" : "lari"}
      />

      {istirahat ? (
        <section className="flex flex-1 flex-col justify-center" aria-live="polite">
          <p className="text-xl opacity-70">Istirahat, tarik napas</p>
          <p className="angka mt-2 text-[9rem] font-extrabold text-api">{detik}</p>
          <p className="mt-8 opacity-70">Berikutnya</p>
          <p className="angka text-5xl font-bold">{nama(berikut)}</p>
          {/* Saat istirahat, idx sudah menunjuk gerakan berikutnya, jadi gif = contoh gerakan berikutnya. */}
          {gif ? (
            <div className="tetap-terang mt-6 grid h-40 w-56 place-items-center self-start overflow-hidden rounded-3xl bg-kertas">
              <img
                src={gif.url}
                alt={`Contoh gerakan ${g.nama}`}
                onError={() => setGifGagal((l) => [...l, gif.url])}
                className="h-full w-auto object-contain mix-blend-multiply"
              />
            </div>
          ) : (
            <Figur className="mt-6 h-40 w-auto self-start opacity-80" />
          )}
        </section>
      ) : (
        <section className="flex flex-1 flex-col">
          <div className="tetap-terang relative mt-1 grid h-44 place-items-center overflow-hidden rounded-[28px] bg-kertas">
            {gif ? (
              // GIF anatomi dari ExerciseDB; figur dipakai kalau belum ada.
              <img
                src={gif.url}
                alt={`Contoh gerakan ${g.nama}`}
                onError={() => setGifGagal((l) => [...l, gif.url])} className="h-full w-auto object-contain mix-blend-multiply" />
            ) : (
              <Figur gerak={s.jalan} className="h-52 w-auto" />
            )}
            {gif?.mirip && (
              <span className="absolute right-3 bottom-3 rounded-full bg-matras px-2.5 py-1 text-xs text-tinta-2">Gerakan mirip</span>
            )}
            {ulangan && (
              <span className="absolute top-3 left-3 rounded-full bg-bata px-3 py-1 text-sm font-bold text-kertas">
                Ulangan dari skip
              </span>
            )}
          </div>
          <h1 className="angka mt-5 text-[3.25rem] font-extrabold text-balance">{nama(idx)}</h1>
          <p className="mt-2 text-tinta-2">
            {lowImpact && g.lowImpact ? "Versi tanpa lompat. " : ""}
            {g.tip}
          </p>
          {gif && <p className="mt-1 text-xs text-tinta-2">GIF: ExerciseDB</p>}

          <div className="mt-auto pt-6" aria-live="off">
            <p className="angka text-[7.5rem] leading-none font-extrabold" aria-label={`${detik} detik tersisa`}>
              {formatDurasi(detik)}
            </p>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-kertas">
              <div className="h-full rounded-full bg-api" style={{ width: `${persen}%` }} />
            </div>
          </div>
        </section>
      )}

      <div className="mt-6 grid grid-cols-4 gap-2">
        <Kontrol
          onClick={() => {
            buka();
            dispatch({ t: "pause" });
          }} aktif={!s.jalan} istirahat={istirahat}>
          {s.jalan ? "Pause" : "Lanjut"}
        </Kontrol>
        <Kontrol
          onClick={() => {
            if (!istirahat) setToast({ teks: `${nama(idx)} dipindah ke akhir`, id: Date.now() });
            dispatch({ t: "skip" });
          }}
          istirahat={istirahat}
        >
          Skip
        </Kontrol>
        <Kontrol
          onClick={() => {
            bip(true);
            bicara(`Ulang, ${nama(idx)}. Mulai!`);
            dispatch({ t: "ulang" });
            setUlangKe((u) => u + 1);
          }}
          istirahat={istirahat}
        >
          Ulang
        </Kontrol>
        <Kontrol onClick={() => setLowImpact((l) => !l)} aktif={lowImpact} istirahat={istirahat}>
          Low impact
        </Kontrol>
      </div>
      {!istirahat && s.antrean[1] !== undefined && (
        <p className="mt-4 text-tinta-2">
          Berikutnya: <strong className="text-tinta">{nama(s.antrean[1])}</strong>
        </p>
      )}
      <button
        type="button"
        disabled
        className="mt-4 rounded-2xl border-2 border-dashed border-current py-3 font-bold opacity-50"
      >
        Selesai terkunci, {s.antrean.length} gerakan lagi
      </button>
      {toast && (
        <p
          key={toast.id}
          role="status"
          className="toast fixed top-[max(4.5rem,calc(env(safe-area-inset-top)+3.5rem))] left-1/2 z-30 w-max max-w-[calc(100vw-2.5rem)] rounded-2xl bg-tinta px-5 py-3 text-center font-bold text-kertas shadow-lg"
        >
          {toast.teks}
        </p>
      )}
    </div>
  );
}

function Kontrol({
  children,
  onClick,
  aktif,
  istirahat,
}: {
  children: React.ReactNode;
  onClick: () => void;
  aktif?: boolean;
  istirahat?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={aktif}
      className={`rounded-2xl px-1 py-3 text-sm leading-tight font-bold transition ${
        aktif ? "bg-api text-tinta" : istirahat ? "bg-kertas/10 text-kertas" : "bg-kertas text-tinta"
      }`}
    >
      {children}
    </button>
  );
}
