"use client";

import { Maskot } from "@/components/Maskot";
import Link from "next/link";
import { useAkun, useWajibMasuk } from "@/components/Akun";
import { TabelSesi } from "@/components/Dasbor";
import { Kartu, Memuat, Shell } from "@/components/ui";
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
        {pemantau && a.rekan ? `${a.rekan.nama}'s history` : "Workout history"}
      </h1>

      {pemantau && !a.rekan ? (
        <p className="mt-4 rounded-3xl bg-kertas p-5 text-tinta-2">
          Riwayat muncul setelah kamu tersambung ke temanmu.{" "}
          <Link href="/atur#sambung" className="font-bold text-tinta underline">
            Masukkan kodenya
          </Link>
        </p>
      ) : sesi.length === 0 ? (
        <div className="mt-4 flex items-center gap-4 rounded-3xl bg-kertas p-5">
          <Maskot ekspresi="tidur" className="h-20 w-auto shrink-0" />
          <p className="text-tinta-2">Belum ada sesi. Sesi muncul di sini setelah latihan pertama dimulai.</p>
        </div>
      ) : (
        <>
          <dl className="mt-6 grid grid-cols-3 gap-4">
            <div className="rounded-3xl bg-kertas p-5">
              <dt className="text-sm text-tinta-2">Valid sessions</dt>
              <dd className="angka mt-3 text-4xl font-extrabold">{sah}</dd>
            </div>
            <div className="rounded-3xl bg-api-lembut p-5">
              <dt className="text-sm text-tinta-2">Training minutes</dt>
              <dd className="angka mt-3 text-4xl font-extrabold">{menit}</dd>
            </div>
            <div className="rounded-3xl bg-sah-lembut p-5">
              <dt className="text-sm text-tinta-2">Approved</dt>
              <dd className="angka mt-3 text-4xl font-extrabold">{sesi.filter((s) => s.status === "disetujui").length}</dd>
            </div>
          </dl>
          <Kartu judul={`Semua sesi (${sesi.length})`} id="judul-semua" className="mt-4">
            <TabelSesi list={sesi} />
          </Kartu>
        </>
      )}
    </Shell>
  );
}
