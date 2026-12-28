import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/figtree";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nästa jobb",
  description: "Prata med en AI-coach som lär känna dig, hittar jobb i Platsbanken och skriver CV och personliga brev.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b5d4b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sv">
      <body>{children}</body>
    </html>
  );
}
