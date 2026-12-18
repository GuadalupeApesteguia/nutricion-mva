// Datos del consultorio y decisiones de negocio en UN solo lugar.
// La web, las páginas legales, el turnero y los mails leen de acá: no repetir estos datos a mano.
//
// Los valores en `null` son datos que NO conocemos y hay que completar. La interfaz oculta
// lo que está en `null` (no muestra un marcador roto). Ver docs/IMPLEMENTACION-AUDITORIA.md.

export interface Business {
  professionalName: string;
  degree: string;
  /** [COMPLETAR] Matrícula del Colegio de Nutricionistas de la Prov. de Buenos Aires, ej. "MP 1234". */
  matricula: string | null;
  /** [COMPLETAR] CUIT del prestador. */
  cuit: string | null;
  /**
   * [COMPLETAR] Título de posgrado real, si lo hay.
   * Solo poner títulos reconocidos por el Colegio de Nutricionistas de la Provincia de Buenos Aires.
   */
  postgraduateTitle: string | null;
  legalAddress: string;
  email: string;
  /** Dirección pública de la web (sin barra final). COMPLETAR cuando haya dominio propio. */
  siteUrl: string;
  whatsapp: string;
  whatsappDisplay: string;
  instagramHandle: string;
  instagramUrl: string;
  /** [COMPLETAR] N° de inscripción de la base en el Registro Nacional de Bases de Datos Personales (AAIP). */
  rnbdNumber: string | null;
  /** Cambia cada vez que se modifica /privacidad: obliga a volver a pedir el consentimiento. */
  privacyPolicyVersion: string;
  cancellationHours: number;
  /** [COMPLETAR] Honorarios por servicio, en ARS: { "primera-consulta-isak": 45000, ... } */
  prices: Record<string, number> | null;
  /** [COMPLETAR] true / false si se aceptan obras sociales o prepagas. */
  acceptsInsurance: boolean | null;
  /** Decisión de negocio. false = el DNI es opcional (lo más conservador: pedir menos datos). */
  dniRequired: boolean;
  /** Kiwi responde preguntas libres con IA (Google Gemini). Con false usa solo respuestas fijas. */
  kiwiAiEnabled: boolean;
  /** Pasar a true si algún día se cobra online: hace falta el botón de arrepentimiento (Disp. 954/2025). */
  onlinePaymentsEnabled: boolean;
  /** Anticipación mínima para reservar un turno de hoy, en minutos. */
  minLeadMinutes: number;
  /** Proveedores que procesan datos fuera de la Argentina (transferencia internacional). */
  dataProcessors: { name: string; purpose: string; country: string }[];
}

export const BUSINESS: Business = {
  professionalName: "Lic. Virginia Apesteguia",
  degree: "Licenciada en Nutrición",
  matricula: null,
  cuit: null,
  postgraduateTitle: null,
  legalAddress: "Paraguay 316, Planta Baja, Bahía Blanca, Buenos Aires",
  email: "nutricion.mva@gmail.com",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || "https://nutricion-mva.vercel.app",
  whatsapp: "5492915346270",
  whatsappDisplay: "+54 9 291 534-6270",
  instagramHandle: "@nutricion.mva",
  instagramUrl: "https://www.instagram.com/nutricion.mva/",
  rnbdNumber: null,
  privacyPolicyVersion: "2026-12-18",
  cancellationHours: 24,
  prices: null,
  acceptsInsurance: null,
  dniRequired: false,
  kiwiAiEnabled: true,
  onlinePaymentsEnabled: false,
  minLeadMinutes: 120,
  dataProcessors: [
    // COMPLETAR: confirmar la región real del proyecto de Supabase (Settings → General) y, si no es EE. UU., cambiarla acá.
    { name: "Supabase", purpose: "base de datos y acceso con Google", country: "Estados Unidos" },
    { name: "Vercel", purpose: "alojamiento de la web", country: "Estados Unidos y Brasil" },
    { name: "Google", purpose: "ingreso con tu cuenta de Google y asistente Kiwi (Gemini)", country: "Estados Unidos" },
    { name: "Resend", purpose: "envío de correos de confirmación", country: "Estados Unidos" },
  ],
};
