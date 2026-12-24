// Musik Nyala Beat, disintesis langsung di HP dengan Web Audio: tanpa file lagu, tanpa hak cipta.
// Waktu game diambil dari jam audio (ctx.currentTime), jadi target selalu pas dengan ketukan.

import { KETUK, bagianPada, type Lagu } from "./beat";

// Am - F - C - G, satu akor per birama.
const AKOR = [
  [57, 60, 64],
  [53, 57, 60],
  [48, 52, 55],
  [55, 59, 62],
];
const BASS = [45, 41, 48, 43];
const hz = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

export class MusikBeat {
  ctx: AudioContext;
  private master: GainNode;
  private derau: AudioBuffer;
  private t0 = 0;
  private langkah = 0; // langkah 1/16 berikutnya yang dijadwalkan
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(private lagu: Lagu) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    const komp = this.ctx.createDynamicsCompressor();
    komp.connect(this.ctx.destination);
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(komp);
    this.derau = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.5, this.ctx.sampleRate);
    const d = this.derau.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  /** Waktu lagu dalam detik (negatif sebelum lagu mulai). Berhenti saat audio dijeda. */
  get waktu() {
    return this.ctx.currentTime - this.t0;
  }

  async mulai(jedaAwal = 0.3) {
    await this.ctx.resume();
    this.t0 = this.ctx.currentTime + jedaAwal;
    this.langkah = 0;
    this.timer = setInterval(() => this.jadwalkan(), 25);
    this.jadwalkan();
  }

  jeda() {
    return this.ctx.suspend();
  }

  lanjut() {
    return this.ctx.resume();
  }

  berhenti() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.ctx.close().catch(() => {});
  }

  /** Bunyi saat target kena: lebih tinggi untuk Perfect. */
  kena(perfect: boolean) {
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(perfect ? 1320 : 990, t);
    o.frequency.exponentialRampToValueAtTime(perfect ? 1760 : 1180, t + 0.08);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.2);
  }

  private jadwalkan() {
    const per16 = KETUK / 4;
    const batas = this.ctx.currentTime + 0.15;
    while (this.t0 + this.langkah * per16 < batas) {
      const t = this.t0 + this.langkah * per16;
      const detik = this.langkah * per16;
      if (detik >= this.lagu.durasi) {
        if (this.timer) clearInterval(this.timer);
        this.timer = null;
        return;
      }
      this.langkahMusik(this.langkah, t, bagianPada(this.lagu, detik).energi);
      this.langkah++;
    }
  }

  private langkahMusik(s: number, t: number, energi: number) {
    const dalamKetuk = s % 4;
    const ketuk = Math.floor(s / 4) % 4;
    const birama = Math.floor(s / 16);
    const akor = AKOR[birama % 4];
    if (energi >= 1 && dalamKetuk === 0) this.kick(t);
    if (energi >= 1 && dalamKetuk === 2) this.hat(t, 0.12);
    if (energi >= 3 && dalamKetuk % 2 === 1) this.hat(t, 0.05);
    if (energi >= 2 && dalamKetuk === 0 && ketuk % 2 === 1) this.clap(t);
    if (energi >= 1 && dalamKetuk % 2 === 0) this.bass(t, BASS[birama % 4] + (dalamKetuk === 2 && ketuk === 3 ? 12 : 0), KETUK / 2.2);
    if (s % 16 === 0) this.pad(t, akor, KETUK * 4, energi === 0 ? 0.07 : 0.035);
    if (energi >= 3 && s % 2 === 0) this.arp(t, akor[(s / 2) % 3] + 12 + (s % 8 === 6 ? 12 : 0));
    if (energi === 0 && s % 8 === 0) this.arp(t, akor[(s / 8) % 3] + 12, 0.04, KETUK * 1.5);
  }

  private kick(t: number) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.9, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.32);
  }

  private bunyiDerau(t: number, jenis: BiquadFilterType, frek: number, panjang: number, kuat: number) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.derau;
    const f = this.ctx.createBiquadFilter();
    f.type = jenis;
    f.frequency.value = frek;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(kuat, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + panjang);
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + panjang + 0.02);
  }

  private hat(t: number, kuat: number) {
    this.bunyiDerau(t, "highpass", 7500, 0.05, kuat);
  }

  private clap(t: number) {
    this.bunyiDerau(t, "bandpass", 1600, 0.16, 0.45);
  }

  private bass(t: number, nada: number, panjang: number) {
    const o = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    o.type = "sawtooth";
    o.frequency.value = hz(nada);
    f.type = "lowpass";
    f.frequency.value = 520;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + panjang);
    o.connect(f).connect(g).connect(this.master);
    o.start(t);
    o.stop(t + panjang + 0.02);
  }

  private pad(t: number, akor: number[], panjang: number, kuat: number) {
    for (const n of akor) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = "triangle";
      o.frequency.value = hz(n);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(kuat, t + 0.2);
      g.gain.linearRampToValueAtTime(0.0001, t + panjang);
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + panjang + 0.02);
    }
  }

  private arp(t: number, nada: number, kuat = 0.06, panjang = KETUK / 2.5) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = "square";
    o.frequency.value = hz(nada);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(kuat, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + panjang);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + panjang + 0.02);
  }
}
