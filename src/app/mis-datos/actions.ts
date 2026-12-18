"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { BUSINESS } from "@/config/business";
import { consentHash } from "@/lib/consent";
import { allow } from "@/lib/rate-limit";
import { canCancelOnline } from "@/lib/availability";
import { Resend } from "resend";

/** Guarda el consentimiento de la paciente para ver "Mi espacio" (con la política vigente). */
export async function acceptConsent(formData: FormData) {
  if (formData.get("consent") !== "on") redirect("/mis-datos?consentError=1");

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user?.email) redirect("/mis-datos");

  const { error } = await supabase.from("consents").insert({
    email: user.email.toLowerCase(),
    user_id: user.id,
    context: "patient_area",
    policy_version: BUSINESS.privacyPolicyVersion,
    consent_text_hash: consentHash("patient_area", false),
  });
  if (error) {
    console.error("[mis-datos] consentimiento:", error.code, error.message);
    redirect("/mis-datos?consentError=2");
  }
  revalidatePath("/mis-datos");
  redirect("/mis-datos");
}

export type DataRequestType = "acceso" | "correccion" | "supresion";

/** Registra un pedido de acceso, corrección o baja para que la licenciada lo vea en /admin/solicitudes. */
export async function requestDataChange(type: DataRequestType): Promise<{ ok: boolean; error?: string }> {
  if (type !== "acceso" && type !== "correccion" && type !== "supresion") {
    return { ok: false, error: "Pedido no válido." };
  }
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user?.email) return { ok: false, error: "Ingresá de nuevo para hacer el pedido." };

  const email = user.email.toLowerCase();
  if (!allow(`datareq:${email}`, 5, 60 * 60 * 1000)) {
    return { ok: false, error: "Ya hiciste varios pedidos. Escribinos por mail y lo vemos." };
  }

  const { error } = await supabase.from("data_requests").insert({ type, email, user_id: user.id });
  if (error) {
    console.error("[mis-datos] pedido de datos:", error.code, error.message);
    return { ok: false, error: "No pudimos registrar el pedido. Escribinos por mail." };
  }
  return { ok: true };
}

export type CancelResult = { ok: true } | { ok: false; error: string };

const CANCEL_ERRORS: Record<string, string> = {
  too_late: `Ya falta menos de ${BUSINESS.cancellationHours} horas: escribile a Virginia por WhatsApp para cancelarlo.`,
  already_cancelled: "Ese turno ya estaba cancelado.",
  not_found: "No encontramos ese turno.",
  not_cancellable: "Ese turno ya no se puede cancelar desde acá.",
  no_session: "Ingresá de nuevo para cancelar el turno.",
};

/** La paciente cancela su propio turno (hasta BUSINESS.cancellationHours antes). La base verifica que sea suyo. */
export async function cancelMyAppointment(id: string): Promise<CancelResult> {
  if (typeof id !== "string" || !/^mva-[0-9a-f]{8}$/.test(id)) return { ok: false, error: CANCEL_ERRORS.not_found };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const email = auth.user?.email?.toLowerCase();
  if (!email) return { ok: false, error: CANCEL_ERRORS.no_session };

  if (!allow(`cancel:${email}`, 10, 60 * 60 * 1000)) {
    return { ok: false, error: "Hiciste varios intentos seguidos. Escribile a Virginia por WhatsApp." };
  }

  // Plazo de la web (puede ser más exigente que el mínimo de la base)
  const { data: current } = await supabase
    .from("appointments")
    .select("appointment_date, appointment_time")
    .eq("id", id)
    .eq("email", email)
    .maybeSingle();
  if (current && !canCancelOnline(current.appointment_date, String(current.appointment_time), new Date(), BUSINESS.cancellationHours)) {
    return { ok: false, error: CANCEL_ERRORS.too_late };
  }

  const { data, error } = await supabase.rpc("cancel_my_appointment", { p_id: id });
  if (error) {
    console.error("[mis-datos] cancelar turno:", error.code, error.message);
    return { ok: false, error: "No pudimos cancelar el turno. Escribile a Virginia por WhatsApp." };
  }

  const result = data as { result: string } & Record<string, string>;
  if (result.result !== "ok") {
    return { ok: false, error: CANCEL_ERRORS[result.result] ?? CANCEL_ERRORS.not_cancellable };
  }

  await notifyCancellation(result);
  revalidatePath("/mis-datos");
  return { ok: true };
}

const escHtml = (v: string) =>
  String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Le avisa a Virginia por correo. Si falla, el turno ya quedó cancelado igual. */
async function notifyCancellation(t: Record<string, string>) {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    const to = process.env.NUTRITIONIST_EMAIL || BUSINESS.email;
    if (!apiKey) {
      console.log("[mis-datos] turno cancelado (modo simulación):", t.id, t.appointment_date, t.appointment_time);
      return;
    }
    const from = process.env.RESEND_FROM_EMAIL || "Nutrición MVA <onboarding@resend.dev>";
    await new Resend(apiKey).emails.send({
      from,
      to: [to],
      subject: `Turno cancelado por la paciente: ${t.full_name} (${t.appointment_date} ${t.appointment_time} hs)`,
      html: `<p><strong>${escHtml(t.full_name)}</strong> canceló su turno desde Mi espacio.</p>
<ul><li>Servicio: ${escHtml(t.service_name)}</li><li>Fecha: ${escHtml(t.appointment_date)} a las ${escHtml(t.appointment_time)} hs</li><li>Celular: ${escHtml(t.phone)}</li><li>Código: ${escHtml(t.id)}</li></ul>
<p>El horario quedó libre en la agenda.</p>`,
    });
  } catch (e) {
    console.error("[mis-datos] aviso de cancelación:", e instanceof Error ? e.message : e);
  }
}
