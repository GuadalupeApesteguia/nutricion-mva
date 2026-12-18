// Validación de una reserva. Es la misma para la API y para los tests:
// el navegador puede mentir, así que el servidor revisa TODO de nuevo.
import type { Appointment, Modality } from "@/types/booking";
import { BUSINESS } from "@/config/business";
import { SERVICES } from "@/data/services";
import { isSlotBookable, isValidDateString, type AvailabilityContext } from "@/lib/availability";
import { newAppointmentId } from "@/lib/turnos";

export type BookingResult =
  | { ok: true; appointment: Appointment }
  | { ok: false; status: 400 | 409; error: string };

const bad = (error: string): BookingResult => ({ ok: false, status: 400, error });

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const SLOT_BUSY_MESSAGE = "Ese horario se acaba de ocupar. Elegí otro, por favor.";

export function validateBooking(raw: unknown, ctx: AvailabilityContext): BookingResult {
  const body = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const patient = (body.patient && typeof body.patient === "object" ? body.patient : {}) as Record<string, unknown>;

  const service = SERVICES.find((s) => s.id === body.serviceId);
  const modality = body.modality as Modality;
  const date = text(body.date);
  const time = text(body.time);

  if (!service || (modality !== "presencial" && modality !== "online") || !service.modalities.includes(modality)) {
    return bad("El servicio o la modalidad no son válidos.");
  }
  if (!isValidDateString(date) || !/^\d{2}:\d{2}$/.test(time)) {
    return bad("El día o el horario no son válidos.");
  }

  // Consentimiento: sin la casilla marcada no se reserva (ni desde la web ni con un pedido directo).
  if (body.consent !== true) {
    return bad("Para reservar tenés que aceptar la Política de privacidad.");
  }

  const fullName = text(patient.fullName);
  const phone = text(patient.phone);
  const email = text(patient.email);
  const idNumber = text(patient.idNumber);
  const sportOrGoal = text(patient.sportOrGoal);
  const notes = text(patient.notes);
  const isMinor = patient.isMinor === true;
  const guardianName = text(patient.guardianName);
  const guardianDni = text(patient.guardianDni);

  if (!fullName || fullName.length > 120) return bad("Completá tu nombre y apellido.");
  if (!phone || phone.length > 40) return bad("Completá un celular válido.");
  if (!EMAIL.test(email) || email.length > 200) return bad("Completá un correo electrónico válido.");
  if (idNumber.length > 30) return bad("El DNI o pasaporte es demasiado largo.");
  if (BUSINESS.dniRequired && !idNumber) return bad("Completá tu DNI o pasaporte.");
  if (sportOrGoal.length > 200) return bad("El objetivo es demasiado largo.");
  if (notes.length > 1000) return bad("Las observaciones son demasiado largas (máximo 1000 caracteres).");

  if (isMinor) {
    if (!guardianName || guardianName.length > 120) return bad("Completá el nombre del adulto responsable.");
    if (!guardianDni || guardianDni.length > 30) return bad("Completá el DNI del adulto responsable.");
  }

  // Día, sede, horario y duración: la misma función que usa el turnero.
  const availability = isSlotBookable(date, time, service.id, modality, ctx);
  if (availability === "ocupado") return { ok: false, status: 409, error: SLOT_BUSY_MESSAGE };
  if (availability === "no-disponible") {
    return bad("Ese día u horario no está disponible para este servicio. Elegí otro, por favor.");
  }

  return {
    ok: true,
    appointment: {
      id: newAppointmentId(),
      createdAt: new Date().toISOString(),
      serviceId: service.id,
      serviceName: service.name,
      modality,
      date,
      time,
      status: "confirmado",
      patient: {
        fullName,
        phone,
        email,
        idNumber,
        sportOrGoal,
        notes,
        isMinor,
        ...(isMinor ? { guardianName, guardianDni } : {}),
      },
    },
  };
}
