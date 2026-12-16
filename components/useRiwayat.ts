"use client";

import { useEffect, useState } from "react";
import { useAkun } from "@/components/Akun";
import { semuaSesi, type Sesi } from "@/lib/data";
import * as repo from "@/lib/repo";
import { pesanError } from "@/lib/supabase";

/**
 * Riwayat sesi orang yang latihan: milik sendiri kalau perannya teman,
 * milik teman yang dipantau kalau perannya pemantau. null selama memuat.
 */
export function useRiwayat(boleh: boolean) {
  const a = useAkun();
  const [sesi, setSesi] = useState<Sesi[] | null>(null);
  const [galat, setGalat] = useState("");
  const temanId = a.profil?.peran === "teman" ? a.profil.id : a.rekan?.id;

  useEffect(() => {
    if (a.demo) return setSesi(semuaSesi());
    if (!boleh) return;
    if (!temanId) return setSesi([]);
    repo
      .riwayat(temanId)
      .then(setSesi)
      .catch((e) => setGalat(pesanError(e)));
  }, [a.demo, boleh, temanId]);

  return { sesi, galat };
}
