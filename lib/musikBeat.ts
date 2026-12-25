// Musik Nyala Beat, disintesis langsung di HP dengan Web Audio: tanpa file lagu, tanpa hak cipta.
// Tiap lagu memakai instrumen, pola drum, bass, akor, dan melodi berbeda.
// Waktu game diambil dari jam audio (ctx.currentTime), jadi target selalu pas dengan ketukan.

import { bagianPada, type Lagu } from "./beat";

const hz = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

export class MusikBeat {
  ctx: AudioContext;
  private master: GainNode;
  private derau: AudioBuffer;
  private t0 = 0;
  private langkah = 0; // langkah 1/16 berikutnya yang dijadwalkan
  private batasDurasi = 0;
  private energiPaksa: number | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private onSelesaiCuplikan: (() => void) | null = null;

  constructor(private lagu: Lagu) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    const komp = this.ctx.createDynamicsCompressor();
    komp.threshold.value = -14;
    komp.ratio.value = 4;
    komp.connect(this.ctx.destination);
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.58;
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
    this.batasDurasi = this.lagu.durasi;
    this.energiPaksa = null;
    this.onSelesaiCuplikan = null;
    this.timer = setInterval(() => this.jadwalkan(), 25);
    this.jadwalkan();
  }

  /** Putar cuplikan bagian chorus (energi tinggi) selama beberapa detik di pemilih lagu. */
  async mulaiCuplikan(durasiDetik = 8, onSelesai?: () => void) {
    await this.ctx.resume();
    this.t0 = this.ctx.currentTime + 0.05;
    this.langkah = 0;
    this.batasDurasi = durasiDetik;
    this.energiPaksa = 3;
    this.onSelesaiCuplikan = onSelesai ?? null;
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
    this.onSelesaiCuplikan = null;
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
      if (detik >= this.batasDurasi) {
        if (this.timer) clearInterval(this.timer);
        this.timer = null;
        const cb = this.onSelesaiCuplikan;
        this.onSelesaiCuplikan = null;
        if (cb) setTimeout(cb, 220);
        return;
      }
      const energi = this.energiPaksa ?? bagianPada(this.lagu, detik).energi;
      this.langkahMusik(this.langkah, t, energi);
      this.langkah++;
    }
  }

  private langkahMusik(s: number, t: number, energi: number) {
    const KETUK = this.lagu.ketuk;
    const { akor: semuaAkor, bass: semuaBass, melodi, melodiRamai, pola } = this.lagu.musik;
    const dalamKetuk = s % 4;
    const ketuk = Math.floor(s / 4) % 4;
    const birama = Math.floor(s / 16);
    const akor = semuaAkor[birama % semuaAkor.length];
    const dasar = semuaBass[birama % semuaBass.length];
    const s16 = s % 16;
    const s32 = s % 32;
    const nadaMelodi = energi >= 3 ? melodiRamai[s32] : energi >= 2 ? melodi[s32] : 0;

    if (pola === "pop") {
      // Synth Pop ceria: four-on-the-floor empuk, electric piano, bass oktaf, synth lead cerah.
      if (energi >= 1 && dalamKetuk === 0) this.kick(t, 155, 46, 0.28, 0.85);
      if (energi >= 1 && dalamKetuk === 2) this.hat(t, 0.11, 0.05);
      if (energi >= 3 && dalamKetuk % 2 === 1) this.hat(t, 0.045, 0.035);
      if (energi >= 2 && dalamKetuk === 0 && ketuk % 2 === 1) this.clap(t, 0.42);
      if (energi >= 1 && dalamKetuk % 2 === 0) {
        const lompat = dalamKetuk === 2 && ketuk % 2 === 1 ? 12 : 0;
        this.bass(t, dasar + lompat, KETUK / 2.2, 680, "sawtooth", 0.19);
      }
      if (s16 === 0 || (energi >= 2 && s16 === 6) || (energi >= 3 && s16 === 12)) {
        this.keys(t, akor, s16 === 0 ? KETUK * 1.4 : KETUK * 0.7, energi === 0 ? 0.065 : 0.045);
      }
      if (nadaMelodi > 0) this.leadPop(t, nadaMelodi, KETUK * 0.45, energi >= 3 ? 0.13 : 0.1);
      if (energi === 0 && s % 8 === 0) this.marimba(t, akor[(s / 8) % akor.length] + 12, 0.06, KETUK * 0.9);
    } else if (pola === "latin") {
      // Latin Tropis: dembow kick-snare, shaker 16-an, bass tumbao sinkopasi, marimba kayu!
      if (energi >= 1 && (s16 === 0 || s16 === 4 || s16 === 8 || s16 === 12)) {
        this.kick(t, 140, 48, 0.24, 0.88);
      }
      // Snare dembow khas di langkah 3, 6, 11, 14
      if (energi >= 1 && (s16 === 3 || s16 === 6 || s16 === 11 || s16 === 14)) {
        this.rim(t, s16 === 3 || s16 === 11 ? 0.42 : 0.3);
      }
      // Shaker terus-terusan
      if (energi >= 1) {
        this.shaker(t, dalamKetuk === 2 ? 0.11 : 0.05);
      }
      // Tumbao bass (di 0, 6, 8, 14)
      if (energi >= 1 && (s16 === 0 || s16 === 6 || s16 === 8 || s16 === 14)) {
        const naik = s16 === 6 || s16 === 14 ? 7 : 0;
        this.bass(t, dasar + naik, KETUK * 0.65, 420, "triangle", 0.34);
      }
      // Akor gitar/marimba di offbeat latin
      if (s16 === 0 || s16 === 6 || s16 === 10) {
        this.marimbaAkor(t, akor, energi === 0 ? 0.05 : 0.04);
      }
      if (nadaMelodi > 0) this.marimba(t, nadaMelodi, energi >= 3 ? 0.2 : 0.15, KETUK * 0.55);
      if (energi === 0 && s % 8 === 0) this.marimba(t, akor[(s / 8) % akor.length] + 12, 0.08, KETUK * 0.7);
    } else if (pola === "funk") {
      // Nu-Disco Funk: four-on-the-floor, open hat offbeat, cowbell, slap/funk bass, brassy clav stabs!
      if (energi >= 1 && dalamKetuk === 0) this.kick(t, 165, 48, 0.25, 0.88);
      if (energi >= 1 && dalamKetuk === 2) this.hat(t, 0.15, 0.12);
      if (energi >= 2 && dalamKetuk % 2 === 1) this.hat(t, 0.05, 0.03);
      if (energi >= 2 && (s16 === 4 || s16 === 12)) this.clap(t, 0.46);
      // Cowbell disko di energi 3
      if (energi >= 3 && (s16 === 0 || s16 === 6 || s16 === 10 || s16 === 14)) this.cowbell(t, 0.13);
      // Funk bassline dengan ghost notes & lompatan oktaf
      if (energi >= 1) {
        const polaBass: Record<number, number> = { 0: 0, 2: 12, 3: 0, 6: 7, 8: 0, 10: 12, 11: 10, 14: 7 };
        const offset = polaBass[s16];
        if (offset !== undefined) {
          this.bass(t, dasar + offset, KETUK * 0.38, 1250, "sawtooth", 0.2);
        }
      }
      // Funky clav / brass stabs
      if (energi >= 2 && (s16 === 2 || s16 === 6 || s16 === 10 || s16 === 14)) {
        this.stabFunk(t, akor, 0.055, KETUK * 0.3);
      } else if (s16 === 0) {
        this.keys(t, akor, KETUK * 2.5, energi === 0 ? 0.06 : 0.03);
      }
      if (nadaMelodi > 0) this.leadFunk(t, nadaMelodi, KETUK * 0.42, energi >= 3 ? 0.12 : 0.09);
    } else if (pola === "chiptune") {
      // Retro 8-Bit Arkade: pulse wave lead, triangle sub-bass, noise snare renyah, fast chip arps!
      if (energi >= 1 && (s16 === 0 || s16 === 8 || (energi >= 3 && s16 === 10))) {
        this.kick(t, 190, 52, 0.16, 0.82);
      }
      if (energi >= 1 && (s16 === 4 || s16 === 12)) this.snareChip(t, 0.34);
      if (energi >= 2 && dalamKetuk % 2 === 0) this.hat(t, 0.08, 0.025);
      // Triangle 8-bit bass memantul
      if (energi >= 1 && s % 2 === 0) {
        const oktaf = (s / 2) % 2 === 1 ? 12 : 0;
        this.bass(t, dasar + oktaf, KETUK * 0.35, 1800, "triangle", 0.32);
      }
      // Fast 16th-note chiptune arpeggio di latar
      if (energi >= 1) {
        const nArp = akor[s % akor.length] + 12;
        this.chip(t, nArp, energi >= 3 ? 0.055 : 0.035, KETUK * 0.22, "square");
      }
      // Heroic 8-bit lead melody
      if (nadaMelodi > 0) this.chip(t, nadaMelodi, energi >= 3 ? 0.11 : 0.085, KETUK * 0.42, "square");
      if (energi === 0 && s % 4 === 0) this.chip(t, akor[(s / 4) % akor.length] + 12, 0.04, KETUK * 0.45, "triangle");
    } else {
      // Liquid Drum & Bass (168 BPM): amen-style breakbeat, deep sine/tri sub-bass, lush airy pad & flute-like lead.
      if (energi >= 1 && (s16 === 0 || s16 === 10)) this.kick(t, 160, 44, 0.22, 0.9);
      if (energi >= 1 && (s16 === 4 || s16 === 12)) this.clap(t, 0.5);
      if (energi >= 2 && (s16 === 7 || s16 === 9 || s16 === 15)) this.rim(t, 0.16);
      if (energi >= 1 && dalamKetuk % 2 === 0) this.hat(t, 0.085, 0.04);
      if (energi >= 3 && dalamKetuk % 2 === 1) this.hat(t, 0.045, 0.03);
      // Deep warm sub-bass panjang
      if (energi >= 1 && s16 === 0) this.bass(t, dasar, KETUK * 2.4, 280, "triangle", 0.38);
      if (energi >= 2 && s16 === 10) this.bass(t, dasar + 7, KETUK * 1.4, 300, "triangle", 0.34);
      // Lush pad
      if (s16 === 0) this.pad(t, akor, KETUK * 4, energi === 0 ? 0.065 : 0.038);
      // Airy liquid lead melody
      if (nadaMelodi > 0) this.leadLiquid(t, nadaMelodi, KETUK * 0.75, energi >= 3 ? 0.14 : 0.1);
      if (energi === 0 && s % 8 === 0) this.leadLiquid(t, akor[(s / 8) % akor.length] + 12, KETUK * 1.4, 0.06);
    }
  }

  private kick(t: number, fAwal = 150, fAkhir = 45, panjang = 0.28, kuat = 0.9) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.frequency.setValueAtTime(fAwal, t);
    o.frequency.exponentialRampToValueAtTime(fAkhir, t + 0.1);
    g.gain.setValueAtTime(kuat, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + panjang);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + panjang + 0.02);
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

  private shaker(t: number, kuat: number) {
    this.bunyiDerau(t, "bandpass", 5800, 0.045, kuat);
  }

  private clap(t: number, kuat = 0.45) {
    this.bunyiDerau(t, "bandpass", 1600, 0.16, kuat);
  }

  private snareChip(t: number, kuat = 0.35) {
    this.bunyiDerau(t, "bandpass", 2400, 0.09, kuat);
  }

  /** Rimshot / clave untuk ritme latin dan ghost snare DnB. */
  private rim(t: number, kuat = 0.35) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(640, t);
    o.frequency.exponentialRampToValueAtTime(320, t + 0.04);
    g.gain.setValueAtTime(kuat, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.06);
    this.bunyiDerau(t, "bandpass", 2200, 0.04, kuat * 0.45);
  }

  /** Cowbell khas disko 80-an (dua gelombang square di 545 Hz & 815 Hz). */
  private cowbell(t: number, kuat = 0.14) {
    for (const freq of [545, 815]) {
      const o = this.ctx.createOscillator();
      const f = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      o.type = "square";
      o.frequency.value = freq;
      f.type = "bandpass";
      f.frequency.value = 1100;
      g.gain.setValueAtTime(kuat, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      o.connect(f).connect(g).connect(this.master);
      o.start(t);
      o.stop(t + 0.1);
    }
  }

  private bass(t: number, nada: number, panjang: number, potong = 520, tipe: OscillatorType = "sawtooth", kuat = 0.22) {
    const o = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    o.type = tipe;
    o.frequency.value = hz(nada);
    f.type = "lowpass";
    f.frequency.setValueAtTime(potong * 1.4, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(180, potong * 0.65), t + panjang);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(kuat, t + 0.01);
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
      g.gain.linearRampToValueAtTime(kuat, t + 0.22);
      g.gain.linearRampToValueAtTime(0.0001, t + panjang);
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + panjang + 0.02);
    }
  }

  /** Electric piano / keys empuk untuk Pop & Funk. */
  private keys(t: number, akor: number[], panjang: number, kuat: number) {
    for (const n of akor) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = "sine";
      o.frequency.value = hz(n);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(kuat, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + panjang);
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + panjang + 0.02);
    }
  }

  /** Marimba kayu hangat untuk Samba Pagi. */
  private marimba(t: number, nada: number, kuat: number, panjang: number) {
    const o = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const g2 = this.ctx.createGain();
    o.type = "sine";
    o.frequency.value = hz(nada);
    o2.type = "triangle";
    o2.frequency.value = hz(nada + 12);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(kuat, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + panjang);
    g2.gain.setValueAtTime(0.0001, t);
    g2.gain.exponentialRampToValueAtTime(kuat * 0.25, t + 0.004);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    o.connect(g).connect(this.master);
    o2.connect(g2).connect(this.master);
    o.start(t);
    o2.start(t);
    o.stop(t + panjang + 0.02);
    o2.stop(t + 0.08);
  }

  private marimbaAkor(t: number, akor: number[], kuat: number) {
    akor.forEach((n, idx) => this.marimba(t + idx * 0.012, n + 12, kuat, 0.24));
  }

  /** Stab clavinet/brass funky dengan filter wah cepat. */
  private stabFunk(t: number, akor: number[], kuat: number, panjang: number) {
    for (const n of akor) {
      const o = this.ctx.createOscillator();
      const f = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      o.type = "sawtooth";
      o.frequency.value = hz(n + 12);
      f.type = "bandpass";
      f.frequency.setValueAtTime(2400, t);
      f.frequency.exponentialRampToValueAtTime(700, t + panjang);
      f.Q.value = 2.2;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(kuat, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + panjang);
      o.connect(f).connect(g).connect(this.master);
      o.start(t);
      o.stop(t + panjang + 0.02);
    }
  }

  /** Lead synth pop ceria dengan filter lembut. */
  private leadPop(t: number, nada: number, panjang: number, kuat: number) {
    const o = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    o.type = "triangle";
    o.frequency.value = hz(nada);
    f.type = "lowpass";
    f.frequency.setValueAtTime(3200, t);
    f.frequency.exponentialRampToValueAtTime(1400, t + panjang);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(kuat, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + panjang);
    o.connect(f).connect(g).connect(this.master);
    o.start(t);
    o.stop(t + panjang + 0.02);
  }

  /** Lead brassy disko. */
  private leadFunk(t: number, nada: number, panjang: number, kuat: number) {
    const o = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    o.type = "sawtooth";
    o.frequency.value = hz(nada);
    f.type = "lowpass";
    f.frequency.setValueAtTime(2800, t);
    f.frequency.exponentialRampToValueAtTime(900, t + panjang);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(kuat, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + panjang);
    o.connect(f).connect(g).connect(this.master);
    o.start(t);
    o.stop(t + panjang + 0.02);
  }

  /** Suara 8-bit retro (square/triangle tanpa filter berat). */
  private chip(t: number, nada: number, kuat: number, panjang: number, tipe: OscillatorType) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = tipe;
    o.frequency.value = hz(nada);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(kuat, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + panjang);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + panjang + 0.015);
  }

  /** Lead sine melayang seperti flute/synth di Liquid DnB. */
  private leadLiquid(t: number, nada: number, panjang: number, kuat: number) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = "sine";
    o.frequency.value = hz(nada);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(kuat, t + 0.045);
    g.gain.exponentialRampToValueAtTime(0.0001, t + panjang);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + panjang + 0.02);
  }
}
