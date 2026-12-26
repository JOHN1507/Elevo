// Kamera live 1-on-1 untuk pantau latihan via WebRTC.
// Signaling memakai Supabase Realtime Broadcast (tanpa simpan video ke server).
// Mode demo memakai BroadcastChannel lokal agar bisa dicoba di dua tab browser yang sama.

import type { RealtimeChannel } from "@supabase/supabase-js";
import { sb } from "./supabase";

export type ArahKamera = "user" | "environment";

export type StatusPenonton = "mati" | "menghubungkan" | "tersambung" | "gagal";

type Sinyal =
  | { jenis: "siap" }
  | { jenis: "berhenti" }
  | { jenis: "tanya" }
  | { jenis: "minta"; id: string }
  | { jenis: "tutup"; id: string }
  | { jenis: "offer"; id: string; sdp: RTCSessionDescriptionInit }
  | { jenis: "answer"; id: string; sdp: RTCSessionDescriptionInit }
  | { jenis: "ice"; id: string; dari: "teman" | "pemantau"; candidate: RTCIceCandidateInit };

interface Saluran {
  kirim(pesan: Sinyal): void;
  tutup(): void;
}

const STUN_BAWAAN: RTCIceServer[] = [
  { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302", "stun:stun.cloudflare.com:3478"] },
];

function iceServers(): RTCIceServer[] {
  const raw = process.env.NEXT_PUBLIC_ICE_SERVERS;
  if (!raw) return STUN_BAWAAN;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {}
  return STUN_BAWAAN;
}

function bukaSaluran(sesiId: string, demo: boolean, onPesan: (p: Sinyal) => void, onSiap?: () => void): Saluran {
  if (demo) {
    const bc = new BroadcastChannel(`elevo-kamera-live-${sesiId}`);
    bc.onmessage = (e) => {
      if (e.data && typeof e.data === "object" && "jenis" in e.data) onPesan(e.data as Sinyal);
    };
    setTimeout(() => onSiap?.(), 30);
    return {
      kirim: (pesan) => {
        try {
          bc.postMessage(pesan);
        } catch {}
      },
      tutup: () => {
        try {
          bc.close();
        } catch {}
      },
    };
  }

  let siap = false;
  const antrean: Sinyal[] = [];
  const kanal: RealtimeChannel = sb()
    .channel(`kamera-live-${sesiId}`, { config: { broadcast: { self: false } } })
    .on("broadcast", { event: "sinyal" }, ({ payload }) => {
      if (payload && typeof payload === "object" && "jenis" in payload) onPesan(payload as Sinyal);
    })
    .subscribe((status) => {
      if (status === "SUBSCRIBED") {
        siap = true;
        while (antrean.length) {
          const p = antrean.shift()!;
          void kanal.send({ type: "broadcast", event: "sinyal", payload: p });
        }
        onSiap?.();
      }
    });

  return {
    kirim: (pesan) => {
      if (!siap) {
        antrean.push(pesan);
        return;
      }
      void kanal.send({ type: "broadcast", event: "sinyal", payload: pesan });
    },
    tutup: () => {
      void sb().removeChannel(kanal);
    },
  };
}

async function bukaStreamKamera(arah: ArahKamera): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("Browser ini tidak mendukung akses kamera.");
  }
  return navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: { ideal: arah },
      width: { ideal: 640, max: 960 },
      height: { ideal: 480, max: 720 },
      frameRate: { ideal: 15, max: 24 },
    },
    audio: false,
  });
}

/**
 * Sisi yang latihan: menyalakan kamera (opt-in), mengirim video ke pemantau saat diminta.
 * Video tidak pernah direkam atau disimpan ke server.
 */
export class PengirimKamera {
  private stream: MediaStream | null = null;
  private saluran: Saluran | null = null;
  private pc: RTCPeerConnection | null = null;
  private viewerId: string | null = null;
  private iceAntrean: RTCIceCandidateInit[] = [];
  private arah: ArahKamera = "user";
  private ditutup = false;

  constructor(
    private sesiId: string,
    private demo: boolean,
    private onDitonton: (ditonton: boolean) => void,
  ) {}

  async mulai(arah: ArahKamera = "user"): Promise<MediaStream> {
    this.arah = arah;
    const stream = await bukaStreamKamera(arah);
    if (this.ditutup) {
      stream.getTracks().forEach((t) => t.stop());
      throw new Error("Sesi kamera dibatalkan.");
    }
    this.stream = stream;
    this.saluran = bukaSaluran(
      this.sesiId,
      this.demo,
      (p) => void this.terima(p),
      () => this.saluran?.kirim({ jenis: "siap" }),
    );
    return stream;
  }

  async balik(): Promise<{ stream: MediaStream; arah: ArahKamera }> {
    const baruArah: ArahKamera = this.arah === "user" ? "environment" : "user";
    const lama = this.stream;
    // Di banyak HP Android, kamera lama harus dimatikan dulu sebelum membuka kamera satunya.
    lama?.getTracks().forEach((t) => t.stop());
    const baru = await bukaStreamKamera(baruArah);
    if (this.ditutup) {
      baru.getTracks().forEach((t) => t.stop());
      throw new Error("Sesi kamera ditutup.");
    }
    this.arah = baruArah;
    this.stream = baru;
    const trek = baru.getVideoTracks()[0];
    if (this.pc && trek) {
      const sender = this.pc.getSenders().find((s) => s.track?.kind === "video");
      if (sender) await sender.replaceTrack(trek);
    }
    return { stream: baru, arah: baruArah };
  }

  private async terima(p: Sinyal) {
    if (this.ditutup || !this.stream) return;
    if (p.jenis === "tanya") {
      this.saluran?.kirim({ jenis: "siap" });
      return;
    }
    if (p.jenis === "tutup") {
      if (p.id === this.viewerId) this.tutupPc();
      return;
    }
    if (p.jenis === "minta") {
      this.tutupPc();
      this.viewerId = p.id;
      const pc = new RTCPeerConnection({ iceServers: iceServers() });
      this.pc = pc;
      this.iceAntrean = [];
      for (const track of this.stream.getTracks()) pc.addTrack(track, this.stream);

      pc.onicecandidate = (e) => {
        if (e.candidate && this.viewerId === p.id) {
          this.saluran?.kirim({ jenis: "ice", id: p.id, dari: "teman", candidate: e.candidate.toJSON() });
        }
      };
      pc.onconnectionstatechange = () => {
        if (this.pc !== pc) return;
        const st = pc.connectionState;
        if (st === "connected") this.onDitonton(true);
        else if (st === "disconnected" || st === "failed" || st === "closed") this.onDitonton(false);
      };

      const offer = await pc.createOffer();
      if (this.pc !== pc) return;
      await pc.setLocalDescription(offer);
      this.saluran?.kirim({ jenis: "offer", id: p.id, sdp: offer });
      return;
    }
    if (p.jenis === "answer" && p.id === this.viewerId && this.pc) {
      if (this.pc.signalingState === "have-local-offer") {
        await this.pc.setRemoteDescription(new RTCSessionDescription(p.sdp));
        while (this.iceAntrean.length) {
          const c = this.iceAntrean.shift()!;
          await this.pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
        }
      }
      return;
    }
    if (p.jenis === "ice" && p.dari === "pemantau" && p.id === this.viewerId && this.pc) {
      if (this.pc.remoteDescription) {
        await this.pc.addIceCandidate(new RTCIceCandidate(p.candidate)).catch(() => {});
      } else {
        this.iceAntrean.push(p.candidate);
      }
    }
  }

  private tutupPc() {
    if (this.pc) {
      this.pc.onicecandidate = null;
      this.pc.onconnectionstatechange = null;
      this.pc.close();
      this.pc = null;
    }
    this.viewerId = null;
    this.iceAntrean = [];
    this.onDitonton(false);
  }

  tutup() {
    if (this.ditutup) return;
    this.ditutup = true;
    this.saluran?.kirim({ jenis: "berhenti" });
    this.tutupPc();
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.saluran?.tutup();
    this.saluran = null;
  }
}

/**
 * Sisi pemantau: mendengarkan ketersediaan kamera live, lalu menonton lewat WebRTC.
 */
export class PenontonKamera {
  private saluran: Saluran | null = null;
  private pc: RTCPeerConnection | null = null;
  private viewerId: string | null = null;
  private iceAntrean: RTCIceCandidateInit[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private ditutup = false;

  constructor(
    private sesiId: string,
    private demo: boolean,
    private cb: {
      onTersedia: (tersedia: boolean) => void;
      onStatus: (status: StatusPenonton, pesan?: string) => void;
      onStream: (stream: MediaStream | null) => void;
    },
  ) {
    this.saluran = bukaSaluran(
      sesiId,
      demo,
      (p) => void this.terima(p),
      () => this.saluran?.kirim({ jenis: "tanya" }),
    );
  }

  tonton() {
    if (this.ditutup) return;
    this.berhentiTonton(false);
    const id = crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
    this.viewerId = id;
    this.cb.onStatus("menghubungkan");
    this.saluran?.kirim({ jenis: "minta", id });

    // Jika 15 detik tidak tersambung, beri tahu agar bisa coba lagi.
    this.timer = setTimeout(() => {
      if (this.viewerId === id && this.pc?.connectionState !== "connected") {
        this.berhentiTonton(false);
        this.cb.onStatus(
          "gagal",
          "Belum bisa tersambung ke kamera. Pastikan sinyal stabil atau coba tekan Coba lagi.",
        );
      }
    }, 15_000);
  }

  berhentiTonton(kabarMati = true) {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.viewerId) {
      this.saluran?.kirim({ jenis: "tutup", id: this.viewerId });
      this.viewerId = null;
    }
    if (this.pc) {
      this.pc.onicecandidate = null;
      this.pc.ontrack = null;
      this.pc.onconnectionstatechange = null;
      this.pc.close();
      this.pc = null;
    }
    this.iceAntrean = [];
    this.cb.onStream(null);
    if (kabarMati) this.cb.onStatus("mati");
  }

  private async terima(p: Sinyal) {
    if (this.ditutup) return;
    if (p.jenis === "siap") {
      this.cb.onTersedia(true);
      return;
    }
    if (p.jenis === "berhenti") {
      this.cb.onTersedia(false);
      this.berhentiTonton(true);
      return;
    }
    if (p.jenis === "offer" && p.id === this.viewerId) {
      if (this.pc) {
        this.pc.close();
        this.pc = null;
      }
      const pc = new RTCPeerConnection({ iceServers: iceServers() });
      this.pc = pc;
      this.iceAntrean = [];

      pc.ontrack = (e) => {
        const stream = e.streams[0] ?? new MediaStream([e.track]);
        this.cb.onStream(stream);
      };
      pc.onicecandidate = (e) => {
        if (e.candidate && this.viewerId === p.id) {
          this.saluran?.kirim({ jenis: "ice", id: p.id, dari: "pemantau", candidate: e.candidate.toJSON() });
        }
      };
      pc.onconnectionstatechange = () => {
        if (this.pc !== pc) return;
        const st = pc.connectionState;
        if (st === "connected") {
          if (this.timer) {
            clearTimeout(this.timer);
            this.timer = null;
          }
          this.cb.onStatus("tersambung");
        } else if (st === "failed") {
          this.berhentiTonton(false);
          this.cb.onStatus(
            "gagal",
            "Koneksi video terputus atau jaringan memblokir video langsung. Coba lagi atau ganti ke Wi-Fi.",
          );
        } else if (st === "disconnected") {
          this.cb.onStatus("menghubungkan", "Menyambungkan ulang…");
        }
      };

      await pc.setRemoteDescription(new RTCSessionDescription(p.sdp));
      while (this.iceAntrean.length) {
        const c = this.iceAntrean.shift()!;
        await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
      }
      const answer = await pc.createAnswer();
      if (this.pc !== pc) return;
      await pc.setLocalDescription(answer);
      this.saluran?.kirim({ jenis: "answer", id: p.id, sdp: answer });
      return;
    }
    if (p.jenis === "ice" && p.dari === "teman" && p.id === this.viewerId && this.pc) {
      if (this.pc.remoteDescription) {
        await this.pc.addIceCandidate(new RTCIceCandidate(p.candidate)).catch(() => {});
      } else {
        this.iceAntrean.push(p.candidate);
      }
    }
  }

  tutup() {
    if (this.ditutup) return;
    this.ditutup = true;
    this.berhentiTonton(false);
    this.saluran?.tutup();
    this.saluran = null;
  }
}
