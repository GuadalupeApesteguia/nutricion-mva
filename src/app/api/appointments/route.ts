import { NextResponse } from "next/server";
import { Resend } from "resend";
import type { Appointment } from "@/types/booking";
import { createAnonClient } from "@/lib/supabase/anon";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { SLOT_TAKEN, toInsert, todayInArgentina } from "@/lib/turnos";
import { isValidDateString } from "@/lib/availability";
import { validateBooking } from "@/lib/booking-validation";
import { consentHash } from "@/lib/consent";
import { allow, clientIp } from "@/lib/rate-limit";
import { verifyTurnstile } from "@/lib/turnstile";
import { BUSINESS } from "@/config/business";
import {
  generatePatientConfirmationEmail,
  generateNutritionistAlertEmail,
  generateReminderEmail,
} from "@/utils/email-templates";

const NOT_SAVED =
  "No pudimos guardar tu turno. Probá de nuevo en unos minutos o escribinos por WhatsApp.";

const HOUR = 60 * 60 * 1000;
const MAX_BODY_BYTES = 8 * 1024;

/**
 * Horarios ocupados y días bloqueados desde hoy, sin ningún dato de los pacientes.
 * Es público a propósito (el turnero lo necesita) y por eso solo devuelve fecha y hora.
 */
export async function GET() {
  if (!isSupabaseConfigured) return NextResponse.json({ busy: [], blocked: [] });

  const supabase = createAnonClient();
  const today = todayInArgentina();

  const { data, error } = await supabase
    .from("appointments")
    .select("appointment_date, appointment_time")
    .gte("appointment_date", today);

  if (error) {
    console.error("[turnos] horarios ocupados:", error.message);
    return NextResponse.json({ error: "No disponible" }, { status: 503 });
  }

  // Días sin atención cargados por la licenciada. Si la tabla todavía no existe
  // (migración sin aplicar) seguimos sin bloqueos en vez de romper el turnero.
  const { data: blocked, error: blockedError } = await supabase
    .from("blocked_dates")
    .select("date, reason")
    .gte("date", today);
  if (blockedError) console.warn("[turnos] días bloqueados:", blockedError.message);

  return NextResponse.json({
    busy: data.map((r) => ({ date: r.appointment_date, time: r.appointment_time.slice(0, 5) })),
    blocked: (blocked ?? []).map((b) => ({ date: b.date, reason: b.reason })),
  });
}

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  const ip = clientIp(request);

  // Un pedido normal pesa unos cientos de bytes; más que eso no es un formulario.
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) return fail("El pedido es demasiado grande.", 413);

  const body: unknown = await request.json().catch(() => null);
  const raw = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;

  // 1) Freno por IP (barato, antes de gastar nada más)
  if (!allow(`turnos:ip:${ip}`, 12, HOUR)) {
    return fail("Hiciste muchos intentos seguidos. Probá de nuevo en un rato o escribinos por WhatsApp.", 429);
  }

  // 2) Captcha (se desactiva solo si no hay claves configuradas)
  if (!(await verifyTurnstile(raw.turnstileToken, ip))) {
    return fail("No pudimos verificar que sos una persona. Recargá la página e intentá de nuevo.", 400);
  }

  // 3) Freno por mail
  const email =
    typeof (raw.patient as { email?: unknown } | undefined)?.email === "string"
      ? (raw.patient as { email: string }).email.trim().toLowerCase()
      : "";
  if (email && !allow(`turnos:mail:${email}`, 5, HOUR)) {
    return fail("Ya hiciste varios pedidos con ese correo. Probá de nuevo en un rato o escribinos por WhatsApp.", 429);
  }

  if (!isSupabaseConfigured) return fail(NOT_SAVED, 503);

  // 4) Disponibilidad real: horarios ocupados y días bloqueados de esa fecha
  const supabase = createAnonClient();
  const date = typeof raw.date === "string" ? raw.date.trim() : "";
  let busy: { date: string; time: string }[] = [];
  let blockedDates: string[] = [];
  if (isValidDateString(date)) {
    const [{ data: taken, error: takenError }, { data: blocked, error: blockedError }] = await Promise.all([
      supabase.from("appointments").select("appointment_date, appointment_time").eq("appointment_date", date),
      supabase.from("blocked_dates").select("date").eq("date", date),
    ]);
    if (takenError) {
      console.error("[turnos] horarios ocupados:", takenError.message);
      return fail(NOT_SAVED, 503);
    }
    if (blockedError) console.warn("[turnos] días bloqueados:", blockedError.message);
    busy = (taken ?? []).map((r) => ({ date: r.appointment_date, time: r.appointment_time.slice(0, 5) }));
    blockedDates = (blocked ?? []).map((b) => b.date);
  }

  // 5) Validación completa (consentimiento, menores, día, sede, horario, duración)
  const result = validateBooking(raw, { now: new Date(), busy, blockedDates });
  if (!result.ok) return fail(result.error, result.status);
  const { appointment } = result;

  // 6) Turno + consentimiento en una sola transacción (función book_appointment)
  const payload = toInsert(appointment);
  const { error } = await supabase.rpc("book_appointment", {
    p_appointment: payload,
    p_consent: {
      policy_version: BUSINESS.privacyPolicyVersion,
      consent_text_hash: consentHash("booking", appointment.patient.isMinor === true),
    },
  });
  if (error?.code === SLOT_TAKEN) {
    return fail("Ese horario se acaba de ocupar. Elegí otro, por favor.", 409);
  }
  if (error) {
    console.error("[turnos] guardar:", error.code, error.message);
    return fail(NOT_SAVED, 503);
  }

  return NextResponse.json({ appointment, email: await sendEmails(appointment) });
}

/** Avisa por correo. Si falla, el turno ya está guardado igual. */
async function sendEmails(appointment: Appointment): Promise<"enviado" | "simulado" | "error"> {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    const fromEmail =
      process.env.RESEND_FROM_EMAIL || "Nutrición MVA <onboarding@resend.dev>";
    const nutritionistEmail =
      process.env.NUTRITIONIST_EMAIL || "nutricion.mva@gmail.com";

    // If API key is not configured, simulate success and log details for development
    if (!apiKey) {
      console.log("ℹ️ [MVA Email System - Modo Simulación]");
      console.log(`✉️ Email al Paciente (${appointment.patient.email}):`, {
        subject: `Confirmación de Turno: ${appointment.serviceName} - Lic. Virginia Apesteguia`,
        patient: appointment.patient.fullName,
        date: appointment.date,
        time: appointment.time,
      });
      console.log(`✉️ Email a Virginia (${nutritionistEmail}):`, {
        subject: `🔔 Nuevo Turno: ${appointment.patient.fullName} (${appointment.date} ${appointment.time} hs)`,
        patient: appointment.patient,
      });

      return "simulado";
    }

    const resend = new Resend(apiKey);

    // 1. Send confirmation to Patient
    let patientResult = await resend.emails.send({
      from: fromEmail,
      to: [appointment.patient.email],
      subject: `✅ Turno Confirmado: ${appointment.serviceName} - Lic. Virginia Apesteguia`,
      html: generatePatientConfirmationEmail(appointment),
    });

    // Si Resend rechaza el envío al paciente (ej: modo sandbox que solo permite enviar a la casilla del dueño)
    if (patientResult.error) {
      console.warn("Aviso Resend (envío al paciente):", patientResult.error.message);
      if (fromEmail.includes("onboarding@resend.dev")) {
        console.log("Reenviando copia del paciente a casilla de pruebas:", nutritionistEmail);
        patientResult = await resend.emails.send({
          from: fromEmail,
          to: [nutritionistEmail],
          subject: `[Copia Paciente] ✅ Turno Confirmado: ${appointment.serviceName} (Para: ${appointment.patient.email})`,
          html: generatePatientConfirmationEmail(appointment),
        });
      }
    }

    // Pausa breve para respetar rate limit de Resend
    await new Promise((r) => setTimeout(r, 300));

    // 2. Send notification to Nutritionist (Virginia)
    await resend.emails.send({
      from: fromEmail,
      to: [nutritionistEmail],
      subject: `🔔 Nuevo Turno Confirmado: ${appointment.patient.fullName} (${appointment.date} ${appointment.time} hs)`,
      html: generateNutritionistAlertEmail(appointment),
    });

    // 3. Optional: Schedule 1-hour before reminder if within Resend's 72h window
    try {
      // Hora de Argentina (UTC-3 todo el año), no la del servidor
      const appointmentDate = new Date(`${appointment.date}T${appointment.time}:00-03:00`);
      const reminderTime = new Date(appointmentDate.getTime() - 60 * 60 * 1000);
      const now = new Date();
      const maxResendScheduledTime = new Date(now.getTime() + 72 * 60 * 60 * 1000);

      if (reminderTime > now && reminderTime <= maxResendScheduledTime) {
        const reminderRecipient =
          fromEmail.includes("onboarding@resend.dev") && appointment.patient.email !== nutritionistEmail
            ? nutritionistEmail
            : appointment.patient.email;

        await resend.emails.send({
          from: fromEmail,
          to: [reminderRecipient],
          subject: `⏰ Recordatorio: Tu turno con Lic. Virginia Apesteguia es en 1 hora`,
          html: generateReminderEmail(appointment),
          scheduledAt: reminderTime.toISOString(),
        });
      }
    } catch (schedErr) {
      console.warn("No se pudo programar el recordatorio automático:", schedErr);
    }

    return patientResult.error ? "error" : "enviado";
  } catch (error: unknown) {
    console.error("Error al procesar el envío de correos:", error);
    return "error";
  }
}
