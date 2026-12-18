import { Appointment } from "@/types/booking";
import { NUTRITIONIST_INFO } from "@/data/services";
import { createGoogleCalendarUrl } from "@/utils/storage";
import { venueFor } from "@/lib/availability";
import { BUSINESS } from "@/config/business";

/** Todo lo que escribe el paciente se escapa: un nombre con HTML no tiene que armar un mail raro. */
function esc(value: string | undefined): string {
  return (value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Sede y dirección del turno, ya lista para pegar en el HTML del mail. */
function venueHtml(appointment: Appointment): string {
  const v = venueFor(appointment.date, appointment.modality);
  return v.address ? `${v.name} — ${v.address}` : v.name;
}

export function generatePatientConfirmationEmail(appointment: Appointment): string {
  const isPresencial = appointment.modality === "presencial";
  const calendarUrl = createGoogleCalendarUrl(appointment);

  const preparationHtml = isPresencial
    ? `
      <div style="background-color: #fff7fa; border-left: 4px solid #f0b0c5; padding: 16px; border-radius: 8px; margin: 24px 0;">
        <h4 style="margin: 0 0 8px 0; color: #c06f8c; font-size: 15px; font-weight: 700;">
          📋 Indicaciones para la Medición Antropométrica ISAK II:
        </h4>
        <ul style="margin: 0; padding-left: 20px; color: #6e3c4f; font-size: 13.5px; line-height: 1.6;">
          <li>Asistir con ropa deportiva cómoda: short/calza deportiva corta y top deportivo (mujeres).</li>
          <li>Ayuno de comidas pesadas de 3 a 4 horas previas a la consulta.</li>
          <li>Evitar entrenamientos extenuantes o agotadores en las 12 horas previas.</li>
          <li>Mantener una buena hidratación previa habitual.</li>
        </ul>
      </div>
    `
    : `
      <div style="background-color: #eef8fd; border-left: 4px solid #b9e0f4; padding: 16px; border-radius: 8px; margin: 24px 0;">
        <h4 style="margin: 0 0 8px 0; color: #2f7fa8; font-size: 15px; font-weight: 700;">
          💻 Indicaciones para tu Consulta Online:
        </h4>
        <ul style="margin: 0; padding-left: 20px; color: #1f6688; font-size: 13.5px; line-height: 1.6;">
          <li>La consulta se realizará por videollamada (Google Meet). Te enviaremos el enlace minutos antes del inicio.</li>
          <li>Asegurate de contar con buena conexión a internet y dispositivo con cámara y micrófono.</li>
          <li>Si tenés estudios o análisis de laboratorio recientes, podés tenerlos a mano o enviarlos por WhatsApp.</li>
        </ul>
      </div>
    `;

  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Turno Confirmado - Nutrición MVA</title>
</head>
<body style="margin: 0; padding: 0; background-color: #fbf8fa; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e1a24;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #fbf8fa; padding: 30px 10px;">
    <tr>
      <td align="center">
        <!-- Main Card -->
        <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 30px -12px rgba(30,26,36,0.12); border: 1px solid #dcecf5;">
          
          <!-- Header Banner -->
          <tr>
            <td style="background: #fdeef3; border-bottom: 5px solid #f6c6d6; padding: 36px 30px; text-align: center;">
              <span style="display: inline-block; background-color: #ffffff; color: #c06f8c; border: 1px solid #fadde7; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; padding: 4px 12px; border-radius: 20px; margin-bottom: 12px;">
                Confirmación de Turno
              </span>
              <h1 style="margin: 0; color: #1e1a24; font-family: 'Fraunces', Georgia, serif; font-size: 30px; font-weight: 400; letter-spacing: -0.5px;">
                Nutrición MVA
              </h1>
              <p style="margin: 6px 0 0 0; color: #9c5670; font-size: 14px;">
                Lic. Virginia Apesteguia • Nutrición Deportiva & ISAK II
              </p>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 32px 30px;">
              <h2 style="margin: 0 0 12px 0; color: #1e1a24; font-family: 'Fraunces', Georgia, serif; font-size: 22px; font-weight: 400;">
                ¡Hola ${esc(appointment.patient.fullName)}! 👋
              </h2>
              <p style="margin: 0 0 16px 0; color: #3a3442; font-size: 15px; line-height: 1.5;">
                Tu turno ha quedado <strong style="color: #c06f8c;">confirmado con éxito</strong>. Ya está reservado tu lugar en la agenda de Virginia.
              </p>
              
              <!-- WhatsApp Plan Notice -->
              <div style="background-color: #fff7fa; border: 1px solid #fadde7; border-radius: 8px; padding: 12px 16px; margin-bottom: 24px;">
                <p style="margin: 0; color: #c06f8c; font-size: 13.5px; line-height: 1.5;">
                  💬 <strong>Envío del plan nutricional:</strong> Virginia se contactará a tu WhatsApp (<strong>${esc(appointment.patient.phone)}</strong>) para enviarte tu plan personalizado y realizar el seguimiento.
                </p>
              </div>

              <p style="margin: 0 0 24px; color: #666; font-size: 13px; line-height: 1.5;">
                Para ver o cancelar tu turno, entrá a <a href="${BUSINESS.siteUrl}/mis-datos" style="color: #c06f8c;">Mi espacio</a> con una cuenta de Google que use este mismo correo (<strong>${esc(appointment.patient.email)}</strong>). Si no, escribile a Virginia por WhatsApp.
              </p>

              <!-- Appointment Details Box -->
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #fbf8fa; border-radius: 12px; border: 1px solid #dcecf5; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 20px;">
                    <table width="100%" border="0" cellspacing="0" cellpadding="8">
                      <tr>
                        <td width="35%" style="color: #6b6475; font-size: 13px; font-weight: 600; text-transform: uppercase;">Código:</td>
                        <td style="color: #c06f8c; font-size: 14px; font-weight: 700;">#${appointment.id}</td>
                      </tr>
                      <tr>
                        <td style="color: #6b6475; font-size: 13px; font-weight: 600; text-transform: uppercase;">Servicio:</td>
                        <td style="color: #1e1a24; font-size: 14px; font-weight: 700;">${appointment.serviceName}</td>
                      </tr>
                      <tr>
                        <td style="color: #6b6475; font-size: 13px; font-weight: 600; text-transform: uppercase;">Modalidad:</td>
                        <td style="color: ${isPresencial ? "#c06f8c" : "#2f7fa8"}; font-size: 14px; font-weight: 700;">
                          ${isPresencial ? "📍 Presencial" : "💻 Online (Google Meet)"}
                        </td>
                      </tr>
                      <tr>
                        <td style="color: #6b6475; font-size: 13px; font-weight: 600; text-transform: uppercase;">Fecha:</td>
                        <td style="color: #1e1a24; font-size: 14px; font-weight: 700;">${appointment.date}</td>
                      </tr>
                      <tr>
                        <td style="color: #6b6475; font-size: 13px; font-weight: 600; text-transform: uppercase;">Horario:</td>
                        <td style="color: #c06f8c; font-size: 15px; font-weight: 800;">${appointment.time} hs</td>
                      </tr>
                      <tr>
                        <td style="color: #6b6475; font-size: 13px; font-weight: 600; text-transform: uppercase;">${isPresencial ? "Sede:" : "Lugar:"}</td>
                        <td style="color: #3a3442; font-size: 13px;">${venueHtml(appointment)}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Preparation Instructions -->
              ${preparationHtml}

              <!-- Calendar Button CTA -->
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin: 28px 0 16px 0; text-align: center;">
                <tr>
                  <td align="center">
                    <a href="${calendarUrl}" target="_blank" style="display: inline-block; background-color: #f6c6d6; color: #1e1a24; text-decoration: none; padding: 13px 26px; border-radius: 999px; font-weight: 600; font-size: 14px; border: 1px solid #f0b0c5;">
                      📅 Agregar a Google Calendar (Con Recordatorio)
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin: 20px 0 0 0; color: #6b6475; font-size: 13px; line-height: 1.5; text-align: center;">
                ¿Necesitás reprogramar o tenés dudas? Escribile directamente a Virginia por WhatsApp al 
                <a href="https://wa.me/${NUTRITIONIST_INFO.whatsappNumber}" style="color: #c06f8c; font-weight: 700; text-decoration: underline;">
                  ${NUTRITIONIST_INFO.whatsappDisplay}
                </a>.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f4fafd; padding: 20px 30px; text-align: center; border-top: 1px solid #dcecf5;">
              <p style="margin: 0; color: #6b6475; font-size: 12px;">
                © ${new Date().getFullYear()} Nutrición MVA • Lic. Virginia Apesteguia
              </p>
              <p style="margin: 4px 0 0 0; color: #9a93a3; font-size: 11px;">
                Bahía Blanca, Buenos Aires • Instagram: @nutricion.mva
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

export function generateNutritionistAlertEmail(appointment: Appointment): string {
  const isPresencial = appointment.modality === "presencial";
  const patientPhoneClean = appointment.patient.phone.replace(/[^0-9]/g, "");

  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Nuevo Turno Agendado</title>
</head>
<body style="margin: 0; padding: 0; background-color: #fbf8fa; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e1a24;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #fbf8fa; padding: 30px 10px;">
    <tr>
      <td align="center">
        <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 30px -12px rgba(30,26,36,0.12); border: 1px solid #dcecf5;">
          
          <!-- Header -->
          <tr>
            <td style="background: #fdeef3; border-bottom: 5px solid #f6c6d6; padding: 28px 30px; color: #1e1a24;">
              <span style="display: inline-block; background-color: #f6c6d6; color: #1e1a24; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; padding: 4px 10px; border-radius: 12px; margin-bottom: 10px;">
                ✅ Turno Confirmado por Web
              </span>
              <h1 style="margin: 0; color: #1e1a24; font-family: 'Fraunces', Georgia, serif; font-size: 24px; font-weight: 400;">
                Turno Confirmado: ${esc(appointment.patient.fullName)}
              </h1>
              <p style="margin: 6px 0 0 0; color: #9c5670; font-size: 14px;">
                ${appointment.date} a las ${appointment.time} hs (${isPresencial ? "Presencial" : "Online"})
              </p>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 28px 30px;">
              <!-- Patient Details -->
              <h3 style="margin: 0 0 14px 0; font-size: 16px; color: #1e1a24; border-bottom: 2px solid #dcecf5; padding-bottom: 8px;">
                👤 Ficha del Paciente:
              </h3>
              
              <table width="100%" border="0" cellspacing="0" cellpadding="6" style="margin-bottom: 20px; font-size: 14px;">
                <tr>
                  <td width="35%" style="color: #6b6475; font-weight: 600;">Nombre Completo:</td>
                  <td style="color: #1e1a24; font-weight: 700;">${esc(appointment.patient.fullName)}</td>
                </tr>
                ${appointment.patient.idNumber ? `
                <tr>
                  <td style="color: #6b6475; font-weight: 600;">DNI / Pasaporte:</td>
                  <td style="color: #1e1a24;">${esc(appointment.patient.idNumber)}</td>
                </tr>` : ""}
                ${appointment.patient.isMinor ? `
                <tr>
                  <td style="color: #6b6475; font-weight: 600;">Turno de menor de 18 años:</td>
                  <td style="color: #b45309; font-weight: 700;">
                    Adulto responsable: ${esc(appointment.patient.guardianName)} (DNI ${esc(appointment.patient.guardianDni)})
                  </td>
                </tr>` : ""}
                <tr>
                  <td style="color: #6b6475; font-weight: 600;">Teléfono / WhatsApp:</td>
                  <td style="color: #1e1a24;">
                    <a href="https://wa.me/${patientPhoneClean}" style="color: #c06f8c; font-weight: 700; text-decoration: none;">
                      ${esc(appointment.patient.phone)} 💬 (Abrir chat)
                    </a>
                  </td>
                </tr>
                <tr>
                  <td style="color: #6b6475; font-weight: 600;">Correo Electrónico:</td>
                  <td style="color: #1e1a24;">${esc(appointment.patient.email)}</td>
                </tr>
                <tr>
                  <td style="color: #6b6475; font-weight: 600;">Deporte / Meta:</td>
                  <td style="color: #1e1a24; font-weight: 600;">${esc(appointment.patient.sportOrGoal)}</td>
                </tr>
                ${appointment.patient.notes ? `
                <tr>
                  <td style="color: #6b6475; font-weight: 600; vertical-align: top;">Notas del Paciente:</td>
                  <td style="color: #3a3442; background-color: #fbf8fa; padding: 8px; border-radius: 6px; font-style: italic;">
                    "${esc(appointment.patient.notes)}"
                  </td>
                </tr>
                ` : ""}
              </table>

              <!-- Appointment Details -->
              <h3 style="margin: 20px 0 14px 0; font-size: 16px; color: #1e1a24; border-bottom: 2px solid #dcecf5; padding-bottom: 8px;">
                📋 Detalle del Turno:
              </h3>

              <table width="100%" border="0" cellspacing="0" cellpadding="6" style="margin-bottom: 24px; font-size: 14px;">
                <tr>
                  <td width="35%" style="color: #6b6475; font-weight: 600;">Servicio:</td>
                  <td style="color: #1e1a24; font-weight: 700;">${appointment.serviceName}</td>
                </tr>
                <tr>
                  <td style="color: #6b6475; font-weight: 600;">Modalidad:</td>
                  <td style="color: ${isPresencial ? "#c06f8c" : "#2f7fa8"}; font-weight: 700;">
                    ${isPresencial ? "Presencial" : "Online (Google Meet)"} · ${venueHtml(appointment)}
                  </td>
                </tr>
                <tr>
                  <td style="color: #6b6475; font-weight: 600;">Fecha y Hora:</td>
                  <td style="color: #c06f8c; font-weight: 800;">${appointment.date} a las ${appointment.time} hs</td>
                </tr>
                <tr>
                  <td style="color: #6b6475; font-weight: 600;">ID de Turno:</td>
                  <td style="color: #6b6475;">#${appointment.id}</td>
                </tr>
              </table>

              <!-- CTA Button to WhatsApp -->
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="text-align: center; margin-top: 10px;">
                <tr>
                  <td align="center">
                    <a href="https://wa.me/${patientPhoneClean}" target="_blank" style="display: inline-block; background-color: #b9e0f4; color: #1e1a24; text-decoration: none; padding: 12px 24px; border-radius: 999px; font-weight: 600; font-size: 14px;">
                      💬 Enviar WhatsApp a ${esc(appointment.patient.fullName)}
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f4fafd; padding: 16px 30px; text-align: center; font-size: 12px; color: #6b6475;">
              Panel de Administración disponible en <strong>/admin</strong>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

export function generateReminderEmail(appointment: Appointment): string {
  const isPresencial = appointment.modality === "presencial";

  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Recordatorio: Tu turno es en 1 hora</title>
</head>
<body style="margin: 0; padding: 0; background-color: #fbf8fa; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e1a24;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #fbf8fa; padding: 30px 10px;">
    <tr>
      <td align="center">
        <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 30px -12px rgba(30,26,36,0.12); border: 1px solid #dcecf5;">
          
          <!-- Header -->
          <tr>
            <td style="background: #fdeef3; border-bottom: 5px solid #f6c6d6; padding: 26px 30px; text-align: center;">
              <span style="display: inline-block; background-color: #e6f5fc; color: #2f7fa8; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px; padding: 4px 10px; border-radius: 12px; margin-bottom: 8px;">
                ⏰ Recordatorio de Turno
              </span>
              <h1 style="margin: 0; color: #1e1a24; font-family: 'Fraunces', Georgia, serif; font-size: 24px; font-weight: 400;">
                Tu consulta comienza en 1 hora
              </h1>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 28px 30px;">
              <h2 style="margin: 0 0 10px 0; color: #1e1a24; font-family: 'Fraunces', Georgia, serif; font-size: 22px; font-weight: 400;">
                ¡Hola ${esc(appointment.patient.fullName)}!
              </h2>
              <p style="margin: 0 0 20px 0; color: #3a3442; font-size: 14.5px; line-height: 1.5;">
                Te recordamos que hoy tenés tu turno con la <strong>Lic. Virginia Apesteguia</strong> a las <strong>${appointment.time} hs</strong>.
              </p>

              <div style="background-color: #fbf8fa; border-radius: 8px; border: 1px solid #dcecf5; padding: 16px; margin-bottom: 20px; font-size: 14px;">
                <p style="margin: 0 0 6px 0;"><strong>Servicio:</strong> ${appointment.serviceName}</p>
                <p style="margin: 0 0 6px 0;"><strong>Modalidad:</strong> ${isPresencial ? "📍" : "💻"} ${venueHtml(appointment)}</p>
                <p style="margin: 0;"><strong>Horario:</strong> ${appointment.time} hs</p>
              </div>

              ${isPresencial ? `
              <p style="color: #3a3442; font-size: 13.5px; line-height: 1.5;">
                Recordá asistir con ropa deportiva cómoda (short/calza corta) y respetar el ayuno previo indicado.
              </p>
              ` : `
              <p style="color: #3a3442; font-size: 13.5px; line-height: 1.5;">
                Tené a mano tu conexión y dispositivo listo. Virginia te contactará por WhatsApp para darte acceso a la videollamada.
              </p>
              `}

              <p style="margin: 24px 0 0 0; text-align: center; color: #6b6475; font-size: 13px;">
                Si tenés algún imprevisto, comunicate por WhatsApp al 
                <a href="https://wa.me/${NUTRITIONIST_INFO.whatsappNumber}" style="color: #c06f8c; font-weight: 700;">
                  ${NUTRITIONIST_INFO.whatsappDisplay}
                </a>.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}
