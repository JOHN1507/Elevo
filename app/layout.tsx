import type { Metadata, Viewport } from "next";
import { Archivo, Saira } from "next/font/google";
import { AkunProvider } from "@/components/Akun";
import { Sambutan } from "@/components/Sambutan";
import { SKRIP_SAMBUT, SKRIP_TEMA } from "@/lib/tema-skrip";
import "./globals.css";

// Saira: huruf balap untuk judul dan angka, dipakai ringkas (75%) dan miring.
const saira = Saira({
  subsets: ["latin"],
  axes: ["wdth"],
  style: ["normal", "italic"],
  variable: "--font-saira",
});
// Archivo: grotesk atletis untuk teks biasa.
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
});

export const metadata: Metadata = {
  title: "Elevo",
  description: "Latihan bodyweight di rumah, dengan bukti dan teman yang memantau.",
  appleWebApp: { capable: true, title: "Elevo", statusBarStyle: "default" },
  icons: { apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e3e9ed" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1113" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${saira.variable} ${archivo.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SKRIP_TEMA + SKRIP_SAMBUT }} />
      </head>
      <body className="antialiased">
        <AkunProvider>{children}</AkunProvider>
        <Sambutan />
      </body>
    </html>
  );
}
