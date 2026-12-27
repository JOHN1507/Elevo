// Pantau live Nyala Beat via Supabase Realtime Presence + Broadcast (tanpa migrasi DB).
// Mode demo memakai localStorage agar bisa dicoba langsung di dua tab browser yang sama.

import type { RealtimeChannel } from "@supabase/supabase-js";
import { sb } from "./supabase";

export type LiveBeat = {
  lagu: string;
  genre: string;
  bpm: number;
  warna: string;
  warnaMuda: string;
  mode: "kamera" | "sentuh" | "palsu";
  fase: "kalibrasi" | "main" | "selesai";
  skor: number;
  combo: number;
  bagian: string;
  progres: number; // 0..1
  sisa: number; // detik
  jeda: boolean;
  /** Terisi saat lagu baru saja selesai. */
  hasil?: { akurasi: number; peringkat: string; comboMaks: number };
  at: number;
};

const KUNCI_DEMO = "elevo.beat.live.demo";
export const BATAS_SEPI_BEAT = 30_000;
export const LAMA_TAMPIL_HASIL = 3 * 60_000;

export function bacaBeatLiveDemo(): LiveBeat | null {
  try {
    const raw = localStorage.getItem(KUNCI_DEMO);
    if (!raw) return null;
    const x = JSON.parse(raw) as LiveBeat;
    const batas = x.fase === "selesai" ? LAMA_TAMPIL_HASIL : BATAS_SEPI_BEAT;
    return Date.now() - x.at < batas ? x : null;
  } catch {
    return null;
  }
}

/** Sisi yang main Nyala Beat: mengumumkan status lagu, skor, combo, dan hasil ke pemantau. */
export class PengirimBeatLive {
  private kanal: RealtimeChannel | null = null;
  private siap = false;
  private terakhirKirim = 0;
  private terbaru: LiveBeat | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private ditutup = false;

  constructor(
    private temanId: string,
    private demo: boolean,
  ) {
    if (demo) {
      this.siap = true;
      return;
    }
    this.kanal = sb()
      .channel(`beat-live-${temanId}`, { config: { presence: { key: temanId }, broadcast: { self: false } } })
      .subscribe((status) => {
        if (status === "SUBSCRIBED" && !this.ditutup) {
          this.siap = true;
          if (this.terbaru) this.kirimLangsung(this.terbaru);
        }
      });
  }

  kirim(data: LiveBeat) {
    if (this.ditutup) return;
    this.terbaru = data;
    if (this.demo) {
      try {
        localStorage.setItem(KUNCI_DEMO, JSON.stringify(data));
      } catch {}
      return;
    }
    const jeda = 1000 - (Date.now() - this.terakhirKirim);
    if (jeda <= 0) {
      if (this.timer) {
        clearTimeout(this.timer);
        this.timer = null;
      }
      this.kirimLangsung(data);
    } else if (!this.timer) {
      this.timer = setTimeout(() => {
        this.timer = null;
        if (this.terbaru && !this.ditutup) this.kirimLangsung(this.terbaru);
      }, jeda);
    }
  }

  private kirimLangsung(data: LiveBeat) {
    if (!this.siap || !this.kanal) return;
    this.terakhirKirim = Date.now();
    void this.kanal.track(data).catch(() => {});
    void this.kanal.send({ type: "broadcast", event: "beat", payload: data });
  }

  /** Tutup saluran. Jika `hasilAkhir` diberikan, kabarkan hasil akhir sebelum keluar. */
  tutup(hasilAkhir?: LiveBeat) {
    if (this.ditutup) return;
    this.ditutup = true;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.demo) {
      try {
        if (hasilAkhir) localStorage.setItem(KUNCI_DEMO, JSON.stringify(hasilAkhir));
        else localStorage.removeItem(KUNCI_DEMO);
      } catch {}
      return;
    }
    const k = this.kanal;
    this.kanal = null;
    if (!k) return;
    if (hasilAkhir && this.siap) {
      void k.send({ type: "broadcast", event: "beat", payload: hasilAkhir });
      setTimeout(() => {
        void k.untrack().catch(() => {});
        void sb().removeChannel(k);
      }, 300);
    } else {
      if (this.siap) void k.send({ type: "broadcast", event: "keluar", payload: {} });
      void k.untrack().catch(() => {});
      void sb().removeChannel(k);
    }
  }
}

/** Sisi pemantau: mendengarkan permainan Nyala Beat milik teman secara realtime. */
export function dengarBeatLive(temanId: string, onUpdate: (data: LiveBeat | null) => void) {
  let hasilTerakhir: LiveBeat | null = null;
  const kanal = sb()
    .channel(`beat-live-${temanId}`, { config: { broadcast: { self: false } } })
    .on("presence", { event: "sync" }, () => {
      const state = kanal.presenceState<LiveBeat>();
      const daftar = state[temanId];
      if (daftar && daftar.length > 0) {
        hasilTerakhir = null;
        onUpdate(daftar[daftar.length - 1]);
      } else if (hasilTerakhir && Date.now() - hasilTerakhir.at < LAMA_TAMPIL_HASIL) {
        onUpdate(hasilTerakhir);
      } else {
        onUpdate(null);
      }
    })
    .on("broadcast", { event: "beat" }, ({ payload }) => {
      if (!payload || typeof payload !== "object") return;
      const d = payload as LiveBeat;
      if (d.fase === "selesai") hasilTerakhir = d;
      else hasilTerakhir = null;
      onUpdate(d);
    })
    .on("broadcast", { event: "keluar" }, () => {
      hasilTerakhir = null;
      onUpdate(null);
    })
    .subscribe();

  return () => {
    void sb().removeChannel(kanal);
  };
}
