"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { BUSINESS } from "@/config/business";
import { consentHash } from "@/lib/consent";
import { allow } from "@/lib/rate-limit";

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
