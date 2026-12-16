# Tech Stack
| Kebutuhan | Pakai |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| Styling | Tailwind CSS + shadcn/ui |
| PWA | Serwist (manifest + service worker) |
| Login, database, foto | Supabase (Auth, Postgres, Storage private) |
| Kamera | `getUserMedia` |
| Kompres foto | browser-image-compression |
| Animasi UI | Motion |
| Grafik berat dan mood | Recharts |
| Notifikasi | Web Push (VAPID) + Supabase Cron + Edge Function |
| Hosting | Vercel |

## Kenapa Next.js
- Web + API dalam satu project
- Vite + React: kirim notif butuh kode server terpisah
- SvelteKit: bagus, tapi contoh dan library lebih sedikit
- Flutter / React Native: kurang cocok, targetnya web yang bisa di-install

## Urutan pengerjaan
1. UI dengan data dummy (home, player WO, mood)
2. Timer + [[09 Aturan Sesi Sah]]
3. Supabase: login, database, upload foto
4. [[08 Kamera dan Upload]]
5. Dashboard pemantau + [[07 Streak dan Mood]]
6. PWA + [[03 Reminder]] paling terakhir
