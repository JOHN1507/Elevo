import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Tanpa env Supabase, app berjalan dalam mode demo dengan data di browser. */
export const MODE_DEMO = !url || !anon;

let client: SupabaseClient | null = null;

export function sb(): SupabaseClient {
  if (MODE_DEMO) throw new Error("Supabase belum dikonfigurasi.");
  client ??= createClient(url!, anon!, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return client;
}

export type Profil = {
  id: string;
  nama: string;
  peran: "teman" | "pemantau";
  jadwal_hari: number[];
  jadwal_jam: string;
  zona: string;
  /** Jam pengingat makan ("07:00:00"), null kalau mati. */
  makan_pagi?: string | null;
  makan_siang?: string | null;
  makan_malam?: string | null;
  kesehatan_at?: string | null;
  kesehatan_ya?: boolean | null;
  created_at?: string;
};

export type Pasangan = { teman_id: string; pemantau_id: string | null; kode: string };

/** Pesan error dari fungsi SQL (raise exception) tanpa awalan teknis. */
export function pesanError(e: unknown) {
  const m = (e as { message?: string })?.message ?? String(e);
  if (/failed to fetch|networkerror|load failed|fetch failed/i.test(m)) {
    return "Tidak bisa terhubung ke server. Periksa koneksi internet, lalu coba lagi.";
  }
  if (/email rate limit/i.test(m)) {
    return "Batas kirim email sudah tercapai. Server hanya bisa mengirim beberapa email per jam, jadi tunggu sekitar satu jam lalu coba lagi.";
  }
  if (/rate limit|too many/i.test(m)) return "Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.";
  if (/invalid login credentials/i.test(m)) return "Email atau password salah.";
  if (/email not confirmed/i.test(m)) return "Email belum dikonfirmasi. Buka email dari Supabase dan klik link konfirmasinya dulu.";
  if (/already registered|already exists/i.test(m)) return "Email ini sudah terdaftar. Pilih Masuk.";
  if (/password should be at least/i.test(m)) return "Password minimal 8 karakter.";
  return m.replace(/^.*?ERROR:\s*/, "");
}
