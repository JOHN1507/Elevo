import { createHmac, timingSafeEqual } from "node:crypto";

function rahasia() {
  return process.env.WIDGET_SECRET || process.env.CRON_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
}

function tandaTangan(isi: string, kunci: string) {
  return createHmac("sha256", kunci).update(`elevo-widget-v1:${isi}`).digest().subarray(0, 16).toString("base64url");
}

/** Buat token stateless bertanda tangan HMAC untuk widget Android. */
export function buatTokenWidget(userId: string): string | null {
  const kunci = rahasia();
  if (!kunci) return null;
  const payload = Buffer.from(userId, "utf8").toString("base64url");
  const sig = tandaTangan(payload, kunci);
  return `${payload}.${sig}`;
}

/** Verifikasi token widget dan kembalikan userId jika valid. */
export function cekTokenWidget(token: string): string | null {
  const kunci = rahasia();
  if (!kunci || !token) return null;
  const bagian = token.trim().split(".");
  if (bagian.length !== 2) return null;
  const [payload, sig] = bagian;
  const benar = tandaTangan(payload, kunci);
  const a = Buffer.from(sig);
  const b = Buffer.from(benar);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const id = Buffer.from(payload, "base64url").toString("utf8");
    return /^[0-9a-f-]{36}$/i.test(id) ? id : null;
  } catch {
    return null;
  }
}
