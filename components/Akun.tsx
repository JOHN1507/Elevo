"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { kirimAntrean } from "@/lib/repo";
import { MODE_DEMO, sb, type Pasangan, type Profil } from "@/lib/supabase";
import { pantauTemaSistem } from "@/lib/tema";

type Akun = {
  demo: boolean;
  memuat: boolean;
  sesi: Session | null;
  profil: Profil | null;
  pasangan: Pasangan | null;
  /** Profil pasangan: pemantau bagi teman, teman bagi pemantau. */
  rekan: Profil | null;
  muatUlang: () => Promise<void>;
};

const Ctx = createContext<Akun>({
  demo: true,
  memuat: false,
  sesi: null,
  profil: null,
  pasangan: null,
  rekan: null,
  muatUlang: async () => {},
});

export function useAkun() {
  return useContext(Ctx);
}

export function AkunProvider({ children }: { children: React.ReactNode }) {
  const [sesi, setSesi] = useState<Session | null>(null);
  const [profil, setProfil] = useState<Profil | null>(null);
  const [pasangan, setPasangan] = useState<Pasangan | null>(null);
  const [rekan, setRekan] = useState<Profil | null>(null);
  const [memuat, setMemuat] = useState(!MODE_DEMO);

  const muat = useCallback(async (s: Session | null) => {
    setSesi(s);
    if (!s) {
      setProfil(null);
      setPasangan(null);
      setRekan(null);
      setMemuat(false);
      return;
    }
    const uid = s.user.id;
    const kunci = `elevo.akun.${uid}`;
    try {
      const { data: p, error: e1 } = await sb().from("profiles").select("*").eq("id", uid).maybeSingle();
      const { data: pas, error: e2 } = await sb()
        .from("pasangan")
        .select("*")
        .or(`teman_id.eq.${uid},pemantau_id.eq.${uid}`)
        .maybeSingle();
      if (e1 || e2) throw e1 ?? e2;
      const idRekan = pas ? (pas.teman_id === uid ? pas.pemantau_id : pas.teman_id) : null;
      const { data: r } = idRekan
        ? await sb().from("profiles").select("*").eq("id", idRekan).maybeSingle()
        : { data: null };
      setProfil(p);
      setPasangan(pas);
      setRekan(r);
      localStorage.setItem(kunci, JSON.stringify({ p, pas, r }));
    } catch {
      // Offline: pakai data akun terakhir yang tersimpan di perangkat.
      const simpan = JSON.parse(localStorage.getItem(kunci) ?? "null");
      if (simpan) {
        setProfil(simpan.p);
        setPasangan(simpan.pas);
        setRekan(simpan.r);
      }
    }
    setMemuat(false);
  }, []);

  useEffect(() => pantauTemaSistem(), []);

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    if (MODE_DEMO) return;
    sb().auth.getSession().then(({ data }) => muat(data.session));
    const { data: l } = sb().auth.onAuthStateChange((ev, s) => {
      if (ev === "SIGNED_IN" || ev === "SIGNED_OUT") muat(s);
    });
    // Foto yang gagal terunggah dicoba lagi saat online.
    const coba = () => kirimAntrean().catch(() => {});
    window.addEventListener("online", coba);
    coba();
    return () => {
      l.subscription.unsubscribe();
      window.removeEventListener("online", coba);
    };
  }, [muat]);

  const muatUlang = useCallback(async () => {
    if (MODE_DEMO) return;
    const { data } = await sb().auth.getSession();
    await muat(data.session);
  }, [muat]);

  return (
    <Ctx.Provider value={{ demo: MODE_DEMO, memuat, sesi, profil, pasangan, rekan, muatUlang }}>{children}</Ctx.Provider>
  );
}

/**
 * Halaman yang butuh login. Di mode demo selalu lolos.
 * Mengembalikan true kalau halaman boleh ditampilkan.
 */
export function useWajibMasuk(peran?: "teman" | "pemantau", tamuBoleh = false) {
  const a = useAkun();
  const router = useRouter();
  const siap = a.demo || (!a.memuat && !!a.sesi && !!a.profil && (!peran || a.profil.peran === peran));
  useEffect(() => {
    if (a.demo || a.memuat) return;
    if (!a.sesi) {
      if (!tamuBoleh) router.replace("/masuk");
    }
    else if (!a.profil) router.replace("/atur");
    else if (peran && a.profil.peran !== peran) router.replace(a.profil.peran === "teman" ? "/" : "/pemantau");
  }, [a.demo, a.memuat, a.sesi, a.profil, peran, tamuBoleh, router]);
  return siap;
}
