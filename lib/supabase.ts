import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Tanpa env Supabase, app berjalan dalam mode demo dengan data di browser. */
export const MODE_DEMO = !url || !anon;

let client: SupabaseClient | null = null;

export function sb(): SupabaseClient {
  if (MODE_DEMO) throw new Error("Supabase belum dikonfigurasi.");
  client ??= createClient(url!, anon!, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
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
};

export type Pasangan = { teman_id: string; pemantau_id: string | null; kode: string };

/** Pesan error dari fungsi SQL (raise exception) tanpa awalan teknis. */
export function pesanError(e: unknown) {
  const m = (e as { message?: string })?.message ?? String(e);
  if (/failed to fetch|networkerror|load failed|fetch failed/i.test(m)) {
    return "Tidak bisa terhubung ke server. Periksa koneksi internet, lalu coba lagi.";
  }
  if (/rate limit|too many/i.test(m)) return "Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.";
  return m.replace(/^.*?ERROR:\s*/, "");
}
