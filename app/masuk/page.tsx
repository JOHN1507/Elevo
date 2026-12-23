"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAkun } from "@/components/Akun";
import { Api, Shell, Tombol } from "@/components/ui";
import { pesanError, sb } from "@/lib/supabase";

type Mode = "masuk" | "daftar" | "lupa" | "password-baru" | "cek-email";

const JUDUL: Record<Mode, string> = {
  masuk: "Masuk ke Elevo",
  daftar: "Buat akun Elevo",
  lupa: "Atur ulang password",
  "password-baru": "Password baru",
  "cek-email": "Cek emailmu",
};

const KOLOM = "mt-2 w-full rounded-2xl bg-kertas px-4 py-4 text-lg outline-none focus:ring-3 focus:ring-api";

export default function Masuk() {
  const a = useAkun();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("masuk");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const [info, setInfo] = useState("");

  // Tombol "Buat akun" di landing page membuka halaman ini dengan ?mode=daftar.
  useEffect(() => {
    if (new URLSearchParams(location.search).get("mode") === "daftar") setMode("daftar");
  }, []);

  // Link "atur ulang password" dari email membuka halaman ini dengan sesi pemulihan.
  useEffect(() => {
    if (a.demo) return;
    const { data } = sb().auth.onAuthStateChange((ev) => {
      if (ev === "PASSWORD_RECOVERY") setMode("password-baru");
    });
    return () => data.subscription.unsubscribe();
  }, [a.demo]);

  useEffect(() => {
    if (a.demo) router.replace("/");
    else if (!a.memuat && a.sesi && mode !== "password-baru") {
      router.replace(a.profil ? (a.profil.peran === "teman" ? "/" : "/pemantau") : "/atur");
    }
  }, [a.demo, a.memuat, a.sesi, a.profil, mode, router]);

  const ganti = (m: Mode) => {
    setMode(m);
    setGalat("");
    setInfo("");
  };

  const kirim = async (e: React.FormEvent) => {
    e.preventDefault();
    setSibuk(true);
    setGalat("");
    setInfo("");
    const kembali = `${location.origin}/masuk`;
    try {
      if (mode === "masuk") {
        const { error } = await sb().auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      } else if (mode === "daftar") {
        const { data, error } = await sb().auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: kembali },
        });
        if (error) throw error;
        // Tanpa sesi berarti email perlu dikonfirmasi dulu.
        if (!data.session) setMode("cek-email");
      } else if (mode === "lupa") {
        const { error } = await sb().auth.resetPasswordForEmail(email.trim(), { redirectTo: kembali });
        if (error) throw error;
        setInfo("Link atur ulang password sudah dikirim. Buka emailmu.");
      } else if (mode === "password-baru") {
        const { error } = await sb().auth.updateUser({ password });
        if (error) throw error;
        setInfo("Password baru tersimpan.");
        setMode("masuk");
        router.replace("/");
      }
    } catch (err) {
      setGalat(pesanError(err));
    }
    setSibuk(false);
  };

  const tombol = {
    masuk: ["Masuk", "Memeriksa…"],
    daftar: ["Buat akun", "Membuat akun…"],
    lupa: ["Kirim link", "Mengirim…"],
    "password-baru": ["Simpan password", "Menyimpan…"],
    "cek-email": ["", ""],
  }[mode];

  return (
    <Shell nav={false}>
      <div className="flex flex-1 flex-col justify-center">
        {mode === "masuk" || mode === "daftar" ? (
          <div className="matras-garis relative overflow-hidden rounded-[2rem] px-5 pt-5 pb-6 text-kertas">
            <Api nyala className="pointer-events-none absolute -right-3 -bottom-4 h-36 w-auto opacity-90" />
            <p className="angka text-4xl font-extrabold">Elevo</p>
            <p className="relative mt-10 pr-24 text-lg leading-snug">
              Latihan 20 menit di rumah. Foto jadi bukti, temanmu yang mengecek.
            </p>
          </div>
        ) : (
          <Api className="h-20 w-auto self-start" />
        )}
        <h1 className="angka mt-8 text-6xl font-extrabold">{JUDUL[mode]}</h1>

        {mode === "cek-email" ? (
          <div className="mt-6">
            <p className="text-lg">
              Kami kirim email konfirmasi ke <strong>{email}</strong>. Klik link di email itu sekali, lalu kembali ke sini
              dan masuk dengan email dan passwordmu.
            </p>
            <p className="mt-3 text-tinta-2">Tidak ada di kotak masuk? Cek folder Spam atau Promosi.</p>
            <Tombol className="mt-8 w-full" onClick={() => ganti("masuk")}>
              Ke halaman masuk
            </Tombol>
          </div>
        ) : (
          <form onSubmit={kirim} className="mt-6">
            {mode !== "password-baru" && (
              <>
                <label htmlFor="email" className="font-bold">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={KOLOM}
                />
              </>
            )}
            {mode !== "lupa" && (
              <>
                <label htmlFor="password" className="mt-5 block font-bold">
                  {mode === "password-baru" ? "Password baru" : "Password"}
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete={mode === "masuk" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={KOLOM}
                />
                {mode !== "masuk" && <p className="mt-2 text-tinta-2">Minimal 8 karakter.</p>}
              </>
            )}
            {galat && (
              <p className="mt-4 text-bata" role="alert">
                {galat}
              </p>
            )}
            {info && (
              <p className="mt-4 text-sah" role="status">
                {info}
              </p>
            )}
            <Tombol type="submit" disabled={sibuk} className="mt-6 w-full">
              {sibuk ? tombol[1] : tombol[0]}
            </Tombol>

            <div className="mt-5 flex flex-col items-center gap-1">
              {mode === "masuk" && (
                <>
                  <button type="button" onClick={() => ganti("daftar")} className="py-2 font-bold">
                    Belum punya akun? Daftar
                  </button>
                  <button type="button" onClick={() => ganti("lupa")} className="py-2 text-tinta-2">
                    Lupa password
                  </button>
                </>
              )}
              {(mode === "daftar" || mode === "lupa") && (
                <button type="button" onClick={() => ganti("masuk")} className="py-2 font-bold">
                  Sudah punya akun? Masuk
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </Shell>
  );
}
