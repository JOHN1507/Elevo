import { sb } from "./supabase";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

export type StatusPush = "tidak-didukung" | "perlu-install" | "belum" | "aktif" | "ditolak" | "belum-dikonfigurasi";

function keUint8(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function iPhone() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent);
}

function terinstall() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
}

export async function statusPush(): Promise<StatusPush> {
  if (!VAPID) return "belum-dikonfigurasi";
  // iPhone: Web Push hanya jalan di iOS 16.4+ dan setelah app di-install ke Home Screen.
  if (iPhone() && !terinstall()) return "perlu-install";
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return "tidak-didukung";
  if (Notification.permission === "denied") return "ditolak";
  const reg = await navigator.serviceWorker.ready;
  return (await reg.pushManager.getSubscription()) ? "aktif" : "belum";
}

export async function nyalakanPush(userId: string): Promise<StatusPush> {
  if (!VAPID) return "belum-dikonfigurasi";
  const izin = await Notification.requestPermission();
  if (izin !== "granted") return "ditolak";
  const reg = await navigator.serviceWorker.ready;
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keUint8(VAPID) }));
  const j = sub.toJSON();
  const { error } = await sb()
    .from("push_sub")
    .upsert({ endpoint: sub.endpoint, user_id: userId, p256dh: j.keys!.p256dh, auth: j.keys!.auth });
  if (error) throw error;
  return "aktif";
}

export async function matikanPush() {
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  if (!sub) return;
  await sb().from("push_sub").delete().eq("endpoint", sub.endpoint);
  await sub.unsubscribe();
}
