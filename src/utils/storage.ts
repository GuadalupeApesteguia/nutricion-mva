import { Appointment } from "@/types/booking";
import { NUTRITIONIST_INFO } from "@/data/services";

export const STORAGE_KEY = "nutricion_mva_appointments";

// Evento que avisa a la página que los turnos guardados cambiaron
// (lo escucha el hook useStoredAppointments).
export const APPOINTMENTS_CHANGED_EVENT = "mva:appointments-changed";

function notifyChange() {
  window.dispatchEvent(new Event(APPOINTMENTS_CHANGED_EVENT));
}

const SEED_APPOINTMENTS: Appointment[] = [
  {
    id: "mva-101",
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    serviceId: "primera-consulta-isak",
    serviceName: "Primera Consulta + Antropometría ISAK II",
    modality: "presencial",
    date: new Date(Date.now() + 86400000).toISOString().split("T")[0],
    time: "09:30",
    patient: {
      fullName: "Martín Benítez",
      phone: "+54 9 291 445-8921",
      email: "martin.benitez@gmail.com",
      idNumber: "38.940.123",
      sportOrGoal: "Crossfit y aumento de masa muscular",
      notes: "Competencia regional en 2 meses.",
    },
    status: "confirmado",
  },
  {
    id: "mva-102",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    serviceId: "consulta-online",
    serviceName: "Consulta Nutricional Online",
    modality: "online",
    date: new Date(Date.now() + 86400000 * 2).toISOString().split("T")[0],
    time: "15:00",
    patient: {
      fullName: "Camila Fernández",
      phone: "+54 9 11 5821-3344",
      email: "camila.f@outlook.com",
      idNumber: "41.203.954",
      sportOrGoal: "Running (Media Maratón 21k)",
      notes: "Pautas de geles e hidratación en carrera.",
    },
    status: "pendiente",
  },
];

export function getStoredAppointments(): Appointment[] {
  if (typeof window === "undefined") return SEED_APPOINTMENTS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_APPOINTMENTS));
      return SEED_APPOINTMENTS;
    }
    return JSON.parse(raw);
  } catch {
    return SEED_APPOINTMENTS;
  }
}

export function saveAppointment(appointment: Appointment): void {
  if (typeof window === "undefined") return;
  const current = getStoredAppointments();
  const updated = [appointment, ...current];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  notifyChange();
}

export function updateAppointmentStatus(
  id: string,
  status: Appointment["status"]
): void {
  if (typeof window === "undefined") return;
  const current = getStoredAppointments();
  const updated = current.map((item) =>
    item.id === id ? { ...item, status } : item
  );
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  notifyChange();
}

export function deleteAppointment(id: string): void {
  if (typeof window === "undefined") return;
  const current = getStoredAppointments();
  const updated = current.filter((item) => item.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  notifyChange();
}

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
