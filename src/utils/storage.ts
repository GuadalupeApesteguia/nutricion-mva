import { Appointment } from "@/types/booking";
import { NUTRITIONIST_INFO } from "@/data/services";

export function buildWhatsAppLink(appointment: Appointment): string {
  const modalityText =
    appointment.modality === "presencial"
      ? "📍 Presencial (Paraguay 316, Bahía Blanca)"
      : "💻 Online (Videollamada)";

  const message = `¡Hola Virginia! 👋 Ya tengo confirmado mi turno desde la web (Turno #${appointment.id}):

📋 *Detalle del Turno:*
• *Servicio:* ${appointment.serviceName}
• *Modalidad:* ${modalityText}
• *Fecha:* ${appointment.date}
• *Horario:* ${appointment.time} hs

👤 *Mis Datos:*
• *Nombre:* ${appointment.patient.fullName}
• *DNI:* ${appointment.patient.idNumber}
• *Teléfono:* ${appointment.patient.phone}
• *Objetivo / Deporte:* ${appointment.patient.sportOrGoal}
${appointment.patient.notes ? `• *Comentarios:* ${appointment.patient.notes}` : ""}

¡Quedo a disposición para cuando me envíes las pautas o el plan! Muchas gracias ✨`;

  return `https://wa.me/${NUTRITIONIST_INFO.whatsappNumber}?text=${encodeURIComponent(
    message
  )}`;
}

export function createGoogleCalendarUrl(appointment: Appointment): string {
  const [year, month, day] = appointment.date.split("-").map(Number);
  const [hours, minutes] = appointment.time.split(":").map(Number);

  const startDate = new Date(year, month - 1, day, hours, minutes);
  const endDate = new Date(startDate.getTime() + 60 * 60 * 1000); // 1 hora aprox

  const formatGDate = (d: Date) =>
    d.toISOString().replace(/-|:|\.\d\d\d/g, "");

  const title = encodeURIComponent(
    `Turno Nutrición: ${appointment.serviceName} - Lic. Virginia Apesteguia`
  );
  const details = encodeURIComponent(
    `Consulta con Lic. Virginia Apesteguia (@nutricion.mva).\nModalidad: ${
      appointment.modality === "presencial"
        ? "Presencial en Paraguay 316 PB, Bahía Blanca"
        : "Online por Videollamada"
    }\nContacto: ${NUTRITIONIST_INFO.whatsappDisplay}`
  );
  const location = encodeURIComponent(
    appointment.modality === "presencial"
      ? NUTRITIONIST_INFO.address
      : "Videollamada Google Meet"
  );

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${formatGDate(
    startDate
  )}/${formatGDate(endDate)}&details=${details}&location=${location}`;
}

export function downloadIcsFile(appointment: Appointment): void {
  const [year, month, day] = appointment.date.split("-").map(Number);
  const [hours, minutes] = appointment.time.split(":").map(Number);

  const startDate = new Date(year, month - 1, day, hours, minutes);
  const endDate = new Date(startDate.getTime() + 60 * 60 * 1000);

  const formatIcsDate = (d: Date) =>
    d.toISOString().replace(/-|:|\.\d\d\d/g, "");

  const icsContent = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Nutricion MVA//Turnero Online//ES",
    "BEGIN:VEVENT",
    `UID:${appointment.id}@nutricion.mva`,
    `DTSTAMP:${formatIcsDate(new Date())}`,
    `DTSTART:${formatIcsDate(startDate)}`,
    `DTEND:${formatIcsDate(endDate)}`,
    `SUMMARY:Turno Nutricional - Lic. Virginia Apesteguia`,
    `DESCRIPTION:${appointment.serviceName} (${appointment.modality})`,
    `LOCATION:${
      appointment.modality === "presencial"
        ? NUTRITIONIST_INFO.address
        : "Online"
    }`,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `turno-nutricion-mva-${appointment.date}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}
