"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { intensitasStreak, programDenganStreak } from "@/lib/program";
import { CekKesehatan } from "@/components/CekKesehatan";
import { kaloriProgram } from "@/lib/kalori";
import { bicara, buka, fanfare } from "@/lib/suara";
import { hapusLiveDemo, laporLive, type Tahap } from "@/lib/live";
import { MaskotBicara, WajahMood } from "@/components/Maskot";
import { pesanDeveloper, pesanSelesai, type Saran } from "@/lib/saran";
import { HARI_JADWAL, formatDurasi, hitungStreak, sameDay, semuaSesi, sesiTersimpan, simpanSesi, type Foto, type Mood, type Sesi as TSesi } from "@/lib/data";
import * as repo from "@/lib/repo";
import { pesanError } from "@/lib/supabase";
import { useAkun, useWajibMasuk } from "./Akun";
import { Kamera } from "./Kamera";
import { Kemenangan } from "./Kemenangan";
import { hapusProgres, Player } from "./Player";
import { Memuat, MoodPicker, Shell, Tombol } from "./ui";

type Langkah = "cek" | "mood-awal" | "foto-awal" | "gerak" | "berat" | "foto-bukti" | "mood-akhir" | "kirim" | "terkirim";
const URUTAN: Langkah[] = ["cek", "mood-awal", "berat", "foto-awal", "gerak", "foto-bukti", "mood-akhir", "kirim"];
const JUDUL: Record<Langkah, string> = {
  cek: "Cek kondisi dulu",
  "mood-awal": "Gimana rasanya sebelum mulai?",
  "foto-awal": "Foto awal",
  gerak: "",
  berat: "Berat badan hari ini",
  "foto-bukti": "Foto bukti",
  "mood-akhir": "Gimana rasanya sekarang?",
  kirim: "Cek sebelum kirim",
  terkirim: "",
};

const SISI = ["depan", "kiri", "kanan"] as const;

export function Sesi({ programId }: { programId?: string }) {
  const router = useRouter();
  const akun = useAkun();
  const boleh = useWajibMasuk("teman");
  const demo = akun.demo;
  const uid = akun.profil?.id ?? "";

  const [programAktif, setProgramAktif] = useState(programId);
  const [siap, setSiap] = useState(demo);
  const [langkah, setLangkah] = useState<Langkah>("cek");
  // Hasil cek kesehatan: mulai dengan versi tanpa lompat.
  const [ringan, setRingan] = useState(false);
  const [streakSaatIni, setStreakSaatIni] = useState<number>(() =>
    demo ? hitungStreak(semuaSesi(), HARI_JADWAL).streak : 0,
  );
  const intensitas = intensitasStreak(ringan ? 0 : streakSaatIni);
  const program = programDenganStreak(programAktif, ringan ? 0 : streakSaatIni);
  const [sesiId, setSesiId] = useState<string | null>(null);
  const [moodAwal, setMoodAwal] = useState<Mood>();
  const [moodAkhir, setMoodAkhir] = useState<Mood>();
  const [catatan, setCatatan] = useState("");
  const [foto, setFoto] = useState<Foto>({});
  // Berat wajib di tiap sesi. Angka diisi dari sesi terakhir, tapi sumbernya harus dipilih ulang tiap sesi.
  const [berat, setBerat] = useState<number | null>(null);
  const [sumberBerat, setSumberBerat] = useState<"timbang" | "kira" | null>(null);
  const beratOk = berat !== null && berat >= 20 && berat <= 250 && sumberBerat !== null;
  const [beratTersimpan, setBeratTersimpan] = useState(false);
  const [sisiAktif, setSisiAktif] = useState<(typeof SISI)[number]>("depan");
  const mulai = useRef<number>(0);
  const [durasi, setDurasi] = useState<number | null>(null);
  const [gerakSelesai, setGerakSelesai] = useState(false);
  const [sibuk, setSibuk] = useState("");
  const [galat, setGalat] = useState("");
  const [galatGerak, setGalatGerak] = useState("");
  // Layar kemenangan setelah terkirim, dengan streak sebelum dan sesudah sesi ini.
  const [rayakan, setRayakan] = useState(false);
  const [streak, setStreak] = useState<{ lama: number; baru: number } | null>(null);

  // Mode Supabase: lanjutkan sesi hari ini yang belum selesai.
  useEffect(() => {
    if (demo || !boleh || siap) return;
    (async () => {
      try {
        const semua = await repo.riwayat(uid);
        setStreakSaatIni(hitungStreak(semua, akun.profil?.jadwal_hari ?? HARI_JADWAL).streak);
        const s = semua.find((x) => x.status === "berjalan" && sameDay(new Date(x.tanggal), new Date()));
        const terakhir = semua.find((x) => x.berat !== null);
        if (terakhir?.berat) setBerat(terakhir.berat);
        if (s) {
          setProgramAktif(s.program);
          setSesiId(s.id);
          setMoodAwal(s.moodAwal);
          const paths = Object.values(s.fotoPath ?? {}).filter(Boolean) as string[];
          const urls = await repo.urlFoto(paths);
          const f: Foto = {};
          for (const [k, v] of Object.entries(s.fotoPath ?? {})) f[k as keyof Foto] = urls[v!] ?? "";
          setFoto(f);
          if (s.selesaiGerak) {
            setGerakSelesai(true);
            setDurasi(s.durasi);
          }
          if (s.berat !== null) {
            setBerat(s.berat);
            setSumberBerat(s.beratKira ? "kira" : "timbang");
            setBeratTersimpan(true);
          }
          setLangkah(
            s.berat === null ? "berat" : !s.fotoPath?.awal ? "foto-awal" : !s.selesaiGerak ? "gerak" : "foto-bukti",
          );
        }
      } catch (e) {
        setGalat(pesanError(e));
      }
      setSiap(true);
    })();
  }, [demo, boleh, siap, uid]);

  const selesaiGerak = useCallback(async () => {
    if (demo) {
      setDurasi(Math.round((Date.now() - mulai.current) / 1000));
      setGerakSelesai(true);
      if (sesiId) hapusProgres(sesiId);
      setLangkah("foto-bukti");
      return;
    }
    try {
      // Durasi dihitung server dari jam mulai sampai sekarang.
      setDurasi(await repo.selesaiGerak(sesiId!));
      setGerakSelesai(true);
      hapusProgres(sesiId!);
      setGalatGerak("");
      setLangkah("foto-bukti");
    } catch (e) {
      setGalatGerak(pesanError(e));
    }
  }, [demo, sesiId]);

  // Pantau live: setelah gerakan selesai, laporkan tahap berikutnya (foto bukti, mood, kirim).
  useEffect(() => {
    if (!sesiId) return;
    const tahap: Partial<Record<Langkah, Tahap>> = { "foto-bukti": "foto-bukti", "mood-akhir": "mood-akhir", kirim: "kirim" };
    const t = tahap[langkah];
    if (!t) return;
    const lapor = () => laporLive(sesiId, { tahap: t, program: program.id }, demo);
    lapor();
    const id = setInterval(lapor, 10_000);
    return () => clearInterval(id);
  }, [langkah, sesiId, demo, program.id]);

  // Kata penyemangat dan saran setelah sesi terkirim; kata-katanya juga dibacakan instruktur.
  const pesan = pesanSelesai({
    id: sesiId ?? "demo",
    program: program.id,
    moodAwal,
    moodAkhir,
    beratKira: sumberBerat === "kira",
    jam: new Date().getHours(),
  });
  const kataSelesai = pesan.kata;
  useEffect(() => {
    if (langkah !== "terkirim") return;
    // Fanfare dulu, lalu instruktur bicara setelah api mendarat di podium.
    fanfare();
    const t = setTimeout(() => bicara(`Terkirim! ${kataSelesai}`), 1500);
    return () => clearTimeout(t);
  }, [langkah, kataSelesai]);

  const keluar = () => {
    const pesan = demo
      ? "Keluar sekarang? Di mode demo, sesi yang belum selesai tidak disimpan."
      : "Keluar sekarang? Sesi tersimpan sebagai Belum selesai dan bisa dilanjutkan sampai 23.59 hari ini.";
    if (confirm(pesan)) {
      if (sesiId) laporLive(sesiId, { tahap: "keluar", program: program.id }, demo);
      router.push("/");
    }
  };

  if (!boleh || !siap) return <Memuat />;

  if (galatGerak) {
    return (
      <Shell nav={false}>
        <div className="flex flex-1 flex-col justify-center">
          <h1 className="angka text-5xl font-extrabold">Durasi belum bisa dikunci</h1>
          <p className="mt-4 text-bata">{galatGerak}</p>
          <Tombol className="mt-8" onClick={selesaiGerak}>
            Coba lagi
          </Tombol>
        </div>
      </Shell>
    );
  }

  if (langkah === "gerak" && sesiId) {
    return (
      <div className="mx-auto max-w-[460px] px-5 pt-5">
        <Player
          program={program}
          sesiId={sesiId}
          demo={demo}
          awalRingan={ringan}
          intensitas={intensitas}
          onSelesai={selesaiGerak}
          onKeluar={keluar}
          onLive={(l) => laporLive(sesiId, l, demo)}
        />
      </div>
    );
  }

  const ambilFotoAwal = async (url: string) => {
    // Masih di dalam sentuhan "Pakai foto": saat yang tepat membuka izin suara instruktur.
    buka();
    setFoto((f) => ({ ...f, awal: url }));
    if (demo) {
      mulai.current = Date.now();
      setSesiId(crypto.randomUUID());
      setLangkah("gerak");
      return;
    }
    setSibuk("Menyiapkan sesi…");
    setGalat("");
    try {
      const s = sesiId ? { id: sesiId } : await repo.mulaiSesi(program.id, moodAwal!);
      setSesiId(s.id);
      if (!beratTersimpan) {
        await repo.isiBerat(s.id, berat!, sumberBerat === "kira");
        setBeratTersimpan(true);
      }
      await repo.simpanFoto(s.id, uid, "awal", url);
      repo.beriTahu("mulai", s.id);
      setLangkah("gerak");
    } catch (e) {
      setGalat(pesanError(e));
    }
    setSibuk("");
  };

  const ambilFotoBukti = async (url: string) => {
    const baru = { ...foto, [sisiAktif]: url };
    setFoto(baru);
    const berikut = SISI.find((s) => !baru[s]);
    if (berikut) setSisiAktif(berikut);
    if (!demo) {
      setSibuk("Mengunggah foto…");
      await repo.simpanFoto(sesiId!, uid, sisiAktif, url).catch(() => {});
      setSibuk("");
    }
  };

  const syarat = [
    { label: "Mood sebelum latihan", ok: !!moodAwal },
    { label: "Berat badan", ok: beratOk },
    { label: "Foto awal", ok: !!foto.awal },
    { label: "Semua gerakan sampai timer habis", ok: gerakSelesai },
    { label: "Foto bukti depan, kiri, kanan", ok: !!(foto.depan && foto.kiri && foto.kanan) },
    { label: "Mood sesudah latihan", ok: !!moodAkhir },
  ];
  const kurang = syarat.filter((s) => !s.ok);

  const kirim = async () => {
    if (kurang.length || !moodAwal || !moodAkhir || durasi === null) return;
    if (demo) {
      const sesi: TSesi = {
        id: sesiId ?? crypto.randomUUID(),
        tanggal: new Date(mulai.current).toISOString(),
        program: program.id,
        durasi,
        berat,
        beratKira: sumberBerat === "kira",
        moodAwal,
        moodAkhir,
        catatan: catatan.trim() || undefined,
        foto,
        status: "menunggu",
      };
      const sebelum = sesiTersimpan();
      simpanSesi([...sebelum, sesi]);
      hapusLiveDemo();
      setStreak({ lama: hitungStreak(sebelum, HARI_JADWAL).streak, baru: hitungStreak([...sebelum, sesi], HARI_JADWAL).streak });
      setRayakan(true);
      setLangkah("terkirim");
      return;
    }
    setSibuk("Mengirim…");
    setGalat("");
    try {
      const sisa = await repo.kirimAntrean();
      if (sisa > 0) throw new Error(`${sisa} foto belum terunggah. Periksa koneksi internet, lalu coba kirim lagi.`);
      await repo.kirimSesi(sesiId!, moodAkhir, berat, catatan);
      repo.beriTahu("selesai", sesiId!);
      try {
        const semua = await repo.riwayat(uid);
        const jadwal = akun.profil?.jadwal_hari ?? HARI_JADWAL;
        setStreak({
          lama: hitungStreak(semua.filter((x) => x.id !== sesiId), jadwal).streak,
          baru: hitungStreak(semua, jadwal).streak,
        });
      } catch {
        // Streak hanya hiasan di layar kemenangan; kalau gagal dimuat, layar tetap tampil tanpa angka.
      }
      setRayakan(true);
      setLangkah("terkirim");
    } catch (e) {
      setGalat(pesanError(e));
    }
    setSibuk("");
  };

  if (langkah === "terkirim") {
    return (
      <Shell nav={false}>
        {rayakan && (
          <Kemenangan
            streakLama={streak?.lama ?? null}
            streakBaru={streak?.baru ?? null}
            judul={`Program ${program.id}: ${program.judul}`}
            durasi={formatDurasi(durasi ?? 0)}
            onLanjut={() => setRayakan(false)}
          />
        )}
        <div className="flex flex-1 flex-col pt-4">
          <MaskotBicara
            arah="kiri"
            ekspresi="semangat"
            ukuran="h-28"
            className="api-muncul"
            kalimat={[pesan.kata, "Istirahat yang cukup, ya. Sampai sesi berikutnya!", "Aku bangga sama kamu."]}
          />
          <h1 className="angka mt-6 text-7xl font-extrabold">Terkirim.</h1>
          <p className="mt-3 max-w-[38ch] text-tinta-2">
            Sesimu sudah masuk ke pemantau. Kalau pemantau minta ulang, sesi ini tidak dihitung di streak.
          </p>
          <div className="mt-5 flex items-center gap-3">
            <WajahMood mood={moodAwal} className="h-11 w-11" label />
            <span className="text-tinta-2">jadi</span>
            <WajahMood mood={moodAkhir} className="h-11 w-11" label />
            <span className="ml-2 text-sm text-tinta-2">
              {formatDurasi(durasi ?? 0)} latihan{berat !== null && `, ${sumberBerat === "kira" ? "≈" : ""}${berat.toFixed(1)} kg`}
            </span>
          </div>
          {(() => {
            const k = kaloriProgram(program, berat ?? undefined);
            return (
              <p className="mt-4 flex items-baseline gap-2 rounded-2xl bg-api-lembut px-4 py-3">
                <span className="angka text-4xl font-extrabold">≈{k.tengah}</span>
                <span className="font-bold">kkal terbakar</span>
                <span className="ml-auto text-sm text-tinta-2">
                  {k.bawah} sampai {k.atas}
                </span>
              </p>
            );
          })()}

          <section aria-labelledby="judul-saran" className="mt-7 rounded-3xl bg-kertas p-5">
            <h2 id="judul-saran" className="font-bold">
              Saran setelah latihan
            </h2>
            <ul className="mt-2 divide-y divide-garis">
              {pesan.saran.map((x) => (
                <li key={x.judul} className="flex gap-3 py-3">
                  <IkonSaran ikon={x.ikon} />
                  <div>
                    <p className="font-bold">{x.judul}</p>
                    <p className="text-sm text-tinta-2">{x.isi}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Pesan dari developer, berganti tiap hari */}
          <figure className="relative mt-4 overflow-hidden rounded-3xl bg-api-lembut p-5">
            <svg viewBox="0 0 24 24" className="absolute top-4 right-4 h-8 w-8 text-api" fill="currentColor" aria-hidden="true">
              <path d="M10 7H6a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h2v1.5A2.5 2.5 0 0 1 5.5 19H5v2h.5A4.5 4.5 0 0 0 10 16.5V9a2 2 0 0 0-2-2zm10 0h-4a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h2v1.5a2.5 2.5 0 0 1-2.5 2.5H15v2h.5a4.5 4.5 0 0 0 4.5-4.5V9a2 2 0 0 0-2-2z" opacity="0.35" />
            </svg>
            <p className="font-bold">Pesan dari developer</p>
            <blockquote className="mt-2 pr-8 text-lg leading-relaxed text-balance">
              {akun.profil?.nama && <span className="block text-tinta-2">Untuk {akun.profil.nama},</span>}
              {pesanDeveloper()}
            </blockquote>
            <figcaption className="mt-3 flex items-center gap-2 text-sm text-tinta-2">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-tinta text-xs font-bold text-kertas" aria-hidden="true">
                E
              </span>
              Developer Elevo
            </figcaption>
          </figure>

          <div className="mt-auto grid gap-3 pt-6">
            <Link href="/" className="rounded-2xl bg-tinta px-5 py-4 text-center text-lg font-bold text-kertas">
              Kembali ke beranda
            </Link>
            {demo && (
              <Link href="/pemantau" className="rounded-2xl bg-kertas px-5 py-4 text-center text-lg font-bold">
                Lihat dari sisi pemantau
              </Link>
            )}
          </div>
        </div>
      </Shell>
    );
  }

  const nomor = URUTAN.indexOf(langkah) + 1;

  return (
    <Shell nav={false}>
      <header>
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={keluar} className="-ml-3 min-h-10 cursor-pointer rounded-full px-3 py-1.5 text-sm font-bold text-tinta-2 transition hover:text-tinta">
            Keluar
          </button>
          <p className="shrink-0 rounded-full bg-kertas px-3 py-1 text-xs font-bold text-tinta-2">
            Langkah <span className="text-tinta">{nomor}</span> / {URUTAN.length}
          </p>
        </div>
        <ol className="mt-2.5 flex gap-1.5" aria-hidden="true">
          {URUTAN.map((l, i) => (
            <li
              key={l}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                i === nomor - 1 ? "bg-api" : i < nomor ? "bg-tinta" : "bg-kertas"
              }`}
            />
          ))}
        </ol>
        <h1 className="angka mt-6 text-5xl font-extrabold text-balance">{JUDUL[langkah]}</h1>
      </header>

      {sibuk && (
        <p className="mt-4 rounded-2xl bg-tinta px-4 py-3 text-kertas" role="status">
          {sibuk}
        </p>
      )}
      {galat && langkah !== "kirim" && (
        <p className="mt-4 rounded-2xl bg-bata/15 px-4 py-3 text-bata" role="alert">
          {galat}
        </p>
      )}
      <main className="mt-6 flex flex-1 flex-col">
        {langkah === "cek" && (
          <CekKesehatan
            onKeluar={keluar}
            onLanjut={(r) => {
              setRingan(r);
              setLangkah("mood-awal");
            }}
          />
        )}
        {langkah === "mood-awal" && (
          <>
            <p className="text-tinta-2">
              Program {program.id}, {program.judul}. {program.menit} menit, {program.ringkas}.
            </p>
            <p className="mt-2 mb-6 inline-flex w-fit flex-wrap items-center gap-2 rounded-2xl bg-kertas px-3.5 py-2 text-xs font-bold">
              <span className="rounded-full bg-api px-2 py-0.5 text-tinta">
                Lv. {intensitas.level} · {intensitas.nama}
              </span>
              <span className="text-tinta-2">
                {ringan && streakSaatIni >= 7
                  ? "Mode ringan aktif — intensitas ditahan di Lv. 1 demi keamanan"
                  : intensitas.ringkas}
              </span>
            </p>
            <MoodPicker value={moodAwal} onChange={setMoodAwal} label="Mood sebelum latihan" />
            <Tombol className="mt-auto" disabled={!moodAwal} onClick={() => setLangkah("berat")}>
              Lanjut ke berat badan
            </Tombol>
          </>
        )}

        {langkah === "foto-awal" && (
          <Kamera posisi="awal" onPakai={ambilFotoAwal} />
        )}

        {langkah === "berat" && (
          <>
            <div className="tetap-terang flex gap-3 rounded-2xl bg-api-lembut p-4 text-tinta">
              <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <rect x="3.5" y="4" width="17" height="16" rx="4" />
                <path d="M8.5 9.5a4.5 4.5 0 0 1 7 0M12 9.5l1.5-2" />
              </svg>
              <p className="text-sm">
                <strong>Timbang dulu sebelum latihan.</strong> Kalau tidak ada timbangan, isi perkiraan beratmu hari ini.
                Berat wajib diisi supaya sesi bisa dikirim.
              </p>
            </div>

            <fieldset className="mt-6">
              <legend className="font-bold">Angka ini dari</legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(
                  [
                    ["timbang", "Timbangan"],
                    ["kira", "Perkiraan"],
                  ] as const
                ).map(([v, teks]) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={sumberBerat === v}
                    onClick={() => setSumberBerat(v)}
                    className={`rounded-2xl px-3 py-3 font-bold transition ${
                      sumberBerat === v ? "bg-tinta text-kertas" : "bg-kertas text-tinta"
                    }`}
                  >
                    {teks}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="mt-6 flex items-center justify-between gap-3">
              <Stepper label="Kurangi 0,1 kg" onClick={() => setBerat((b) => Math.round(((b ?? 60) - 0.1) * 10) / 10)}>
                −
              </Stepper>
              <label className="flex items-baseline gap-2">
                <span className="sr-only">Berat dalam kilogram</span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="20"
                  max="250"
                  placeholder="0.0"
                  value={berat ?? ""}
                  onChange={(e) => setBerat(e.target.value === "" ? null : Number(e.target.value))}
                  className="angka w-[4.2ch] bg-transparent text-center text-8xl font-extrabold outline-none placeholder:text-tinta-2/40 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                />
                <span className="text-2xl font-bold text-tinta-2">kg</span>
              </label>
              <Stepper label="Tambah 0,1 kg" onClick={() => setBerat((b) => Math.round(((b ?? 60) + 0.1) * 10) / 10)}>
                +
              </Stepper>
            </div>
            <p className="mt-3 h-5 text-center text-sm text-bata" role="alert">
              {berat !== null && (berat < 20 || berat > 250) ? "Isi berat antara 20 dan 250 kg." : ""}
            </p>

            {galat && <p className="mt-2 text-bata" role="alert">{galat}</p>}
            <Tombol
              className="mt-auto"
              disabled={!beratOk || !!sibuk}
              onClick={async () => {
                // Sesi lama yang dilanjutkan: simpan berat sekarang, lalu ke langkah yang belum selesai.
                if (sesiId && !demo) {
                  setSibuk("Menyimpan berat…");
                  setGalat("");
                  try {
                    await repo.isiBerat(sesiId, berat!, sumberBerat === "kira");
                    setBeratTersimpan(true);
                    setLangkah(!foto.awal ? "foto-awal" : !gerakSelesai ? "gerak" : "foto-bukti");
                  } catch (e) {
                    setGalat(pesanError(e));
                  }
                  setSibuk("");
                  return;
                }
                setLangkah("foto-awal");
              }}
            >
              {!sumberBerat ? "Pilih timbangan atau perkiraan" : "Lanjut ke foto awal"}
            </Tombol>
          </>
        )}

        {langkah === "foto-bukti" && (
          <>
            <div className="mb-5 grid grid-cols-3 gap-2" role="tablist" aria-label="Posisi foto">
              {SISI.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="tab"
                  aria-selected={sisiAktif === s}
                  onClick={() => setSisiAktif(s)}
                  className={`relative aspect-[3/4] overflow-hidden rounded-2xl text-sm font-bold capitalize ${
                    sisiAktif === s ? "ring-3 ring-api" : ""
                  } ${foto[s] ? "" : "bg-kertas"}`}
                >
                  {foto[s] && (
                    <img src={foto[s]} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  )}
                  <span className={`absolute inset-x-0 bottom-0 py-1.5 ${foto[s] ? "bg-sah text-kertas" : ""}`}>
                    {s}
                  </span>
                </button>
              ))}
            </div>
            {foto.depan && foto.kiri && foto.kanan ? (
              <Tombol className="mt-auto" onClick={() => setLangkah("mood-akhir")}>
                Lanjut ke mood
              </Tombol>
            ) : (
              <Kamera
                key={sisiAktif}
                posisi={sisiAktif}
                onPakai={ambilFotoBukti}
              />
            )}
          </>
        )}

        {langkah === "mood-akhir" && (
          <>
            <MoodPicker value={moodAkhir} onChange={setMoodAkhir} label="Mood sesudah latihan" />
            <label className="mt-4 block">
              <span className="font-bold">Catatan singkat</span>
              <span className="text-tinta-2"> (opsional)</span>
              <textarea
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                maxLength={140}
                rows={3}
                placeholder="Misal: lutut agak pegal di jumping lunge"
                className="mt-2 w-full resize-none rounded-2xl bg-kertas p-4 outline-none focus:ring-3 focus:ring-api"
              />
            </label>
            <Tombol className="mt-auto" disabled={!moodAkhir} onClick={() => setLangkah("kirim")}>
              Cek sebelum kirim
            </Tombol>
          </>
        )}

        {langkah === "kirim" && (
          <>
            <ul className="space-y-2">
              {syarat.map((s) => (
                <li key={s.label} className="flex items-center gap-3 rounded-2xl bg-kertas px-4 py-3">
                  <span
                    className={`grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold ${
                      s.ok ? "bg-sah text-kertas" : "border-2 border-bata text-bata"
                    }`}
                    aria-hidden="true"
                  >
                    {s.ok ? "✓" : "!"}
                  </span>
                  <span className={s.ok ? "" : "font-bold text-bata"}>{s.label}</span>
                  <span className="sr-only">{s.ok ? "terpenuhi" : "belum"}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-6 grid grid-cols-3 gap-2 text-center">
              <Ringkas label="Durasi" nilai={formatDurasi(durasi ?? 0)} />
              <Ringkas label={sumberBerat === "kira" ? "Berat (kira)" : "Berat"} nilai={berat !== null ? berat.toFixed(1) : "–"} />
              <Ringkas
                label="Mood"
                nilai={
                  <span className="flex justify-center gap-1">
                    <WajahMood mood={moodAwal} className="h-8 w-8" />
                    <WajahMood mood={moodAkhir} className="h-8 w-8" />
                  </span>
                }
              />
            </dl>
            <div className="mt-auto pt-6">
              {kurang.length > 0 && (
                <p className="mb-3 text-bata">Masih kurang: {kurang.map((k) => k.label.toLowerCase()).join(", ")}.</p>
              )}
              {galat && <p className="mb-3 text-bata" role="alert">{galat}</p>}
              <Tombol className="w-full" disabled={kurang.length > 0 || !!sibuk} onClick={kirim}>
                Kirim ke pemantau
              </Tombol>
            </div>
          </>
        )}
      </main>
    </Shell>
  );
}

function Stepper({
  children,
  onClick,
  label,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      disabled={disabled}
      className="grid size-16 shrink-0 place-items-center rounded-full bg-kertas text-4xl font-bold"
    >
      {children}
    </button>
  );
}

function Ringkas({ label, nilai }: { label: string; nilai: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-kertas py-3">
      <dt className="text-sm text-tinta-2">{label}</dt>
      <dd className="angka mt-1 text-3xl font-bold">{nilai}</dd>
    </div>
  );
}

function IkonSaran({ ikon }: { ikon: Saran["ikon"] }) {
  const d: Record<Saran["ikon"], React.ReactNode> = {
    regang: (
      <>
        <circle cx="12" cy="4.5" r="2" />
        <path d="M5 9.5h14M12 9.5v5l-3.5 6M12 14.5l3.5 6" />
      </>
    ),
    air: <path d="M12 3.5s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" />,
    makan: (
      <>
        <path d="M4 11h16a8 8 0 0 1-16 0z" />
        <path d="M9 7.5c0-1.5 1.5-1.5 1.5-3M14 7.5c0-1.5 1.5-1.5 1.5-3" />
      </>
    ),
    tidur: <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" />,
    timbang: (
      <>
        <rect x="3.5" y="4" width="17" height="16" rx="4" />
        <path d="M8.5 9.5a4.5 4.5 0 0 1 7 0M12 9.5l1.5-2" />
      </>
    ),
    santai: <path d="M3 17h18M5 17v-5a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v5M7 9V6.5h10V9" />,
    jalan: (
      <>
        <circle cx="13" cy="4.5" r="2" />
        <path d="m10 21 2.5-6.5 3 3V21M12.5 14.5l1-5.5-4 2-1.5 3.5M13.5 9l2.5 3.5h3" />
      </>
    ),
  };
  return (
    <span className="tetap-terang grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-api-lembut text-tinta" aria-hidden="true">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {d[ikon]}
      </svg>
    </span>
  );
}
