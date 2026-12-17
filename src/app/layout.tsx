import type { Metadata } from "next";
import { headers } from "next/headers";
import { routing } from "@/i18n/routing";
import { Inter, Lora } from "next/font/google";
import "./globals.css";
import "./editorial-refresh.css";
import "./photography-workspaces.css";
import "./typography.css";
import "./gallery-workspaces.css";
import "./studio.css";

// Keep the existing CSS tokens so saved editorial preferences remain compatible.
const bodyFont = Inter({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const headingFont = Lora({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

/** Origen público: permite que los enlaces por idioma y el canónico salgan como direcciones absolutas. */
function publicOrigin(): URL | undefined {
  try {
    return new URL(process.env.NEXT_PUBLIC_APP_URL ?? "");
  } catch {
    return undefined;
  }
}

export const metadata: Metadata = {
  metadataBase: publicOrigin(),
  title: "Vera Solís — Fotografía",
  description: "Fotografía de bodas, sesiones y book profesional en Barcelona.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // next-intl anota cada petición con su idioma; así <html lang> coincide con /es, /en o /fr.
  const requested = (await headers()).get("x-next-intl-locale");
  const lang = routing.locales.find((locale) => locale === requested) ?? routing.defaultLocale;
  return (
    <html lang={lang} className={`${bodyFont.variable} ${headingFont.variable}`}>
      <head>
        {/* Paleta publicada (vacía si no se personalizó): archivo propio con revalidación, no una hoja de estilos del paquete. */}
        {/* eslint-disable-next-line @next/next/no-css-tags */}
        <link rel="stylesheet" href="/palette.css" />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
