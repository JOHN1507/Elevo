// Ikut latihan bareng (Co-Workout Live): pemantau ikut bergerak sinkron dengan sesi teman.
// Memakai Supabase Realtime Presence + Broadcast pada kanal `bareng-<sesiId>` (tanpa migrasi DB).
// Mode demo memakai BroadcastChannel + localStorage agar bisa dicoba di dua tab browser.

import type { RealtimeChannel } from "@supabase/supabase-js";
import { sb } from "./supabase";

export type PesertaBareng = { nama: string; at: number };
export type SorakBareng = { nama: string; teks: string; id: number };

const KUNCI_DEMO = (sesiId: string) => `elevo.bareng.demo.${sesiId}`;

/**
 * Sisi pemantau: mengumumkan bahwa pemantau sedang ikut latihan bareng di sesi ini,
 * dan menyediakan fungsi kirimSorak untuk menyemangati teman secara langsung.
 */
export class PengirimBareng {
  private kanal: RealtimeChannel | null = null;
  private bc: BroadcastChannel | null = null;
  private siap = false;
  private ditutup = false;
  private key: string;

  constructor(
    private sesiId: string,
    private nama: string,
    private demo: boolean,
  ) {
    this.key = `pemantau-${Date.now()}`;
    const payload: PesertaBareng = { nama, at: Date.now() };

    if (demo) {
      try {
        localStorage.setItem(KUNCI_DEMO(sesiId), JSON.stringify(payload));
        this.bc = new BroadcastChannel(`elevo-bareng-${sesiId}`);
        this.bc.postMessage({ jenis: "masuk", data: payload });
      } catch {}
      this.siap = true;
      return;
    }

    this.kanal = sb()
      .channel(`bareng-${sesiId}`, { config: { presence: { key: this.key }, broadcast: { self: false } } })
      .subscribe((status) => {
        if (status === "SUBSCRIBED" && !this.ditutup) {
          this.siap = true;
          void this.kanal?.track(payload).catch(() => {});
        }
      });
  }

  kirimSorak(teks: string) {
    if (this.ditutup) return;
    const sorak: SorakBareng = { nama: this.nama, teks, id: Date.now() };
    if (this.demo) {
      try {
        this.bc?.postMessage({ jenis: "sorak", data: sorak });
      } catch {}
      return;
    }
    if (this.siap && this.kanal) {
      void this.kanal.send({ type: "broadcast", event: "sorak", payload: sorak });
    }
  }

  tutup() {
    if (this.ditutup) return;
    this.ditutup = true;
    if (this.demo) {
      try {
        localStorage.removeItem(KUNCI_DEMO(this.sesiId));
        this.bc?.postMessage({ jenis: "keluar" });
        this.bc?.close();
      } catch {}
      this.bc = null;
      return;
    }
    const k = this.kanal;
    this.kanal = null;
    if (!k) return;
    void k.untrack().catch(() => {});
    void sb().removeChannel(k);
  }
}

/**
 * Sisi yang latihan (Player): mendengarkan kapan pemantau ikut latihan bareng
 * dan menerima sorakan semangat secara realtime.
 */
export function dengarBareng(
  sesiId: string,
  demo: boolean,
  onPeserta: (peserta: PesertaBareng | null) => void,
  onSorak: (sorak: SorakBareng) => void,
) {
  if (demo) {
    const baca = () => {
      try {
        const raw = localStorage.getItem(KUNCI_DEMO(sesiId));
        onPeserta(raw ? (JSON.parse(raw) as PesertaBareng) : null);
      } catch {
        onPeserta(null);
      }
    };
    baca();
    const bc = new BroadcastChannel(`elevo-bareng-${sesiId}`);
    bc.onmessage = (e) => {
      const m = e.data as { jenis?: string; data?: unknown } | null;
      if (!m) return;
      if (m.jenis === "masuk" && m.data) onPeserta(m.data as PesertaBareng);
      else if (m.jenis === "keluar") onPeserta(null);
      else if (m.jenis === "sorak" && m.data) onSorak(m.data as SorakBareng);
    };
    window.addEventListener("storage", baca);
    return () => {
      window.removeEventListener("storage", baca);
      try {
        bc.close();
      } catch {}
    };
  }

  const kanal = sb()
    .channel(`bareng-${sesiId}`, { config: { broadcast: { self: false } } })
    .on("presence", { event: "sync" }, () => {
      const state = kanal.presenceState<PesertaBareng>();
      const semua = Object.values(state).flat();
      onPeserta(semua.length ? semua[semua.length - 1] : null);
    })
    .on("broadcast", { event: "sorak" }, ({ payload }) => {
      if (payload && typeof payload === "object" && "teks" in payload) {
        onSorak(payload as SorakBareng);
      }
    })
    .subscribe();

  return () => {
    void sb().removeChannel(kanal);
  };
}
