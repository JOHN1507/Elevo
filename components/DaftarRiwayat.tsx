import type { Sesi } from "@/lib/data";

export const STATUS: Record<Sesi["status"], { teks: string; gaya: string }> = {
  menunggu: { teks: "Perlu dicek", gaya: "bg-api-lembut text-api-teks" },
  disetujui: { teks: "Disetujui", gaya: "bg-sah-lembut text-sah" },
  diulang: { teks: "Diminta ulang", gaya: "bg-bata-lembut text-bata" },
  berjalan: { teks: "Belum selesai", gaya: "bg-matras text-tinta-2" },
  tidak_sah: { teks: "Tidak sah", gaya: "bg-bata-lembut text-bata" },
};

export function jam(iso: string) {
  return new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

export function tgl(iso: string, panjang = false) {
  return new Date(iso).toLocaleDateString(
    "id-ID",
    panjang ? { weekday: "long", day: "numeric", month: "long" } : { day: "numeric", month: "short" },
  );
}

export function DaftarRiwayat({ list }: { list: Sesi[] }) {
  return (
    <ul className="mt-3 divide-y divide-tinta/10 lg:mt-0">
      {list.map((s) => (
        <li key={s.id} className="flex items-center gap-3 py-3">
          <div className="w-14 shrink-0">
            <p className="font-bold">{tgl(s.tanggal)}</p>
            <p className="text-sm text-tinta-2">{jam(s.tanggal)}</p>
          </div>
          <p className="flex-1 text-sm text-tinta-2">
            Program {s.program}
            {s.status !== "berjalan" && s.status !== "tidak_sah" && `, ${Math.round(s.durasi / 60)} menit`}
            {s.berat !== null && `, ${s.berat.toFixed(1)} kg`}
          </p>
          <p className="text-lg" aria-label={`Mood ${s.moodAwal} jadi ${s.moodAkhir}`}>
            {s.moodAwal}
            {s.status === "tidak_sah" || s.status === "berjalan" ? "" : s.moodAkhir}
          </p>
          <span className={`rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ${STATUS[s.status].gaya}`}>
            {STATUS[s.status].teks}
          </span>
        </li>
      ))}
    </ul>
  );
}
