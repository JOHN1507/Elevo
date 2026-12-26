"use client";

import { useState } from "react";
import { useAkun } from "@/components/Akun";
import { Maskot, type Ekspresi } from "@/components/Maskot";
import { Tombol } from "@/components/ui";
import { sb } from "@/lib/supabase";

type Suasana = "aman" | "waktunya" | "darurat" | "libur";

const CONTOH: Record<
  Suasana,
  {
    label: string;
    ekspresi: Ekspresi;
    latar: string;
    teks: string;
    subTeks: string;
    pil: string;
    hariSah: string;
    hariIni: string;
    hariLibur: string;
    judul: string;
    sub: string;
    streak: number;
    minggu: ("sah" | "hari-ini" | "libur")[];
  }
> = {
  aman: {
    label: "Sudah WO",
    ekspresi: "bangga",
    latar: "from-[#ea580c] via-[#f59e0b] to-[#facc15]",
    teks: "text-[#132333]",
    subTeks: "text-[#132333]/80",
    pil: "bg-[#132333] text-[#ffd67a]",
    hariSah: "bg-[#132333] text-[#ffd67a]",
    hariIni: "bg-[#132333] text-[#ffd67a]",
    hariLibur: "bg-[#132333]/15 text-[#132333]",
    judul: "Aman hari ini!",
    sub: "Program B selesai · streak menyala",
    streak: 29,
    minggu: ["sah", "sah", "sah", "libur", "sah", "sah", "libur"],
  },
  waktunya: {
    label: "Waktunya WO",
    ekspresi: "semangat",
    latar: "from-[#0a7c70] via-[#10a592] to-[#0d6e68]",
    teks: "text-white",
    subTeks: "text-white/85",
    pil: "bg-[#ffd67a] text-[#132333]",
    hariSah: "bg-[#ffd67a] text-[#132333]",
    hariIni: "bg-white text-[#0a7c70] ring-2 ring-[#ffd67a]",
    hariLibur: "bg-white/20 text-white/80",
    judul: "Waktunya WO!",
    sub: "Jadwal 06.30 · Program B Fat Burn",
    streak: 28,
    minggu: ["sah", "sah", "sah", "libur", "sah", "hari-ini", "libur"],
  },
  darurat: {
    label: "Hampir padam",
    ekspresi: "sedih",
    latar: "from-[#991b1b] via-[#dc2626] to-[#7f1d1d]",
    teks: "text-[#fffbeb]",
    subTeks: "text-[#fffbeb]/85",
    pil: "bg-[#fffbeb] text-[#991b1b]",
    hariSah: "bg-[#ffd67a] text-[#132333]",
    hariIni: "bg-[#fffbeb] text-[#991b1b]",
    hariLibur: "bg-white/20 text-white/75",
    judul: "Api hampir padam!",
    sub: "Yuk WO sebelum 23.59 · 17 menit aja",
    streak: 28,
    minggu: ["sah", "sah", "sah", "libur", "sah", "hari-ini", "libur"],
  },
  libur: {
    label: "Rest day",
    ekspresi: "tidur",
    latar: "from-[#1e1b4b] via-[#312e81] to-[#1e293b]",
    teks: "text-[#f8fafc]",
    subTeks: "text-[#cbd5e1]",
    pil: "bg-white/15 text-[#fef3c7]",
    hariSah: "bg-[#ffd67a] text-[#132333]",
    hariIni: "bg-white text-[#1e1b4b]",
    hariLibur: "bg-white/15 text-[#cbd5e1]",
    judul: "Rest day",
    sub: "Istirahat dulu, streak tetap aman",
    streak: 29,
    minggu: ["sah", "sah", "sah", "libur", "sah", "sah", "libur"],
  },
};

const HURUF = ["S", "S", "R", "K", "J", "S", "M"];

/** Bagian Pengaturan untuk memasang dan menyambungkan Widget Android full-color ala Duolingo. */
export function BagianWidget({ demo = false }: { demo?: boolean }) {
  const akun = useAkun();
  const [suasana, setSuasana] = useState<Suasana>("waktunya");
  const [token, setToken] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [info, setInfo] = useState("");
  const [galat, setGalat] = useState("");

  const c = CONTOH[suasana];
  const pemantau = akun.profil?.peran === "pemantau";

  const mintaTokenKeServer = async (akses: string) => {
    const res = await fetch("/api/widget/token", {
      method: "POST",
      headers: { Authorization: `Bearer ${akses}` },
    });
    const json = (await res.json().catch(() => ({}))) as { ok?: boolean; token?: string; alasan?: string };
    return { res, json };
  };

  const ambilToken = async (): Promise<string | null> => {
    if (token) return token;
    const { data } = await sb().auth.getSession();
    let sesi = data.session;
    const sekarang = Math.floor(Date.now() / 1000);
    // Jika token tidak ada atau hampir/sudah kedaluwarsa, segarkan sesi dulu.
    if (!sesi?.access_token || (sesi.expires_at && sesi.expires_at <= sekarang + 60)) {
      const refreshed = await sb().auth.refreshSession();
      sesi = refreshed.data.session ?? sesi;
    }
    if (!sesi?.access_token) {
      setGalat("Sesi login tidak ditemukan. Coba keluar lalu masuk lagi.");
      return null;
    }

    let { res, json } = await mintaTokenKeServer(sesi.access_token);
    if (res.status === 401) {
      // Coba refresh sesi sekali lagi lalu ulangi permintaan token.
      const refreshed = await sb().auth.refreshSession();
      if (refreshed.data.session?.access_token) {
        ({ res, json } = await mintaTokenKeServer(refreshed.data.session.access_token));
      }
    }
    if (!res.ok || !json.token) {
      setGalat(json.alasan ?? `Gagal membuat kode widget (HTTP ${res.status}).`);
      return null;
    }
    setToken(json.token);
    return json.token;
  };

  const hubungkan = async () => {
    if (demo) {
      setInfo("Di mode demo, widget menggunakan contoh data. Masuk akun dulu untuk menyambungkan ke HP Android.");
      return;
    }
    setSibuk(true);
    setGalat("");
    setInfo("");
    try {
      const t = await ambilToken();
      if (t) {
        window.location.href = `elevo://widget-connect?t=${encodeURIComponent(t)}`;
        setInfo("Membuka aplikasi Elevo Android untuk menyambungkan widget…");
      }
    } catch {
      setGalat("Tidak bisa terhubung ke server.");
    } finally {
      setSibuk(false);
    }
  };

  const salin = async () => {
    if (demo) {
      setInfo("Masuk akun dulu untuk membuat kode widget pribadimu.");
      return;
    }
    setSibuk(true);
    setGalat("");
    setInfo("");
    try {
      const t = await ambilToken();
      if (t) {
        await navigator.clipboard.writeText(t);
        setInfo("Kode widget tersalin. Tempel di layar pengaturan widget Elevo.");
      }
    } catch {
      setGalat("Gagal menyalin kode.");
    } finally {
      setSibuk(false);
    }
  };

  return (
    <>
      <h2 id="widget" className="angka mt-10 text-3xl font-extrabold">
        Android Widget
      </h2>
      <p className="mt-1 text-tinta-2">
        {pemantau
          ? "Lihat streak dan status latihan pasanganmu langsung dari layar utama HP Android bersama Nyala."
          : "Tampilkan streak dan ekspresi Nyala full-color di layar utama HP Android, seperti widget Duolingo."}
      </p>

      {/* Pratinjau interaktif widget 4x2 full-color */}
      <div className={`relative mt-4 overflow-hidden rounded-[1.85rem] bg-gradient-to-br ${c.latar} p-4 shadow-lg ring-1 ring-white/25 ${c.teks}`}>
        <div className="flex items-center gap-3">
          <div className="relative flex h-28 w-24 shrink-0 items-center justify-center">
            <Maskot ekspresi={c.ekspresi} className="h-28 w-auto drop-shadow-md" diam />
          </div>
          <div className="min-w-0 flex-1">
            <div className={`inline-flex items-baseline gap-1.5 rounded-full px-3 py-1 font-extrabold ${c.pil}`}>
              <span className="angka text-3xl leading-none tabular-nums">{c.streak}</span>
              <span className="text-[11px] font-extrabold tracking-wide">HARI</span>
            </div>
            <p className="mt-2 truncate text-xl leading-tight font-extrabold">{c.judul}</p>
            <p className={`mt-0.5 truncate text-xs font-semibold ${c.subTeks}`}>{c.sub}</p>
            <div className="mt-2.5 flex items-center gap-1.5" aria-label="Status 7 hari minggu ini">
              {c.minggu.map((st, idx) => (
                <span
                  key={idx}
                  className={`grid h-6 w-6 place-items-center rounded-full text-[11px] font-extrabold ${
                    st === "sah" ? c.hariSah : st === "hari-ini" ? c.hariIni : c.hariLibur
                  }`}
                >
                  {HURUF[idx]}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Pemilih suasana pratinjau */}
      <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label="Coba tampilan ekspresi widget">
        {(Object.keys(CONTOH) as Suasana[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setSuasana(k)}
            aria-pressed={suasana === k}
            className={`min-h-9 cursor-pointer rounded-full px-3 text-xs font-bold transition ${
              suasana === k ? "bg-tinta text-kertas" : "bg-kertas text-tinta-2 hover:text-tinta"
            }`}
          >
            {CONTOH[k].label}
          </button>
        ))}
      </div>

      {/* Aksi hubungkan */}
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <Tombol onClick={() => void hubungkan()} disabled={sibuk}>
          {sibuk ? "Menyiapkan…" : "Hubungkan ke Widget Android"}
        </Tombol>
        <Tombol varian="kedua" onClick={() => void salin()} disabled={sibuk}>
          Salin kode widget
        </Tombol>
      </div>

      {token && (
        <div className="mt-3 rounded-2xl bg-kertas p-3 text-xs">
          <p className="font-bold text-tinta">Kode widget siap dipakai</p>
          <p className="mt-1 break-all font-mono text-[11px] text-tinta-2 select-all">{token}</p>
          <a
            href={`elevo://widget-connect?t=${encodeURIComponent(token)}`}
            className="mt-2 inline-block font-bold text-api-teks underline"
          >
            Buka langsung di aplikasi Elevo Android
          </a>
        </div>
      )}

      {info && (
        <p className="mt-2 text-sm text-tinta-2" role="status">
          {info}
        </p>
      )}
      {galat && (
        <p className="mt-2 text-sm text-bata" role="alert">
          {galat}
        </p>
      )}

      <ol className="mt-3 list-decimal space-y-1 pl-5 text-xs text-tinta-2">
        <li>Pasang <strong>Elevo.apk v1.2</strong> di HP Android.</li>
        <li>Tekan lama layar utama HP &gt; pilih <strong>Widget</strong> &gt; cari <strong>Elevo</strong> (ukuran 4×2 atau 2×2).</li>
        <li>Ketuk <strong>Hubungkan ke Widget Android</strong> di atas supaya streak akunmu otomatis tersinkron.</li>
      </ol>
    </>
  );
}
