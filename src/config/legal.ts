// Textos legales que se muestran y se guardan tal cual.
// Si se cambia el texto de un consentimiento, hay que subir BUSINESS.privacyPolicyVersion
// para que se vuelva a pedir. Cada consentimiento guarda el hash (SHA-256) del texto exacto.
//
// Los marcados con "REVISIÓN LEGAL" los redactó el desarrollo: tienen que pasar por un abogado.
import { BUSINESS } from "./business";

/** Casilla al reservar un turno (texto literal indicado en la auditoría). */
export const CONSENT_TEXT =
  "Leí la [Política de privacidad](/privacidad) y doy mi consentimiento expreso para que la Lic. Virginia Apesteguia trate mis datos personales y de salud para organizar mis turnos y hacer mi seguimiento nutricional, y para que se guarden en servidores de Supabase, Vercel, Google y Resend fuera de la Argentina.";

// REVISIÓN LEGAL: variante para cuando el turno es de una persona menor de 18 años.
export const CONSENT_TEXT_MINOR =
  "Leí la [Política de privacidad](/privacidad) y doy mi consentimiento expreso, como madre, padre o responsable, para que la Lic. Virginia Apesteguia trate los datos personales y de salud de la persona menor a mi cargo para organizar sus turnos y hacer su seguimiento nutricional, y para que se guarden en servidores de Supabase, Vercel, Google y Resend fuera de la Argentina.";

// REVISIÓN LEGAL: casilla al entrar a "Mi espacio" (adaptación del texto anterior).
export const CONSENT_TEXT_PATIENT_AREA =
  "Leí la [Política de privacidad](/privacidad) y doy mi consentimiento expreso para que la Lic. Virginia Apesteguia trate mis datos personales y de salud para que yo pueda ver mis turnos y mediciones en Mi espacio, y para que se guarden en servidores de Supabase, Vercel, Google y Resend fuera de la Argentina.";

/** Qué texto vio la persona, según el contexto. */
export function consentTextFor(context: "booking" | "patient_area", isMinor: boolean): string {
  if (context === "patient_area") return CONSENT_TEXT_PATIENT_AREA;
  return isMinor ? CONSENT_TEXT_MINOR : CONSENT_TEXT;
}

/** Aviso informativo debajo del formulario de reserva. REVISIÓN LEGAL (texto de la auditoría). */
export function bookingInfoNotice(): string {
  const matricula = BUSINESS.matricula ? ` (${BUSINESS.matricula})` : "";
  return (
    `Responsable de los datos: ${BUSINESS.professionalName}${matricula}. ` +
    "Usamos estos datos para gestionar tu turno y tu seguimiento nutricional. " +
    "Nombre, celular y correo son obligatorios para poder confirmarte el turno; sin ellos no podemos reservarlo. " +
    `Podés ver, corregir o pedir que borremos tus datos escribiendo a ${BUSINESS.email}. ` +
    "Más info en la Política de privacidad."
  );
}

/** Leyenda de la AAIP, literal (art. 14 inc. 3, Ley 25.326). */
export const AAIP_LEGEND =
  "El titular de los datos personales tiene la facultad de ejercer el derecho de acceso a los mismos en forma gratuita a intervalos no inferiores a seis meses, salvo que se acredite un interés legítimo al efecto conforme lo establecido en el artículo 14, inciso 3 de la Ley N° 25.326. La AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, en su carácter de Órgano de Control de la Ley N° 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de protección de datos personales.";

/** Línea corta del pie de página. */
export const AAIP_FOOTER_LINE = "Tus datos están protegidos por la Ley 25.326. Órgano de control: AAIP.";

/** Plazos de respuesta que mostramos a quien pide sus datos. */
export const DATA_REQUEST_DEADLINES =
  "Te respondemos en un máximo de 10 días corridos (acceso) o 5 días hábiles (corrección o supresión).";

/** Conservación de la historia clínica (texto de la auditoría; Ley 26.529). */
export const RETENTION_TEXT =
  "Las mediciones, la anamnesis y las notas de consulta forman parte de tu historia clínica y, por la Ley 26.529, se conservan como mínimo 10 años desde la última actualización. Por eso, aunque pidas la baja, esos registros se conservan bloqueados y solo se usan para cumplir esa obligación. Los demás datos se borran cuando lo pidas.";

const MONTHS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

/** "2026-12-18" → "18 de diciembre de 2026" (la fecha de la política es su versión). */
export function policyDateLabel(version: string = BUSINESS.privacyPolicyVersion): string {
  const [y, m, d] = version.split("-").map(Number);
  return `${d} de ${MONTHS[m - 1]} de ${y}`;
}

/** Divide un texto con un enlace [texto](/ruta) en partes, para pintar el enlace sin usar HTML. */
export function splitLink(text: string): { before: string; label: string; href: string; after: string } | null {
  const m = text.match(/^([\s\S]*?)\[([^\]]+)\]\(([^)]+)\)([\s\S]*)$/);
  return m ? { before: m[1], label: m[2], href: m[3], after: m[4] } : null;
}
