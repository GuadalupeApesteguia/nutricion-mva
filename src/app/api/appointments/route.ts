import { NextResponse } from "next/server";
import { Resend } from "resend";
import type { Appointment, Modality, PatientData } from "@/types/booking";
import { AVAILABLE_SLOTS, SERVICES } from "@/data/services";
import { createAnonClient } from "@/lib/supabase/anon";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { SLOT_TAKEN, newAppointmentId, toInsert, todayInArgentina } from "@/lib/turnos";
import {
  generatePatientConfirmationEmail,
  generateNutritionistAlertEmail,
  generateReminderEmail,
} from "@/utils/email-templates";

const NOT_SAVED =
  "No pudimos guardar tu turno. Probá de nuevo en unos minutos o escribinos por WhatsApp.";

/** Horarios ocupados desde hoy, sin ningún dato de los pacientes. */
export async function GET() {
  if (!isSupabaseConfigured) return NextResponse.json({ busy: [] });

  const { data, error } = await createAnonClient()
    .from("appointments")
    .select("appointment_date, appointment_time")
    .gte("appointment_date", todayInArgentina());

  if (error) {
    console.error("[turnos] horarios ocupados:", error.message);
    return NextResponse.json({ error: "No disponible" }, { status: 503 });
  }
  return NextResponse.json({
    busy: data.map((r) => ({ date: r.appointment_date, time: r.appointment_time.slice(0, 5) })),
  });
}

/** Arma el turno con los datos del formulario, o null si algo no es válido. */
function parseBooking(body: {
  serviceId?: string;
  modality?: Modality;
  date?: string;
  time?: string;
  patient?: Partial<PatientData>;
}): Appointment | null {
  const service = SERVICES.find((s) => s.id === body?.serviceId);
  const { modality, date, time, patient } = body ?? {};
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

  if (
    !service ||
    !modality ||
    !service.modalities.includes(modality) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(text(date)) ||
    !AVAILABLE_SLOTS.includes(text(time)) ||
    !text(patient?.fullName) ||
    !text(patient?.phone) ||
    !text(patient?.email).includes("@")
  ) {
    return null;
  }

  return {
    id: newAppointmentId(),
    createdAt: new Date().toISOString(),
    serviceId: service.id,
    serviceName: service.name,
    modality,
    date: text(date),
    time: text(time),
    status: "confirmado",
    patient: {
      fullName: text(patient?.fullName),
      phone: text(patient?.phone),
      email: text(patient?.email),
      idNumber: text(patient?.idNumber),
      sportOrGoal: text(patient?.sportOrGoal),
      notes: text(patient?.notes),
    },
  };
}

export async function POST(request: Request) {
  const appointment = parseBooking(await request.json().catch(() => null));
  if (!appointment) {
    return NextResponse.json(
      { error: "Faltan datos del turno o hay alguno incorrecto." },
      { status: 400 }
    );
  }
  if (!isSupabaseConfigured) {
    return NextResponse.json({ error: NOT_SAVED }, { status: 503 });
  }

  // Primero se guarda el turno; los correos salen solo si quedó guardado.
  const { error } = await createAnonClient().from("appointments").insert(toInsert(appointment));
  if (error?.code === SLOT_TAKEN) {
    return NextResponse.json(
      { error: "Ese horario se acaba de ocupar. Elegí otro, por favor." },
      { status: 409 }
    );
  }
  if (error) {
    console.error("[turnos] guardar:", error.message);
    return NextResponse.json({ error: NOT_SAVED }, { status: 503 });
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
      const [year, month, day] = appointment.date.split("-").map(Number);
      const [hour, minute] = appointment.time.split(":").map(Number);
      const appointmentDate = new Date(year, month - 1, day, hour, minute);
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
