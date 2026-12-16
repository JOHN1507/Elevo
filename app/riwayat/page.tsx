"use client";

import Link from "next/link";
import { useAkun, useWajibMasuk } from "@/components/Akun";
import { DaftarRiwayat } from "@/components/DaftarRiwayat";
import { Memuat, Shell } from "@/components/ui";
import { useRiwayat } from "@/components/useRiwayat";
import { STATUS_SAH } from "@/lib/data";

export default function Riwayat() {
  const a = useAkun();
  const boleh = useWajibMasuk();
  const { sesi, galat } = useRiwayat(boleh);

  if (galat) {
    return (
      <Shell>
        <p className="mt-20 text-bata">Riwayat tidak bisa dimuat: {galat}</p>
      </Shell>
    );
  }
  if (!boleh || !sesi) return <Memuat />;

  const pemantau = !a.demo && a.profil?.peran === "pemantau";
  const sah = sesi.filter((s) => STATUS_SAH.includes(s.status)).length;
  const menit = Math.round(
    sesi.filter((s) => STATUS_SAH.includes(s.status)).reduce((t, s) => t + s.durasi, 0) / 60,
  );

  return (
    <Shell>
      <h1 className="angka text-5xl font-extrabold">
        {pemantau && a.rekan ? `Riwayat ${a.rekan.nama}` : "Riwayat latihan"}
      </h1>

      {pemantau && !a.rekan ? (
        <p className="mt-4 rounded-3xl bg-kertas p-5 text-tinta-2">
          Riwayat muncul setelah kamu tersambung ke temanmu.{" "}
          <Link href="/atur#sambung" className="font-bold text-tinta underline">
            Masukkan kodenya
          </Link>
        </p>
      ) : sesi.length === 0 ? (
        <p className="mt-4 rounded-3xl bg-kertas p-5 text-tinta-2">
          Belum ada sesi. Sesi muncul di sini setelah latihan pertama dimulai.
        </p>
      ) : (
        <>
          <div className="lg:mt-8 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:items-start lg:gap-10">
          <dl className="mt-5 grid grid-cols-2 gap-3 lg:sticky lg:top-10 lg:mt-0 lg:grid-cols-1">
            <div className="rounded-3xl bg-kertas p-4">
              <dd className="angka text-5xl font-extrabold">{sah}</dd>
              <dt className="text-sm text-tinta-2">sesi sah</dt>
            </div>
            <div className="rounded-3xl bg-kertas p-4">
              <dd className="angka text-5xl font-extrabold">{menit}</dd>
              <dt className="text-sm text-tinta-2">menit latihan</dt>
            </div>
          </dl>
          <div className="lg:rounded-3xl lg:bg-kertas lg:px-6 lg:py-2">
            <DaftarRiwayat list={sesi} />
          </div>
          </div>
        </>
      )}
    </Shell>
  );
}
