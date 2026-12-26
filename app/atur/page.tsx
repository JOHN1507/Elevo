"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAkun } from "@/components/Akun";
import { BagianWidget } from "@/components/BagianWidget";
import { Pil, PilihTema, Shell, Tombol } from "@/components/ui";
import { bacaDemo, simpanDemo, skriningBerlaku } from "@/lib/kesehatan";
import { NAMA_HARI } from "@/lib/data";
import { PENGINGAT_MAKAN, type WaktuMakan } from "@/lib/makan";
import {
  matikanPush,
  nyalakanPush,
  statusPush,
  type StatusPush,
} from "@/lib/push";
import { hapusSemuaFoto } from "@/lib/repo";
import { pesanError, sb } from "@/lib/supabase";

const URUT_HARI = [1, 2, 3, 4, 5, 6, 0];

export default function Atur() {
  const a = useAkun();
  const router = useRouter();

  useEffect(() => {
    if (!a.demo && !a.memuat && !a.sesi) router.replace("/masuk");
  }, [a.demo, a.memuat, a.sesi, router]);

  if (a.demo) return <AturDemo />;
  if (a.memuat || !a.sesi)
    return (
      <Shell nav={false}>
        <p className="mt-20 text-center text-tinta-2">Memuat…</p>
      </Shell>
    );
  if (!a.profil) return <BuatProfil />;

  return (
    <Shell lebar>
      <h1 className="angka text-5xl font-extrabold">Settings</h1>
      <p className="mt-1 text-tinta-2">
        {a.profil.nama},{" "}
        {a.profil.peran === "teman" ? "yang latihan" : "pemantau"}
      </p>
      <Kolom>
        <Blok>
          {a.profil.peran === "teman" ? <BagianTeman /> : <BagianPemantau />}
        </Blok>
        <Blok>
          <BagianNotif />
        </Blok>
        <Blok>
          <BagianWidget />
        </Blok>
        <Blok>
          <BagianMakan />
        </Blok>
        <Blok>
          <BagianTampilan />
        </Blok>
        {a.profil.peran === "teman" && (
          <Blok>
            <BagianKesehatan />
          </Blok>
        )}
        {a.profil.peran === "teman" && (
          <Blok>
            <BagianFoto />
          </Blok>
        )}
      </Kolom>
      <section className="mx-auto mt-10 w-full max-w-md">
        <Tombol
          varian="kedua"
          className="w-full"
          onClick={() => sb().auth.signOut()}
        >
          Keluar dari akun
        </Tombol>
        <p className="mt-2 text-center text-sm text-tinta-2">
          {a.sesi.user.email}
        </p>
      </section>
    </Shell>
  );
}

/** Dua kolom di tablet dan laptop: bagian-bagian mengalir seperti kolom koran, tidak terpotong di tengah. */
function Kolom({ children }: { children: React.ReactNode }) {
  return <div className="md:columns-2 md:gap-8">{children}</div>;
}

/** Satu bagian pengaturan. Jarak atasnya padding, karena margin bisa hilang di awal kolom. */
function Blok({ children }: { children: React.ReactNode }) {
  return (
    <div className="break-inside-avoid pt-10 [&>h2:first-child]:mt-0">
      {children}
    </div>
  );
}

/** Cek kesehatan PAR-Q+: hasil terakhir, dan tombol untuk mengisi ulang di latihan berikutnya. */
function BagianKesehatan({ demo = false }: { demo?: boolean }) {
  const a = useAkun();
  const [status, setStatus] = useState<{ at: string | null; ya: boolean | null } | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  useEffect(() => {
    setStatus(demo ? bacaDemo() : { at: a.profil?.kesehatan_at ?? null, ya: a.profil?.kesehatan_ya ?? null });
  }, [demo, a.profil]);
  if (!status) return null;
  const berlaku = skriningBerlaku(status.at);

  const ulangi = async () => {
    setSibuk(true);
    setGalat("");
    if (demo) {
      simpanDemo(null);
      setStatus({ at: null, ya: null });
    } else {
      const { error } = await sb().from("profiles").update({ kesehatan_at: null, kesehatan_ya: null }).eq("id", a.profil!.id);
      if (error) setGalat(pesanError(error));
      else await a.muatUlang();
    }
    setSibuk(false);
  };

  return (
    <>
      <Judul id="kesehatan">Health check</Judul>
      <p className="mt-1 text-tinta-2">Delapan pertanyaan sebelum latihan pertama, diulang setahun sekali.</p>
      <div className="mt-3 rounded-3xl bg-kertas p-4">
        {!berlaku ? (
          <p>Belum diisi. Pertanyaannya muncul di awal latihan berikutnya.</p>
        ) : (
          <>
            <p className="flex items-center justify-between gap-3">
              <span className="font-bold">
                Diisi {new Date(status.at!).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
              </span>
              <Pil warna={status.ya ? "bata" : "sah"}>{status.ya ? "Tanya dokter" : "Siap"}</Pil>
            </p>
            <p className="mt-1 text-sm text-tinta-2">
              {status.ya
                ? "Latihan selalu dimulai dengan versi tanpa lompat. Kalau dokter sudah mengizinkan, isi ulang."
                : "Kalau kondisimu berubah, misalnya baru cedera atau hamil, isi ulang."}
            </p>
            <Tombol varian="kedua" className="mt-3 w-full" disabled={sibuk} onClick={ulangi}>
              {sibuk ? "Menyimpan…" : "Isi ulang di latihan berikutnya"}
            </Tombol>
          </>
        )}
        {galat && (
          <p className="mt-2 text-bata" role="alert">
            {galat}
          </p>
        )}
      </div>
    </>
  );
}

function Judul({ children, id }: { children: React.ReactNode; id?: string }) {
  return (
    <h2 id={id} className="angka mt-10 scroll-mt-6 text-3xl font-extrabold">
      {children}
    </h2>
  );
}

function BagianTampilan() {
  return (
    <>
      <Judul id="tampilan">Appearance</Judul>
      <p className="mt-1 text-tinta-2">
        Mode gelap lebih nyaman untuk latihan pagi buta atau malam hari.
      </p>
      <div className="mt-3 rounded-3xl bg-kertas p-3">
        <PilihTema />
      </div>
    </>
  );
}

function BuatProfil() {
  const a = useAkun();
  const [nama, setNama] = useState("");
  const [peran, setPeran] = useState<"teman" | "pemantau">("teman");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSibuk(true);
    const zona =
      Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Jakarta";
    const { error } = await sb()
      .from("profiles")
      .insert({ id: a.sesi!.user.id, nama: nama.trim(), peran, zona });
    if (!error && peran === "teman")
      await sb().from("pasangan").insert({ teman_id: a.sesi!.user.id });
    setSibuk(false);
    if (error) return setGalat(pesanError(error));
    await a.muatUlang();
  };

  return (
    <Shell nav={false}>
      <form onSubmit={simpan} className="flex flex-1 flex-col">
        <h1 className="angka mt-6 text-6xl font-extrabold">Kenalan dulu</h1>
        <label htmlFor="nama" className="mt-8 font-bold">
          Nama panggilan
        </label>
        <input
          id="nama"
          required
          maxLength={40}
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          className="mt-2 rounded-2xl bg-kertas px-4 py-4 text-lg outline-none focus:ring-3 focus:ring-api"
        />
        <fieldset className="mt-8">
          <legend className="font-bold">Kamu di Elevo sebagai</legend>
          <div className="mt-2 grid gap-2">
            {(
              [
                ["teman", "Yang latihan", "Ikuti gerakan, kirim foto bukti."],
                [
                  "pemantau",
                  "Pemantau",
                  "Cek sesi temanmu, setujui atau minta ulang.",
                ],
              ] as const
            ).map(([v, judul, ket]) => (
              <label
                key={v}
                className={`cursor-pointer rounded-2xl p-4 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-api ${
                  peran === v ? "bg-tinta text-kertas" : "bg-kertas"
                }`}
              >
                <input
                  type="radio"
                  name="peran"
                  className="sr-only"
                  checked={peran === v}
                  onChange={() => setPeran(v)}
                />
                <span className="block font-bold">{judul}</span>
                <span
                  className={peran === v ? "text-kertas/70" : "text-tinta-2"}
                >
                  {ket}
                </span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-sm text-tinta-2">
            Peran tidak bisa diganti setelah disimpan.
          </p>
        </fieldset>
        {galat && <p className="mt-4 text-bata">{galat}</p>}
        <Tombol
          type="submit"
          disabled={sibuk || !nama.trim()}
          className="mt-auto"
        >
          Simpan
        </Tombol>
      </form>
    </Shell>
  );
}

function BagianTeman() {
  const a = useAkun();
  const p = a.profil!;
  const [hari, setHari] = useState<number[]>(p.jadwal_hari);
  const [jam, setJam] = useState(p.jadwal_jam.slice(0, 5));
  const [info, setInfo] = useState("");

  const simpan = async () => {
    const { error } = await sb()
      .from("profiles")
      .update({ jadwal_hari: hari, jadwal_jam: jam })
      .eq("id", p.id);
    setInfo(error ? pesanError(error) : "Jadwal tersimpan.");
    if (!error) a.muatUlang();
  };

  return (
    <>
      <Judul id="jadwal">Workout schedule</Judul>
      <p className="mt-1 text-tinta-2">
        Hari di luar jadwal jadi rest day dan tidak memutus streak.
      </p>
      <div className="mt-3 grid grid-cols-7 gap-1.5">
        {URUT_HARI.map((h) => {
          const on = hari.includes(h);
          return (
            <button
              key={h}
              type="button"
              aria-pressed={on}
              onClick={() =>
                setHari((x) =>
                  on ? x.filter((y) => y !== h) : [...x, h].sort(),
                )
              }
              className={`aspect-square rounded-xl text-sm font-bold ${on ? "bg-tinta text-api" : "border-2 border-dashed border-anatomi text-tinta-2"}`}
            >
              {NAMA_HARI[h]}
            </button>
          );
        })}
      </div>
      <label className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-kertas px-4 py-3">
        <span className="font-bold">Jam mulai</span>
        <input
          type="time"
          value={jam}
          onChange={(e) => setJam(e.target.value)}
          className="angka bg-transparent text-3xl font-bold"
        />
      </label>
      <Tombol className="mt-3 w-full" onClick={simpan} disabled={!hari.length}>
        Simpan jadwal
      </Tombol>
      {info && (
        <p className="mt-2 text-tinta-2" role="status">
          {info}
        </p>
      )}

      <Judul id="pemantau">Monitor</Judul>
      {a.rekan ? (
        <p className="mt-2 rounded-2xl bg-kertas p-4">
          Dipantau oleh <strong>{a.rekan.nama}</strong>. Dia bisa melihat sesi,
          berat, mood, dan fotomu.
        </p>
      ) : a.pasangan ? (
        <div className="mt-2 rounded-2xl bg-kertas p-4">
          <p className="text-tinta-2">
            Berikan kode ini ke pemantaumu. Dia memasukkannya di Pengaturan.
          </p>
          <p className="angka mt-2 text-6xl font-extrabold tracking-widest">
            {a.pasangan.kode}
          </p>
          <p className="mt-2 text-sm text-tinta-2">
            Dengan memberikan kode, kamu setuju pemantau melihat foto latihanmu.
            Foto bisa kamu hapus kapan saja.
          </p>
        </div>
      ) : (
        <Tombol
          className="mt-2 w-full"
          onClick={async () => {
            await sb().from("pasangan").insert({ teman_id: p.id });
            a.muatUlang();
          }}
        >
          Buat kode pemantau
        </Tombol>
      )}
      {a.rekan && (
        <button
          type="button"
          className="mt-2 text-sm font-bold text-bata"
          onClick={async () => {
            if (
              !confirm(
                `Putuskan ${a.rekan!.nama} sebagai pemantau? Kamu akan dapat kode baru.`,
              )
            )
              return;
            await sb().from("pasangan").delete().eq("teman_id", p.id);
            await sb().from("pasangan").insert({ teman_id: p.id });
            a.muatUlang();
          }}
        >
          Putuskan pemantau
        </button>
      )}
    </>
  );
}

function BagianPemantau() {
  const a = useAkun();
  const [kode, setKode] = useState("");
  const [galat, setGalat] = useState("");

  if (a.rekan) {
    return (
      <>
        <Judul id="sambung">Your partner</Judul>
        <p className="mt-2 rounded-2xl bg-kertas p-4">
          Kamu memantau <strong>{a.rekan.nama}</strong>.
        </p>
      </>
    );
  }
  return (
    <>
      <Judul id="sambung">Connect to your partner</Judul>
      <form
        className="mt-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setGalat("");
          const { error } = await sb().rpc("sambungkan", { kode_input: kode });
          if (error) setGalat(pesanError(error));
          else a.muatUlang();
        }}
      >
        <label htmlFor="kode" className="text-tinta-2">
          Minta kode 6 huruf dari temanmu. Kodenya ada di Pengaturan miliknya.
        </label>
        <input
          id="kode"
          required
          maxLength={6}
          value={kode}
          onChange={(e) => setKode(e.target.value.toUpperCase())}
          className="angka mt-2 w-full rounded-2xl bg-kertas px-4 py-3 text-center text-5xl font-bold tracking-widest outline-none focus:ring-3 focus:ring-api"
        />
        {galat && <p className="mt-2 text-bata">{galat}</p>}
        <Tombol type="submit" className="mt-3 w-full">
          Sambungkan
        </Tombol>
      </form>
    </>
  );
}

const TEKS_PUSH: Record<StatusPush, string> = {
  aktif: "Notifikasi menyala di perangkat ini.",
  belum: "Notifikasi belum menyala di perangkat ini.",
  ditolak:
    "Notifikasi diblokir. Izinkan lewat pengaturan browser, lalu muat ulang halaman.",
  "perlu-install":
    "Di iPhone, notifikasi butuh iOS 16.4 ke atas dan Elevo harus di-install dulu: buka di Safari, ketuk Bagikan, lalu Tambahkan ke Layar Utama.",
  "tidak-didukung": "Browser ini tidak mendukung notifikasi.",
  "belum-dikonfigurasi":
    "Notifikasi belum dikonfigurasi di server (kunci VAPID belum diisi).",
};

function BagianNotif() {
  const a = useAkun();
  const [st, setSt] = useState<StatusPush | null>(null);
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    statusPush()
      .then(setSt)
      .catch(() => setSt("tidak-didukung"));
  }, []);

  return (
    <>
      <Judul id="notif">Notifications</Judul>
      <p className="mt-2 text-tinta-2">{st ? TEKS_PUSH[st] : "Memeriksa…"}</p>
      {(st === "belum" || st === "aktif") && (
        <Tombol
          className="mt-3 w-full"
          varian={st === "aktif" ? "kedua" : "utama"}
          disabled={sibuk}
          onClick={async () => {
            setSibuk(true);
            try {
              if (st === "aktif") {
                await matikanPush();
                setSt("belum");
              } else setSt(await nyalakanPush(a.sesi!.user.id));
            } catch {
              setSt("tidak-didukung");
            }
            setSibuk(false);
          }}
        >
          {st === "aktif" ? "Matikan notifikasi" : "Nyalakan notifikasi"}
        </Tombol>
      )}
    </>
  );
}

function BagianFoto() {
  const a = useAkun();
  const [info, setInfo] = useState("");
  return (
    <>
      <Judul id="foto">Photos</Judul>
      <p className="mt-2 text-tinta-2">
        Foto disimpan privat dan otomatis terhapus setelah 6 bulan. Hanya kamu
        dan pemantaumu yang bisa melihatnya.
      </p>
      <button
        type="button"
        className="mt-3 w-full rounded-2xl border-2 border-bata py-3 font-bold text-bata"
        onClick={async () => {
          if (
            !confirm("Hapus semua foto latihanmu? Ini tidak bisa dibatalkan.")
          )
            return;
          try {
            const n = await hapusSemuaFoto(a.profil!.id);
            setInfo(`${n} foto dihapus.`);
          } catch (e) {
            setInfo(pesanError(e));
          }
        }}
      >
        Hapus semua fotoku
      </button>
      {info && (
        <p className="mt-2 text-tinta-2" role="status">
          {info}
        </p>
      )}
    </>
  );
}

const KUNCI_MAKAN_DEMO = "elevo.makan";
type JamMakan = Record<WaktuMakan, string | null>;

/** Pengingat makan: tiga saklar dengan jamnya. Di mode demo hanya disimpan di browser. */
function BagianMakan({ demo = false }: { demo?: boolean }) {
  const a = useAkun();
  const p = a.profil;
  const [jam, setJam] = useState<JamMakan>(() => ({
    pagi: p?.makan_pagi?.slice(0, 5) ?? null,
    siang: p?.makan_siang?.slice(0, 5) ?? null,
    malam: p?.makan_malam?.slice(0, 5) ?? null,
  }));
  // Jam terakhir yang dipilih tetap diingat saat saklar dimatikan, supaya tidak balik ke bawaan.
  const [ingat, setIngat] = useState<Record<WaktuMakan, string>>(
    () =>
      Object.fromEntries(
        PENGINGAT_MAKAN.map((m) => [m.id, jam[m.id] ?? m.bawaan]),
      ) as Record<WaktuMakan, string>,
  );
  const [st, setSt] = useState<StatusPush | null>(null);
  const [info, setInfo] = useState("");
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    if (demo) {
      const simpanan = JSON.parse(
        localStorage.getItem(KUNCI_MAKAN_DEMO) ?? "null",
      ) as JamMakan | null;
      if (simpanan) setJam(simpanan);
      return;
    }
    statusPush()
      .then(setSt)
      .catch(() => setSt("tidak-didukung"));
  }, [demo]);

  const simpan = async () => {
    setSibuk(true);
    if (demo) {
      localStorage.setItem(KUNCI_MAKAN_DEMO, JSON.stringify(jam));
      setInfo("Tersimpan di browser ini.");
    } else {
      const { error } = await sb()
        .from("profiles")
        .update({
          makan_pagi: jam.pagi,
          makan_siang: jam.siang,
          makan_malam: jam.malam,
        })
        .eq("id", p!.id);
      setInfo(error ? pesanError(error) : "Pengingat makan tersimpan.");
      if (!error) a.muatUlang();
    }
    setSibuk(false);
  };

  const adaYangNyala = Object.values(jam).some(Boolean);

  return (
    <>
      <Judul id="makan">Meal reminders</Judul>
      <p className="mt-1 text-tinta-2">
        Notifikasi kecil di jam makan, isinya satu tips dari halaman Food.
      </p>
      <ul className="mt-3 divide-y divide-garis rounded-3xl bg-kertas px-4">
        {PENGINGAT_MAKAN.map((m) => {
          const nyala = jam[m.id] !== null;
          return (
            <li key={m.id} className="flex items-center gap-3 py-3">
              <button
                type="button"
                role="switch"
                aria-checked={nyala}
                aria-label={`Pengingat ${m.nama}`}
                onClick={() => {
                  setInfo("");
                  setJam((j) => ({ ...j, [m.id]: nyala ? null : ingat[m.id] }));
                }}
                className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${nyala ? "bg-sah" : "bg-anatomi/40"}`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-white shadow transition-transform ${nyala ? "translate-x-6" : ""}`}
                />
              </button>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{m.nama}</span>
                <span className="block text-sm text-tinta-2">
                  {nyala ? "On" : "Off"}
                </span>
              </span>
              <input
                type="time"
                aria-label={`Jam ${m.nama}`}
                value={jam[m.id] ?? ingat[m.id]}
                disabled={!nyala}
                onChange={(e) => {
                  setInfo("");
                  const v = e.target.value;
                  setIngat((x) => ({ ...x, [m.id]: v }));
                  setJam((j) => ({ ...j, [m.id]: v }));
                }}
                className="angka bg-transparent text-right text-2xl font-bold disabled:opacity-35"
              />
            </li>
          );
        })}
      </ul>
      {demo ? (
        <p className="mt-2 text-sm text-tinta-2">
          Di mode demo, pengingat hanya disimpan di browser ini dan tidak
          dikirim.
        </p>
      ) : (
        adaYangNyala &&
        st &&
        st !== "aktif" && (
          <p className="mt-2 rounded-2xl bg-api-lembut p-3 text-sm">
            Notifikasi di perangkat ini belum menyala, jadi pengingat belum bisa
            masuk. Nyalakan dulu di bagian{" "}
            <a href="#notif" className="font-bold underline">
              Notifications
            </a>
            .
          </p>
        )
      )}
      <Tombol className="mt-3 w-full" onClick={simpan} disabled={sibuk}>
        Simpan pengingat makan
      </Tombol>
      {info && (
        <p className="mt-2 text-tinta-2" role="status">
          {info}
        </p>
      )}
    </>
  );
}

function AturDemo() {
  return (
    <Shell lebar>
      <h1 className="angka text-5xl font-extrabold">Settings</h1>
      <Kolom>
        <Blok>
          <h2 className="angka text-3xl font-extrabold">Demo mode</h2>
          <p className="mt-3 rounded-2xl bg-kertas p-4">
            Elevo sedang berjalan dalam mode demo. Data hanya tersimpan di
            browser ini dan tidak terkirim ke pemantau.
          </p>
          <p className="mt-4 text-tinta-2">
            Untuk login, pairing, upload foto, dan notifikasi, isi variabel
            Supabase dan VAPID seperti di file
            <code className="mx-1 rounded bg-kertas px-1.5">.env.example</code>,
            lalu jalankan ulang app.
          </p>
          <Tombol
            varian="kedua"
            className="mt-6 w-full"
            onClick={() => {
              if (
                !confirm("Hapus semua sesi demo yang tersimpan di browser ini?")
              )
                return;
              localStorage.removeItem("elevo.sesi");
              localStorage.removeItem("elevo.status");
              location.href = "/";
            }}
          >
            Hapus data demo
          </Tombol>
        </Blok>
        <Blok>
          <BagianTampilan />
        </Blok>
        <Blok>
          <BagianWidget demo />
        </Blok>
        <Blok>
          <BagianMakan demo />
        </Blok>
        <Blok>
          <BagianKesehatan demo />
        </Blok>
      </Kolom>
    </Shell>
  );
}
