"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAkun, useWajibMasuk } from "@/components/Akun";
import { Maskot } from "@/components/Maskot";
import { Memuat, Pil, Shell, Tombol } from "@/components/ui";
import { BERAT_BAWAAN } from "@/lib/kalori";
import { LAGU, akurasi, kaloriDance, peringkat, type Lagu, type Rekap } from "@/lib/beat";
import { PengirimBeatLive } from "@/lib/liveBeat";
import { MesinBeat, type Deteksi, type Hud, type Mode } from "@/lib/mesinBeat";
import { MusikBeat } from "@/lib/musikBeat";
import * as repo from "@/lib/repo";

// Nyala Beat (prototipe): dance cardio seperti main game. Kamera depan membaca posisi badan
// langsung di HP (MediaPipe), video tidak direkam dan tidak dikirim ke mana pun.

const KUNCI_LAGU = "elevo.beat.lagu";
const DASAR = "/mediapipe/1.5.0";

/** Rekor Pop Nyala tetap di kunci lama supaya rekor yang sudah ada tidak hilang. */
const kunciRekor = (id: string) => (id === "pop-nyala" ? "elevo.beat.rekor" : `elevo.beat.rekor.${id}`);

type Layar = "petunjuk" | "main" | "hasil";

const menit = (d: number) => `${String(Math.floor(d / 60)).padStart(2, "0")}:${String(Math.floor(d % 60)).padStart(2, "0")}`;

export default function NyalaBeat() {
  const boleh = useWajibMasuk(undefined, false);
  const [layar, setLayar] = useState<Layar>("petunjuk");
  const [mode, setMode] = useState<Mode>("kamera");
  const [rekap, setRekap] = useState<Rekap | null>(null);
  const [idLagu, setIdLagu] = useState(LAGU[0].id);
  const [semuaRekor, setSemuaRekor] = useState<Record<string, number>>({});
  const [rekorBaru, setRekorBaru] = useState(false);
  const [idCuplikan, setIdCuplikan] = useState<string | null>(null);
  const cuplikanRef = useRef<MusikBeat | null>(null);
  const lagu = LAGU.find((l) => l.id === idLagu) ?? LAGU[0];
  const rekor = semuaRekor[lagu.id] ?? 0;

  const stopCuplikan = useCallback(() => {
    cuplikanRef.current?.berhenti();
    cuplikanRef.current = null;
    setIdCuplikan(null);
  }, []);

  const putarCuplikan = useCallback(
    (targetLagu: Lagu) => {
      if (idCuplikan === targetLagu.id) {
        stopCuplikan();
        return;
      }
      cuplikanRef.current?.berhenti();
      const m = new MusikBeat(targetLagu);
      cuplikanRef.current = m;
      setIdCuplikan(targetLagu.id);
      m.mulaiCuplikan(8, () => {
        if (cuplikanRef.current === m) {
          m.berhenti();
          cuplikanRef.current = null;
          setIdCuplikan(null);
        }
      });
    },
    [idCuplikan, stopCuplikan],
  );

  useEffect(() => {
    setSemuaRekor(Object.fromEntries(LAGU.map((l) => [l.id, Number(localStorage.getItem(kunciRekor(l.id)) ?? 0)])));
    const simpan = localStorage.getItem(KUNCI_LAGU);
    if (simpan && LAGU.some((l) => l.id === simpan)) setIdLagu(simpan);
    return () => {
      cuplikanRef.current?.berhenti();
      cuplikanRef.current = null;
    };
  }, []);

  const pilihLagu = (id: string) => {
    setIdLagu(id);
    localStorage.setItem(KUNCI_LAGU, id);
    if (idCuplikan && idCuplikan !== id) {
      const baru = LAGU.find((l) => l.id === id);
      if (baru) putarCuplikan(baru);
    }
  };

  const selesai = useCallback(
    (r: Rekap) => {
      setRekap(r);
      const baru = r.skor > rekor;
      setRekorBaru(baru);
      if (baru) {
        localStorage.setItem(kunciRekor(lagu.id), String(r.skor));
        setSemuaRekor((s) => ({ ...s, [lagu.id]: r.skor }));
      }
      setLayar("hasil");
    },
    [rekor, lagu.id],
  );

  if (!boleh) return <Memuat />;

  if (layar === "main") return <Panggung lagu={lagu} mode={mode} onSelesai={selesai} onKeluar={() => setLayar("petunjuk")} />;

  if (layar === "hasil" && rekap) {
    return (
      <Hasil
        lagu={lagu}
        rekap={rekap}
        rekor={rekor}
        rekorBaru={rekorBaru}
        onLagi={() => setLayar("main")}
        onPetunjuk={() => setLayar("petunjuk")}
      />
    );
  }

  const mulai = (m: Mode) => {
    stopCuplikan();
    setMode(m);
    setLayar("main");
  };

  const sedangPutar = idCuplikan === lagu.id;

  return (
    <Shell lebar>
      <div className="md:grid md:grid-cols-[1.15fr_0.85fr] md:gap-8">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="angka text-5xl font-extrabold">Nyala Beat</h1>
            <Pil warna="api">Beta</Pil>
          </div>
          <p className="mt-2 text-tinta-2">
            Dance cardio dengan kamera. Pilih irama favoritmu dan sentuh bola api tepat di ketukan musik.
          </p>

          <div
            className="matras-garis relative mt-6 overflow-hidden rounded-3xl p-5 text-kertas transition-[box-shadow]"
            style={{
              backgroundImage: `radial-gradient(95% 110% at 0% 0%, ${lagu.warna}33, transparent 62%), repeating-linear-gradient(0deg, rgb(255 255 255 / 0.028) 0 1px, transparent 1px 7px)`,
            }}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-block rounded-full px-2.5 py-0.5 text-xs font-bold text-tinta"
                    style={{ backgroundColor: lagu.warna }}
                  >
                    {lagu.genre}
                  </span>
                  <span className="text-xs font-semibold text-kertas/75">
                    {lagu.bpm} BPM, {menit(lagu.durasi)} menit
                  </span>
                </div>
                <p className="angka mt-2 text-4xl font-extrabold tracking-tight">{lagu.judul}</p>
              </div>
              <button
                type="button"
                onClick={() => putarCuplikan(lagu)}
                aria-pressed={sedangPutar}
                className="flex shrink-0 items-center gap-2 rounded-2xl px-3.5 py-2.5 text-sm font-bold text-tinta transition active:scale-95"
                style={{ backgroundColor: sedangPutar ? lagu.warnaMuda : lagu.warna }}
              >
                {sedangPutar ? (
                  <>
                    <span className="flex h-4 items-end gap-0.5" aria-hidden="true">
                      <span className="eq-bar h-full w-1 rounded-full bg-tinta" style={{ animationDelay: "0ms" }} />
                      <span className="eq-bar h-full w-1 rounded-full bg-tinta" style={{ animationDelay: "140ms" }} />
                      <span className="eq-bar h-full w-1 rounded-full bg-tinta" style={{ animationDelay: "280ms" }} />
                    </span>
                    <span>Stop</span>
                  </>
                ) : (
                  <>
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                      <path d="M8 5.5v13l11-6.5z" />
                    </svg>
                    <span>Dengar</span>
                  </>
                )}
              </button>
            </div>

            <div className="mt-4 grid gap-2 rounded-2xl bg-kertas/8 p-3.5 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-kertas/60">Karakter musik</p>
                <p className="mt-0.5 font-semibold text-kertas">{lagu.karakter}</p>
              </div>
              <div>
                <p className="text-xs text-kertas/60">Pola gerak</p>
                <p className="mt-0.5 font-semibold text-kertas">{lagu.gerak}</p>
              </div>
            </div>

            <ol className="mt-4 flex gap-1" aria-label="Peta energi lagu">
              {lagu.bagian.map((b, i) => (
                <li
                  key={i}
                  title={b.nama}
                  className="h-2 rounded-full transition-colors"
                  style={{
                    flexGrow: b.selesai - b.mulai,
                    backgroundColor:
                      b.energi === 0
                        ? "rgb(255 255 255 / 0.22)"
                        : b.energi === 1
                          ? `${lagu.warna}70`
                          : b.energi === 2
                            ? lagu.warna
                            : lagu.warnaMuda,
                  }}
                />
              ))}
            </ol>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-kertas/65">
              <span>{lagu.target.length} bola api, warna terang berarti bagian paling ramai</span>
              {rekor > 0 && (
                <span className="font-bold" style={{ color: lagu.warnaMuda }}>
                  Rekor {rekor.toLocaleString("id-ID")}
                </span>
              )}
            </div>
          </div>

          <div className="mt-6 flex items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold" id="judul-pilih-lagu">
              Pilih lagu
            </h2>
            <p className="text-xs text-tinta-2">5 genre, beda melodi dan gerak</p>
          </div>
          <ul className="mt-3 grid gap-2" role="radiogroup" aria-labelledby="judul-pilih-lagu">
            {LAGU.map((l) => {
              const dipilih = l.id === lagu.id;
              const r = semuaRekor[l.id] ?? 0;
              const sedangCuplikan = idCuplikan === l.id;
              return (
                <li key={l.id} className="relative flex items-stretch gap-1.5">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={dipilih}
                    onClick={() => pilihLagu(l.id)}
                    className={`group flex min-w-0 flex-1 items-center gap-3 overflow-hidden rounded-2xl p-3 text-left transition ${
                      dipilih ? "bg-tinta text-kertas" : "bg-kertas hover:bg-api-lembut"
                    }`}
                  >
                    <span
                      className="h-11 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: l.warna }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate font-bold">{l.judul}</span>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[0.7rem] font-semibold ${
                            dipilih ? "bg-kertas/15 text-kertas" : "bg-matras text-tinta-2"
                          }`}
                        >
                          {l.genre}
                        </span>
                      </span>
                      <span className={`mt-0.5 block truncate text-xs ${dipilih ? "text-kertas/75" : "text-tinta-2"}`}>
                        {l.gerak}
                        {r > 0 ? ` — rekor ${r.toLocaleString("id-ID")}` : ""}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span
                        className="angka block text-xl leading-none font-extrabold"
                        style={{ color: dipilih ? l.warnaMuda : undefined }}
                      >
                        {l.bpm}
                      </span>
                      <span className={`block text-[0.65rem] font-semibold ${dipilih ? "text-kertas/65" : "text-tinta-2"}`}>
                        {l.tingkat}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIdLagu(l.id);
                      localStorage.setItem(KUNCI_LAGU, l.id);
                      putarCuplikan(l);
                    }}
                    aria-label={sedangCuplikan ? `Hentikan cuplikan ${l.judul}` : `Dengar cuplikan ${l.judul}`}
                    className={`grid w-11 shrink-0 place-items-center rounded-2xl transition ${
                      sedangCuplikan
                        ? "text-tinta"
                        : dipilih
                          ? "bg-tinta text-kertas/80 hover:text-kertas"
                          : "bg-kertas text-tinta-2 hover:bg-api-lembut hover:text-tinta"
                    }`}
                    style={sedangCuplikan ? { backgroundColor: l.warna } : undefined}
                  >
                    {sedangCuplikan ? (
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                        <rect x="6" y="6" width="12" height="12" rx="2" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                        <path d="M8 5.5v13l11-6.5z" />
                      </svg>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Tombol onClick={() => mulai("kamera")}>Mulai dengan kamera</Tombol>
            <Tombol varian="kedua" onClick={() => mulai("sentuh")}>
              Main dengan sentuh layar
            </Tombol>
          </div>
          <p className="mt-2 text-sm text-tinta-2">
            Kamera hanya dipakai di HP ini. Videonya tidak direkam dan tidak dikirim. Prototipe: skornya belum masuk streak.
          </p>
        </div>

        <div className="mt-8 md:mt-0">
          <h2 className="text-lg font-bold">Cara main</h2>
          <ol className="mt-3 grid gap-3">
            {[
              ["Taruh HP sekitar 2 meter di depanmu", "Sandarkan di meja atau lantai. Badan dari kepala sampai lutut harus masuk layar."],
              ["Berdiri diam sebentar", "Elevo mengenali badanmu, lalu musik mulai dengan hitungan 4, 3, 2, 1."],
              ["Sentuh bola api saat cincinnya menempel", "Pakai tangan. Makin pas dengan ketukan, makin besar poinnya: Perfect 300, Good 150."],
              ["Bola hijau ada di bawah", "Tekuk lutut untuk meraihnya. Saat ada tulisan pose, tahan posenya sampai bar penuh."],
            ].map(([judul, isi], i) => (
              <li key={i} className="flex gap-3 rounded-2xl bg-kertas p-4">
                <span className="angka grid h-9 w-9 shrink-0 place-items-center rounded-full bg-tinta text-lg font-extrabold text-kertas">
                  {i + 1}
                </span>
                <span>
                  <span className="block font-bold">{judul}</span>
                  <span className="block text-sm text-tinta-2">{isi}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-4 rounded-2xl bg-api-lembut p-4 text-sm">
            <p className="font-bold">Sebelum mulai</p>
            <ul className="mt-1 list-disc pl-5 text-tinta-2">
              <li>Kosongkan ruang sekitar 2 × 2 meter, lantai tidak licin.</li>
              <li>Ruangan terang, jangan membelakangi jendela.</li>
              <li>Matikan mode senyap di iPhone supaya musiknya terdengar.</li>
              <li>Tidak ada lompatan, jadi aman untuk lutut.</li>
            </ul>
          </div>
        </div>
      </div>
    </Shell>
  );
}

function Panggung({ lagu, mode, onSelesai, onKeluar }: { lagu: Lagu; mode: Mode; onSelesai: (r: Rekap) => void; onKeluar: () => void }) {
  const akun = useAkun();
  const kanvas = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const mesin = useRef<MesinBeat | null>(null);
  const musik = useRef<MusikBeat | null>(null);
  const pengirimLive = useRef<PengirimBeatLive | null>(null);
  const [hud, setHud] = useState<Hud | null>(null);
  const [memuat, setMemuat] = useState(mode === "kamera" ? "Menyalakan kamera…" : "");
  const [galat, setGalat] = useState("");
  const [jeda, setJeda] = useState(false);
  const selesaiRef = useRef(onSelesai);
  selesaiRef.current = onSelesai;

  // Laporkan permainan Nyala Beat ke pemantau (khusus peran teman atau mode demo).
  const laporKePemantau = akun.demo || akun.profil?.peran === "teman";
  const temanId = akun.profil?.id ?? "demo";

  useEffect(() => {
    if (!laporKePemantau) return;
    const p = new PengirimBeatLive(temanId, akun.demo);
    pengirimLive.current = p;
    p.kirim({
      lagu: lagu.judul,
      genre: lagu.genre,
      bpm: lagu.bpm,
      warna: lagu.warna,
      warnaMuda: lagu.warnaMuda,
      mode,
      fase: mode === "kamera" ? "kalibrasi" : "main",
      skor: 0,
      combo: 0,
      bagian: lagu.bagian[0]?.nama ?? "Intro",
      progres: 0,
      sisa: lagu.durasi,
      jeda: false,
      at: Date.now(),
    });
    if (!akun.demo) {
      void repo.beriTahuBeat(lagu.judul, lagu.bpm);
    }
    return () => {
      p.tutup();
      if (pengirimLive.current === p) pengirimLive.current = null;
    };
  }, [laporKePemantau, temanId, akun.demo, lagu, mode]);

  useEffect(() => {
    if (!hud || !pengirimLive.current) return;
    pengirimLive.current.kirim({
      lagu: lagu.judul,
      genre: lagu.genre,
      bpm: lagu.bpm,
      warna: lagu.warna,
      warnaMuda: lagu.warnaMuda,
      mode,
      fase: hud.fase,
      skor: hud.skor,
      combo: hud.combo,
      bagian: hud.bagian,
      progres: hud.progres,
      sisa: hud.sisa,
      jeda,
      at: Date.now(),
    });
  }, [hud, jeda, lagu, mode]);

  useEffect(() => {
    let batal = false;
    let stream: MediaStream | null = null;
    let kunciLayar: { release: () => Promise<void> } | null = null;
    const palsu = localStorage.getItem("elevo.beat-palsu") === "1";
    const m = new MusikBeat(lagu);
    musik.current = m;

    (async () => {
      try {
        kunciLayar = await (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock
          ?.request("screen")
          .catch(() => null) ?? null;
      } catch {
        /* tidak didukung */
      }
      let deteksi: Deteksi | null = null;
      if (mode === "kamera" && !palsu) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false,
          });
          if (batal) return;
          const v = video.current!;
          v.srcObject = stream;
          await v.play();
        } catch {
          setGalat("Kamera tidak bisa dibuka. Izinkan kamera untuk Elevo di pengaturan browser, atau main dengan sentuh layar.");
          return;
        }
        setMemuat("Menyiapkan pendeteksi badan… (pertama kali agak lama)");
        try {
          const { FilesetResolver, PoseLandmarker } = await import("@mediapipe/tasks-vision");
          const fs = await FilesetResolver.forVisionTasks(DASAR);
          const buat = (delegate: "GPU" | "CPU") =>
            PoseLandmarker.createFromOptions(fs, {
              baseOptions: { modelAssetPath: `${DASAR}/pose_landmarker_lite.task`, delegate },
              runningMode: "VIDEO",
              numPoses: 1,
            });
          const pl = await buat("GPU").catch(() => buat("CPU"));
          if (batal) return pl.close();
          let terakhir = 0;
          deteksi = (v, ms) => {
            const ts = Math.max(terakhir + 1, Math.round(ms));
            terakhir = ts;
            return pl.detectForVideo(v, ts).landmarks[0] ?? null;
          };
        } catch {
          setGalat("Pendeteksi badan gagal dimuat. Periksa internet, lalu coba lagi, atau main dengan sentuh layar.");
          return;
        }
      }
      if (batal || !kanvas.current) return;
      setMemuat("");
      const mesinBaru = new MesinBeat(
        kanvas.current,
        mode === "kamera" && !palsu ? video.current : null,
        lagu,
        m,
        palsu ? "palsu" : mode,
        deteksi,
        setHud,
        (r) => {
          const persen = akurasi(r);
          pengirimLive.current?.tutup({
            lagu: lagu.judul,
            genre: lagu.genre,
            bpm: lagu.bpm,
            warna: lagu.warna,
            warnaMuda: lagu.warnaMuda,
            mode,
            fase: "selesai",
            skor: r.skor,
            combo: r.comboMaks,
            bagian: "Selesai",
            progres: 1,
            sisa: 0,
            jeda: false,
            hasil: { akurasi: persen, peringkat: peringkat(persen), comboMaks: r.comboMaks },
            at: Date.now(),
          });
          pengirimLive.current = null;
          selesaiRef.current(r);
        },
      );
      mesin.current = mesinBaru;
      mesinBaru.jalan();
    })();

    return () => {
      batal = true;
      mesin.current?.stop();
      m.berhenti();
      stream?.getTracks().forEach((t) => t.stop());
      kunciLayar?.release().catch(() => {});
    };
  }, [mode, lagu]);

  const aturJeda = async (j: boolean) => {
    setJeda(j);
    if (j) await musik.current?.jeda();
    else await musik.current?.lanjut();
  };

  const posisi = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-tinta text-kertas select-none">
      <video ref={video} playsInline muted className="pointer-events-none absolute h-px w-px opacity-0" aria-hidden="true" />
      <canvas
        ref={kanvas}
        className="absolute inset-0 h-full w-full touch-none"
        aria-label="Panggung Nyala Beat"
        onPointerDown={(e) => {
          if (mode !== "sentuh") return;
          const p = posisi(e);
          mesin.current?.sentuh(p.x, p.y);
          mesin.current?.tahanJari(true);
        }}
        onPointerMove={(e) => {
          if (mode !== "sentuh" || e.buttons === 0) return;
          const p = posisi(e);
          mesin.current?.sentuh(p.x, p.y);
        }}
        onPointerUp={() => mesin.current?.tahanJari(false)}
        onPointerCancel={() => mesin.current?.tahanJari(false)}
      />

      {hud && hud.fase === "main" && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4 pt-[max(1rem,env(safe-area-inset-top))]">
            <div className="rounded-2xl bg-tinta/70 px-4 py-2 backdrop-blur">
              <p className="angka text-4xl leading-none font-extrabold tabular-nums" aria-label={`Skor ${hud.skor}`}>
                {hud.skor.toLocaleString("id-ID")}
              </p>
              <p className="mt-1 text-xs font-bold text-api">
                {hud.combo > 1 ? `${hud.combo} combo` : "Combo 0"}
                {hud.pengali > 1 ? `, poin ×${hud.pengali}` : ""}
              </p>
            </div>
            <div className="min-w-0 flex-1 pt-1 text-center">
              <p className="truncate text-sm font-bold">{hud.bagian}</p>
              <div className="mx-auto mt-1.5 h-1.5 max-w-48 overflow-hidden rounded-full bg-kertas/25">
                <div className="h-full rounded-full bg-api" style={{ width: `${hud.progres * 100}%` }} />
              </div>
            </div>
            <p className="angka rounded-xl bg-api px-3 py-1 text-2xl font-extrabold text-tinta tabular-nums">{menit(hud.sisa)}</p>
          </div>

          {hud.hitungMundur && (
            <p className="angka pointer-events-none absolute inset-0 grid place-items-center text-[9rem] font-extrabold text-api drop-shadow-lg" aria-live="assertive">
              {hud.hitungMundur}
            </p>
          )}

          {hud.pose && (
            <div className="pointer-events-none absolute inset-x-0 top-28 mx-auto w-[min(22rem,85%)] rounded-2xl bg-tinta/80 p-4 text-center backdrop-blur" aria-live="polite">
              <p className="angka text-3xl font-extrabold">{hud.pose.label}</p>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-kertas/20">
                <div className="h-full rounded-full bg-api transition-[width] duration-100" style={{ width: `${hud.pose.tahan * 100}%` }} />
              </div>
              {mode === "sentuh" && <p className="mt-2 text-xs text-kertas/70">Mode sentuh: tahan jarimu di layar.</p>}
            </div>
          )}

          {hud.badanHilang && (
            <p className="pointer-events-none absolute inset-x-0 bottom-28 mx-auto w-fit rounded-full bg-bata px-4 py-2 text-sm font-bold" role="status">
              Badanmu tidak terlihat. Mundur sedikit.
            </p>
          )}

          <p className="pointer-events-none absolute inset-x-0 bottom-0 px-20 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-lg leading-snug font-bold text-balance drop-shadow">
            {hud.petunjuk}
          </p>
        </>
      )}

      {hud?.fase === "kalibrasi" && !memuat && !galat && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center p-6">
          <div className="absolute inset-y-[12%] left-1/2 aspect-[1/2] -translate-x-1/2 rounded-[45%] border-4 border-dashed border-kertas/60" aria-hidden="true" />
          <div className="relative mt-auto w-full max-w-sm rounded-3xl bg-tinta/85 p-5 text-center backdrop-blur" role="status">
            <p className="text-lg font-bold">{hud.kalibrasiPesan}</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-kertas/20">
              <div className="h-full rounded-full bg-api transition-[width]" style={{ width: `${hud.kalibrasi * 100}%` }} />
            </div>
          </div>
        </div>
      )}

      {(memuat || galat) && (
        <div className="absolute inset-0 grid place-items-center p-6">
          <div className="w-full max-w-sm rounded-3xl bg-kertas p-6 text-center text-tinta">
            <Maskot ekspresi={galat ? "sedih" : "semangat"} className="mx-auto h-24 w-auto" />
            <p className="mt-3 font-bold" role={galat ? "alert" : "status"}>
              {galat || memuat}
            </p>
            {galat && (
              <div className="mt-4">
                <Tombol onClick={onKeluar}>Kembali</Tombol>
              </div>
            )}
          </div>
        </div>
      )}

      {!memuat && !galat && (
        <div className="absolute right-4 bottom-4 flex gap-2 pb-[env(safe-area-inset-bottom)]">
          <button
            type="button"
            onClick={() => aturJeda(true)}
            aria-label="Jeda"
            className="grid h-12 w-12 place-items-center rounded-full bg-kertas/20 backdrop-blur"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          </button>
        </div>
      )}

      {jeda && (
        <div className="absolute inset-0 grid place-items-center bg-tinta/80 p-6 backdrop-blur" role="dialog" aria-modal="true" aria-labelledby="judul-jeda">
          <div className="w-full max-w-sm text-center">
            <p id="judul-jeda" className="angka text-5xl font-extrabold">
              Dijeda
            </p>
            <p className="mt-2 text-kertas/75">Musik dan bola api berhenti sampai kamu lanjut.</p>
            <div className="mt-6 grid gap-3">
              <Tombol onClick={() => aturJeda(false)}>Lanjut</Tombol>
              <button type="button" onClick={onKeluar} className="rounded-2xl py-3 font-bold text-kertas/80">
                Keluar dari game
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Hasil({
  lagu,
  rekap,
  rekor,
  rekorBaru,
  onLagi,
  onPetunjuk,
}: {
  lagu: Lagu;
  rekap: Rekap;
  rekor: number;
  rekorBaru: boolean;
  onLagi: () => void;
  onPetunjuk: () => void;
}) {
  const persen = akurasi(rekap);
  const nilai = peringkat(persen);
  const kkal = kaloriDance(lagu.durasi, BERAT_BAWAAN);
  const kotak: [string, string | number][] = [
    ["Perfect", rekap.perfect],
    ["Good", rekap.good],
    ["Miss", rekap.miss],
    ["Combo terbaik", rekap.comboMaks],
    ["Pose ditahan", `${rekap.poseBagus}/${rekap.jumlahPose}`],
    ["Kalori", `≈${kkal} kkal`],
  ];
  return (
    <Shell lebar>
      <div className="md:grid md:grid-cols-2 md:gap-8">
        <div className="matras-garis rounded-3xl p-6 text-kertas">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-api">{lagu.judul} selesai</p>
              <p className="angka mt-1 text-6xl font-extrabold tabular-nums">{rekap.skor.toLocaleString("id-ID")}</p>
              <p className="text-kertas/75">Akurasi {persen}%</p>
            </div>
            <div className="grid h-24 w-24 shrink-0 place-items-center rounded-full bg-api text-tinta" aria-label={`Peringkat ${nilai}`}>
              <span className="angka text-6xl font-extrabold">{nilai}</span>
            </div>
          </div>
          {rekorBaru ? (
            <p className="mt-4 inline-block rounded-full bg-api px-3 py-1 text-sm font-bold text-tinta">Rekor baru!</p>
          ) : (
            <p className="mt-4 text-sm text-kertas/70">Rekormu: {rekor.toLocaleString("id-ID")}</p>
          )}
          <div className="mt-4 flex items-end gap-3">
            <Maskot ekspresi={persen >= 70 ? "senang" : "semangat"} className="h-20 w-auto" />
            <p className="pb-2 text-sm">
              {persen >= 85
                ? "Gerakanmu pas sama musiknya. Keren!"
                : persen >= 60
                  ? "Bagus! Coba lebih dekat ke ketukan, tunggu cincinnya menempel."
                  : "Pemanasan dulu. Main sekali lagi biasanya langsung lebih enak."}
            </p>
          </div>
        </div>

        <div className="mt-6 md:mt-0">
          <ul className="grid grid-cols-3 gap-2">
            {kotak.map(([label, isi]) => (
              <li key={label} className="rounded-2xl bg-kertas p-3">
                <p className="angka text-3xl font-extrabold tabular-nums">{isi}</p>
                <p className="text-xs text-tinta-2">{label}</p>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-tinta-2">Kalori dihitung dari dance low impact sekitar 5 MET dan berat 65 kg.</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Tombol onClick={onLagi}>Main lagi</Tombol>
            <Tombol varian="kedua" onClick={onPetunjuk}>
              Cara main
            </Tombol>
          </div>
          <Link href="/menu" className="mt-4 block text-center text-sm font-bold underline">
            Kembali ke Menu
          </Link>
        </div>
      </div>
    </Shell>
  );
}
