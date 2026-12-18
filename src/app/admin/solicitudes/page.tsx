import type { Metadata } from "next";
import { connection } from "next/server";
import { checkAdmin } from "@/lib/admin";
import { AdminBlocked, AdminShell } from "../AdminShell";
import SolicitudesAdmin, { type DataRequest } from "./SolicitudesAdmin";

export const metadata: Metadata = {
  title: "Pedidos de datos | Nutrición MVA",
  robots: { index: false, follow: false },
};

export default async function SolicitudesPage() {
  await connection();
  const check = await checkAdmin();
  if (check.status !== "ok") return <AdminBlocked check={check} />;

  const { data, error } = await check.supabase
    .from("data_requests")
    .select("id, type, email, message, status, created_at, resolved_at")
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <AdminShell
      current="solicitudes"
      eyebrow="PANEL PROFESIONAL · @NUTRICION.MVA"
      title="Pedidos de"
      script="datos"
      lead="Cuando una paciente pide ver, corregir o borrar sus datos queda registrado acá. Plazos legales: 10 días corridos para el acceso y 5 días hábiles para corregir o borrar."
    >
      <SolicitudesAdmin
        initial={(data ?? []) as DataRequest[]}
        loadError={
          error
            ? `Si es la primera vez, aplicá la migración 20261218000000_auditoria_legal_seguridad.sql en Supabase. (Detalle: ${error.message})`
            : null
        }
      />
    </AdminShell>
  );
}
