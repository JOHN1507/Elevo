// Pantau live. HP yang latihan melapor posisinya; pemantau menerimanya lewat Supabase Realtime,
// dengan polling sebagai cadangan. Mode demo memakai localStorage, jadi bisa dicoba di dua tab.

import type { ProgramId } from "./program";
import { sb } from "./supabase";

export type Tahap = "latihan" | "foto-bukti" | "mood-akhir" | "kirim" | "keluar";

export type Live = {
  tahap: Tahap;
  program?: ProgramId;
  /** Gerakan yang sudah selesai, dan jumlah semua gerakan. */
  ke?: number;
  n?: number;
  /** Indeks gerakan sekarang di program, dan namanya (sudah memperhitungkan low impact). */
  idx?: number;
  nama?: string;
  berikut?: string;
  set?: number;
  fase?: "gerak" | "istirahat";
  /** Sisa detik fase sekarang saat dilaporkan, dan panjang fasenya. */
  sisa?: number;
  total?: number;
  jalan?: boolean;
  dilewati?: number;
  /** Kecepatan waktu (mode demo ×10). */
  kali?: number;
  /** Kamera live sedang dibagikan ke pemantau. */
  kamera?: boolean;
};

export type LiveDiterima = { live: Live; at: number };

const KUNCI_DEMO = "elevo.live.demo";
/** Tanpa kabar selama ini: HP mungkin menutup app atau kehilangan sinyal. */
export const BATAS_SEPI = 35_000;
/** Detak dari HP yang latihan, walaupun tidak ada perubahan. */
export const DETAK = 10_000;

let terakhirKirim = 0;
let tertunda: ReturnType<typeof setTimeout> | null = null;

/** Laporkan posisi. Dibatasi paling sering sekali per detik; laporan terakhir selalu terkirim. */
export function laporLive(sesiId: string, live: Live, demo: boolean) {
  const kirim = () => {
    terakhirKirim = Date.now();
    tertunda = null;
    if (demo) {
      const lama = liveDemo();
      const mulai = lama?.sesiId === sesiId ? lama.mulai : Date.now();
      localStorage.setItem(KUNCI_DEMO, JSON.stringify({ sesiId, live, at: Date.now(), mulai }));
      return;
    }
    // Gagal kirim tidak menghentikan latihan; detak berikutnya mencoba lagi.
    void sb()
      .rpc("lapor_live", { p_sesi: sesiId, p_live: live })
      .then(() => {}, () => {});
  };
  if (tertunda) clearTimeout(tertunda);
  const jeda = 1000 - (Date.now() - terakhirKirim);
  if (jeda <= 0) kirim();
  else tertunda = setTimeout(kirim, jeda);
}

export function liveDemo(): (LiveDiterima & { sesiId: string; mulai: number }) | null {
  try {
    const x = JSON.parse(localStorage.getItem(KUNCI_DEMO) ?? "null");
    return x && Date.now() - x.at < 5 * 60_000 ? x : null;
  } catch {
    return null;
  }
}

export function hapusLiveDemo() {
  localStorage.removeItem(KUNCI_DEMO);
}

/** Sisa detik sekarang, dihitung dari laporan terakhir. */
export function sisaSekarang(l: LiveDiterima, kini: number) {
  const s = l.live.sisa ?? 0;
  if (!l.live.jalan || l.live.tahap !== "latihan") return s;
  return Math.max(0, s - ((kini - l.at) / 1000) * (l.live.kali ?? 1));
}

type BarisLive = { id: string; status: string; live: Live | null; live_at: string | null };

/**
 * Dengarkan perubahan sesi milik teman yang dipantau.
 * onLive: posisi live sesi yang berjalan. onUbah: ada sesi baru atau status berubah (muat ulang daftar).
 */
export function dengarSesi(
  temanId: string,
  onLive: (sesiId: string, l: LiveDiterima) => void,
  onUbah: () => void,
) {
  const kanal = sb()
    .channel(`sesi-${temanId}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "sesi", filter: `teman_id=eq.${temanId}` },
      (p) => {
        const baru = p.new as Partial<BarisLive>;
        const lama = p.old as Partial<BarisLive>;
        if (p.eventType !== "UPDATE" || (lama.status && lama.status !== baru.status) || baru.status !== "berjalan") {
          onUbah();
        }
        if (baru.id && baru.live && baru.live_at) {
          onLive(baru.id, { live: baru.live, at: new Date(baru.live_at).getTime() });
        }
      },
    )
    .subscribe();
  return () => {
    void sb().removeChannel(kanal);
  };
}

/** Cadangan kalau Realtime tidak tersambung: ambil posisi live sesi secara langsung. */
export async function ambilLive(sesiId: string): Promise<{ status: string; live: LiveDiterima | null }> {
  const { data, error } = await sb().from("sesi").select("id, status, live, live_at").eq("id", sesiId).single();
  if (error || !data) throw error ?? new Error("Sesi tidak ditemukan.");
  const r = data as BarisLive;
  return { status: r.status, live: r.live && r.live_at ? { live: r.live, at: new Date(r.live_at).getTime() } : null };
}
