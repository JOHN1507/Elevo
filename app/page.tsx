"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAkun, useWajibMasuk } from "@/components/Akun";
import { Kartu, Memuat, Pil, Shell } from "@/components/ui";
import { LangkahSesi, SebelumSesudah, TabelSesi } from "@/components/Dasbor";
import Landing from "@/components/Landing";
import { AngkaNaik } from "@/components/AngkaNaik";
import { Langit } from "@/components/Langit";
import { ApiStreak } from "@/components/ApiStreak";
import { GIF } from "@/lib/gif";
import { hapusProgres } from "@/components/Player";
import * as repo from "@/lib/repo";
import { pesanError } from "@/lib/supabase";
import {
  HARI_JADWAL,
  JAM_JADWAL,
  MILESTONE,
  NAMA_HARI,
  STATUS_SAH,
  hitungStreak,
  riwayatDemo,
  sameDay,
  semuaSesi,
  sesiTersimpan,
  simpanSesi,
  type Sesi,
  artiMood,
} from "@/lib/data";
import { MaskotBicara, WajahMood } from "@/components/Maskot";
import {
  ID_PROGRAM,
  MAKS_SESI_SEHARI,
  PROGRAMS,
  intensitasBerikutnya,
  intensitasStreak,
  programDenganStreak,
  programKedua,
  programTanggal,
  type ProgramId,
} from "@/lib/program";
import { teksKalori } from "@/lib/kalori";
import { KartuBolos } from "@/components/KartuBolos";

export default function Beranda() {
  const akun = useAkun();
  const boleh = useWajibMasuk("teman", true);
  const [sesi, setSesi] = useState<Sesi[] | null>(() => (akun.demo ? riwayatDemo() : null));
  const [pilih, setPilih] = useState<ProgramId>("A");
  const [galat, setGalat] = useState("");
  const [membatalkan, setMembatalkan] = useState(false);
  const [hariDipilih, setHariDipilih] = useState<Date | null>(null);
  const [lihatGerakan, setLihatGerakan] = useState(false);
  const [sesiKedua, setSesiKedua] = useState(false);
  const uid = akun.profil?.id;
  const sudahMemilih = useRef(false);
  // Program hari ini dari rencana mingguan. Rest day: Program D, supaya kaki tetap istirahat.
  const jadwalAkun = akun.demo ? HARI_JADWAL : (akun.profil?.jadwal_hari ?? HARI_JADWAL);
  // Sudah latihan hari ini: sesi kedua disarankan ganti bagian tubuh.
  const pertamaHariIni = (sesi ?? []).find(
    (s) => !s.demo && sameDay(new Date(s.tanggal), new Date()) && STATUS_SAH.includes(s.status),
  )?.program;
  const disarankan: ProgramId = pertamaHariIni
    ? programKedua(pertamaHariIni, jadwalAkun, new Date())
    : (programTanggal(jadwalAkun, new Date()) ?? "D");
  // Pilih program hari ini, selama pengguna belum memilih sendiri.
  useEffect(() => {
    if (!sudahMemilih.current) setPilih(disarankan);
  }, [disarankan]);

  // Untuk sesi yang tidak sengaja dimulai: hapus sesi beserta foto awalnya.
  const batalkan = async (id: string) => {
    if (!confirm("Batalkan sesi ini? Sesi dan foto awalnya akan dihapus, dan pemantau tidak melihatnya lagi.")) return;
    setMembatalkan(true);
    try {
      if (akun.demo) {
        simpanSesi(sesiTersimpan().filter((s) => s.id !== id));
        setSesi(semuaSesi());
      } else {
        await repo.batalkanSesi(id);
        setSesi((l) => l!.filter((s) => s.id !== id));
      }
      hapusProgres(id);
    } catch (e) {
      alert(pesanError(e));
    }
    setMembatalkan(false);
  };

  useEffect(() => {
    if (akun.demo) return setSesi(semuaSesi());
    if (!boleh || !uid) return;
    repo
      .riwayat(uid)
      .then(async (list) => {
        // Foto depan sesi pertama dan terakhir untuk perbandingan sebelum dan sesudah.
        const berfoto = list.filter((s) => s.fotoPath?.depan);
        const ujung = [...new Set([berfoto[berfoto.length - 1], berfoto[0]])].filter((s): s is Sesi => !!s);
        try {
          const urls = await repo.urlFoto(ujung.map((s) => s.fotoPath!.depan!));
          for (const s of ujung) s.foto.depan = urls[s.fotoPath!.depan!];
        } catch {
          /* Perbandingan foto tidak wajib; halaman tetap jalan tanpanya. */
        }
        setSesi(list);
      })
      .catch((e) => setGalat(pesanError(e)));
  }, [akun.demo, boleh, uid]);

  // Pengunjung yang belum masuk melihat landing page.
  if (!akun.demo && !akun.memuat && !akun.sesi) return <Landing />;

  if (!boleh || !sesi) {
    return galat ? (
      <Shell>
        <p className="mt-20 text-bata">Data tidak bisa dimuat: {galat}</p>
      </Shell>
    ) : (
      <Memuat />
    );
  }

  const jadwal = akun.demo ? HARI_JADWAL : akun.profil!.jadwal_hari;
  const jam = akun.demo ? JAM_JADWAL : akun.profil!.jadwal_jam.slice(0, 5).replace(":", ".");
  const hariIni = new Date();
  const { streak, kartuSisa } = hitungStreak(sesi, jadwal, hariIni);
  const target = MILESTONE.find((m) => m > streak) ?? 100;
  const dariSebelumnya = [0, ...MILESTONE].filter((m) => m <= streak).pop() ?? 0;
  const hariIniSemua = sesi.filter((s) => sameDay(new Date(s.tanggal), hariIni) && !s.demo);
  const sudahHariIni = hariIniSemua.find((s) => STATUS_SAH.includes(s.status));
  const diulangHariIni = !sudahHariIni && hariIniSemua.some((s) => s.status === "diulang");
  const berjalan = hariIniSemua.find((s) => s.status === "berjalan");
  const sahHariIni = hariIniSemua.filter((s) => STATUS_SAH.includes(s.status));
  const bolehTambah = akun.demo || sahHariIni.length < MAKS_SESI_SEHARI;
  const jadwalHariIni = jadwal.includes(hariIni.getDay());
  const selesai = sesi.filter((s) => s.status !== "berjalan" && s.status !== "tidak_sah");
  const intensitas = intensitasStreak(streak);
  const levelBerikut = intensitasBerikutnya(streak);
  // Berat terakhir yang dicatat, untuk perkiraan kalori di kartu program.
  const beratAkhir = [...sesi]
    .filter((s) => s.berat !== null)
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal))[0]?.berat ?? undefined;

  // Minggu berjalan, Senin sampai Minggu.
  const senin = new Date(hariIni);
  senin.setDate(senin.getDate() - ((senin.getDay() + 6) % 7));
  const minggu = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(senin);
    d.setDate(d.getDate() + i);
    return d;
  });

  return (
    <Shell>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-tinta-2">
            {hariIni.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <h1 className="angka mt-1 text-5xl font-extrabold">{akun.profil ? `Hi, ${akun.profil.nama}` : "My workout"}</h1>
        </div>
        <MaskotBicara
          className="order-last w-full sm:order-none sm:ml-auto sm:w-auto sm:max-w-sm"
          ukuran="h-20"
          ekspresi={
            berjalan ? "semangat" : sudahHariIni ? "bangga" : diulangHariIni ? "sedih" : jadwalHariIni ? "semangat" : "tidur"
          }
          kalimat={
            berjalan
              ? ["Sesimu belum selesai. Lanjutkan, yuk!", "Kirim sebelum pukul 23.59."]
              : sudahHariIni
                ? ["Hari ini beres. Aku bangga!", `Streak ${streak} hari. Target berikutnya ${target}.`]
                : diulangHariIni
                  ? ["Pemantau minta ulang. Coba sekali lagi, ya.", "Cek catatan pemantau di riwayat."]
                  : jadwalHariIni
                    ? [`Jadwal jam ${jam}. Ayo jaga streak ${streak} hari!`, "Pilih program di bawah, lalu mulai.", "Pemanasan dulu biar tidak cedera."]
                    : ["Rest day. Streak tetap aman.", "Mau latihan? Boleh, kok."]
          }
        />
        <Link
          href="/riwayat"
          className="hidden rounded-full bg-tinta px-5 py-2.5 font-bold text-kertas transition-transform active:scale-95 sm:inline-block"
        >
          Full history
        </Link>
      </header>

      <div className="mt-6 grid gap-4 lg:grid-cols-12 lg:items-start">
          {/* Streak */}
          <section
            aria-labelledby="judul-streak"
            className="matras-garis langit-kartu relative isolate overflow-hidden rounded-3xl px-5 pt-6 pb-5 text-kertas lg:col-span-5 lg:col-start-1 lg:row-start-1"
          >
            <Langit cakrawala={8.2} bukit={4.4} hp={{ cakrawala: 6.2, bukit: 4 }} />
            <ApiStreak streak={streak} className="absolute top-3 right-3 h-32 w-auto sm:h-40" />
            <p className="angka relative text-[8.5rem] font-extrabold" aria-hidden="true">
              <AngkaNaik nilai={streak} />
            </p>
            <h2 id="judul-streak" className="relative mt-2 text-lg font-bold">
              <span className="sr-only">{streak} </span>day streak
            </h2>

            <div className="mt-5">
              <div className="h-2.5 overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-api transition-[width] duration-700"
                  style={{ width: `${Math.min(100, ((streak - dariSebelumnya) / (target - dariSebelumnya)) * 100)}%` }}
                />
              </div>
              <div className="mt-1.5 flex justify-between text-sm text-kertas/60">
                <span>{dariSebelumnya}</span>
                <span>
                  {target - streak} more to {target}
                </span>
              </div>
            </div>

            <ol className="mt-5 grid grid-cols-7 gap-1.5 border-t border-white/10 pt-4" aria-label="Minggu ini">
              {minggu.map((d) => {
                const terjadwal = jadwal.includes(d.getDay());
                const ada = sesi.some((s) => sameDay(new Date(s.tanggal), d) && STATUS_SAH.includes(s.status));
                const ini = sameDay(d, hariIni);
                const lewat = d < hariIni && !ini;
                const keadaan = !terjadwal ? "rest" : ada ? "sah" : ini ? "hari ini" : lewat ? "bolong" : "nanti";
                const dipilih = hariDipilih !== null && sameDay(hariDipilih, d);
                return (
                  <li key={d.toISOString()} className="text-center">
                    <span className={`text-xs ${ini ? "font-bold text-api" : "text-kertas/60"}`}>{NAMA_HARI[d.getDay()]}</span>
                    <button
                      type="button"
                      onClick={() => setHariDipilih(dipilih ? null : d)}
                      aria-expanded={dipilih}
                      aria-controls="detail-hari"
                      aria-label={`${d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}, ${keadaan}`}
                      className={`mt-1 grid aspect-square w-full place-items-center rounded-xl text-sm font-bold transition-transform active:scale-90 ${
                        dipilih ? "-translate-y-1 shadow-[0_4px_0_rgb(255_255_255/0.35)]" : ""
                      } ${
                        keadaan === "sah"
                          ? "bg-api text-tinta"
                          : keadaan === "hari ini"
                            ? "bg-white/10 ring-3 ring-api"
                            : keadaan === "bolong"
                              ? "bg-bata text-kertas"
                              : keadaan === "rest"
                                ? "border-2 border-dashed border-white/20 text-kertas/40"
                                : "bg-white/10 text-kertas/80"
                      }`}
                    >
                      {d.getDate()}
                    </button>
                  </li>
                );
              })}
            </ol>

            <div className="lipat" data-buka={hariDipilih !== null} id="detail-hari" aria-live="polite">
              <div>{hariDipilih && <DetailHari d={hariDipilih} sesi={sesi} jadwal={jadwal} hariIni={hariIni} />}</div>
            </div>

            <p className="mt-4 flex items-center gap-2 border-t border-white/10 pt-4 text-sm text-kertas/70">
              <span className="flex gap-1" aria-hidden="true">
                {[0, 1].map((i) => (
                  <span
                    key={i}
                    className={`inline-block h-5 w-3.5 rounded-[3px] ${i < kartuSisa ? "bg-api" : "border-2 border-white/25"}`}
                  />
                ))}
              </span>
              {kartuSisa} skip {kartuSisa === 1 ? "pass" : "passes"} left this month
            </p>
          </section>

        {/* Latihan hari ini */}
        <section
          aria-labelledby="judul-hari-ini"
          className="rounded-3xl bg-kertas p-5 lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1 lg:p-6"
        >
          <h2 id="judul-hari-ini" className="angka text-4xl font-extrabold">
            {berjalan
              ? "Unfinished session"
              : sudahHariIni
                ? "Done for today"
                : jadwalHariIni
                  ? `Today, ${jam}`
                  : "Rest day"}
          </h2>
          <p className="mt-1 text-tinta-2">
            {berjalan
              ? "Finish before 23.59, or the session won't count."
              : sudahHariIni
              ? sudahHariIni.status === "disetujui"
                ? "Your monitor approved your session."
                : "Your monitor is reviewing your session."
              : diulangHariIni
                ? "Your monitor asked for a redo. You can train again today."
              : jadwalHariIni
                ? "Pick a program and start. The timer runs after your first photo."
                : "Rest days keep your streak. Training is still welcome."}
          </p>

          {!berjalan && (
            <KartuBolos
              sesi={sesi}
              jadwal={jadwal}
              demo={akun.demo}
              temanId={akun.profil?.id}
              sejak={akun.profil?.created_at ? new Date(akun.profil.created_at) : null}
            />
          )}
          {!berjalan && <RencanaMinggu minggu={minggu} jadwal={jadwal} sesi={sesi} hariIni={hariIni} />}

          {!akun.demo && !akun.rekan && (
            <p className="mt-4 border-l-4 border-api pl-4">
              Belum ada pemantau. <Link href="/atur" className="font-bold underline">Bagikan kodemu</Link> supaya sesimu ada yang cek.
            </p>
          )}

          {berjalan ? (
            <Link
              href="/latihan"
              className="mt-5 block rounded-2xl bg-api px-5 py-5 text-center text-xl font-bold text-tinta shadow-[0_5px_0_var(--color-api-gelap)] transition active:translate-y-1 active:shadow-none"
            >
              Resume workout
            </Link>
          ) : null}
          {berjalan && (
            <button
              type="button"
              disabled={membatalkan}
              onClick={() => batalkan(berjalan.id)}
              className="mt-3 w-full rounded-2xl py-3 font-bold text-bata disabled:opacity-50"
            >
              {membatalkan ? "Cancelling…" : "Cancel this session"}
            </button>
          )}
          {!berjalan && sudahHariIni && !sesiKedua && (
            bolehTambah ? (
              <div className="mt-5 rounded-3xl border-2 border-dashed border-garis p-4">
                <p className="font-bold">Want a second session?</p>
                <p className="mt-1 text-sm text-tinta-2">
                  Up to two a day. Program {disarankan}, {PROGRAMS[disarankan].judul}, works a different part of your body, so
                  it&apos;s picked for you. Wait a few hours, eat something first, and skip it if anything hurts.
                </p>
                <button
                  type="button"
                  onClick={() => setSesiKedua(true)}
                  className="mt-3 w-full rounded-2xl bg-tinta py-3 font-bold text-kertas"
                >
                  Add a second session
                </button>
              </div>
            ) : (
              <p className="mt-5 rounded-2xl bg-sah-lembut px-4 py-3 text-sm">
                <strong>Two sessions today.</strong> That&apos;s the daily limit. Rest up, your body builds back while you sleep.
              </p>
            )
          )}
          {berjalan ? null : !sudahHariIni || (sesiKedua && bolehTambah) ? (
          <>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-matras px-4 py-3 text-sm">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-bold">
                <span>Intensitas streak</span>
                <Pil warna={intensitas.level >= 3 ? "api" : intensitas.level === 2 ? "sah" : "abu"}>
                  Lv. {intensitas.level} · {intensitas.nama}
                </Pil>
              </p>
              <p className="mt-0.5 text-xs text-tinta-2">
                {intensitas.ringkas}
                {levelBerikut ? ` · ${levelBerikut.minStreak - streak} hari lagi naik ke Lv. ${levelBerikut.level} (${levelBerikut.nama})` : " · Level tertinggi aktif!"}
              </p>
            </div>
          </div>

          <fieldset className="mt-4 grid min-w-0 gap-3">
            <legend className="sr-only">Pilih program</legend>
            {ID_PROGRAM.map((id) => {
              const p = programDenganStreak(id, streak);
              const aktif = pilih === id;
              return (
                <label
                  key={id}
                  className={`relative flex min-w-0 cursor-pointer gap-4 overflow-hidden rounded-3xl p-4 transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-api ${
                    aktif ? "bg-api-lembut ring-2 ring-tinta" : "border border-garis hover:bg-matras"
                  }`}
                >
                  <input
                    type="radio"
                    name="program"
                    value={id}
                    checked={aktif}
                    onChange={() => {
                      sudahMemilih.current = true;
                      setPilih(id);
                    }}
                    className="sr-only"
                  />
                  <span className="angka w-12 shrink-0 text-6xl sm:w-16 font-extrabold">{p.menit}&prime;</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold sm:text-lg">
                      Program {id}: {p.judul}
                    </span>
                    {id === disarankan && (
                      <span className="mt-1 mb-0.5 inline-block rounded-full bg-sah px-2 py-0.5 text-xs font-bold text-kertas">
                        {sudahHariIni ? "Second session pick" : jadwalHariIni ? "Today's plan" : "Rest-day pick, easy on the legs"}
                      </span>
                    )}
                    <span className={`block text-tinta-2`}>{p.ringkas}</span>
                    <span className="mt-0.5 block text-sm font-bold">≈ {teksKalori(p, beratAkhir)}</span>
                    <span className={`mt-1 block truncate text-sm ${aktif ? "text-api-teks" : "text-tinta-2"}`}>
                      {[...new Set(p.gerakan.filter((g) => !g.bagian).map((g) => g.nama))].slice(0, 4).join(", ")}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={`mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${
                      aktif ? "border-tinta bg-tinta" : "border-anatomi"
                    }`}
                  >
                    {aktif && (
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="var(--color-api)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3.5 8.5l3 3 6-7" />
                      </svg>
                    )}
                  </span>
                </label>
              );
            })}
          </fieldset>
          <p className="mt-1 px-1 text-sm text-tinta-2">
            Calories are estimates for {beratAkhir ? `your last weight, ${beratAkhir.toFixed(1)} kg` : "65 kg"}, and
            can be off by 20 to 30 percent.
          </p>

          <button
            type="button"
            onClick={() => setLihatGerakan((v) => !v)}
            aria-expanded={lihatGerakan}
            aria-controls="daftar-gerakan"
            className="mt-3 flex w-full items-center justify-between rounded-2xl px-4 py-3 font-bold text-tinta-2 hover:bg-matras"
          >
            {lihatGerakan ? "Hide moves" : `See Program ${pilih} moves`}
            <svg
              viewBox="0 0 24 24"
              className={`h-5 w-5 transition-transform duration-300 ${lihatGerakan ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
          <div className="lipat" data-buka={lihatGerakan} id="daftar-gerakan">
            <div>
              <DaftarGerakan programId={pilih} streak={streak} />
            </div>
          </div>

          <Link
            href={`/latihan?program=${pilih}`}
            className="mt-5 block rounded-2xl bg-api px-5 py-5 text-center text-xl font-bold text-tinta shadow-[0_5px_0_var(--color-api-gelap)] transition active:translate-y-1 active:shadow-none"
          >
            Start Program {pilih}
          </Link>
          </>
          ) : null}
        </section>

        {/* Mood */}
        <Kartu judul="Mood before and after" id="judul-mood" aksi={<Pil warna="abu">Last 5</Pil>} className="lg:col-span-5 lg:col-start-1 lg:row-start-2">
          {selesai.length === 0 && <p className="text-tinta-2">Mood tercatat setelah sesi pertamamu terkirim.</p>}
          <ul className="grid grid-cols-5 gap-2">
            {selesai.slice(0, 5).map((s) => (
              <li key={s.id} className="rounded-2xl bg-matras py-3 text-center">
                <WajahMood mood={s.moodAwal} className="mx-auto block h-7 w-7 opacity-70" />
                <svg viewBox="0 0 12 12" className="mx-auto my-0.5 h-3 w-3 text-anatomi" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 1v9M2.5 6.5 6 10l3.5-3.5" />
                </svg>
                <WajahMood mood={s.moodAkhir} className="mx-auto block h-9 w-9" />
                <span className="mt-1 block text-xs text-tinta-2">
                  {new Date(s.tanggal).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                </span>
              </li>
            ))}
          </ul>
        </Kartu>

        {/* Alur sesi hari ini */}
        <Kartu
          judul="Today's session"
          id="judul-alur"
          aksi={
            <Pil warna={hariIniSemua.length ? "api" : "abu"}>
              {sahHariIni.length > 1
                ? `Program ${sahHariIni.map((s) => s.program).join(" + ")}`
                : hariIniSemua.length
                  ? `Program ${hariIniSemua[0].program}`
                  : "Not started"}
            </Pil>
          }
          className="lg:col-span-12"
        >
          <LangkahSesi sesi={berjalan ?? sudahHariIni ?? hariIniSemua[0]} terjadwal={jadwalHariIni} />
        </Kartu>

        {/* Riwayat */}
        <Kartu
          judul="Session history"
          id="judul-riwayat"
          aksi={
            <Link href="/riwayat" className="text-sm font-bold text-tinta-2 hover:text-tinta">
              Lihat semua
            </Link>
          }
          className="lg:col-span-8"
        >
          <TabelSesi list={sesi.filter((s) => s.status !== "berjalan").slice(0, 6)} />
        </Kartu>

        {/* Sebelum dan sesudah */}
        <Kartu judul="Before and after" id="judul-banding" className="lg:col-span-4">
          {(() => {
            const berfoto = sesi.filter((s) => s.foto.depan);
            const ada = berfoto.length > 1;
            return (
              <SebelumSesudah
                awal={ada ? { src: berfoto[berfoto.length - 1].foto.depan, tanggal: berfoto[berfoto.length - 1].tanggal } : undefined}
                akhir={ada ? { src: berfoto[0].foto.depan, tanggal: berfoto[0].tanggal } : undefined}
              />
            );
          })()}
        </Kartu>
      </div>
    </Shell>
  );
}

/** Rencana latihan minggu ini: huruf program tiap hari, hari ini ditandai, yang sudah selesai dicentang. */
function RencanaMinggu({ minggu, jadwal, sesi, hariIni }: { minggu: Date[]; jadwal: number[]; sesi: Sesi[]; hariIni: Date }) {
  const besok = new Date(hariIni);
  besok.setDate(besok.getDate() + 1);
  const pHariIni = programTanggal(jadwal, hariIni);
  const pBesok = programTanggal(jadwal, besok);
  const sebut = (id: ProgramId | null) => (id ? `Program ${id}, ${PROGRAMS[id].judul}` : "rest day");
  return (
    <section aria-label="This week's plan" className="mt-5">
      <ol className="grid grid-cols-7 gap-1.5">
        {minggu.map((d) => {
          const ini = sameDay(d, hariIni);
          // Hari yang sudah selesai menampilkan program yang benar-benar dikerjakan.
          const sah = sesi.filter((s) => sameDay(new Date(s.tanggal), d) && STATUS_SAH.includes(s.status));
          const selesai = sah.length > 0;
          const id = sah.length ? sah.map((s) => s.program).reverse().join("") : programTanggal(jadwal, d);
          return (
            <li key={d.toISOString()} className="text-center">
              <span className={`block text-[11px] ${ini ? "font-bold text-api-teks" : "text-tinta-2"}`}>{NAMA_HARI[d.getDay()]}</span>
              <span
                className={`angka mt-1 grid aspect-square place-items-center rounded-xl font-extrabold ${
                  (id?.length ?? 0) > 1 ? "text-base" : "text-2xl"
                } ${
                  !id
                    ? "border-2 border-dashed border-garis text-anatomi"
                    : selesai
                      ? "bg-sah text-kertas"
                      : ini
                        ? "bg-api text-tinta ring-2 ring-tinta"
                        : id === "D"
                          ? "bg-matras text-tinta"
                          : "bg-api-lembut text-tinta"
                }`}
              >
                {id ?? "–"}
              </span>
              <span className="sr-only">
                {id ? `Program ${id.split("").join(" dan ")}` : "rest day"}
                {selesai ? ", selesai" : ""}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-sm text-tinta-2">
        Today: <strong className="text-tinta">{sebut(pHariIni)}</strong>. Tomorrow: {sebut(pBesok)}. Leg days and arm days
        take turns, and the leg programs rotate every week.
      </p>
    </section>
  );
}

/** Daftar gerakan unik satu program, dengan GIF kecil dan durasinya. */
function DaftarGerakan({ programId, streak }: { programId: ProgramId; streak: number }) {
  const p = programDenganStreak(programId, streak);
  const unik = new Map<string, { durasi: number; kali: number; bagian?: string }>();
  for (const g of p.gerakan) {
    const ada = unik.get(g.nama);
    unik.set(g.nama, {
      durasi: g.durasi,
      kali: (ada?.kali ?? 0) + 1,
      bagian: g.bagian === "pemanasan" ? "warm-up" : g.bagian === "pendinginan" ? "cool-down" : ada?.bagian,
    });
  }
  return (
    <ol className="mt-1 divide-y divide-tinta/10 pb-1">
      {[...unik].map(([nama, info], i) => {
        const gif = GIF[nama];
        return (
          <li key={nama} className="flex items-center gap-3 py-2">
            <span className="tetap-terang grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-kertas">
              {gif ? (
                <img src={gif.url} alt="" loading="lazy" className="h-full w-full object-contain mix-blend-multiply" />
              ) : (
                <span className="angka text-2xl font-extrabold text-anatomi">{i + 1}</span>
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-bold">{nama}</span>
              <span className="block text-sm text-tinta-2">
                {info.durasi} detik{info.kali > 1 ? `, ${info.kali} kali` : ""}
                {info.bagian && `, ${info.bagian}`}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const STATUS_HARI: Record<Sesi["status"], string> = {
  menunggu: "Waiting for review",
  disetujui: "Approved",
  diulang: "Redo requested",
  berjalan: "Unfinished",
  tidak_sah: "Didn't count, not sent by 23.59",
};

/** Detail satu hari di kalender minggu, muncul saat kotak harinya diketuk. */
function DetailHari({ d, sesi, jadwal, hariIni }: { d: Date; sesi: Sesi[]; jadwal: number[]; hariIni: Date }) {
  const hari = sesi.filter((s) => sameDay(new Date(s.tanggal), d));
  const terjadwal = jadwal.includes(d.getDay());
  const ini = sameDay(d, hariIni);
  const nanti = d > hariIni && !ini;
  return (
    <div className="mt-4 rounded-2xl bg-white/[0.07] p-4">
      <p className="font-bold">{d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
      {hari.length ? (
        <ul className="mt-2 space-y-2">
          {hari.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3">
              <span className="text-sm text-kertas/75">
                Program {s.program}
                {s.status !== "berjalan" && s.status !== "tidak_sah" && `, ${Math.round(s.durasi / 60)} min`}
                {s.berat !== null && `, ${s.beratKira ? "≈" : ""}${s.berat.toFixed(1)} kg`}
                <span className="block">{STATUS_HARI[s.status]}</span>
              </span>
              <span className="flex shrink-0 gap-0.5" aria-label={`Mood ${artiMood(s.moodAwal)} jadi ${artiMood(s.moodAkhir)}`}>
                <WajahMood mood={s.moodAwal} className="h-7 w-7" />
                {s.status !== "berjalan" && s.status !== "tidak_sah" && <WajahMood mood={s.moodAkhir} className="h-7 w-7" />}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-kertas/75">
          {!terjadwal
            ? "Rest day. Skipping it keeps your streak."
            : ini
              ? "Scheduled today, no session yet."
              : nanti
                ? "Scheduled."
                : "No session. This day used a skip pass or broke the streak."}
        </p>
      )}
    </div>
  );
}
