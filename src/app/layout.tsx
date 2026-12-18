import type { Metadata } from "next";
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

export const metadata: Metadata = {
  title: "Virginia Apesteguia | Nutrición Deportiva & Antropometría ISAK II - Turnos Online",
  description:
    "Turnero online y presencial de la Lic. Virginia Apesteguia (@nutricion.mva). Especialista en nutrición deportiva, antropometría ISAK II y recomposición corporal en Bahía Blanca y modalidad online.",
  keywords: [
    "nutrición deportiva",
    "Virginia Apesteguia",
    "nutricion.mva",
    "antropometría ISAK II",
    "turnero nutricionista",
    "Bahía Blanca",
    "nutrición online",
    "plicometría",
    "rendimiento deportivo",
  ],
  openGraph: {
    title: "Lic. Virginia Apesteguia | Turnero Online - Nutrición Deportiva",
    description:
      "Reserva tu turno para consulta presencial en Bahía Blanca o asesoramiento nutricional online en minutos.",
    images: [
      {
        url: "/nutrition_hero_banner.jpg",
        width: 1200,
        height: 630,
        alt: "Virginia Apesteguia Nutrición Deportiva",
      },
    ],
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" data-scroll-behavior="smooth" className={`${jost.variable} ${sacramento.variable}`}>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </head>
      <body>
        {children}
        <KiwiChat />
      </body>
    </html>
  );
}
