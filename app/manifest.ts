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
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
