"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { GIF } from "@/lib/gif";
import type { Intensitas, Program } from "@/lib/program";
import { formatDurasi } from "@/lib/data";
import { Figur } from "./ui";
import { Lintasan } from "./Lintasan";
import { DETAK, type Live } from "@/lib/live";
import { dengarBareng, type PesertaBareng } from "@/lib/barengLive";
import { PengirimKamera } from "@/lib/kameraLive";
import { aturSuara, bicara, bip, buka, diam, kataSemangat, suaraNyala } from "@/lib/suara";
import { aturMusik, MusikLatihan, musikNyala, type SuasanaMusik } from "@/lib/musikLatihan";

// Satu gerakan per layar (docs/02 Gerakan dan Referensi.md).
// Gerakan yang di-skip masuk antrean lagi di akhir (docs/09 Aturan Sesi Sah.md).
/** Laju timer latihan: 0,85x (tiap 1 detik di layar berjalan ~1,18 detik waktu nyata). */
const LAJU_TIMER = 0.85;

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
  intensitas,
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
  /** Level intensitas berdasarkan streak. */
  intensitas?: Intensitas;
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
  const [pesertaBareng, setPesertaBareng] = useState<PesertaBareng | null>(null);
  const barengSebelumnyaRef = useRef<string | null>(null);

  // Dengarkan kalau pemantau ikut latihan bareng secara live atau mengirim sorakan semangat.
  useEffect(() => {
    return dengarBareng(
      sesiId,
      demo,
      (p) => {
        setPesertaBareng(p);
        if (p && barengSebelumnyaRef.current !== p.nama) {
          setToast({ teks: `${p.nama} ikut latihan bareng kamu! 🔥`, id: Date.now() });
          navigator.vibrate?.([70, 50, 70]);
        }
        barengSebelumnyaRef.current = p?.nama ?? null;
      },
      (sorak) => {
        setToast({ teks: `${sorak.nama}: ${sorak.teks}`, id: sorak.id });
        navigator.vibrate?.(60);
      },
    );
  }, [sesiId, demo]);

  // Kamera live (opt-in): pemantau hanya bisa melihat kalau yang latihan menyalakannya.
  const [kameraAktif, setKameraAktif] = useState(false);
  const [kameraMemuat, setKameraMemuat] = useState(false);
  const [galatKamera, setGalatKamera] = useState("");
  const pengirimRef = useRef<PengirimKamera | null>(null);

  const matikanKamera = () => {
    pengirimRef.current?.tutup();
    pengirimRef.current = null;
    setKameraAktif(false);
    setGalatKamera("");
  };

  const toggleKamera = async () => {
    if (kameraMemuat) return;
    if (kameraAktif) {
      matikanKamera();
      setToast({ teks: "Kamera live dimatikan", id: Date.now() });
      return;
    }
    setKameraMemuat(true);
    setGalatKamera("");
    const pengirim = new PengirimKamera(sesiId, demo, (aktif) => {
      if (aktif) setToast({ teks: "Pemantau sedang menonton kamera live", id: Date.now() });
    });
    pengirimRef.current = pengirim;
    try {
      await pengirim.mulai("user");
      setKameraAktif(true);
      setToast({ teks: "Kamera live nyala untuk pemantau", id: Date.now() });
    } catch {
      pengirim.tutup();
      if (pengirimRef.current === pengirim) pengirimRef.current = null;
      setGalatKamera("Kamera tidak bisa dibuka. Cek izin kamera di browser.");
    } finally {
      setKameraMemuat(false);
    }
  };

  // Pastikan kamera selalu dilepas saat keluar dari Player (misalnya lanjut ke Foto bukti).
  useEffect(() => {
    return () => {
      pengirimRef.current?.tutup();
      pengirimRef.current = null;
    };
  }, []);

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
      kali: cepat ? 10 : LAJU_TIMER,
      kamera: kameraAktif,
    };
  };
  const posisiRef = useRef(posisi);
  posisiRef.current = posisi;
  const onLiveRef = useRef(onLive);
  onLiveRef.current = onLive;
  useEffect(() => {
    const l = posisiRef.current();
    if (l) onLiveRef.current?.(l);
  }, [s.fase, s.antrean.join(","), s.jalan, ulangKe, lowImpact, cepat, kameraAktif]);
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

  // Musik latar mellow santai. Mengikuti jeda, fase istirahat, dan bagian latihan.
  const [musik, setMusik] = useState(false);
  useEffect(() => setMusik(musikNyala()), []);
  const musikRef = useRef<MusikLatihan | null>(null);
  const habis = s.antrean.length === 0;
  const gerakanAktif = s.antrean[0] !== undefined ? program.gerakan[s.antrean[0]] : undefined;
  const suasanaMusik: SuasanaMusik =
    s.fase === "istirahat" ? "istirahat" : gerakanAktif?.bagian ? "santai" : "gerak";
  const suasanaRef = useRef(suasanaMusik);
  suasanaRef.current = suasanaMusik;

  useEffect(() => {
    if (!musik || habis) {
      musikRef.current?.berhenti();
      musikRef.current = null;
      return;
    }
    if (!s.jalan) {
      musikRef.current?.jeda();
      return;
    }
    if (!musikRef.current) musikRef.current = new MusikLatihan();
    musikRef.current.mulai(suasanaRef.current);
  }, [musik, s.jalan, habis]);

  useEffect(() => {
    musikRef.current?.aturSuasana(suasanaMusik);
  }, [suasanaMusik]);

  useEffect(() => {
    return () => {
      musikRef.current?.berhenti();
      musikRef.current = null;
    };
  }, []);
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
      dispatch({ t: "tick", dt: (now - last) * (cepat ? 10 : LAJU_TIMER) });
      last = now;
    }, 200);
    return () => clearInterval(id);
  }, [cepat]);

  useEffect(() => {
    if (!habis) return;
    // Lepas kamera live dan hentikan musik latar agar transisi ke Foto bukti bersih.
    pengirimRef.current?.tutup();
    pengirimRef.current = null;
    musikRef.current?.berhenti();
    musikRef.current = null;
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
    <div className={`mx-auto flex min-h-dvh w-full max-w-[460px] flex-col overflow-x-hidden px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] ${istirahat ? "matras-garis text-kertas" : ""}`}>
      <header className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            diam();
            onKeluar();
          }}
          className="min-h-10 cursor-pointer rounded-full px-3 py-1.5 text-sm font-bold opacity-75 transition hover:opacity-100"
        >
          Keluar
        </button>
        <p className="inline-flex items-center gap-2 rounded-full bg-kertas/80 px-3.5 py-1.5 text-sm font-bold">
          <span>
            {g.bagian === "pemanasan" ? "Warm-up" : g.bagian === "pendinginan" ? "Cool-down" : g.set ? `Set ${g.set}` : `Program ${program.id}`}
          </span>
          <span className="angka text-base font-extrabold text-api-teks">
            {s.selesai.length + 1}/{n}
          </span>
          {intensitas && intensitas.level > 1 && (
            <span className="rounded-full bg-api px-1.5 py-0.5 text-[10px] font-extrabold text-tinta">
              Lv.{intensitas.level}
            </span>
          )}
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => void toggleKamera()}
            disabled={kameraMemuat}
            aria-pressed={kameraAktif}
            aria-label={kameraAktif ? "Matikan kamera live untuk pemantau" : "Bagikan kamera live ke pemantau"}
            title={kameraAktif ? "Kamera live aktif (ketuk untuk matikan)" : "Bagikan kamera live ke pemantau"}
            className={`relative grid h-9 w-9 cursor-pointer place-items-center rounded-full transition disabled:opacity-50 ${
              kameraAktif ? "bg-bata text-white" : "bg-kertas/60 opacity-75 hover:opacity-100"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="6.5" width="13" height="11" rx="2.2" />
              <path d="m16 10.2 5-2.7v9l-5-2.7z" />
              {!kameraAktif && <path d="m3 4 18 16" />}
            </svg>
            {kameraAktif && <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 animate-pulse rounded-full bg-api ring-2 ring-kertas" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => {
              const baru = !musik;
              aturMusik(baru);
              setMusik(baru);
              if (baru) buka();
              setToast({ teks: baru ? "Musik santai nyala" : "Musik santai mati", id: Date.now() });
            }}
            aria-pressed={musik}
            aria-label={musik ? "Matikan musik santai" : "Nyalakan musik santai"}
            title="Musik santai"
            className={`grid h-9 w-9 cursor-pointer place-items-center rounded-full transition ${
              musik ? "bg-api text-tinta" : "bg-kertas/60 opacity-75 hover:opacity-100"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 18V6.5l11-2V16" />
              <circle cx="6.5" cy="18" r="2.5" fill="currentColor" />
              <circle cx="17.5" cy="16" r="2.5" fill="currentColor" />
              {!musik && <path d="m3 4 18 16" />}
            </svg>
          </button>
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
            className={`grid h-9 w-9 cursor-pointer place-items-center rounded-full transition ${
              suara ? "bg-api text-tinta" : "bg-kertas/60 opacity-75 hover:opacity-100"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
              {suara ? <path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" /> : <path d="m16 9.5 5 5M21 9.5l-5 5" />}
            </svg>
          </button>
          {demo && (
            <button
              type="button"
              onClick={() => setCepat((c) => !c)}
              aria-pressed={cepat}
              title="Mode demo: waktu berjalan 10 kali lebih cepat"
              className={`min-h-9 cursor-pointer rounded-full px-2.5 text-xs font-extrabold transition ${
                cepat ? "bg-api text-tinta" : "bg-kertas/60 opacity-75 hover:opacity-100"
              }`}
            >
              ×10
            </button>
          )}
        </div>
      </header>

      {/* Lintasan lari: Nyala berlari sampai finish, checkpoint di akhir tiap set. */}
      <Lintasan
        className="mt-2"
        program={program}
        progres={(s.selesai.length + (istirahat || !s.total ? 0 : 1 - s.sisa / s.total)) / n}
        gaya={!s.jalan ? "diam" : istirahat ? "jalan" : "lari"}
      />

      {galatKamera && (
        <p className="mt-2 rounded-2xl bg-bata/15 px-3.5 py-2 text-xs font-semibold text-bata" role="alert">
          {galatKamera}
        </p>
      )}

      {istirahat ? (
        <section className="flex flex-1 flex-col justify-center py-4" aria-live="polite">
          <p className="text-base font-semibold text-kertas/70">Istirahat, tarik napas</p>
          <p className="angka mt-1 text-[8rem] leading-none font-extrabold text-api">{detik}</p>
          <div className="mt-6 flex items-center gap-4 rounded-3xl bg-white/8 p-4 ring-1 ring-white/10">
            {gif ? (
              <div className="tetap-terang flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#f5f3ee] p-1.5">
                <img
                  src={gif.url}
                  alt={`Contoh gerakan ${g.nama}`}
                  onError={() => setGifGagal((l) => [...l, gif.url])}
                  className="max-h-full max-w-full object-contain mix-blend-multiply"
                />
              </div>
            ) : (
              <Figur className="h-24 w-24 shrink-0 opacity-80" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-kertas/65">Berikutnya</p>
              <p className="angka mt-0.5 text-3xl leading-tight font-extrabold">{nama(berikut)}</p>
            </div>
          </div>
        </section>
      ) : (
        <section className="mt-3 flex flex-1 flex-col gap-4">
          {/* Bingkai animasi gerakan: hangat dan proporsional agar tidak menyilaukan di mode gelap */}
          <div className="tetap-terang relative flex h-52 w-full items-center justify-center overflow-hidden rounded-3xl bg-[#f4f2ec] p-3 ring-1 ring-white/10">
            {gif ? (
              <img
                src={gif.url}
                alt={`Contoh gerakan ${g.nama}`}
                onError={() => setGifGagal((l) => [...l, gif.url])}
                className="max-h-full max-w-full object-contain mix-blend-multiply"
              />
            ) : (
              <Figur gerak={s.jalan} className="h-44 w-auto" />
            )}
            {gif?.mirip && (
              <span className="absolute top-3 right-3 rounded-full bg-tinta/10 px-2.5 py-1 text-[11px] font-semibold text-tinta-2">
                Gerakan mirip
              </span>
            )}
            {ulangan && (
              <span className="absolute top-3 left-3 rounded-full bg-bata px-3 py-1 text-xs font-bold text-white">
                Ulangan dari skip
              </span>
            )}
          </div>

          {/* Nama gerakan & panduan */}
          <div>
            <h1 className="angka text-[2.75rem] leading-[0.98] font-extrabold text-balance">{nama(idx)}</h1>
            <p className="mt-1.5 text-sm leading-relaxed text-tinta-2">
              {lowImpact && g.lowImpact ? "Versi tanpa lompat. " : ""}
              {g.tip}
            </p>
          </div>

          {/* Kartu timer utama + progress bar menyatu */}
          <div className="mt-auto rounded-3xl bg-kertas p-5" aria-live="off">
            <div className="flex items-end justify-between gap-3">
              <p className="angka text-[5.5rem] leading-none font-extrabold tabular-nums" aria-label={`${detik} detik tersisa`}>
                {formatDurasi(detik)}
              </p>
              <span
                className={`mb-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                  s.jalan ? "bg-api-lembut text-api-teks" : "bg-matras text-tinta-2"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${s.jalan ? "bg-api" : "bg-tinta-2"}`} aria-hidden="true" />
                {s.jalan ? "Berjalan" : "Dijeda"}
              </span>
            </div>
            <div className="mt-4 h-3 overflow-hidden rounded-full bg-matras">
              <div className="h-full rounded-full bg-api transition-[width] duration-200" style={{ width: `${persen}%` }} />
            </div>
          </div>
        </section>
      )}

      {/* Kontrol ergonomis: Pause/Lanjut utama + 3 aksi pendukung yang tidak terpotong */}
      <div className="mt-4 grid gap-2.5">
        <button
          type="button"
          onClick={() => {
            buka();
            dispatch({ t: "pause" });
          }}
          aria-pressed={!s.jalan}
          className={`flex min-h-14 w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl px-5 py-3.5 text-lg font-bold transition active:translate-y-0.5 ${
            !s.jalan
              ? "bg-api text-tinta shadow-[0_4px_0_var(--color-api-gelap)] active:shadow-none"
              : istirahat
                ? "bg-white/15 text-kertas hover:bg-white/20"
                : "bg-tinta text-kertas hover:opacity-95"
          }`}
        >
          {s.jalan ? (
            <>
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
                <rect x="6" y="5" width="4.5" height="14" rx="1.2" />
                <rect x="13.5" y="5" width="4.5" height="14" rx="1.2" />
              </svg>
              <span>Jeda</span>
            </>
          ) : (
            <>
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
                <path d="M8 5.5v13l11-6.5z" />
              </svg>
              <span>Lanjut latihan</span>
            </>
          )}
        </button>

        <div className="grid grid-cols-3 gap-2">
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
              buka();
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
            Tanpa lompat
          </Kontrol>
        </div>
      </div>

      {/* Ringkasan gerakan berikutnya & sisa gerakan */}
      <div
        className={`mt-3 flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm ${
          istirahat ? "bg-white/8 text-kertas/80 ring-1 ring-white/10" : "bg-kertas text-tinta-2"
        }`}
      >
        <span className="min-w-0 truncate">
          {!istirahat && s.antrean[1] !== undefined ? (
            <>
              Berikutnya:{" "}
              <strong className={istirahat ? "text-kertas" : "text-tinta"}>{nama(s.antrean[1])}</strong>
            </>
          ) : (
            <span>Gerakan terakhir sesi ini</span>
          )}
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          {pesertaBareng && (
            <span className="inline-flex items-center gap-1 rounded-full bg-api px-2.5 py-1 text-xs font-extrabold text-[#172a3a]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#172a3a]" aria-hidden="true" />
              {pesertaBareng.nama} bareng
            </span>
          )}
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-matras px-2.5 py-1 text-xs font-bold text-tinta-2">
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
              <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
            </svg>
            {s.antrean.length} lagi
          </span>
        </span>
      </div>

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
      className={`min-h-12 cursor-pointer rounded-2xl px-2 py-2.5 text-xs leading-tight font-bold transition ${
        aktif
          ? "bg-api text-tinta"
          : istirahat
            ? "bg-white/10 text-kertas hover:bg-white/15"
            : "bg-kertas text-tinta hover:bg-api-lembut"
      }`}
    >
      {children}
    </button>
  );
}
