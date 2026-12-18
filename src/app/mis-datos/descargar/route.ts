import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { BUSINESS } from "@/config/business";

// "Descargar mis datos": solo devuelve lo de la persona que tiene la sesión iniciada.
// JSON con todo (perfil, turnos, mediciones, consentimientos, pedidos) o, con ?formato=csv, las mediciones.
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/** Una celda de CSV; neutraliza fórmulas (=, +, @) que algunos programas ejecutarían al abrirlo. */
function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let text = typeof value === "object" ? JSON.stringify(value) : String(value);
  if (/^[=+@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "Sin mediciones\n";
  const columns = Object.keys(rows[0]);
  return [columns.join(","), ...rows.map((row) => columns.map((c) => csvCell(row[c])).join(","))].join("\n") + "\n";
}

export async function GET(request: Request) {
  if (!isSupabaseConfigured) return NextResponse.json({ error: "No disponible" }, { status: 503, headers: NO_STORE });

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  const email = user?.email?.toLowerCase();
  if (!user || !email) {
    return NextResponse.json({ error: "Ingresá para descargar tus datos." }, { status: 401, headers: NO_STORE });
  }

  // Siempre filtrado por el mail de la sesión (además de las reglas RLS de la base)
  const [patient, appointments, measurements, consents, requests] = await Promise.all([
    supabase.from("patients").select("id, email, full_name, created_at").eq("email", email),
    supabase.from("appointments").select("*").eq("email", email).order("appointment_date"),
    supabase.from("measurements").select("*, patients!inner(email)").eq("patients.email", email).order("measured_on"),
    supabase.from("consents").select("*").eq("email", email).order("created_at"),
    supabase.from("data_requests").select("*").eq("email", email).order("created_at"),
  ]);

  const failed = [patient, appointments, measurements, consents, requests].find((r) => r.error);
  if (failed?.error) {
    console.error("[mis-datos] descarga:", failed.error.message);
    return NextResponse.json({ error: "No pudimos armar la descarga. Probá de nuevo." }, { status: 503, headers: NO_STORE });
  }

  // Sin el mail del join (ya está en el perfil) ni campos internos de auditoría
  const cleanMeasurements = (measurements.data ?? []).map((row) => {
    const rest: Record<string, unknown> = { ...(row as Record<string, unknown>) };
    delete rest.patients;
    delete rest.created_by;
    delete rest.updated_by;
    return rest;
  });

  const stamp = new Date().toISOString().slice(0, 10);
  const format = new URL(request.url).searchParams.get("formato");

  if (format === "csv") {
    return new NextResponse("\uFEFF" + toCsv(cleanMeasurements), {
      headers: {
        ...NO_STORE,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="mis-mediciones-${stamp}.csv"`,
      },
    });
  }

  const body = {
    generado: new Date().toISOString(),
    responsable: BUSINESS.professionalName,
    cuenta: email,
    perfil: patient.data ?? [],
    turnos: (appointments.data ?? []).map((a) => {
      const rest: Record<string, unknown> = { ...(a as Record<string, unknown>) };
      delete rest.created_by;
      delete rest.updated_by;
      return rest;
    }),
    mediciones: cleanMeasurements,
    consentimientos: consents.data ?? [],
    pedidos_de_datos: requests.data ?? [],
  };

  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      ...NO_STORE,
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="mis-datos-${stamp}.json"`,
    },
  });
}
