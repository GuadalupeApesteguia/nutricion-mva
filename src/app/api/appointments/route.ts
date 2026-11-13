import { NextResponse } from "next/server";
import { Resend } from "resend";
import { Appointment } from "@/types/booking";
import {
  generatePatientConfirmationEmail,
  generateNutritionistAlertEmail,
  generateReminderEmail,
} from "@/utils/email-templates";

export async function POST(request: Request) {
  try {
    const appointment: Appointment = await request.json();

    if (
      !appointment ||
      !appointment.patient?.email ||
      !appointment.patient?.fullName ||
      !appointment.date ||
      !appointment.time
    ) {
      return NextResponse.json(
        { error: "Faltan datos obligatorios del turno o del paciente." },
        { status: 400 }
      );
    }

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

      return NextResponse.json({
        success: true,
        simulated: true,
        message:
          "Notificaciones registradas en modo simulación (sin RESEND_API_KEY).",
      });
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
    const nutritionistResult = await resend.emails.send({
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

    return NextResponse.json({
      success: true,
      simulated: false,
      patientEmailError: patientResult.error ? patientResult.error.message : null,
      nutritionistEmailError: nutritionistResult.error ? nutritionistResult.error.message : null,
      message: "Correos procesados exitosamente.",
    });
  } catch (error: unknown) {
    console.error("Error al procesar el envío de correos:", error);
    return NextResponse.json(
      {
        error:
          (error instanceof Error && error.message) ||
          "Ocurrió un error inesperado al enviar los correos.",
      },
      { status: 500 }
    );
  }
}
