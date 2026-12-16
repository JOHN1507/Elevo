"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MOODS, type Mood } from "@/lib/data";
import { sb } from "@/lib/supabase";
import { useTema, type Tema } from "@/lib/tema";
import { useAkun } from "./Akun";

export function Memuat() {
  return (
    <div className="grid min-h-dvh place-items-center" role="status">
      <Api nyala className="h-16 w-auto opacity-60" />
      <span className="sr-only">Memuat</span>
    </div>
  );
}

/**
 * Kerangka halaman. HP: satu kolom selebar layar dengan navigasi bawah.
 * Laptop (lg ke atas): sidebar di kiri dan area isi yang lebar.
 * `sempit` membatasi lebar isi di laptop, untuk halaman berisi formulir.
 */
export function Shell({
  children,
  nav = true,
  sempit = false,
}: {
  children: React.ReactNode;
  nav?: boolean;
  sempit?: boolean;
}) {
  if (!nav) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-[460px] flex-col px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-28">
        {children}
      </div>
    );
  }
  return (
    <>
      <Sidebar />
      <div className="lg:pl-[17rem]">
        <div
          className={`mx-auto flex min-h-dvh w-full max-w-[460px] flex-col px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-28 lg:px-10 lg:pt-10 lg:pb-14 ${
            sempit ? "lg:max-w-2xl" : "lg:max-w-6xl"
          }`}
        >
          {children}
        </div>
      </div>
      <BottomNav />
    </>
  );
}

const IKON: Record<string, React.ReactNode> = {
  "/": <path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4.5 2.7-6.5.6 2 1.5 3 2.3 3-.8-3 0-5.5 1-7.5z" />,
  "/pemantau": (
    <>
      <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  "/menu": (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.8" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8" />
    </>
  ),
  "/riwayat": (
    <>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
      <path d="M3 4v4h4M12 7.5V12l3 2" />
    </>
  ),
  "/atur": (
    <>
      <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="8" cy="17" r="2" />
    </>
  ),
  "/saran": <path d="M4 5h16v11H9l-5 4z" />,
  "/tentang": (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.5v.5" />
    </>
  ),
};

function IkonNav({ href, className = "h-6 w-6" }: { href: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {IKON[href]}
    </svg>
  );
}

/** Tab sesuai peran: yang latihan melihat Latihanku, pemantau melihat Pemantau, demo melihat keduanya. */
function useTabUtama() {
  const a = useAkun();
  return [
    ...(a.demo || a.profil?.peran === "teman" ? [{ href: "/", label: "Latihanku" }] : []),
    ...(a.demo || a.profil?.peran === "pemantau" ? [{ href: "/pemantau", label: "Pemantau" }] : []),
  ];
}

function Sidebar() {
  const path = usePathname();
  const a = useAkun();
  const items = [
    ...useTabUtama(),
    { href: "/riwayat", label: "Riwayat" },
    { href: "/menu", label: "Menu" },
    { href: "/atur", label: "Pengaturan" },
    { href: "/saran", label: "Kotak saran" },
    { href: "/tentang", label: "Tentang Elevo" },
  ];
  return (
    <aside className="matras-garis fixed inset-y-0 left-0 z-20 hidden w-[17rem] flex-col px-4 py-7 text-kertas lg:flex">
      <Link href={a.profil?.peran === "pemantau" ? "/pemantau" : "/"} className="flex items-center gap-2 px-3">
        <Api className="h-9 w-auto" />
        <span className="angka text-4xl font-extrabold">Elevo</span>
      </Link>
      <nav aria-label="Navigasi utama" className="mt-10 flex flex-col gap-1">
        {items.map((it) => {
          const aktif = path === it.href;
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={aktif ? "page" : undefined}
              className={`flex items-center gap-3 rounded-2xl px-3 py-3 font-bold transition-colors ${
                aktif ? "bg-api text-tinta" : "text-kertas/75 hover:bg-white/10 hover:text-kertas"
              }`}
            >
              <IkonNav href={it.href} />
              {it.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto px-1">
        <PilihTema diPanel ringkas />
      </div>
      <div className="mt-5 border-t border-white/10 px-3 pt-5">
        {a.demo ? (
          <p className="text-sm text-kertas/60">Mode demo. Data contoh tersimpan di browser ini.</p>
        ) : (
          <>
            <p className="font-bold">{a.profil?.nama ?? "Akun"}</p>
            <p className="truncate text-sm text-kertas/60">{a.sesi?.user.email}</p>
            <button
              type="button"
              onClick={() => sb().auth.signOut()}
              className="mt-3 rounded-xl px-0 py-1 text-sm font-bold text-kertas/75 hover:text-kertas"
            >
              Keluar dari akun
            </button>
          </>
        )}
      </div>
    </aside>
  );
}

function BottomNav() {
  const path = usePathname();
  const items = [...useTabUtama(), { href: "/menu", label: "Menu" }];
  // Halaman yang dibuka dari Menu tetap menandai tab Menu.
  const bagianMenu = ["/menu", "/atur", "/riwayat", "/tentang", "/saran"];
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-[460px] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <div className="matras-garis flex gap-1 rounded-[1.75rem] p-1.5 shadow-[0_10px_30px_-12px_rgb(23_42_58/0.6)]">
        {items.map((it) => {
          const aktif = path === it.href || (it.href === "/menu" && bagianMenu.includes(path));
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={aktif ? "page" : undefined}
              className={`flex flex-1 flex-col items-center gap-0.5 rounded-[1.4rem] py-2 text-sm font-bold transition-colors ${
                aktif ? "bg-api text-tinta" : "text-kertas/70 hover:text-kertas"
              }`}
            >
              <IkonNav href={it.href} />
              {it.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

const PILIHAN_TEMA: { t: Tema; label: string; ikon: React.ReactNode }[] = [
  {
    t: "terang",
    label: "Terang",
    ikon: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
      </>
    ),
  },
  { t: "gelap", label: "Gelap", ikon: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /> },
  {
    t: "sistem",
    label: "Ikuti HP",
    ikon: (
      <>
        <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
        <path d="M10.5 18.5h3" />
      </>
    ),
  },
];

/** Pilihan mode terang, gelap, atau ikut pengaturan HP. `diPanel` untuk dipakai di atas panel gelap. */
export function PilihTema({ diPanel = false, ringkas = false }: { diPanel?: boolean; ringkas?: boolean }) {
  const [tema, setTema] = useTema();
  return (
    <div
      role="radiogroup"
      aria-label="Tampilan"
      className={`grid grid-cols-3 gap-1 rounded-2xl p-1 ${diPanel ? "bg-white/8" : "bg-matras"}`}
    >
      {PILIHAN_TEMA.map((p) => {
        const aktif = tema === p.t;
        return (
          <button
            key={p.t}
            type="button"
            role="radio"
            aria-checked={aktif}
            aria-label={ringkas ? p.label : undefined}
            title={p.label}
            onClick={() => setTema(p.t)}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-sm font-bold transition-colors ${
              aktif
                ? diPanel
                  ? "bg-api text-tinta"
                  : "bg-kertas text-tinta shadow-sm"
                : diPanel
                  ? "text-kertas/60 hover:text-kertas"
                  : "text-tinta-2 hover:text-tinta"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {p.ikon}
            </svg>
            {!ringkas && p.label}
          </button>
        );
      })}
    </div>
  );
}

/** Figur anatomi abu-abu. Pengganti sementara GIF ExerciseDB (docs/06 Animasi Gerakan.md). */
export function Figur({ gerak = false, className = "" }: { gerak?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 120 160" className={className} aria-hidden="true">
      <ellipse cx="60" cy="152" rx="34" ry="4" fill="#172a3a" opacity="0.08" />
      <g className={gerak ? "figur-gerak" : ""} fill="none" stroke="var(--color-anatomi)" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="60" cy="22" r="11" fill="var(--color-anatomi)" stroke="none" />
        <path d="M60 36 L60 82" strokeWidth="16" />
        <path d="M54 42 L36 66 L28 46" strokeWidth="8" />
        <path d="M66 42 L84 66 L92 46" strokeWidth="8" />
        <path d="M55 84 L42 112 L46 146" strokeWidth="10" />
        <path d="M65 84 L78 112 L74 146" strokeWidth="10" />
        <path d="M54 52 L66 52 M54 62 L66 62 M54 72 L66 72" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

export function MoodPicker({
  value,
  onChange,
  label,
}: {
  value?: Mood;
  onChange: (m: Mood) => void;
  label: string;
}) {
  const arti = ["Capek banget", "Kurang semangat", "Biasa saja", "Lumayan", "Mantap"];
  return (
    <fieldset>
      <legend className="sr-only">{label}</legend>
      <div className="grid grid-cols-5 gap-2">
        {MOODS.map((m, i) => {
          const dipilih = value === m;
          return (
            <button
              key={m}
              type="button"
              onClick={() => onChange(m)}
              aria-pressed={dipilih}
              aria-label={arti[i]}
              className={`aspect-square rounded-2xl text-3xl transition-transform ${
                dipilih ? "scale-110 bg-tinta shadow-[0_6px_0_var(--color-api)]" : "bg-kertas hover:scale-105"
              }`}
            >
              {m}
            </button>
          );
        })}
      </div>
      <p className="mt-3 h-6 text-center text-tinta-2">{value ? arti[MOODS.indexOf(value)] : " "}</p>
    </fieldset>
  );
}

export function Tombol({
  children,
  onClick,
  disabled,
  varian = "utama",
  className = "",
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  varian?: "utama" | "kedua" | "api";
  className?: string;
  type?: "button" | "submit";
}) {
  const gaya = {
    utama: "bg-tinta text-kertas",
    kedua: "bg-kertas text-tinta",
    api: "bg-api text-tinta",
  }[varian];
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-2xl px-5 py-4 text-lg font-bold transition active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 ${gaya} ${className}`}
    >
      {children}
    </button>
  );
}

export function Api({ className = "", nyala = false }: { className?: string; nyala?: boolean }) {
  return (
    <svg viewBox="0 0 64 80" className={className} aria-hidden="true">
      <g className={nyala ? "api-nyala" : ""}>
        <path d="M32 2c4 13 20 21 20 41a20 20 0 0 1-40 0c0-11 6-16 9-23 2 8 5 11 8 11-3-11 0-20 3-29z" fill="var(--color-api)" />
        <path d="M32 40c2 6 9 9 9 17a9 9 0 0 1-18 0c0-5 3-7 4-10 1 3 2 4 3 4-1-4 0-8 2-11z" fill="#ffd67a" />
      </g>
    </svg>
  );
}
