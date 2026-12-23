// Suara instruktur: Web Speech API (suara bawaan HP, bahasa Indonesia) dan bip dari Web Audio.
// Tidak butuh internet atau file audio. Browser HP baru mengizinkan suara setelah layar disentuh,
// jadi buka() dipanggil dari tombol yang ditekan sebelum latihan dimulai.

const KUNCI = "elevo.suara";

let ctx: AudioContext | null = null;
let suaraId: SpeechSynthesisVoice | null | undefined;

export function suaraNyala(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(KUNCI) !== "mati";
}

export function aturSuara(nyala: boolean) {
  localStorage.setItem(KUNCI, nyala ? "nyala" : "mati");
  if (!nyala) window.speechSynthesis?.cancel();
}

function pilihSuara(): SpeechSynthesisVoice | null {
  if (suaraId !== undefined && suaraId !== null) return suaraId;
  const semua = window.speechSynthesis?.getVoices() ?? [];
  suaraId = semua.find((v) => /^id[-_]/i.test(v.lang) || v.lang.toLowerCase() === "id") ?? null;
  return suaraId;
}

/** Panggil dari sentuhan pengguna supaya HP mengizinkan suara. */
export function buka() {
  if (typeof window === "undefined") return;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AC && !ctx) ctx = new AC();
    void ctx?.resume();
  } catch {}
  const ss = window.speechSynthesis;
  if (ss) {
    pilihSuara();
    ss.onvoiceschanged = () => {
      suaraId = undefined;
      pilihSuara();
    };
    // Ucapan kosong membuka izin suara di iPhone.
    const u = new SpeechSynthesisUtterance(" ");
    u.volume = 0;
    ss.speak(u);
  }
}

/** Ucapkan kalimat. Kalimat sebelumnya yang belum selesai dipotong supaya tidak menumpuk. */
export function bicara(teks: string, { potong = true }: { potong?: boolean } = {}) {
  if (!suaraNyala() || typeof window === "undefined") return;
  const ss = window.speechSynthesis;
  if (!ss) return;
  if (potong) ss.cancel();
  // Chrome kadang membuang ucapan yang dipanggil tepat setelah cancel(), jadi beri jeda sebentar.
  setTimeout(() => ucap(ss, teks), potong ? 60 : 0);
}

function ucap(ss: SpeechSynthesis, teks: string) {
  const u = new SpeechSynthesisUtterance(teks);
  u.lang = "id-ID";
  const v = pilihSuara();
  if (v) u.voice = v;
  u.rate = 1.05;
  u.pitch = 1.05;
  ss.speak(u);
}

/** Bip pendek untuk hitung mundur; panjang = tanda mulai atau ganti. */
export function bip(panjang = false) {
  if (!suaraNyala() || !ctx) return;
  try {
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = panjang ? 1046 : 784;
    const d = panjang ? 0.45 : 0.14;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + d + 0.02);
  } catch {}
}

/** Fanfare kemenangan pendek: arpeggio naik lalu akor penutup. */
export function fanfare() {
  if (!suaraNyala() || !ctx) return;
  try {
    const t0 = ctx.currentTime + 0.05;
    const nada: [number, number, number][] = [
      [523.25, 0, 0.16],
      [659.25, 0.15, 0.16],
      [783.99, 0.3, 0.16],
      [1046.5, 0.45, 0.7],
      [783.99, 0.45, 0.7],
      [659.25, 0.45, 0.7],
    ];
    for (const [f, mulai, d] of nada) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "triangle";
      o.frequency.value = f;
      const t = t0 + mulai;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + d + 0.05);
    }
  } catch {}
}

export function diam() {
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
}

const SEMANGAT = [
  "Setengah jalan, terus!",
  "Bagus, pertahankan!",
  "Atur napasmu, jangan berhenti!",
  "Kamu kuat, ayo!",
  "Jaga posisi, mantap!",
  "Sedikit lagi, gas!",
];

export function kataSemangat(i: number) {
  return SEMANGAT[i % SEMANGAT.length];
}
