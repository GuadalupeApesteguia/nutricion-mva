// Disponibilidad de turnos. Funciones puras: las usan el turnero (navegador) y la API (servidor),
// así las dos validan exactamente lo mismo.
import type { Modality } from "@/types/booking";
import { AVAILABLE_SLOTS, PRACTICE_LOCATIONS, SERVICES, type PracticeLocation } from "@/data/services";
import { BUSINESS } from "@/config/business";
import { HOLIDAYS } from "@/config/holidays";

export interface BusySlot {
  date: string; // AAAA-MM-DD
  time: string; // HH:mm
}

export type DayBlockReason =
  | "fin-de-semana"
  | "pasado"
  | "lejano"
  | "feriado"
  | "bloqueado"
  | "sin-sede";

export interface AvailabilityContext {
  /** Momento actual (se pasa para poder probarlo). */
  now: Date;
  busy: readonly BusySlot[];
  /** Fechas que la licenciada bloqueó (vacaciones, ausencias). */
  blockedDates?: Iterable<string>;
  holidays?: ReadonlyMap<string, string>;
  minLeadMinutes?: number;
}

export interface SlotInfo {
  time: string; // HH:mm
  status: "libre" | "ocupado";
}

export interface DayAvailability {
  date: string;
  /** Sede que atiende ese día (solo presencial); null si es online. */
  location: PracticeLocation | null;
  /** Por qué no se puede reservar ese día, o null si el día está habilitado. */
  blocked: DayBlockReason | null;
  /** Horarios que se ofrecen (libres u ocupados). Vacío si el día está bloqueado o ya no quedan. */
  slots: SlotInfo[];
}

/** Máximo de días hacia adelante (coincide con la regla de la base de datos). */
export const MAX_DAYS_AHEAD = 365;

export const BLOCK_REASON_LABEL: Record<DayBlockReason, string> = {
  "fin-de-semana": "Fin de semana",
  pasado: "Fecha pasada",
  lejano: "Fuera del período de reservas",
  feriado: "Feriado",
  bloqueado: "Sin atención ese día",
  "sin-sede": "Sin sede presencial",
};

const TZ = "America/Argentina/Buenos_Aires";

/** Fecha y hora de Argentina, sin depender de la zona horaria del navegador o del servidor. */
export function nowInArgentina(now: Date): { date: string; minutes: number } {
  const date = now.toLocaleDateString("en-CA", { timeZone: TZ });
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return { date, minutes: hour * 60 + minute };
}

export function isValidDateString(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Día de la semana de una fecha AAAA-MM-DD: 0 = domingo … 6 = sábado. */
export function weekdayOf(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** Sede presencial que atiende ese día, o null si no hay (por ejemplo, los jueves). */
export function locationForDate(date: string): PracticeLocation | null {
  const wd = weekdayOf(date);
  return PRACTICE_LOCATIONS.find((l) => l.weekday === wd) ?? null;
}

export const ONLINE_LOCATION = PRACTICE_LOCATIONS.find((l) => l.id === "online")!;

export function getService(serviceId: string) {
  return SERVICES.find((s) => s.id === serviceId) ?? null;
}

/** Motivo por el que el día no se puede reservar, o null si está habilitado. */
export function dayBlockReason(
  date: string,
  modality: Modality,
  ctx: Pick<AvailabilityContext, "now" | "blockedDates" | "holidays">
): DayBlockReason | null {
  const wd = weekdayOf(date);
  if (wd === 0 || wd === 6) return "fin-de-semana";

  const today = nowInArgentina(ctx.now).date;
  if (date < today) return "pasado";
  if (date > addDays(today, MAX_DAYS_AHEAD)) return "lejano";

  if ((ctx.holidays ?? HOLIDAYS).has(date)) return "feriado";
  if (ctx.blockedDates && new Set(ctx.blockedDates).has(date)) return "bloqueado";
  if (modality === "presencial" && !locationForDate(date)) return "sin-sede";
  return null;
}

/**
 * Horarios que se pueden ofrecer ese día para ese servicio y modalidad.
 * Un horario sirve si el turno empieza cuando la sede ya abrió y TERMINA antes de que cierre,
 * y (si es hoy) todavía falta el margen mínimo de anticipación.
 */
export function getAvailableSlots(
  date: string,
  serviceId: string,
  modality: Modality,
  ctx: AvailabilityContext
): DayAvailability {
  const service = getService(serviceId);
  const location = modality === "presencial" ? locationForDate(date) : null;
  const empty = (blocked: DayBlockReason | null): DayAvailability => ({ date, location, blocked, slots: [] });

  if (!service || !service.modalities.includes(modality) || !isValidDateString(date)) return empty("pasado");

  const blocked = dayBlockReason(date, modality, ctx);
  if (blocked) return empty(blocked);

  const site = modality === "presencial" ? location! : ONLINE_LOCATION;
  const opens = toMinutes(site.opens);
  const closes = toMinutes(site.closes);

  const { date: today, minutes: nowMin } = nowInArgentina(ctx.now);
  const lead = ctx.minLeadMinutes ?? BUSINESS.minLeadMinutes;
  const busy = new Set(ctx.busy.filter((b) => b.date === date).map((b) => b.time.slice(0, 5)));

  const slots: SlotInfo[] = [];
  for (const time of AVAILABLE_SLOTS) {
    const start = toMinutes(time);
    if (start < opens || start + service.durationMinutes > closes) continue;
    if (date === today && start < nowMin + lead) continue;
    slots.push({ time, status: busy.has(time) ? "ocupado" : "libre" });
  }
  return { date, location, blocked: null, slots };
}

/** ¿Se puede reservar justo ese horario? (para validar en el servidor) */
export function isSlotBookable(
  date: string,
  time: string,
  serviceId: string,
  modality: Modality,
  ctx: AvailabilityContext
): "ok" | "no-disponible" | "ocupado" {
  const day = getAvailableSlots(date, serviceId, modality, ctx);
  const slot = day.slots.find((s) => s.time === time);
  if (!slot) return "no-disponible";
  return slot.status === "ocupado" ? "ocupado" : "ok";
}

/** Horas que faltan para el turno (hora de Argentina); negativo si ya pasó. */
export function hoursUntil(date: string, time: string, now: Date): number {
  const start = new Date(`${date}T${time.slice(0, 5)}:00-03:00`);
  return (start.getTime() - now.getTime()) / 3_600_000;
}

/** ¿La paciente todavía puede cancelar por su cuenta? (si no, tiene que escribirle a Virginia) */
export function canCancelOnline(date: string, time: string, now: Date, minHours: number): boolean {
  return hoursUntil(date, time, now) >= minHours;
}

/** Dónde se atiende ese día, para mostrar en el resumen, los mails y el calendario del paciente. */
export function venueFor(
  date: string,
  modality: Modality
): { name: string; address: string | null; online: boolean; mapsUrl: string | null } {
  if (modality === "online") {
    return { name: "Online por Google Meet", address: null, online: true, mapsUrl: null };
  }
  const loc = locationForDate(date);
  if (!loc) return { name: "Consultorio", address: null, online: false, mapsUrl: null };
  return { name: loc.name, address: `${loc.address}, ${loc.city}`, online: false, mapsUrl: loc.mapsUrl ?? null };
}
