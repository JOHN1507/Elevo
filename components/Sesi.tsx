"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { getProgram } from "@/lib/program";
import { buka } from "@/lib/suara";
import { Maskot, WajahMood } from "@/components/Maskot";
import { formatDurasi, sameDay, sesiTersimpan, simpanSesi, type Foto, type Mood, type Sesi as TSesi } from "@/lib/data";
import * as repo from "@/lib/repo";
import { pesanError } from "@/lib/supabase";
import { useAkun, useWajibMasuk } from "./Akun";
import { Kamera } from "./Kamera";
import { hapusProgres, Player } from "./Player";
import { Memuat, MoodPicker, Shell, Tombol } from "./ui";

type Langkah = "mood-awal" | "foto-awal" | "gerak" | "berat" | "foto-bukti" | "mood-akhir" | "kirim" | "terkirim";
const URUTAN: Langkah[] = ["mood-awal", "foto-awal", "gerak", "berat", "foto-bukti", "mood-akhir", "kirim"];
const JUDUL: Record<Langkah, string> = {
  "mood-awal": "Gimana rasanya sebelum mulai?",
  "foto-awal": "Foto awal",
  gerak: "",
  berat: "Berat hari ini",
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
  const program = getProgram(programAktif);
  const [siap, setSiap] = useState(demo);
  const [langkah, setLangkah] = useState<Langkah>("mood-awal");
  const [sesiId, setSesiId] = useState<string | null>(null);
  const [moodAwal, setMoodAwal] = useState<Mood>();
  const [moodAkhir, setMoodAkhir] = useState<Mood>();
  const [catatan, setCatatan] = useState("");
  const [foto, setFoto] = useState<Foto>({});
  const [berat, setBerat] = useState(67.4);
  const [isiBerat, setIsiBerat] = useState(true);
  const [sisiAktif, setSisiAktif] = useState<(typeof SISI)[number]>("depan");
  const mulai = useRef<number>(0);
  const [durasi, setDurasi] = useState<number | null>(null);
  const [gerakSelesai, setGerakSelesai] = useState(false);
  const [sibuk, setSibuk] = useState("");
  const [galat, setGalat] = useState("");
  const [galatGerak, setGalatGerak] = useState("");

  // Mode Supabase: lanjutkan sesi hari ini yang belum selesai.
  useEffect(() => {
    if (demo || !boleh || siap) return;
    (async () => {
      try {
        const semua = await repo.riwayat(uid);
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
          setLangkah(!s.fotoPath?.awal ? "foto-awal" : !s.selesaiGerak ? "gerak" : "berat");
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
      setLangkah("berat");
      return;
    }
    try {
      // Durasi dihitung server dari jam mulai sampai sekarang.
      setDurasi(await repo.selesaiGerak(sesiId!));
      setGerakSelesai(true);
      hapusProgres(sesiId!);
      setGalatGerak("");
      setLangkah("berat");
    } catch (e) {
      setGalatGerak(pesanError(e));
    }
  }, [demo, sesiId]);

  const keluar = () => {
    const pesan = demo
      ? "Keluar sekarang? Di mode demo, sesi yang belum selesai tidak disimpan."
      : "Keluar sekarang? Sesi tersimpan sebagai Belum selesai dan bisa dilanjutkan sampai 23.59 hari ini.";
    if (confirm(pesan)) router.push("/");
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
        <Player program={program} sesiId={sesiId} demo={demo} onSelesai={selesaiGerak} onKeluar={keluar} />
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
        berat: isiBerat ? berat : null,
        moodAwal,
        moodAkhir,
        catatan: catatan.trim() || undefined,
        foto,
        status: "menunggu",
      };
      simpanSesi([...sesiTersimpan(), sesi]);
      setLangkah("terkirim");
      return;
    }
    setSibuk("Mengirim…");
    setGalat("");
    try {
      const sisa = await repo.kirimAntrean();
      if (sisa > 0) throw new Error(`${sisa} foto belum terunggah. Periksa koneksi internet, lalu coba kirim lagi.`);
      await repo.kirimSesi(sesiId!, moodAkhir, isiBerat ? berat : null, catatan);
      repo.beriTahu("selesai", sesiId!);
      setLangkah("terkirim");
    } catch (e) {
      setGalat(pesanError(e));
    }
    setSibuk("");
  };

  if (langkah === "terkirim") {
    return (
      <Shell nav={false}>
        <div className="flex flex-1 flex-col justify-center">
          <div className="api-muncul self-start">
            <Maskot ekspresi="semangat" className="h-36 w-auto" />
          </div>
          <h1 className="angka mt-6 text-7xl font-extrabold">Terkirim.</h1>
          <p className="mt-4 max-w-[34ch] text-lg text-tinta-2">
            Sesimu sudah masuk ke dashboard pemantau. Kalau pemantau minta ulang, sesi ini tidak dihitung di streak.
          </p>
          <p className="mt-6 text-2xl">
            <span className="flex items-center gap-3">
              <WajahMood mood={moodAwal} className="h-12 w-12" label />
              <span className="text-lg text-tinta-2">jadi</span>
              <WajahMood mood={moodAkhir} className="h-12 w-12" label />
            </span>
          </p>
          <div className="mt-10 grid gap-3">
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
        <div className="flex items-center justify-between">
          <button type="button" onClick={keluar} className="-ml-3 rounded-full px-3 py-2 font-bold text-tinta-2 hover:text-tinta">
            Keluar
          </button>
          <p className="text-tinta-2">
            Langkah {nomor} dari {URUTAN.length}
          </p>
        </div>
        <ol className="mt-2 flex gap-1" aria-hidden="true">
          {URUTAN.map((l, i) => (
            <li key={l} className={`h-1.5 flex-1 rounded-full ${i < nomor ? "bg-tinta" : "bg-kertas"}`} />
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
        {langkah === "mood-awal" && (
          <>
            <p className="mb-6 text-tinta-2">
              Program {program.id}, {program.judul}. {program.menit} menit, {program.ringkas}.
            </p>
            <MoodPicker value={moodAwal} onChange={setMoodAwal} label="Mood sebelum latihan" />
            <Tombol className="mt-auto" disabled={!moodAwal} onClick={() => setLangkah("foto-awal")}>
              Lanjut ke foto awal
            </Tombol>
          </>
        )}

        {langkah === "foto-awal" && (
          <Kamera posisi="awal" onPakai={ambilFotoAwal} />
        )}

        {langkah === "berat" && (
          <>
            <p className="text-tinta-2">
              Durasi terkunci di <strong className="text-tinta">{formatDurasi(durasi ?? 0)}</strong>. Angka berat tidak
              menentukan sesi sah atau tidak.
            </p>
            <div className={`mt-8 flex items-center justify-between gap-3 ${isiBerat ? "" : "opacity-30"}`}>
              <Stepper label="Kurangi 0,1 kg" onClick={() => setBerat((b) => Math.round((b - 0.1) * 10) / 10)} disabled={!isiBerat}>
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
                  value={berat}
                  disabled={!isiBerat}
                  onChange={(e) => setBerat(Number(e.target.value))}
                  className="angka w-[4.2ch] bg-transparent text-center text-8xl font-extrabold outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                />
                <span className="text-2xl font-bold text-tinta-2">kg</span>
              </label>
              <Stepper label="Tambah 0,1 kg" onClick={() => setBerat((b) => Math.round((b + 0.1) * 10) / 10)} disabled={!isiBerat}>
                +
              </Stepper>
            </div>
            <label className="mt-8 flex items-center gap-3 text-tinta-2">
              <input type="checkbox" checked={!isiBerat} onChange={(e) => setIsiBerat(!e.target.checked)} className="size-5 accent-tinta" />
              Tidak menimbang hari ini
            </label>
            <Tombol className="mt-auto" onClick={() => setLangkah("foto-bukti")}>
              Lanjut ke foto bukti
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
              <Ringkas label="Berat" nilai={isiBerat ? berat.toFixed(1) : "–"} />
              <Ringkas label="Mood" nilai={`${moodAwal ?? "?"}${moodAkhir ?? "?"}`} />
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

function Ringkas({ label, nilai }: { label: string; nilai: string }) {
  return (
    <div className="rounded-2xl bg-kertas py-3">
      <dt className="text-sm text-tinta-2">{label}</dt>
      <dd className="angka mt-1 text-3xl font-bold">{nilai}</dd>
    </div>
  );
}
