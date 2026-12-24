// Service worker Elevo: cache aset, halaman offline, dan push notification.
const CACHE = "elevo-v30";
const HALAMAN = ["/", "/menu", "/progres", "/riwayat", "/saran", "/pemantau", "/atur", "/masuk"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(HALAMAN)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;

  // Aset build tidak pernah berubah isinya: ambil dari cache dulu.
  // Pendeteksi badan Nyala Beat (/mediapipe/<versi>/) juga tidak berubah: cukup diunduh sekali.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/mediapipe/") || /\.(png|svg|woff2?)$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
            return res;
          }),
      ),
    );
    return;
  }

  // Halaman: jaringan dulu, cache kalau offline.
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match("/"))),
    );
  }
});

self.addEventListener("push", (e) => {
  let data = { judul: "Elevo", isi: "", url: "/", ikon: "/icon-192.png", gambar: undefined };
  try {
    data = { ...data, ...e.data.json() };
  } catch {}
  e.waitUntil(
    self.registration.showNotification(data.judul, {
      body: data.isi,
      icon: data.ikon,
      // Gambar lebar hanya tampil di Android; iPhone dan iPad memakai ikon aplikasi.
      image: data.gambar,
      badge: "/icon-192.png",
      data: { url: data.url },
    }),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = e.notification.data?.url || "/";
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((ws) => {
      const w = ws.find((x) => "focus" in x);
      if (w) {
        w.navigate(url);
        return w.focus();
      }
      return self.clients.openWindow(url);
    }),
  );
});
