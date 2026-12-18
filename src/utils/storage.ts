import { Appointment } from "@/types/booking";
import { NUTRITIONIST_INFO } from "@/data/services";
import { getService, venueFor } from "@/lib/availability";

/** Sede y dirección del turno ("Consultorio Calle Paraguay · Paraguay 316, Planta Baja, …"). */
function venueText(appointment: Appointment): string {
  const v = venueFor(appointment.date, appointment.modality);
  return v.address ? `${v.name} · ${v.address}` : v.name;
}

/** Hora de Argentina (UTC-3 todo el año), sin depender de la zona del navegador ni del servidor. */
function startAndEnd(appointment: Appointment): { start: Date; end: Date } {
  const start = new Date(`${appointment.date}T${appointment.time}:00-03:00`);
  const minutes = getService(appointment.serviceId)?.durationMinutes ?? 60;
  return { start, end: new Date(start.getTime() + minutes * 60 * 1000) };
}

export function buildWhatsAppLink(appointment: Appointment): string {
  const modalityText =
    appointment.modality === "presencial" ? `📍 ${venueText(appointment)}` : `💻 ${venueText(appointment)}`;

  const message = `¡Hola Virginia! 👋 Ya tengo confirmado mi turno desde la web (Turno #${appointment.id}):

📋 *Detalle del Turno:*
• *Servicio:* ${appointment.serviceName}
• *Modalidad:* ${modalityText}
• *Fecha:* ${appointment.date}
• *Horario:* ${appointment.time} hs

👤 *Mis Datos:*
• *Nombre:* ${appointment.patient.fullName}
${appointment.patient.idNumber ? `• *DNI:* ${appointment.patient.idNumber}\n` : ""}• *Teléfono:* ${appointment.patient.phone}
• *Objetivo / Deporte:* ${appointment.patient.sportOrGoal}
${appointment.patient.notes ? `• *Comentarios:* ${appointment.patient.notes}` : ""}

¡Quedo a disposición para cuando me envíes las pautas o el plan! Muchas gracias ✨`;

  return `https://wa.me/${NUTRITIONIST_INFO.whatsappNumber}?text=${encodeURIComponent(
    message
  )}`;
}

export function createGoogleCalendarUrl(appointment: Appointment): string {
  const { start: startDate, end: endDate } = startAndEnd(appointment);

  const formatGDate = (d: Date) =>
    d.toISOString().replace(/-|:|\.\d\d\d/g, "");

  const title = encodeURIComponent(
    `Turno Nutrición: ${appointment.serviceName} - Lic. Virginia Apesteguia`
  );
  const details = encodeURIComponent(
    `Consulta con Lic. Virginia Apesteguia (@nutricion.mva).\nModalidad: ${
      appointment.modality === "presencial" ? "Presencial" : "Online"
    }\nLugar: ${venueText(appointment)}\nContacto: ${NUTRITIONIST_INFO.whatsappDisplay}`
  );
  const venue = venueFor(appointment.date, appointment.modality);
  const location = encodeURIComponent(venue.address ?? "Videollamada Google Meet");

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${formatGDate(
    startDate
  )}/${formatGDate(endDate)}&details=${details}&location=${location}`;
}

export function downloadIcsFile(appointment: Appointment): void {
  const { start: startDate, end: endDate } = startAndEnd(appointment);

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
    `LOCATION:${venueFor(appointment.date, appointment.modality).address ?? "Online (Google Meet)"}`,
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
