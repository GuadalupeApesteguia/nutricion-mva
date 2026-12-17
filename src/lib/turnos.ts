import type { Appointment, Modality } from "@/types/booking";

// Fila de la tabla "appointments" (ver supabase/migrations/20261204000000_turnos.sql)
export interface AppointmentRow {
  id: string;
  created_at: string;
  service_id: string;
  service_name: string;
  modality: Modality;
  appointment_date: string; // YYYY-MM-DD
  appointment_time: string; // HH:mm:ss
  status: Appointment["status"];
  full_name: string;
  phone: string;
  email: string | null;
  id_number: string;
  sport_or_goal: string;
  notes: string;
}

export interface BusySlot {
  date: string;
  time: string;
}

// Código de Postgres cuando el horario ya está ocupado
export const SLOT_TAKEN = "23505";

export function newAppointmentId(): string {
  return `mva-${crypto.randomUUID().slice(0, 8)}`;
}

export function toAppointment(row: AppointmentRow): Appointment {
  return {
    id: row.id,
    createdAt: row.created_at,
    serviceId: row.service_id,
    serviceName: row.service_name,
    modality: row.modality,
    date: row.appointment_date,
    time: row.appointment_time.slice(0, 5),
    status: row.status,
    patient: {
      fullName: row.full_name,
      phone: row.phone,
      email: row.email ?? "",
      idNumber: row.id_number,
      sportOrGoal: row.sport_or_goal,
      notes: row.notes,
    },
  };
}

/** Datos para guardar un turno nuevo. El estado inicial ("confirmado") lo pone la base. */
export function toInsert(a: Appointment) {
  return {
    id: a.id,
    service_id: a.serviceId,
    service_name: a.serviceName,
    modality: a.modality,
    appointment_date: a.date,
    appointment_time: a.time,
    full_name: a.patient.fullName.trim(),
    phone: a.patient.phone.trim(),
    email: a.patient.email.trim().toLowerCase() || null,
    id_number: a.patient.idNumber.trim(),
    sport_or_goal: a.patient.sportOrGoal,
    notes: a.patient.notes ?? "",
  };
}

/** Hoy en Argentina, como YYYY-MM-DD. */
export function todayInArgentina(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });
}

/** Primero los próximos (el más cercano arriba) y después los pasados. */
export function sortAppointments(list: Appointment[], today: string): Appointment[] {
  const key = (a: Appointment) => `${a.date} ${a.time}`;
  const next = list.filter((a) => a.date >= today).sort((a, b) => key(a).localeCompare(key(b)));
  const past = list.filter((a) => a.date < today).sort((a, b) => key(b).localeCompare(key(a)));
  return [...next, ...past];
}
