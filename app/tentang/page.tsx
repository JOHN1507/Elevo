"use client";

import Landing from "@/components/Landing";
import { useAkun } from "@/components/Akun";

export default function Tentang() {
  const a = useAkun();
  return <Landing tamu={!a.demo && !a.memuat && !a.sesi} />;
}
