import type { Metadata, Viewport } from "next";
import { BUSINESS } from "@/config/business";
import { Jost, Sacramento } from "next/font/google";
import KiwiChat from "@/components/Kiwi/KiwiChat";
import "./globals.css";

// Letras del diseño: Jost para todo, Sacramento para "mva" y las palabras destacadas
const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-jost",
  display: "swap",
});
const sacramento = Sacramento({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-sacramento",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(BUSINESS.siteUrl),
  alternates: { canonical: "/" },
  title: "Virginia Apesteguia | Nutrición Deportiva & Antropometría ISAK II - Turnos Online",
  description:
    "Turnero online y presencial de la Lic. Virginia Apesteguia (@nutricion.mva). Nutrición deportiva, antropometría ISAK II y recomposición corporal en Bahía Blanca y modalidad online.",
  openGraph: {
    title: "Lic. Virginia Apesteguia | Turnero Online - Nutrición Deportiva",
    description:
      "Reserva tu turno para consulta presencial en Bahía Blanca o asesoramiento nutricional online en minutos.",
    images: [
      {
        url: "/og.jpg",
        width: 1200,
        height: 630,
        alt: "Virginia Apesteguia Nutrición Deportiva",
      },
    ],
    type: "website",
    locale: "es_AR",
    siteName: "Nutrición MVA",
    url: "/",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" data-scroll-behavior="smooth" className={`${jost.variable} ${sacramento.variable}`}>
      <body>
        {children}
        <KiwiChat />
      </body>
    </html>
  );
}
