// Musik latar mellow/santai untuk sesi latihan, disintesis langsung dengan Web Audio API.
// Tanpa file lagu, tanpa hak cipta, jalan offline, dan volumenya otomatis merunduk saat instruktur bicara.

import { daftarBicara, konteksAudio } from "./suara";

const KUNCI_MUSIK = "elevo.musik";

export type SuasanaMusik = "gerak" | "santai" | "istirahat";

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

// Tempo 90 BPM: santai, hangat, tapi tetap ada denyut ritme ringan supaya semangat.
const BPM = 90;
const PER_16 = 60 / BPM / 4;

// Progresi 8 birama bernuansa lo-fi / chill Rhodes di tangga nada F mayor.
// Tiap birama memiliki akor hangat (maj7 / m9 / sus) dan nada bass dasar.
const PROGRESI: { bass: number; akor: number[]; melodi: number[] }[] = [
  // Birama 1: Fmaj7
  { bass: 41, akor: [53, 57, 60, 64], melodi: [69, 0, 0, 0, 0, 0, 72, 0, 0, 0, 67, 0, 0, 0, 0, 0] },
  // Birama 2: Am7
  { bass: 45, akor: [52, 55, 60, 64], melodi: [0, 0, 64, 0, 0, 0, 0, 0, 67, 0, 0, 0, 69, 0, 0, 0] },
  // Birama 3: Dm9
  { bass: 38, akor: [50, 53, 57, 60, 64], melodi: [72, 0, 0, 0, 0, 0, 69, 0, 0, 0, 65, 0, 0, 0, 0, 0] },
  // Birama 4: Gm7
  { bass: 43, akor: [50, 53, 55, 58], melodi: [0, 0, 0, 0, 67, 0, 0, 0, 65, 0, 0, 0, 62, 0, 0, 0] },
  // Birama 5: Bbmaj7
  { bass: 46, akor: [50, 53, 57, 62], melodi: [65, 0, 0, 0, 0, 0, 69, 0, 0, 0, 72, 0, 0, 0, 0, 0] },
  // Birama 6: Am7
  { bass: 45, akor: [52, 55, 60, 64], melodi: [74, 0, 0, 0, 72, 0, 0, 0, 0, 0, 69, 0, 0, 0, 0, 0] },
  // Birama 7: Gm9
  { bass: 43, akor: [50, 53, 58, 62], melodi: [67, 0, 0, 0, 0, 0, 69, 0, 65, 0, 0, 0, 0, 0, 0, 0] },
  // Birama 8: C9sus4 (mengalir lembut kembali ke Fmaj7)
  { bass: 48, akor: [53, 55, 58, 62], melodi: [0, 0, 67, 0, 0, 0, 65, 0, 0, 0, 64, 0, 0, 0, 0, 0] },
];

// Volume dibuat pelan agar musik murni jadi latar belakang (BGM) di belakang suara instruktur & bip.
const GAIN_SUASANA: Record<SuasanaMusik, number> = {
  gerak: 0.11,
  santai: 0.1,
  istirahat: 0.08,
};

export function musikNyala(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(KUNCI_MUSIK) !== "mati";
}

export function aturMusik(nyala: boolean) {
  localStorage.setItem(KUNCI_MUSIK, nyala ? "nyala" : "mati");
}

export class MusikLatihan {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private duck: GainNode | null = null;
  private warna: BiquadFilterNode | null = null;
  private delayIn: GainNode | null = null;
  private nodes: AudioNode[] = [];
  private derau: AudioBuffer | null = null;

  private aktif = false;
  private jedaStatus = false;
  private suasana: SuasanaMusik = "gerak";
  private timer: ReturnType<typeof setInterval> | null = null;
  private langkah = 0;
  private waktuBerikut = 0;
  private lepasBicara: (() => void) | null = null;

  private siapkan(): boolean {
    if (this.master && this.ctx) return true;
    const ctx = konteksAudio();
    if (!ctx) return false;
    this.ctx = ctx;

    // Filter lowpass hangat (1900 Hz) agar musik duduk halus di latar belakang tanpa menabrak suara instruktur.
    const warna = ctx.createBiquadFilter();
    warna.type = "lowpass";
    warna.frequency.value = 1900;
    warna.Q.value = 0.4;

    const duck = ctx.createGain();
    duck.gain.value = 1;

    const master = ctx.createGain();
    master.gain.value = 0.0001;

    warna.connect(duck);
    duck.connect(master);
    master.connect(ctx.destination);

    // Gema halus (warm lo-fi delay) untuk electric piano dan melodi lonceng lembut.
    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = PER_16 * 3; // dotted 8th
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = "lowpass";
    delayFilter.frequency.value = 1100;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.22;
    const delayWet = ctx.createGain();
    delayWet.gain.value = 0.16;
    const delayIn = ctx.createGain();
    delayIn.gain.value = 1;

    delayIn.connect(delay);
    delay.connect(delayFilter);
    delayFilter.connect(feedback);
    feedback.connect(delay);
    delayFilter.connect(delayWet);
    delayWet.connect(warna);

    // Buffer derau halus untuk shaker/brush.
    const derau = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.4), ctx.sampleRate);
    const ch = derau.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;

    this.warna = warna;
    this.duck = duck;
    this.master = master;
    this.delayIn = delayIn;
    this.nodes = [warna, duck, master, delay, delayFilter, feedback, delayWet, delayIn];
    this.derau = derau;

    this.lepasBicara = daftarBicara((sedangBicara) => {
      if (!this.ctx || !this.duck) return;
      const now = this.ctx.currentTime;
      this.duck.gain.cancelScheduledValues(now);
      this.duck.gain.setTargetAtTime(sedangBicara ? 0.28 : 1, now, sedangBicara ? 0.08 : 0.35);
    });

    return true;
  }

  mulai(suasana: SuasanaMusik = "gerak") {
    this.suasana = suasana;
    if (!this.siapkan() || !this.ctx || !this.master) return;
    void this.ctx.resume();

    this.aktif = true;
    this.jedaStatus = false;

    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(GAIN_SUASANA[this.suasana], now, 0.35);

    if (!this.timer) {
      this.waktuBerikut = now + 0.08;
      this.timer = setInterval(() => this.jadwalkan(), 35);
      this.jadwalkan();
    }
  }

  aturSuasana(suasana: SuasanaMusik) {
    this.suasana = suasana;
    if (!this.aktif || this.jedaStatus || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(GAIN_SUASANA[this.suasana], now, 0.45);
  }

  jeda() {
    if (!this.aktif || this.jedaStatus) return;
    this.jedaStatus = true;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(0.0001, now, 0.14);
    }
  }

  lanjut() {
    if (!this.aktif || !this.jedaStatus) return;
    this.mulai(this.suasana);
  }

  berhenti() {
    this.aktif = false;
    this.jedaStatus = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.lepasBicara?.();
    this.lepasBicara = null;

    const master = this.master;
    const nodes = this.nodes;
    const ctx = this.ctx;
    if (master && ctx) {
      const now = ctx.currentTime;
      try {
        master.gain.cancelScheduledValues(now);
        master.gain.setTargetAtTime(0.0001, now, 0.08);
      } catch {}
      // Putuskan semua node internal setelah fade-out tanpa menutup AudioContext bersama.
      setTimeout(() => {
        for (const n of nodes) {
          try {
            n.disconnect();
          } catch {}
        }
      }, 350);
    }

    this.master = null;
    this.duck = null;
    this.warna = null;
    this.delayIn = null;
    this.nodes = [];
    this.derau = null;
    this.ctx = null;
  }

  private jadwalkan() {
    if (!this.aktif || this.jedaStatus || !this.ctx) return;
    if (this.ctx.state !== "running") return;

    const now = this.ctx.currentTime;
    // Kalau tab sempat tertidur, lompat ke waktu sekarang supaya nada tidak menumpuk.
    if (this.waktuBerikut < now - 0.25) {
      this.waktuBerikut = now + 0.06;
    }

    const batas = now + 0.18;
    while (this.waktuBerikut < batas) {
      // Sedikit swing pada langkah ke-16 ganjil biar terasa santai dan organik.
      const swing = this.langkah % 2 === 1 ? PER_16 * 0.12 : 0;
      this.mainkanLangkah(this.langkah, this.waktuBerikut + swing);
      this.langkah++;
      this.waktuBerikut += PER_16;
    }
  }

  private mainkanLangkah(s: number, t: number) {
    const s16 = s % 16;
    const birama = Math.floor(s / 16) % PROGRESI.length;
    const bar = PROGRESI[birama];
    const mode = this.suasana;

    // 1. Akor electric piano lembut sebagai alas BGM utama (masuk halus di awal birama).
    if (s16 === 0) {
      this.rhodesAkor(t, bar.akor, PER_16 * 14, 0.075);
    } else if (s16 === 10 && mode !== "istirahat") {
      this.rhodesAkor(t, bar.akor.slice(1), PER_16 * 5.5, 0.035);
    }

    // 2. Bass hangat bulat yang mengalir pelan di latar.
    if (s16 === 0) {
      this.bassHangat(t, bar.bass, PER_16 * 10, 0.16);
    } else if (s16 === 10 && mode === "gerak") {
      this.bassHangat(t, bar.bass + 7, PER_16 * 5, 0.1);
    }

    // 3. Sentuhan nada melodi sangat halus & jarang biar tetap terasa santai tanpa mengalihkan fokus.
    const nada = bar.melodi[s16];
    const siklus = Math.floor(s / (16 * PROGRESI.length));
    if (nada > 0 && s16 !== 12 && mode !== "istirahat") {
      const sedikitVariasi = siklus % 2 === 1 && s16 === 10 ? nada + 2 : nada;
      this.loncengLembut(t, sedikitVariasi, PER_16 * 4.5, 0.042);
    }

    // 4. Denyut ritme super samar sekadar menjaga tempo, tidak menghentak.
    if (mode === "gerak") {
      if (s16 === 0 || s16 === 10) this.kickLembut(t, s16 === 0 ? 0.18 : 0.11);
      if (s16 === 4 || s16 === 12) this.rimKayu(t, 0.05);
      if (s16 % 4 === 2) this.shakerHalus(t, 0.024);
    } else if (mode === "santai") {
      if (s16 === 0) this.kickLembut(t, 0.11);
      if (s16 % 4 === 2) this.shakerHalus(t, 0.018);
    }
  }

  /** Electric piano hangat (Rhodes-like): strum pelan antar nada + kirim sedikit ke delay. */
  private rhodesAkor(t: number, akor: number[], durasi: number, kuat: number) {
    if (!this.ctx || !this.warna) return;
    akor.forEach((midi, i) => {
      const start = t + i * 0.018;
      const o1 = this.ctx!.createOscillator();
      const o2 = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      const g2 = this.ctx!.createGain();

      o1.type = "sine";
      o1.frequency.value = hz(midi);
      o2.type = "triangle";
      o2.frequency.value = hz(midi + 12);

      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(kuat, start + 0.055);
      g.gain.exponentialRampToValueAtTime(kuat * 0.45, start + durasi * 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, start + durasi);

      g2.gain.setValueAtTime(0.0001, start);
      g2.gain.exponentialRampToValueAtTime(kuat * 0.08, start + 0.02);
      g2.gain.exponentialRampToValueAtTime(0.0001, start + Math.min(0.24, durasi * 0.25));

      o1.connect(g);
      o2.connect(g2);
      g2.connect(g);
      g.connect(this.warna!);
      if (this.delayIn) g.connect(this.delayIn);

      o1.start(start);
      o2.start(start);
      o1.stop(start + durasi + 0.04);
      o2.stop(start + Math.min(0.32, durasi * 0.35));
    });
  }

  /** Bass sine lembut dengan lowpass supaya terasa bulat dan nyaman di speaker HP. */
  private bassHangat(t: number, midi: number, durasi: number, kuat: number) {
    if (!this.ctx || !this.warna) return;
    const o = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    o.type = "triangle";
    o.frequency.value = hz(midi);
    f.type = "lowpass";
    f.frequency.value = 260;

    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(kuat, t + 0.035);
    g.gain.exponentialRampToValueAtTime(0.0001, t + durasi);

    o.connect(f).connect(g).connect(this.warna);
    o.start(t);
    o.stop(t + durasi + 0.04);
  }

  /** Nada melodi sine-marimba lembut dengan gema halus. */
  private loncengLembut(t: number, midi: number, durasi: number, kuat: number) {
    if (!this.ctx || !this.warna) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    o.type = "sine";
    o.frequency.value = hz(midi);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(kuat, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + durasi);

    o.connect(g);
    g.connect(this.warna);
    if (this.delayIn) g.connect(this.delayIn);

    o.start(t);
    o.stop(t + durasi + 0.04);
  }

  /** Kick empuk berfrekuensi rendah (tidak menghentak keras). */
  private kickLembut(t: number, kuat: number) {
    if (!this.ctx || !this.warna) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    o.type = "sine";
    o.frequency.setValueAtTime(108, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.11);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(kuat, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);

    o.connect(g).connect(this.warna);
    o.start(t);
    o.stop(t + 0.25);
  }

  /** Rim kayu pelan sebagai pengganti snare supaya tetap mellow. */
  private rimKayu(t: number, kuat: number) {
    if (!this.ctx || !this.warna) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    o.type = "triangle";
    o.frequency.setValueAtTime(520, t);
    o.frequency.exponentialRampToValueAtTime(270, t + 0.035);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(kuat, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);

    o.connect(g).connect(this.warna);
    o.start(t);
    o.stop(t + 0.07);
  }

  /** Shaker / brush super halus untuk rasa mengalir. */
  private shakerHalus(t: number, kuat: number) {
    if (!this.ctx || !this.warna || !this.derau) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.derau;
    const f = this.ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 4600;
    f.Q.value = 1.4;
    const g = this.ctx.createGain();

    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(kuat, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);

    src.connect(f).connect(g).connect(this.warna);
    src.start(t);
    src.stop(t + 0.06);
  }
}
