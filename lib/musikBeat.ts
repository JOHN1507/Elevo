// Musik Nyala Beat, disintesis langsung di HP dengan Web Audio: tanpa file lagu, tanpa hak cipta.
// Waktu game diambil dari jam audio (ctx.currentTime), jadi target selalu pas dengan ketukan.

import { bagianPada, type Lagu } from "./beat";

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
    const per16 = this.lagu.ketuk / 4;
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
    const KETUK = this.lagu.ketuk;
    const { akor: semuaAkor, bass: semuaBass, pola } = this.lagu.musik;
    const dalamKetuk = s % 4;
    const ketuk = Math.floor(s / 4) % 4;
    const birama = Math.floor(s / 16);
    const akor = semuaAkor[birama % semuaAkor.length];
    const dasar = semuaBass[birama % semuaBass.length];
    const s16 = s % 16;

    if (pola === "pop") {
      if (energi >= 1 && dalamKetuk === 0) this.kick(t);
      if (energi >= 1 && dalamKetuk === 2) this.hat(t, 0.12);
      if (energi >= 3 && dalamKetuk % 2 === 1) this.hat(t, 0.05);
      if (energi >= 2 && dalamKetuk === 0 && ketuk % 2 === 1) this.clap(t);
      if (energi >= 1 && dalamKetuk % 2 === 0) this.bass(t, dasar + (dalamKetuk === 2 && ketuk === 3 ? 12 : 0), KETUK / 2.2);
    } else if (pola === "house") {
      // Four-on-the-floor, open hat dan bass di offbeat.
      if (energi >= 1 && dalamKetuk === 0) this.kick(t);
      if (energi >= 1 && dalamKetuk === 2) this.hat(t, 0.14, 0.11);
      if (energi >= 3 && dalamKetuk % 2 === 1) this.hat(t, 0.05);
      if (energi >= 2 && dalamKetuk === 0 && ketuk % 2 === 1) this.clap(t);
      if (energi >= 1 && dalamKetuk === 2) this.bass(t, dasar + 12 * (ketuk === 3 ? 1 : 0), KETUK / 2.5, 700);
      if (energi >= 2 && dalamKetuk === 2 && ketuk % 2 === 0) this.pad(t, akor.map((n) => n + 12), KETUK / 2.5, 0.03);
    } else if (pola === "dance") {
      // Bass oktaf memompa di offbeat, hat 16-an di chorus.
      if (energi >= 1 && dalamKetuk === 0) this.kick(t);
      if (energi >= 1 && dalamKetuk === 2) this.hat(t, 0.13);
      if (energi >= 3 && dalamKetuk !== 2) this.hat(t, 0.04);
      if (energi >= 2 && dalamKetuk === 0 && ketuk % 2 === 1) this.clap(t);
      if (energi >= 1 && dalamKetuk === 2) this.bass(t, dasar + 12, KETUK / 2.5, 900);
      if (energi >= 2 && dalamKetuk === 3 && ketuk === 3) this.bass(t, dasar + 24, KETUK / 5, 1200);
    } else if (pola === "turbo") {
      // Kick keras tiap ketukan, rolling bass mengisi sisa ketukan.
      if (energi >= 1 && dalamKetuk === 0) this.kick(t, true);
      if (energi >= 1 && dalamKetuk !== 0) this.bass(t, dasar + (energi >= 3 && dalamKetuk === 2 ? 12 : 0), KETUK / 5, 800);
      if (energi >= 1 && dalamKetuk === 2) this.hat(t, 0.13);
      if (energi >= 3 && dalamKetuk % 2 === 1) this.hat(t, 0.05);
      if (energi >= 2 && dalamKetuk === 0 && ketuk % 2 === 1) this.clap(t);
    } else {
      // Drum and bass: kick di 1 dan 3-and, snare di 2 dan 4, sub bass panjang.
      if (energi >= 1 && (s16 === 0 || s16 === 10)) this.kick(t);
      if (energi >= 1 && (s16 === 4 || s16 === 12)) this.clap(t, 0.55);
      if (energi >= 3 && s16 === 15) this.clap(t, 0.2);
      if (energi >= 1 && dalamKetuk % 2 === 0) this.hat(t, 0.08);
      if (energi >= 3 && dalamKetuk % 2 === 1) this.hat(t, 0.04);
      if (energi >= 1 && s16 === 0) this.bass(t, dasar, KETUK * 2.4, 380);
      if (energi >= 2 && s16 === 10) this.bass(t, dasar + 7, KETUK * 1.4, 380);
    }

    if (s16 === 0) this.pad(t, akor, KETUK * 4, energi === 0 ? 0.07 : 0.035);
    if (energi >= 3 && s % 2 === 0) this.arp(t, akor[(s / 2) % 3] + 12 + (s % 8 === 6 ? 12 : 0), 0.06, KETUK / 2.5);
    if (energi === 0 && s % 8 === 0) this.arp(t, akor[(s / 8) % 3] + 12, 0.04, KETUK * 1.5);
  }

  private kick(t: number, keras = false) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.frequency.setValueAtTime(keras ? 220 : 150, t);
    o.frequency.exponentialRampToValueAtTime(keras ? 50 : 45, t + (keras ? 0.09 : 0.12));
    g.gain.setValueAtTime(keras ? 1 : 0.9, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (keras ? 0.24 : 0.3));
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

  private hat(t: number, kuat: number, panjang = 0.05) {
    this.bunyiDerau(t, "highpass", 7500, panjang, kuat);
  }

  private clap(t: number, kuat = 0.45) {
    this.bunyiDerau(t, "bandpass", 1600, 0.16, kuat);
  }

  private bass(t: number, nada: number, panjang: number, potong = 520) {
    const o = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    o.type = "sawtooth";
    o.frequency.value = hz(nada);
    f.type = "lowpass";
    f.frequency.value = potong;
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

  private arp(t: number, nada: number, kuat: number, panjang: number) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = this.lagu.musik.arp;
    o.frequency.value = hz(nada);
    // Gelombang gergaji lebih tajam, jadi sedikit dipelankan.
    const puncak = o.type === "sawtooth" ? kuat * 0.7 : o.type === "triangle" ? kuat * 1.4 : kuat;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(puncak, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + panjang);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + panjang + 0.02);
  }
}
