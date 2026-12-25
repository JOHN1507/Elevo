// Mesin Nyala Beat: membaca posisi badan, menggambar target, dan menghitung skor.
// Mode "kamera": badan dideteksi dari kamera depan. Mode "sentuh": target disentuh dengan jari
// (kalau kamera tidak bisa dipakai). Mode "palsu": untuk pengujian otomatis saja.

import {
  AKHIR_KENA,
  AWAL_KENA,
  LABEL_POSE,
  MUNCUL,
  OFFSET,
  POIN_POSE,
  bagianPada,
  nilaiSentuhan,
  pengali,
  type Lagu,
  type Rekap,
} from "./beat";
import type { MusikBeat } from "./musikBeat";

export type Titik = { x: number; y: number; visibility?: number };
export type Deteksi = (video: HTMLVideoElement, ms: number) => Titik[] | null;
export type Mode = "kamera" | "sentuh" | "palsu";

export type Hud = {
  fase: "kalibrasi" | "main" | "selesai";
  skor: number;
  combo: number;
  pengali: number;
  sisa: number;
  progres: number;
  bagian: string;
  petunjuk: string;
  badanHilang: boolean;
  kalibrasi: number; // 0..1
  kalibrasiPesan: string;
  hitungMundur: number | null;
  pose: { label: string; tahan: number } | null;
};

type Badan = { x: number; y: number; unit: number; pinggulY: number };
type Tampil = { id: number; x: number; y: number; r: number; t: number; bawah: boolean; selesai: boolean };
type Teks = { x: number; y: number; teks: string; warna: string; lahir: number };
type Percik = { x: number; y: number; vx: number; vy: number; lahir: number; warna: string };

const BAHU = [11, 12];
const PINGGUL = [23, 24];
const TANGAN = [15, 16, 19, 20];
const API = "#f2a20c";
const API_MUDA = "#ffd36b";
const BATA = "#b9432f";
const SAH = "#14a08d";

const tengah = (a: Titik, b: Titik) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const jarak = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

export class MesinBeat {
  private ctx: CanvasRenderingContext2D;
  private fase: Hud["fase"] = "kalibrasi";
  private badan: Badan | null = null;
  private dasarPinggul = 0;
  private dasarUnit = 0;
  private titik: Titik[] | null = null; // di koordinat layar
  private terakhirLihat = 0;
  private stabilSejak: number | null = null;
  private deteksiTerakhir = 0;
  private tampil = new Map<number, Tampil>();
  private selesaiId = new Set<number>();
  private tahanPose = new Map<number, number>();
  private teks: Teks[] = [];
  private percik: Percik[] = [];
  private sentuhan: { x: number; y: number; ms: number }[] = [];
  private jariDitahan = false;
  private raf = 0;
  private hudTerakhir = 0;
  private hentikan = false;
  private font: string;
  rekap: Rekap = { skor: 0, perfect: 0, good: 0, miss: 0, poseBagus: 0, jumlahPose: 0, comboMaks: 0 };
  private combo = 0;
  private nowTerakhir = 0;

  constructor(
    private kanvas: HTMLCanvasElement,
    private video: HTMLVideoElement | null,
    private lagu: Lagu,
    private musik: MusikBeat,
    private mode: Mode,
    private deteksi: Deteksi | null,
    private onHud: (h: Hud) => void,
    private onSelesai: (r: Rekap) => void,
  ) {
    this.ctx = kanvas.getContext("2d")!;
    const f = getComputedStyle(document.documentElement).getPropertyValue("--font-saira").trim();
    this.font = f ? `${f}, "Arial Narrow", sans-serif` : `"Arial Narrow", sans-serif`;
    if (mode !== "kamera") this.kalibrasiSelesai();
  }

  jalan() {
    const loop = () => {
      if (this.hentikan) return;
      this.langkah();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.hentikan = true;
    cancelAnimationFrame(this.raf);
  }

  /** Mode sentuh: jari di layar dipakai sebagai tangan. */
  sentuh(x: number, y: number) {
    this.sentuhan.push({ x, y, ms: performance.now() });
  }

  tahanJari(ditahan: boolean) {
    this.jariDitahan = ditahan;
  }

  private get waktu() {
    return this.fase === "kalibrasi" ? -Infinity : this.musik.waktu;
  }

  private kalibrasiSelesai() {
    this.fase = "main";
    this.musik.mulai(0.4);
  }

  private ukurKanvas() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = this.kanvas.clientWidth;
    const h = this.kanvas.clientHeight;
    if (this.kanvas.width !== Math.round(w * dpr) || this.kanvas.height !== Math.round(h * dpr)) {
      this.kanvas.width = Math.round(w * dpr);
      this.kanvas.height = Math.round(h * dpr);
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }

  /** Transformasi "cover" video ke layar, dicerminkan seperti kaca. */
  private sampul(w: number, h: number) {
    const v = this.video;
    if (!v || !v.videoWidth) return null;
    const s = Math.max(w / v.videoWidth, h / v.videoHeight);
    const dw = v.videoWidth * s;
    const dh = v.videoHeight * s;
    return { ox: (w - dw) / 2, oy: (h - dh) / 2, dw, dh };
  }

  private bacaBadan(w: number, h: number, ms: number) {
    if (this.mode === "kamera") {
      const s = this.sampul(w, h);
      if (!s || !this.deteksi || !this.video) return;
      if (ms - this.deteksiTerakhir < 30) return;
      this.deteksiTerakhir = ms;
      const hasil = this.deteksi(this.video, ms);
      if (!hasil) {
        this.titik = null;
        return;
      }
      this.titik = hasil.map((p) => ({ x: w - (s.ox + p.x * s.dw), y: s.oy + p.y * s.dh, visibility: p.visibility }));
      const pokok = [...BAHU, ...PINGGUL].map((i) => this.titik![i]);
      if (pokok.some((p) => !p || (p.visibility ?? 1) < 0.5)) return;
      const bahu = tengah(pokok[0], pokok[1]);
      const pinggul = tengah(pokok[2], pokok[3]);
      const unit = jarak(bahu, pinggul);
      if (unit < 20) return;
      this.terakhirLihat = ms;
      const a = this.badan ? 0.15 : 1;
      const b = this.badan ?? { x: bahu.x, y: bahu.y, unit, pinggulY: pinggul.y };
      this.badan = {
        x: b.x + (bahu.x - b.x) * a,
        y: b.y + (bahu.y - b.y) * a,
        unit: b.unit + (unit - b.unit) * a,
        pinggulY: pinggul.y,
      };
      return;
    }
    // Sentuh dan palsu: badan maya di tengah layar.
    const unit = Math.min(w * 0.24, h * 0.2);
    this.badan = { x: w / 2, y: h * 0.36, unit, pinggulY: h * 0.36 + unit };
    this.dasarUnit = unit;
    this.dasarPinggul = this.badan.pinggulY;
    this.terakhirLihat = ms;
  }

  private kalibrasi(ms: number): { nilai: number; pesan: string } {
    const titik = this.titik;
    if (!titik || !this.badan || ms - this.terakhirLihat > 300) {
      this.stabilSejak = null;
      return { nilai: 0, pesan: "Mundur sampai bahu dan pinggul terlihat" };
    }
    const lutut = [25, 26].every((i) => (titik[i]?.visibility ?? 0) > 0.5);
    if (!lutut) {
      this.stabilSejak = null;
      return { nilai: 0.2, pesan: "Mundur sedikit lagi, lutut belum terlihat" };
    }
    this.stabilSejak ??= ms;
    const nilai = Math.min(1, (ms - this.stabilSejak) / 1500);
    if (nilai >= 1) {
      this.dasarPinggul = this.badan.pinggulY;
      this.dasarUnit = this.badan.unit;
      this.kalibrasiSelesai();
    }
    return { nilai: 0.2 + nilai * 0.8, pesan: "Pas! Diam sebentar…" };
  }

  private tangan(now: number): { x: number; y: number }[] {
    if (this.mode === "kamera") {
      if (!this.titik) return [];
      return TANGAN.map((i) => this.titik![i]).filter((p) => p && (p.visibility ?? 1) > 0.3);
    }
    if (this.mode === "palsu") {
      // Tangan maya pindah ke target yang ketukannya tepat sekarang.
      return [...this.tampil.values()].filter((t) => !t.selesai && Math.abs(now - t.t) < 0.05).map((t) => ({ x: t.x, y: t.y }));
    }
    const ms = performance.now();
    this.sentuhan = this.sentuhan.filter((s) => ms - s.ms < 120);
    return this.sentuhan;
  }

  private poseTerpenuhi(jenis: keyof typeof LABEL_POSE, now: number, mulai: number) {
    if (this.mode === "palsu") return now - mulai > 0.2;
    if (this.mode === "sentuh") return this.jariDitahan;
    const t = this.titik;
    if (!t || !this.badan) return false;
    if (jenis === "tanganAtas") {
      const hidung = t[0];
      return [15, 16].every((i) => t[i] && (t[i].visibility ?? 1) > 0.3 && t[i].y < hidung.y);
    }
    return this.badan.pinggulY - this.dasarPinggul > 0.22 * this.dasarUnit;
  }

  private langkah() {
    const ms = performance.now();
    const { w, h } = this.ukurKanvas();
    this.bacaBadan(w, h, ms);
    const now = this.waktu;
    const c = this.ctx;

    // Latar: video kamera (gelap sedikit) atau panggung.
    c.clearRect(0, 0, w, h);
    const s = this.mode === "kamera" ? this.sampul(w, h) : null;
    if (s && this.video) {
      c.save();
      c.translate(w, 0);
      c.scale(-1, 1);
      c.drawImage(this.video, s.ox, s.oy, s.dw, s.dh);
      c.restore();
      c.fillStyle = "rgba(10,20,28,0.35)";
      c.fillRect(0, 0, w, h);
    } else {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#1d3447");
      g.addColorStop(1, "#0d1a24");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      this.lantai(w, h, now);
    }

    let kal = { nilai: 1, pesan: "" };
    if (this.fase === "kalibrasi") kal = this.kalibrasi(ms);

    this.rangka();

    let poseAktif: Hud["pose"] = null;
    if (this.fase === "main") {
      if (now >= this.lagu.durasi + 0.5) {
        this.fase = "selesai";
        this.rekap.comboMaks = Math.max(this.rekap.comboMaks, this.combo);
        this.onSelesai(this.rekap);
      }
      this.perbaruiTarget(now, w, h);
      poseAktif = this.perbaruiPose(now);
    }
    this.gambarTarget(now);
    this.gambarTangan(now);
    this.gambarEfek(ms);

    if (ms - this.hudTerakhir > 90) {
      this.hudTerakhir = ms;
      const b = bagianPada(this.lagu, Math.max(0, now));
      const intro = this.lagu.bagian[0];
      const sisaIntro = intro.selesai - now;
      this.onHud({
        fase: this.fase,
        skor: this.rekap.skor,
        combo: this.combo,
        pengali: pengali(this.combo),
        sisa: Math.max(0, this.lagu.durasi - Math.max(0, now)),
        progres: Math.min(1, Math.max(0, now) / this.lagu.durasi),
        bagian: b.nama,
        petunjuk: b.petunjuk,
        badanHilang: this.mode === "kamera" && this.fase === "main" && ms - this.terakhirLihat > 1200,
        kalibrasi: kal.nilai,
        kalibrasiPesan: kal.pesan,
        // Hitung mundur di 4 ketukan terakhir intro.
        hitungMundur: this.fase === "main" && now >= 0 && sisaIntro > 0 && sisaIntro <= 4 * this.lagu.ketuk ? Math.ceil(sisaIntro / this.lagu.ketuk) : null,
        pose: poseAktif,
      });
    }
  }

  private perbaruiTarget(now: number, w: number, h: number) {
    const b = this.badan;
    for (const t of this.lagu.target) {
      if (this.selesaiId.has(t.id) || t.t - MUNCUL > now) continue;
      let tp = this.tampil.get(t.id);
      if (!tp) {
        if (!b) continue;
        const [dx, dy] = OFFSET[t.arah];
        const r = Math.max(30, b.unit * 0.36);
        tp = {
          id: t.id,
          x: Math.min(w - r - 8, Math.max(r + 8, b.x + dx * b.unit)),
          y: Math.min(h - r - 8, Math.max(r + 70, b.y + dy * b.unit)),
          r,
          t: t.t,
          bawah: dy > 1,
          selesai: false,
        };
        this.tampil.set(t.id, tp);
      }
      if (tp.selesai) continue;
      const selisih = now - t.t;
      if (selisih >= -AWAL_KENA) {
        const kena = this.tangan(now).some((p) => jarak(p, tp!) < tp!.r * (this.mode === "sentuh" ? 1.4 : 1.15));
        if (kena) {
          const n = nilaiSentuhan(selisih);
          this.combo++;
          this.rekap.comboMaks = Math.max(this.rekap.comboMaks, this.combo);
          this.rekap.skor += n.poin * pengali(this.combo);
          if (n.label === "Perfect") this.rekap.perfect++;
          else this.rekap.good++;
          this.musik.kena(n.label === "Perfect");
          this.ledak(tp.x, tp.y, n.label === "Perfect" ? this.lagu.warnaMuda : "#ffffff");
          this.teks.push({ x: tp.x, y: tp.y - tp.r, teks: n.label, warna: n.label === "Perfect" ? this.lagu.warnaMuda : "#ffffff", lahir: performance.now() });
          this.tutup(tp);
          continue;
        }
      }
      if (selisih > AKHIR_KENA) {
        this.rekap.miss++;
        this.combo = 0;
        this.teks.push({ x: tp.x, y: tp.y - tp.r, teks: "Miss", warna: "#ff8a75", lahir: performance.now() });
        this.tutup(tp);
      }
    }
  }

  private tutup(tp: Tampil) {
    tp.selesai = true;
    this.selesaiId.add(tp.id);
    this.tampil.delete(tp.id);
  }

  private perbaruiPose(now: number): Hud["pose"] {
    const dt = Math.min(0.1, Math.max(0, now - this.nowTerakhir));
    this.nowTerakhir = now;
    let aktif: Hud["pose"] = null;
    for (const p of this.lagu.pose) {
      if (this.selesaiId.has(p.id)) continue;
      if (now < p.mulai - 0.8) break;
      const durasi = p.selesai - p.mulai;
      if (now >= p.mulai && now < p.selesai && this.poseTerpenuhi(p.jenis, now, p.mulai)) {
        this.tahanPose.set(p.id, (this.tahanPose.get(p.id) ?? 0) + dt);
      }
      const tahan = Math.min(1, (this.tahanPose.get(p.id) ?? 0) / (durasi * 0.8));
      if (now >= p.selesai) {
        this.selesaiId.add(p.id);
        this.rekap.jumlahPose++;
        const poin = Math.round(POIN_POSE * tahan);
        this.rekap.skor += poin;
        if (tahan >= 0.7) this.rekap.poseBagus++;
        const b = this.badan;
        if (b) this.teks.push({ x: b.x, y: b.y - b.unit, teks: tahan >= 0.7 ? `Mantap +${poin}` : `+${poin}`, warna: tahan >= 0.7 ? API_MUDA : "#ffffff", lahir: performance.now() });
        continue;
      }
      aktif = { label: LABEL_POSE[p.jenis], tahan };
    }
    return aktif;
  }

  private lantai(w: number, h: number, now: number) {
    const c = this.ctx;
    const denyut = Number.isFinite(now) && now > 0 ? 1 - ((now / this.lagu.ketuk) % 1) : 0;
    c.save();
    c.strokeStyle = this.lagu.warna;
    c.globalAlpha = 0.14 + denyut * 0.22;
    c.lineWidth = 1;
    for (let i = -8; i <= 8; i++) {
      c.beginPath();
      c.moveTo(w / 2 + i * 40, h * 0.62);
      c.lineTo(w / 2 + i * 160, h);
      c.stroke();
    }
    for (let j = 0; j < 6; j++) {
      const y = h * 0.62 + (h * 0.38 * (j * j)) / 25;
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(w, y);
      c.stroke();
    }
    c.restore();
  }

  private rangka() {
    const t = this.titik;
    if (this.mode !== "kamera" || !t) return;
    const c = this.ctx;
    const ruas = [
      [11, 13], [13, 15], [12, 14], [14, 16], [11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28],
    ];
    c.strokeStyle = "rgba(255,255,255,0.45)";
    c.lineWidth = 4;
    c.lineCap = "round";
    for (const [a, b] of ruas) {
      if ((t[a]?.visibility ?? 0) < 0.4 || (t[b]?.visibility ?? 0) < 0.4) continue;
      c.beginPath();
      c.moveTo(t[a].x, t[a].y);
      c.lineTo(t[b].x, t[b].y);
      c.stroke();
    }
  }

  /** Bola api: lingkaran dengan ujung nyala di atas, seperti Nyala. */
  private bolaApi(x: number, y: number, r: number, warna: string, warnaMuda: string, alfa: number) {
    const c = this.ctx;
    c.save();
    c.globalAlpha = alfa;
    c.shadowColor = warna;
    c.shadowBlur = r * 0.6;
    const g = c.createRadialGradient(x - r * 0.25, y - r * 0.2, r * 0.1, x, y, r * 1.1);
    g.addColorStop(0, warna === SAH ? "#8af2e0" : warnaMuda);
    g.addColorStop(0.6, warna);
    g.addColorStop(1, warna === SAH ? "#0b5b50" : BATA);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x - r, y);
    c.arc(x, y, r, Math.PI, 0, true);
    c.bezierCurveTo(x + r, y - r * 0.75, x + r * 0.3, y - r * 1.1, x + r * 0.05, y - r * 1.75);
    c.bezierCurveTo(x - r * 0.2, y - r * 1.3, x - r, y - r * 0.8, x - r, y);
    c.fill();
    // Kilau di dalam bola, supaya terlihat menyala.
    c.shadowBlur = 0;
    c.globalAlpha = alfa * 0.55;
    c.fillStyle = "#fff6d8";
    c.beginPath();
    c.ellipse(x - r * 0.3, y - r * 0.3, r * 0.22, r * 0.32, -0.5, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  private gambarTarget(now: number) {
    const c = this.ctx;
    for (const tp of this.tampil.values()) {
      const sisa = tp.t - now;
      const muncul = Math.min(1, (MUNCUL - sisa) / 0.25);
      this.bolaApi(tp.x, tp.y, tp.r * (0.6 + 0.4 * muncul), tp.bawah ? SAH : this.lagu.warna, this.lagu.warnaMuda, muncul);
      // Cincin yang menyusut: saat menempel di bola, itu ketukannya.
      const k = Math.max(0, sisa / MUNCUL);
      c.save();
      c.globalAlpha = Math.min(1, muncul) * (sisa < 0 ? 0.5 : 0.95);
      c.strokeStyle = "#ffffff";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(tp.x, tp.y, tp.r * (1.05 + 1.6 * k), 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
  }

  private gambarTangan(now: number) {
    if (this.mode === "palsu") return;
    const c = this.ctx;
    const r = Math.max(10, (this.badan?.unit ?? 120) * 0.12);
    for (const p of this.tangan(now)) {
      c.save();
      c.fillStyle = "rgba(255,255,255,0.9)";
      c.strokeStyle = this.lagu.warna;
      c.lineWidth = 4;
      c.beginPath();
      c.arc(p.x, p.y, r, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
    }
  }

  private ledak(x: number, y: number, warna: string) {
    const lahir = performance.now();
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const v = 2 + Math.random() * 3;
      this.percik.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, lahir, warna });
    }
  }

  private gambarEfek(ms: number) {
    const c = this.ctx;
    this.percik = this.percik.filter((p) => ms - p.lahir < 500);
    for (const p of this.percik) {
      const u = (ms - p.lahir) / 500;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.15;
      c.globalAlpha = 1 - u;
      c.fillStyle = p.warna;
      c.beginPath();
      c.arc(p.x, p.y, 5 * (1 - u) + 1, 0, Math.PI * 2);
      c.fill();
    }
    this.teks = this.teks.filter((t) => ms - t.lahir < 700);
    c.textAlign = "center";
    for (const t of this.teks) {
      const u = (ms - t.lahir) / 700;
      c.globalAlpha = 1 - u;
      c.fillStyle = t.warna;
      c.font = `italic 800 ${Math.round(30 + 6 * (1 - u))}px ${this.font}`;
      c.fillText(t.teks, t.x, t.y - 30 * u);
    }
    c.globalAlpha = 1;
  }
}
