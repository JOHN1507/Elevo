// Akses data mode Supabase. Mode demo memakai lib/data.ts (localStorage).

import imageCompression from "browser-image-compression";
import { del, entries, set } from "idb-keyval";
import type { Foto, Mood, Sesi } from "./data";
import type { ProgramId } from "./program";
import type { Bolos } from "./bolos";
import { pesanError, sb } from "./supabase";

type Posisi = keyof Foto;

type BarisSesi = {
  id: string;
  program: ProgramId;
  mulai_at: string;
  selesai_gerak_at: string | null;
  durasi: number | null;
  berat: number | null;
  berat_kira?: boolean;
  mood_awal: Mood;
  mood_akhir: Mood | null;
  catatan: string | null;
  status: Sesi["status"];
  foto?: { posisi: Posisi; path: string }[];
};

function keSesi(r: BarisSesi): Sesi {
  const fotoPath: Foto = {};
  for (const f of r.foto ?? []) fotoPath[f.posisi] = f.path;
  return {
    id: r.id,
    tanggal: r.mulai_at,
    program: r.program,
    durasi: r.durasi ?? 0,
    berat: r.berat === null ? null : Number(r.berat),
    beratKira: !!r.berat_kira,
    moodAwal: r.mood_awal,
    moodAkhir: (r.mood_akhir ?? r.mood_awal) as Mood,
    catatan: r.catatan ?? undefined,
    foto: {},
    fotoPath,
    status: r.status,
    selesaiGerak: !!r.selesai_gerak_at,
  };
}

async function cek<T>(p: PromiseLike<{ data: T; error: unknown }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(pesanError(error));
  return data;
}

export async function riwayat(temanId: string): Promise<Sesi[]> {
  const data = await cek(
    sb()
      .from("sesi")
      .select("*, foto(posisi, path)")
      .eq("teman_id", temanId)
      .order("mulai_at", { ascending: false })
      .limit(200),
  );
  return (data as BarisSesi[]).map(keSesi);
}

export async function mulaiSesi(program: ProgramId, mood: Mood): Promise<Sesi> {
  const r = await cek(sb().rpc("mulai_sesi", { p_program: program, p_mood: mood }));
  return keSesi({ ...(r as BarisSesi), foto: [] });
}

export async function selesaiGerak(sesiId: string): Promise<number> {
  return cek(sb().rpc("selesai_gerak", { p_sesi: sesiId })) as Promise<number>;
}

/** Berat badan wajib, disimpan sebelum latihan. kira = tanpa timbangan. */
export async function isiBerat(sesiId: string, berat: number, kira: boolean) {
  await cek(sb().rpc("isi_berat", { p_sesi: sesiId, p_berat: berat, p_kira: kira }));
}

export async function kirimSesi(sesiId: string, moodAkhir: Mood, berat: number | null, catatan: string) {
  await cek(sb().rpc("kirim_sesi", { p_sesi: sesiId, p_mood_akhir: moodAkhir, p_berat: berat, p_catatan: catatan }));
}

export async function cekSesi(sesiId: string, status: "disetujui" | "diulang") {
  await cek(sb().rpc("cek_sesi", { p_sesi: sesiId, p_status: status }));
}

// Foto ----------------------------------------------------------------------

type Antre = { sesiId: string; temanId: string; posisi: Posisi; blob: Blob };
const KUNCI = (a: Pick<Antre, "sesiId" | "posisi">) => `foto:${a.sesiId}:${a.posisi}`;

async function dataUrlKeBlob(url: string) {
  const blob = await (await fetch(url)).blob();
  // Target ±200 KB, sisi terpanjang 1080px, WebP.
  return imageCompression(new File([blob], "foto.webp", { type: blob.type }), {
    maxSizeMB: 0.2,
    maxWidthOrHeight: 1080,
    fileType: "image/webp",
    useWebWorker: true,
  });
}

async function unggah(a: Antre) {
  const path = `${a.temanId}/${a.sesiId}/${a.posisi}.webp`;
  const { error } = await sb().storage.from("foto").upload(path, a.blob, { upsert: true, contentType: "image/webp" });
  if (error) throw error;
  await cek(sb().from("foto").upsert({ sesi_id: a.sesiId, teman_id: a.temanId, posisi: a.posisi, path }, { onConflict: "sesi_id,posisi" }));
}

/** Unggah foto. Kalau gagal, disimpan di IndexedDB dan dicoba lagi nanti. */
export async function simpanFoto(sesiId: string, temanId: string, posisi: Posisi, dataUrl: string) {
  const a: Antre = { sesiId, temanId, posisi, blob: await dataUrlKeBlob(dataUrl) };
  try {
    await unggah(a);
    return "terunggah" as const;
  } catch {
    await set(KUNCI(a), a);
    return "antre" as const;
  }
}

let berjalan: Promise<number> | null = null;

/** Coba unggah ulang semua foto di antrean. Mengembalikan jumlah yang masih tertinggal. */
export function kirimAntrean(): Promise<number> {
  berjalan ??= (async () => {
    let sisa = 0;
    for (const [k, a] of (await entries<string, Antre>()) ?? []) {
      try {
        await unggah(a);
        await del(k);
      } catch {
        sisa++;
      }
    }
    return sisa;
  })().finally(() => (berjalan = null));
  return berjalan;
}

/**
 * Batalkan sesi yang belum dikirim, misalnya karena tidak sengaja dimulai.
 * Foto di storage dihapus dulu, lalu barisnya (foto ikut terhapus lewat cascade).
 */
export async function batalkanSesi(sesiId: string) {
  const foto = (await cek(sb().from("foto").select("path").eq("sesi_id", sesiId))) as { path: string }[];
  if (foto.length) {
    const { error } = await sb().storage.from("foto").remove(foto.map((f) => f.path));
    if (error) throw new Error(pesanError(error));
  }
  const { data, error } = await sb().from("sesi").delete().eq("id", sesiId).eq("status", "berjalan").select("id");
  if (error) throw new Error(pesanError(error));
  if (!data?.length) throw new Error("Sesi ini sudah tidak bisa dibatalkan.");
  // Foto sesi ini yang masih menunggu di antrean tidak perlu diunggah lagi.
  for (const [k] of (await entries<string, Antre>()) ?? []) {
    if (k.startsWith(`foto:${sesiId}:`)) await del(k);
  }
}

export async function urlFoto(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {};
  const { data } = await sb().storage.from("foto").createSignedUrls(paths, 300);
  return Object.fromEntries((data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [d.path as string, d.signedUrl as string]));
}

export async function hapusSemuaFoto(temanId: string) {
  const data = (await cek(sb().from("foto").select("id, path").eq("teman_id", temanId))) as { id: string; path: string }[];
  if (!data.length) return 0;
  for (let i = 0; i < data.length; i += 100) {
    const potong = data.slice(i, i + 100);
    await sb().storage.from("foto").remove(potong.map((f) => f.path));
    await cek(sb().from("foto").delete().in("id", potong.map((f) => f.id)));
  }
  return data.length;
}

// Notifikasi ke pasangan, dikirim lewat app/api/notif.
export async function beriTahu(jenis: "mulai" | "selesai" | "dicek", sesiId: string) {
  await panggilNotif({ jenis, sesiId });
}

/** Notifikasi kotak saran: saran baru ke pembuat Elevo, atau status baru ke pengirimnya. */
export async function beriTahuSaran(jenis: "saran" | "status-saran", saranId: string) {
  await panggilNotif({ jenis, saranId });
}

/** Notifikasi ke pemantau saat teman mulai bermain Nyala Beat. */
export async function beriTahuBeat(lagu: string, bpm: number) {
  await panggilNotif({ jenis: "beat", lagu, bpm });
}

async function panggilNotif(isi: Record<string, string | number>) {
  const { data } = await sb().auth.getSession();
  const token = data.session?.access_token;
  if (!token) return;
  fetch("/api/notif", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify(isi),
  }).catch(() => {});
}

// Kotak saran ------------------------------------------------------------

export type JenisSaran = "ide" | "masalah" | "lainnya";
export type Saran = {
  id: string;
  jenis: JenisSaran;
  isi: string;
  status: "baru" | "dibaca" | "dikerjakan" | "selesai";
  dibuat_at: string;
};

export async function saranSaya(): Promise<Saran[]> {
  return (await cek(
    sb().from("saran").select("id, jenis, isi, status, dibuat_at").order("dibuat_at", { ascending: false }).limit(20),
  )) as Saran[];
}

export async function kirimSaran(jenis: JenisSaran, isi: string): Promise<Saran> {
  return (await cek(
    sb().from("saran").insert({ jenis, isi }).select("id, jenis, isi, status, dibuat_at").single(),
  )) as Saran;
}

/** Alasan tidak latihan, dua minggu terakhir. Teman melihat miliknya, pemantau milik temannya. */
export async function daftarBolos(temanId: string): Promise<Bolos[]> {
  const sejak = new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10);
  return (await cek(
    sb()
      .from("bolos")
      .select("tanggal, alasan, catatan")
      .eq("teman_id", temanId)
      .gte("tanggal", sejak)
      .order("tanggal", { ascending: false }),
  )) as Bolos[];
}

export async function isiBolos(temanId: string, b: Bolos) {
  await cek(sb().from("bolos").upsert({ teman_id: temanId, ...b }));
}

// Kotak masuk saran, hanya untuk pembuat Elevo (migrasi 0012).

export type SaranMasuk = Saran & { nama: string | null; peran: "teman" | "pemantau" | null };

export async function sayaPengembang(): Promise<boolean> {
  const { data, error } = await sb().rpc("saya_pengembang");
  return !error && data === true;
}

export async function kotakMasukSaran(): Promise<SaranMasuk[]> {
  return (await cek(sb().rpc("kotak_masuk_saran"))) as SaranMasuk[];
}

export async function ubahStatusSaran(id: string, status: Saran["status"]) {
  await cek(sb().rpc("ubah_status_saran", { p_id: id, p_status: status }));
}
