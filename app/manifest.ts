import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Elevo",
    short_name: "Elevo",
    description: "Latihan bodyweight di rumah, dengan bukti dan teman yang memantau.",
    start_url: "/",
    display: "standalone",
    background_color: "#e3e9ed",
    theme_color: "#e3e9ed",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
