"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAkun } from "@/components/Akun";
import { Api, Shell, Tombol } from "@/components/ui";
import { pesanError, sb } from "@/lib/supabase";

export default function Masuk() {
  const a = useAkun();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [kode, setKode] = useState("");
  const [tahap, setTahap] = useState<"email" | "kode">("email");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");

  useEffect(() => {
    if (a.demo) router.replace("/");
    else if (!a.memuat && a.sesi) router.replace(a.profil ? (a.profil.peran === "teman" ? "/" : "/pemantau") : "/atur");
  }, [a.demo, a.memuat, a.sesi, a.profil, router]);

  const kirimKode = async (e: React.FormEvent) => {
    e.preventDefault();
    setSibuk(true);
    setGalat("");
    const { error } = await sb().auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
    setSibuk(false);
    if (error) setGalat(pesanError(error));
    else setTahap("kode");
  };

  const cekKode = async (e: React.FormEvent) => {
    e.preventDefault();
    setSibuk(true);
    setGalat("");
    const { error } = await sb().auth.verifyOtp({ email: email.trim(), token: kode.trim(), type: "email" });
    setSibuk(false);
    if (error) setGalat("Kode salah atau sudah kedaluwarsa. Minta kode baru kalau perlu.");
  };

  return (
    <Shell nav={false}>
      <div className="flex flex-1 flex-col justify-center">
        <Api className="h-20 w-auto self-start" />
        <h1 className="angka mt-6 text-6xl font-extrabold">Masuk ke Elevo</h1>
        {tahap === "email" ? (
          <form onSubmit={kirimKode} className="mt-6">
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
              className="mt-2 w-full rounded-2xl bg-kertas px-4 py-4 text-lg outline-none focus:ring-3 focus:ring-api"
            />
            <p className="mt-2 text-tinta-2">Kami kirim kode masuk ke email ini. Tidak perlu password.</p>
            {galat && <p className="mt-3 text-bata">{galat}</p>}
            <Tombol type="submit" disabled={sibuk} className="mt-6 w-full">
              {sibuk ? "Mengirim kode…" : "Kirim kode"}
            </Tombol>
          </form>
        ) : (
          <form onSubmit={cekKode} className="mt-6">
            <label htmlFor="kode" className="font-bold">
              Kode dari email
            </label>
            <input
              id="kode"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              pattern="[0-9]{6,8}"
              value={kode}
              onChange={(e) => setKode(e.target.value.replace(/\D/g, ""))}
              className="angka mt-2 w-full rounded-2xl bg-kertas px-4 py-3 text-center text-5xl font-bold tracking-[0.3em] outline-none focus:ring-3 focus:ring-api"
            />
            <p className="mt-2 text-tinta-2">Dikirim ke {email}.</p>
            {galat && <p className="mt-3 text-bata">{galat}</p>}
            <Tombol type="submit" disabled={sibuk} className="mt-6 w-full">
              {sibuk ? "Memeriksa…" : "Masuk"}
            </Tombol>
            <button type="button" onClick={() => setTahap("email")} className="mt-4 w-full py-2 font-bold text-tinta-2">
              Ganti email
            </button>
          </form>
        )}
      </div>
    </Shell>
  );
}
